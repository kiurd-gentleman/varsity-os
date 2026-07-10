// VarsityOS · Central Settings Module
import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { saveSettings } from "../lib/firestore-helpers";
import { ROLES } from "../lib/datamodel";

const PERM_LABELS = {
  dashboard:"Dashboard দেখা", leads:"Leads", clients:"Client", tasks:"Task", team:"Team",
  branches:"Branches", scholarships:"Scholarship", marketing:"Marketing", coursefinder:"Course Finder",
  appointments:"Appointment", payments:"Payments", accounts:"Accounts", chat:"Chat", blog:"Blog",
  settings:"Settings (এই পেজ)", seeAllBranches:"সব Branch দেখা", manageSalary:"Salary ব্যবস্থাপনা",
  manageCommission:"Commission ব্যবস্থাপনা", approveDocuments:"Document Approve", manageRoles:"Role/Permission বদল",
  viewAgreements:"Agreement দেখা", seeReferralStatus:"Referral Student এর Status দেখা", manageAggregators:"Aggregator ব্যবস্থাপনা",
};
const PERM_KEYS = Object.keys(PERM_LABELS);

const WIDGET_LABELS = { futureRevenue:"💰 Future Revenue Forecast", branchRevenue:"🏢 Branch Revenue Chart", attendance:"🕐 Attendance", aiInsight:"🤖 AI Insight", pipeline:"📊 Lead Pipeline Chart" };
const WIDGET_ROLES = ["admin","branch_manager","team_member","intern","partner"];

const LIST_DEFS = [
  { key:"positions", label:"👤 Team Position (পদবি)" },
  { key:"departments", label:"👥 Client Team Department" },
  { key:"taskTypes", label:"🗂️ Task Type" },
  { key:"leadSources", label:"🧲 Lead Source" },
  { key:"countries", label:"🌍 Country" },
  { key:"partnerTypes", label:"🤝 Smart Partner Type" },
  { key:"aggregatorCompanies", label:"🏛️ Aggregator Company" },
  { key:"paymentMethods", label:"💳 Payment Method" },
  { key:"paymentPurposes", label:"💰 Payment উদ্দেশ্য" },
  { key:"appointmentPurposes", label:"📅 Appointment উদ্দেশ্য" },
  { key:"courseQuickFilters", label:"🔗 Course Quick-Filter Tag" },
  { key:"courseLevels", label:"🎓 Course Level" },
  { key:"scholarshipTags", label:"🏷️ Scholarship Tag" },
  { key:"scholarshipLevels", label:"🎓 Scholarship Level" },
];

