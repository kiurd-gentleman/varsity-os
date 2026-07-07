// VarsityOS · Main App (Router)
// ট্রাফিক পুলিশ — কে login করেছে দেখে ঠিক করে কোথায় পাঠাবে।
// ═══════════════════════════════════════════════════════════════
import { useState } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { THEMES } from "./lib/theme";
import LoginPage from "./auth/LoginPage";

function ComingSoon({ role, themeKey }) {
  const C = THEMES[themeKey];
  const { profile, logout } = useAuth();
  const roleLabel = { admin:"👑 Admin", branch_manager:"🏢 Branch Manager", team_member:"👤 Team Member", student:"🎓 Student" };
  return (
    <div style={{ background:C.bg, minHeight:"100vh", color:C.text, fontFamily:"Inter,sans-serif", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:20, textAlign:"center" }}>
      <div style={{ fontSize:50, marginBottom:16 }}>🎉</div>
      <div style={{ fontWeight:900, fontSize:24, marginBottom:8 }}>Login সফল!</div>
      <div style={{ fontSize:15, color:C.muted, marginBottom:4 }}>স্বাগতম, {profile?.name}</div>
      <div style={{ fontSize:14, marginBottom:24 }}>আপনি এখন <span style={{ color:C.accent, fontWeight:700 }}>{roleLabel[role]||role}</span> হিসেবে ঢুকেছেন</div>
      <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:20, maxWidth:440, marginBottom:20 }}>
        <div style={{ fontSize:13, color:C.muted, lineHeight:1.8 }}>
          ✅ ধাপ ৩ শেষ — Login system কাজ করছে!<br/>
          পরের ধাপে আপনার সম্পূর্ণ <b style={{ color:C.text }}>{roleLabel[role]}</b> Dashboard আসবে —<br/>
          Leads, Clients, Tasks, Payments, Accounts সহ সব।
        </div>
      </div>
      <button onClick={logout} style={{ background:`${C.red}20`, color:C.red, border:"none", borderRadius:8, padding:"9px 18px", fontWeight:700, cursor:"pointer", fontFamily:"inherit", fontSize:13 }}>🚪 Logout</button>
    </div>
  );
}

function Router({ themeKey, setThemeKey }) {
  const { user, profile, loading } = useAuth();
  const C = THEMES[themeKey];

  if (loading) return (
    <div style={{ background:C.bg, minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", color:C.text, fontFamily:"Inter,sans-serif" }}>
      <div style={{ textAlign:"center" }}><div style={{ fontSize:44 }}>🎓</div><div style={{ marginTop:12, fontSize:16 }}>VarsityOS loading...</div></div>
    </div>
  );

  if (!user || !profile) return <LoginPage themeKey={themeKey} setThemeKey={setThemeKey} />;

  return <ComingSoon role={profile.role} themeKey={themeKey} />;
}

export default function App() {
  const [themeKey, setThemeKey] = useState("midnight");
  return (
    <AuthProvider>
      <Router themeKey={themeKey} setThemeKey={setThemeKey} />
    </AuthProvider>
  );
}
