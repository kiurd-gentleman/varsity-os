// VarsityOS · App Layout (Menu + Header)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkBtn } from "../lib/theme";
import { getAll, update } from "../lib/firestore-helpers";
import { COLLECTIONS } from "../lib/datamodel";

const MENU = [
  { key:"dashboard",    label:"Dashboard",     icon:"📊", perm:"dashboard" },
  { key:"leads",        label:"Leads",         icon:"🧲", perm:"leads" },
  { key:"clients",      label:"Client",        icon:"🎓", perm:"clients", studentLabel:"আমার Application", studentIcon:"📄" },
  { key:"tasks",        label:"Task",          icon:"🗂️", perm:"tasks" },
  { key:"team",         label:"Team",          icon:"👥", perm:"team" },
  { key:"branches",     label:"Branches",      icon:"🏢", perm:"branches" },
  { key:"scholarships", label:"Scholarship",   icon:"🎓", perm:"scholarships" },
  { key:"marketing",    label:"Marketing",     icon:"📣", perm:"marketing" },
  { key:"coursefinder", label:"Course Finder", icon:"🔗", perm:"coursefinder" },
  { key:"appointments", label:"Appointment",   icon:"📅", perm:"appointments" },
  { key:"payments",     label:"Payments",      icon:"💳", perm:"payments" },
  { key:"accounts",     label:"Accounts",      icon:"💰", perm:"accounts" },
  { key:"chat",         label:"Chat",          icon:"💬", perm:"chat" },
  { key:"blog",         label:"Blog",          icon:"📝", perm:"blog" },
  { key:"settings",     label:"Settings",      icon:"⚙️", perm:"settings" },
  { key:"aggregators",  label:"Aggregators",   icon:"🏛️", perm:"manageAggregators" },
];