export default function Settings({ themeKey }) {
  const C = THEMES[themeKey];
  const btn = mkBtn(C);
  const { settings, setSettings, can } = useAuth();

  if (!can("settings")) return (
    <div style={{ textAlign:"center", padding:40, color:C.muted }}>⛔ আপনার এই পেজ দেখার অনুমতি নেই।</div>
  );

  const [tab, setTab] = useState("permissions");
  const canManageRoles = can("manageRoles");

  const T = (a,col=C.accent) => ({ padding:"9px 14px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:a?C.card:"transparent", color:a?col:C.muted, borderBottom:a?`2px solid ${col}`:"2px solid transparent", whiteSpace:"nowrap" });

  return (
    <div>
      <div style={{ display:"flex", gap:2, marginBottom:16, borderBottom:`1px solid ${C.border}`, overflowX:"auto" }}>
        {canManageRoles && <button style={T(tab==="permissions")} onClick={()=>setTab("permissions")}>🔐 Permissions</button>}
        <button style={T(tab==="lists",C.orange)} onClick={()=>setTab("lists")}>📋 Lists</button>
        <button style={T(tab==="widgets",C.purple)} onClick={()=>setTab("widgets")}>🎛️ Dashboard Widgets</button>
      </div>
      {tab==="permissions" && canManageRoles && <PermissionsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="lists" && <ListsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="widgets" && <WidgetsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
    </div>
  );
}

function PermissionsTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const btn = mkBtn(C); const card = mkCard(C);
  const [selectedRole, setSelectedRole] = useState("admin");
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const rolePerm = settings?.permissions?.[selectedRole] || {};

  const toggle = async (key) => {
    let newVal = !rolePerm[key];
    if (selectedRole === "admin" && (key === "settings" || key === "manageRoles" || key === "dashboard") && rolePerm[key]) {
      showToast("⛔ Admin এর এই permission বন্ধ করা যাবে না (lock-out এড়াতে)");
      return;
    }
    const updatedRolePerm = { ...rolePerm, [key]: newVal };
    const updatedSettings = { ...settings, permissions: { ...settings.permissions, [selectedRole]: updatedRolePerm } };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast("✅ আপডেট হয়েছে");
  };

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
        {Object.entries(ROLES).map(([key,r])=>(
          <button key={key} onClick={()=>setSelectedRole(key)} style={{ padding:"6px 12px", borderRadius:20, border:`1px solid ${selectedRole===key?r.color:C.border}`, background:selectedRole===key?r.color:"transparent", color:selectedRole===key?"#fff":C.text, fontSize:12, cursor:"pointer", fontFamily:"inherit", fontWeight:selectedRole===key?700:400 }}>{r.label}</button>
        ))}
      </div>
      <div style={{ ...card({ padding:16 }) }}>
        <div style={{ fontWeight:700, fontSize:14, marginBottom:12, color:ROLES[selectedRole]?.color }}>{ROLES[selectedRole]?.label} — Permission</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:8 }}>
          {PERM_KEYS.map(key=>(
            <label key={key} style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer", fontSize:12, background:C.card2, borderRadius:8, padding:"8px 10px" }}>
              <input type="checkbox" checked={!!rolePerm[key]} onChange={()=>toggle(key)}/>
              {PERM_LABELS[key]}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function ListsTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const [drafts, setDrafts] = useState({});
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const addItem = async (listKey) => {
    const val = (drafts[listKey]||"").trim();
    if (!val) return;
    const current = settings?.[listKey] || [];
    if (current.includes(val)) { showToast("⚠️ আগে থেকেই আছে"); return; }
    const updatedList = [...current, val];
    const updatedSettings = { ...settings, [listKey]: updatedList };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    setDrafts(p=>({ ...p, [listKey]:"" }));
    showToast(`✅ "${val}" যোগ হয়েছে`);
  };

  const removeItem = async (listKey, val) => {
    const updatedList = (settings?.[listKey]||[]).filter(x=>x!==val);
    const updatedSettings = { ...settings, [listKey]: updatedList };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast(`🗑️ "${val}" বাদ দেওয়া হয়েছে`);
  };

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        {LIST_DEFS.map(({ key, label })=>(
          <div key={key} style={{ ...card({ padding:14 }) }}>
            <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>{label}</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:10 }}>
              {(settings?.[key]||[]).map(item=>(
                <span key={item} style={{ display:"flex", alignItems:"center", gap:6, background:`${C.accent2}18`, color:C.accent2, borderRadius:20, padding:"4px 6px 4px 12px", fontSize:11, fontWeight:600 }}>
                  {item}
                  <button onClick={()=>removeItem(key,item)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:16, height:16, fontSize:9, cursor:"pointer", lineHeight:1 }}>✕</button>
                </span>
              ))}
              {(settings?.[key]||[]).length===0 && <span style={{ fontSize:11, color:C.muted }}>কোনো item নেই।</span>}
            </div>
            <div style={{ display:"flex", gap:6 }}>
              <input value={drafts[key]||""} onChange={e=>setDrafts(p=>({...p,[key]:e.target.value}))} onKeyDown={e=>e.key==="Enter"&&addItem(key)} placeholder="নতুন item লিখুন..." style={inp({ flex:1 })}/>
              <button onClick={()=>addItem(key)} style={btn(C.accent,true,true)}>+ যোগ</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WidgetsTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const card = mkCard(C);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const toggle = async (role, widgetKey) => {
    const current = settings?.dashboardWidgets?.[role] || {};
    const updated = { ...current, [widgetKey]: !current[widgetKey] };
    const updatedSettings = { ...settings, dashboardWidgets: { ...settings.dashboardWidgets, [role]: updated } };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast("✅ আপডেট হয়েছে");
  };

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}
      <div style={{ fontSize:11, color:C.muted, marginBottom:14 }}>প্রতিটা role এর Dashboard এ কোন কোন widget দেখাবে তা এখান থেকে নিয়ন্ত্রণ করুন।</div>
      <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
        {WIDGET_ROLES.map(role=>(
          <div key={role} style={{ ...card({ padding:14 }) }}>
            <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:ROLES[role]?.color }}>{ROLES[role]?.label}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {Object.entries(WIDGET_LABELS).map(([wKey,wLabel])=>(
                <label key={wKey} style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer", fontSize:12 }}>
                  <input type="checkbox" checked={!!settings?.dashboardWidgets?.[role]?.[wKey]} onChange={()=>toggle(role,wKey)}/>
                  {wLabel}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
