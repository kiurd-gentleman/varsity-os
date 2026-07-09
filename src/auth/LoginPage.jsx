// VarsityOS · Login Page
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";

export default function LoginPage({ themeKey, setThemeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { login, loginWithGoogle } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const doLogin = async () => {
    if (!email || !password) { setErr("Email ও Password দুটোই দিন"); return; }
    setLoading(true); setErr("");
    try {
      await login(email, password);
    } catch (e) {
      const code = e?.code || "";
      if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found"))
        setErr("❌ Email বা Password ভুল।");
      else if (code.includes("too-many-requests"))
        setErr("⏳ অনেকবার চেষ্টা হয়েছে। একটু পরে আবার চেষ্টা করুন।");
      else setErr("❌ Login সমস্যা: " + (e?.message || "আবার চেষ্টা করুন"));
    }
    setLoading(false);
  };

  const doGoogle = async () => {
    setGoogleLoading(true); setErr("");
    try {
      await loginWithGoogle();
    } catch (e) {
      if (e?.code === "auth/popup-closed-by-user") { /* কিছু বলার দরকার নেই */ }
      else setErr("❌ Google login সমস্যা: " + (e?.message || "আবার চেষ্টা করুন"));
    }
    setGoogleLoading(false);
  };

  return (
    <div style={{ background:C.bg, minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Inter,sans-serif", color:C.text, padding:20 }}>
      <div style={{ ...card({ padding:34, width:"100%", maxWidth:400, border:`1px solid ${C.accent}44` }) }}>
        <div style={{ textAlign:"center", marginBottom:26 }}>
          <div style={{ width:64, height:64, background:`linear-gradient(135deg,${C.accent},${C.accent2})`, borderRadius:18, display:"flex", alignItems:"center", justifyContent:"center", fontSize:32, margin:"0 auto 14px" }}>🎓</div>
          <div style={{ fontWeight:900, fontSize:24 }}>VarsityOS</div>
          <div style={{ fontSize:12, color:C.muted, marginTop:4 }}>Student Council · Study Abroad System</div>
        </div>

        <button onClick={doGoogle} disabled={googleLoading} style={{ width:"100%", background:"#fff", color:"#3c4043", border:"1px solid #dadce0", borderRadius:8, padding:"11px", fontWeight:600, fontSize:14, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:16, opacity:googleLoading?0.6:1 }}>
          <svg width="18" height="18" viewBox="0 0 18 18"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.36 0-4.36-1.6-5.07-3.74H.9v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.93 10.68A5.4 5.4 0 0 1 3.65 9c0-.58.1-1.15.28-1.68V4.99H.9A9 9 0 0 0 0 9c0 1.45.35 2.83.9 4.01l3.03-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .9 4.99l3.03 2.33C4.64 5.18 6.64 3.58 9 3.58z"/></svg>
          {googleLoading?"অপেক্ষা করুন...":"Google দিয়ে প্রবেশ করুন"}
        </button>

        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
          <div style={{ flex:1, height:1, background:C.border }}/>
          <span style={{ fontSize:11, color:C.muted }}>অথবা</span>
          <div style={{ flex:1, height:1, background:C.border }}/>
        </div>

        <div style={{ marginBottom:12 }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>Email Address</div>
          <input value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&doLogin()} placeholder="your@email.com" style={inp()} autoComplete="username"/>
        </div>
        <div style={{ marginBottom:18 }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>Password</div>
          <div style={{ position:"relative" }}>
            <input
              type={showPw ? "text" : "password"}
              value={password}
              onChange={e=>setPassword(e.target.value)}
              onKeyDown={e=>e.key==="Enter"&&doLogin()}
              placeholder="••••••••"
              style={inp({ paddingRight:42 })}
              autoComplete="current-password"
            />
            <button type="button" onClick={()=>setShowPw(p=>!p)} aria-label={showPw ? "Password লুকান" : "Password দেখান"}
              style={{ position:"absolute", right:6, top:"50%", transform:"translateY(-50%)", background:"transparent", border:"none", cursor:"pointer", color:C.muted, fontSize:16, padding:6, lineHeight:1 }}>
              {showPw ? "🙈" : "👁️"}
            </button>
          </div>
        </div>

        {err && <div style={{ color:C.red, fontSize:12, marginBottom:14, lineHeight:1.5 }}>{err}</div>}

        <button onClick={doLogin} disabled={loading} style={{ ...btn(C.accent,true), width:"100%", padding:"13px", fontSize:14, opacity:loading?0.6:1 }}>
          {loading ? "⏳ প্রবেশ করছি..." : "প্রবেশ করুন →"}
        </button>

        <div style={{ marginTop:20, padding:14, background:C.card2, borderRadius:10, fontSize:11 }}>
          <div style={{ fontWeight:700, color:C.muted, marginBottom:8 }}>এই System এ ঢুকতে পারবেন:</div>
          {[["👑 Admin","সম্পূর্ণ নিয়ন্ত্রণ"],["🏢 Branch Manager","branch পরিচালনা"],["👤 Team Member","lead ও কাজ"],["🎓 Student","নিজের application"]].map(([r,d])=>(
            <div key={r} style={{ display:"flex", justifyContent:"space-between", padding:"3px 0" }}>
              <span style={{ color:C.text }}>{r}</span><span style={{ color:C.muted }}>{d}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop:16, textAlign:"center" }}>
          <span style={{ fontSize:11, color:C.muted }}>Theme: </span>
          {Object.entries(THEMES).map(([k,t])=>(
            <button key={k} onClick={()=>setThemeKey(k)} title={t.name}
              style={{ width:20, height:20, borderRadius:"50%", border:themeKey===k?`2px solid ${C.text}`:"2px solid transparent", background:`linear-gradient(135deg,${t.accent},${t.accent2})`, cursor:"pointer", marginLeft:5 }}/>
          ))}
        </div>
      </div>
    </div>
  );
}