export default function AppLayout({ themeKey, setThemeKey, active, setActive, children }) {
  const C = THEMES[themeKey];
  const btn = mkBtn(C);
  const { profile, logout, can, isStudent, settings } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);

  // 🔴 TEMPORARY DEBUG — সমস্যা ধরার পর এই লাইন মুছে ফেলব
  const debugInfo = `can=${String(can("manageAggregators"))} | storedPermHasKey=${settings?.permissions?.admin ? String(Object.prototype.hasOwnProperty.call(settings.permissions.admin,"manageAggregators")) : "NO-SETTINGS-PERM-admin"} | role=${profile?.role}`;

  useEffect(() => {
    if (!profile?.id) return;
    const beat = async () => {
      try { await update(COLLECTIONS.profiles, profile.id, { lastSeen: new Date().toISOString() }); } catch {}
      try {
        const all = await getAll(COLLECTIONS.profiles);
        const cutoff = Date.now() - 2*60*1000;
        setOnlineCount(all.filter(p=>p.lastSeen && new Date(p.lastSeen).getTime()>cutoff).length);
      } catch {}
    };
    beat();
    const iv = setInterval(beat, 40000);
    return () => clearInterval(iv);
  }, [profile?.id]);

  const roleInfo = {
    admin:          { label:"Admin",          color:C.purple, icon:"👑" },
    branch_manager: { label:"Branch Manager", color:C.yellow, icon:"🏢" },
    team_member:    { label:"Team Member",    color:C.accent2, icon:"👤" },
    intern:         { label:"Intern",         color:"#22C0E8", icon:"🎒" },
    partner:        { label:"Partner",        color:"#FF6B9D", icon:"🤝" },
    aggregator:     { label:"Aggregator",     color:"#8B5CF6", icon:"🏛️" },
    student:        { label:"Student",        color:C.accent,  icon:"🎓" },
  }[profile?.role] || { label:profile?.role, color:C.muted, icon:"•" };

  const visibleMenu = MENU.filter(m => can(m.perm)).map(m => isStudent && m.studentLabel ? { ...m, label:m.studentLabel, icon:m.studentIcon||m.icon } : m);

  return (
    <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'Inter',sans-serif", color:C.text, display:"flex", flexDirection:"column" }}>
      {/* 🔴 TEMPORARY DEBUG BANNER — উপরে লাল ব্যানার */}
      <div style={{ position:"fixed", top:0, left:0, right:0, zIndex:999999, background:"#F44336", color:"#fff", fontSize:11, fontWeight:700, padding:"6px 8px", textAlign:"center", wordBreak:"break-all" }}>{debugInfo}</div>
      <div style={{ height:32 }}/>

      <div style={{ background:`linear-gradient(135deg,${C.bg},${C.card})`, borderBottom:`1px solid ${C.border}`, padding:"11px 16px", display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, position:"sticky", top:0, zIndex:200 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <button onClick={()=>setMenuOpen(!menuOpen)} style={{ background:C.card2, border:`1px solid ${C.border}`, color:C.text, borderRadius:8, width:38, height:38, cursor:"pointer", fontSize:18 }}>☰</button>
          <div style={{ width:38, height:38, background:`linear-gradient(135deg,${C.accent},${C.accent2})`, borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>🎓</div>
          <div>
            <div style={{ fontWeight:800, fontSize:16, lineHeight:1.1 }}>VarsityOS</div>
            <div style={{ fontSize:10, color:C.muted }}>{roleInfo.icon} {roleInfo.label}</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
          {Object.entries(THEMES).map(([k,t])=>(
            <button key={k} onClick={()=>setThemeKey(k)} title={t.name} style={{ width:18, height:18, borderRadius:"50%", border:themeKey===k?`2px solid ${C.text}`:"2px solid transparent", background:`linear-gradient(135deg,${t.accent},${t.accent2})`, cursor:"pointer" }}/>
          ))}
          {onlineCount>0 && <span style={{ fontSize:10, color:C.green, background:`${C.green}18`, borderRadius:20, padding:"3px 8px", fontWeight:700, display:"flex", alignItems:"center", gap:4 }}>🟢 {onlineCount} online</span>}
          <button onClick={logout} style={btn(C.red,false,true)}>🚪</button>
        </div>
      </div>

      <div style={{ display:"flex", flex:1, position:"relative" }}>
        <div style={{
          position:"fixed", top:61, left:0, bottom:0, width:230, background:C.card,
          borderRight:`1px solid ${C.border}`, padding:"12px 8px", overflowY:"auto",
          transform:menuOpen?"translateX(0)":"translateX(-100%)", transition:"transform 0.25s",
          zIndex:150,
        }}>
          {visibleMenu.map(m=>(
            <button key={m.key} onClick={()=>{ setActive(m.key); setMenuOpen(false); }}
              style={{
                display:"flex", alignItems:"center", gap:10, width:"100%", textAlign:"left",
                padding:"10px 12px", borderRadius:8, border:"none", cursor:"pointer",
                fontFamily:"inherit", fontSize:13, marginBottom:2,
                background:active===m.key?`${C.accent}18`:"transparent",
                color:active===m.key?C.accent:C.text,
                fontWeight:active===m.key?700:500,
                borderLeft:active===m.key?`3px solid ${C.accent}`:"3px solid transparent",
              }}>
              <span style={{ fontSize:16 }}>{m.icon}</span> {m.label}
            </button>
          ))}
          <div style={{ marginTop:16, padding:"10px 12px", borderTop:`1px solid ${C.border}`, fontSize:11, color:C.muted }}>
            {profile?.name}<br/>
            <span style={{ color:roleInfo.color }}>{roleInfo.icon} {roleInfo.label}</span>
          </div>
        </div>

        {menuOpen && <div onClick={()=>setMenuOpen(false)} style={{ position:"fixed", inset:0, top:61, background:"rgba(0,0,0,0.5)", zIndex:140 }}/>}

        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ background:C.bg, borderBottom:`1px solid ${C.border}`, display:"flex", overflowX:"auto", padding:"0 8px", gap:2 }}>
            {visibleMenu.slice(0,7).map(m=>(
              <button key={m.key} onClick={()=>setActive(m.key)}
                style={{
                  padding:"10px 12px", border:"none", cursor:"pointer", fontFamily:"inherit",
                  fontSize:12, fontWeight:700, whiteSpace:"nowrap", background:"transparent",
                  color:active===m.key?C.accent:C.muted,
                  borderBottom:active===m.key?`2px solid ${C.accent}`:"2px solid transparent",
                }}>
                {m.icon} {m.label}
              </button>
            ))}
          </div>
          <div style={{ maxWidth:1200, margin:"0 auto", padding:"16px" }}>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
