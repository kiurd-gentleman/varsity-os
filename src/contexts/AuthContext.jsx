// VarsityOS · Auth Context
import { createContext, useContext, useState, useEffect } from "react";
import { auth } from "../lib/firebase";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { getAll, loadSettings, getWhere, set } from "../lib/firestore-helpers";
import { COLLECTIONS, DEFAULT_PERMISSIONS } from "../lib/datamodel";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubProfile = null;

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setLoading(true);
      const s = await loadSettings();
      setSettings(s);

      if (fbUser) {
        setUser(fbUser);
        const profiles = await getAll(COLLECTIONS.profiles);
        const matches = profiles.filter(x => (x.email || "").toLowerCase() === (fbUser.email || "").toLowerCase());
        // 🔧 জরুরি fix: একই email এ ভুলবশত ২টা profile থাকলে (student duplicate) —
        // সবসময় non-student (আসল staff/admin) profile কেই প্রাধান্য দেওয়া হবে
        let p = matches.find(x => x.role !== "student") || matches[0] || null;
        // 🔧 অতিরিক্ত সুরক্ষা: profiles.length===0 মানে fetch ব্যর্থ হয়েছে সন্দেহজনক
        // (বাস্তবে কখনো পুরো profiles collection খালি থাকবে না) — এই অবস্থায় ভুল করে
        // নতুন duplicate profile তৈরি করব না, বরং profile null রেখে safe থাকব
        if (!p && profiles.length > 0) {
          let referredByPartnerId = null;
          try { referredByPartnerId = sessionStorage.getItem("vos_ref_partner") || null; } catch {}
          const newProfile = {
            name: fbUser.displayName || fbUser.email, email: fbUser.email,
            phone: fbUser.phoneNumber || "", role: "student", branch: "",
            active: true, archived: false, referredByPartnerId,
          };
          await set(COLLECTIONS.profiles, fbUser.uid, newProfile);
          p = { id: fbUser.uid, ...newProfile };
        }
        setProfile(p);
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
    });

    return () => { unsub(); if (unsubProfile) unsubProfile(); };
  }, []);

  const login = async (email, password) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
  };

  const perms = (() => {
    const role = profile?.role || "student";
    const base = DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS.student;
    const fromSettings = settings?.permissions?.[role];
    return fromSettings ? { ...base, ...fromSettings } : base;
  })();

  const can = (key) => !!perms[key];

  const value = {
    user, profile, settings, setSettings, loading,
    login, logout, loginWithGoogle, perms, can,
    role: profile?.role || null,
    isAdmin: profile?.role === "admin",
    isBranchManager: profile?.role === "branch_manager",
    isTeamMember: profile?.role === "team_member",
    isIntern: profile?.role === "intern",
    isPartner: profile?.role === "partner",
    isAggregator: profile?.role === "aggregator",
    isStudent: profile?.role === "student",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
