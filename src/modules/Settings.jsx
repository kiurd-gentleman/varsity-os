// VarsityOS · Central Settings Module
// Permission grid + Editable Lists + Dashboard Widget toggle + University↔Aggregator Switch।
// ═══════════════════════════════════════════════════════════════
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { saveSettings, getAll, getWhere, update, add, logActivity } from "../lib/firestore-helpers";
import { ROLES, COLLECTIONS, nowISO, fmtDateTime } from "../lib/datamodel";
import { saveVersion, getVersionHistory } from "../lib/versionControl";
import { dispatchNotification, getUnreadNotifications } from "../lib/notifications";
import { fillTemplate, extractPlaceholders, downloadAgreementPDF } from "../lib/agreementEngine";
import CommunicationService from "./CommunicationService";
import StatusCard from "./StatusCard";

const PERM_LABELS = {
  dashboard:"Dashboard দেখা", leads:"Leads", clients:"Client", tasks:"Task", team:"Team",
  branches:"Branches", scholarships:"Scholarship", marketing:"Marketing", coursefinder:"Course Finder",
  appointments:"Appointment", payments:"Payments", accounts:"Accounts", chat:"Chat", blog:"Blog",
  settings:"Settings (এই পেজ)", seeAllBranches:"সব Branch দেখা", manageSalary:"Salary ব্যবস্থাপনা",
  manageCommission:"Commission ব্যবস্থাপনা", approveDocuments:"Document Approve", manageRoles:"Role/Permission বদল",
  viewAgreements:"Agreement دیکھا", seeReferralStatus:"Referral Student এর Status দেখা", manageAggregators:"Aggregator ব্যবস্থাপনা", viewCommissionSheet:"Commission Sheet দেখা",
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
  { key:"agreementCategories", label:"📄 Agreement Category (কার জন্য — Student/Agent/Partner...)" },
  { key:"agreementTypes", label:"📋 Agreement Type (Service/Commission/MOU...)" },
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
        <button style={T(tab==="unimap","#8B5CF6")} onClick={()=>setTab("unimap")}>🏛️ University-Aggregator</button>
        <button style={T(tab==="docconfig",C.green)} onClick={()=>setTab("docconfig")}>📁 Document Config</button>
        <button style={T(tab==="harness",C.purple)} onClick={()=>setTab("harness")}>🧪 Phase 2 Harness</button>
        <button style={T(tab==="agreementTpl","#E91E63")} onClick={()=>setTab("agreementTpl")}>📄 Agreement Templates</button>
        <button style={T(tab==="agreementAccess","#E91E63")} onClick={()=>setTab("agreementAccess")}>🔐 Agreement Access</button>
        <button style={T(tab==="financeConfig","#4CAF50")} onClick={()=>setTab("financeConfig")}>💰 Finance Config</button>
      </div>
      {tab==="permissions" && canManageRoles && <PermissionsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="lists" && <ListsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="widgets" && <WidgetsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="unimap" && <UniversityAggregatorTab themeKey={themeKey} settings={settings}/>}
      {tab==="docconfig" && <DocumentConfigTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="harness" && <Phase2Harness themeKey={themeKey}/>}
      {tab==="agreementTpl" && <AgreementTemplatesTab themeKey={themeKey} settings={settings}/>}
      {tab==="agreementAccess" && <AgreementAccessTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="financeConfig" && <FinanceConfigTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
    </div>
  );
}

function PermissionsTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const card = mkCard(C);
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

function UniversityAggregatorTab({ themeKey, settings }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [universities, setUniversities] = useState([]);
  const [aggregators, setAggregators] = useState([]);
  const [uniMap, setUniMap] = useState({});
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState("all");
  const [aggFilter, setAggFilter] = useState("all");

  const [expanded, setExpanded] = useState({});
  const [groupPage, setGroupPage] = useState({});
  const PAGE_SIZE = 30;

  const [historyModal, setHistoryModal] = useState(null);
  const [historyEntries, setHistoryEntries] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const reload = async () => {
    const [courses, aggs, maps] = await Promise.all([
      getAll(COLLECTIONS.courses), getAll(COLLECTIONS.aggregators), getAll(COLLECTIONS.universityAggregators),
    ]);
    const seen = new Map();
    courses.filter(c=>!c.archived).forEach(c => {
      if (!c.university) return;
      const key = c.university.trim();
      if (!seen.has(key)) seen.set(key, { university: key, country: c.country || "Other" });
    });
    setUniversities(Array.from(seen.values()).sort((a,b)=>a.university.localeCompare(b.university)));
    setAggregators(aggs.filter(a=>!a.archived));
    const mapByUni = {};
    maps.forEach(m => { mapByUni[m.university] = m; });
    setUniMap(mapByUni);
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const switchAggregator = async (uniName, country, newAggId) => {
    const newAgg = aggregators.find(a=>a.id===newAggId);
    const existing = uniMap[uniName];
    const previousAggregatorId = existing?.currentAggregatorId || null;
    const previousAggregatorName = existing?.currentAggregatorName || null;

    if (existing?.id) {
      await update(COLLECTIONS.universityAggregators, existing.id, { currentAggregatorId: newAggId||null, currentAggregatorName: newAgg?.name||null });
      setUniMap(p=>({ ...p, [uniName]: { ...existing, currentAggregatorId:newAggId||null, currentAggregatorName:newAgg?.name||null } }));
    } else {
      const saved = await add(COLLECTIONS.universityAggregators, { university: uniName, country, currentAggregatorId: newAggId||null, currentAggregatorName: newAgg?.name||null });
      setUniMap(p=>({ ...p, [uniName]: { id:saved.id, university:uniName, country, currentAggregatorId:newAggId||null, currentAggregatorName:newAgg?.name||null } }));
    }

    await add(COLLECTIONS.universityAggregatorHistory, {
      university: uniName, previousAggregatorId, previousAggregatorName,
      newAggregatorId: newAggId||null, newAggregatorName: newAgg?.name||null,
      changedBy: profile?.name,
    });
    await logActivity(profile?.id, profile?.name, "University-Aggregator switch", `${uniName}: ${previousAggregatorName||"কেউ না"} → ${newAgg?.name||"কেউ না"}`);
    showToast(`✅ ${uniName} → ${newAgg?.name||"কেউ না"}`);
  };

  const openHistory = async (uniName, country) => {
    setHistoryModal({ university: uniName, country });
    setHistoryLoading(true);
    const entries = await getWhere(COLLECTIONS.universityAggregatorHistory, "university", uniName);
    setHistoryEntries(entries.filter(h=>!h.applicationId).sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt)));
    setHistoryLoading(false);
  };

  const filtered = universities.filter(u => {
    if (search.trim() && !u.university.toLowerCase().includes(search.trim().toLowerCase())) return false;
    if (countryFilter !== "all" && u.country !== countryFilter) return false;
    return true;
  });

  const groups = {};
  filtered.forEach(u => {
    const map = uniMap[u.university];
    const key = map?.currentAggregatorId || "unassigned";
    const name = map?.currentAggregatorName || "⚠️ বরাদ্দ হয়নি";
    if (!groups[key]) groups[key] = { name, universities: [] };
    groups[key].universities.push(u);
  });
  let groupEntries = Object.entries(groups).sort((a,b)=> a[0]==="unassigned"?-1 : b[0]==="unassigned"?1 : a[1].name.localeCompare(b[1].name));
  if (aggFilter !== "all") groupEntries = groupEntries.filter(([key])=>key===aggFilter);

  const countryOptions = Array.from(new Set(universities.map(u=>u.country))).sort();

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:"#8B5CF6", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ ...card({ padding:14, marginBottom:14, display:"flex", gap:8, flexWrap:"wrap" }) }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 University নাম খুঁজুন..." style={inp({ flex:1, minWidth:160 })}/>
        <select value={countryFilter} onChange={e=>setCountryFilter(e.target.value)} style={inp({ width:130 })}>
          <option value="all">🌍 সব Country</option>
          {countryOptions.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <select value={aggFilter} onChange={e=>setAggFilter(e.target.value)} style={inp({ width:170 })}>
          <option value="all">🏛️ সব Aggregator</option>
          <option value="unassigned">⚠️ বরাদ্দ হয়নি</option>
          {aggregators.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </div>

      <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>
        মোট {filtered.length}টি University · {groupEntries.length}টি Aggregator group
      </div>

      {groupEntries.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো ফলাফল পাওয়া যায়নি।</div>}

      {groupEntries.map(([key, group])=>{
        const isExpanded = aggFilter!=="all" || !!expanded[key];
        const shown = groupPage[key] || PAGE_SIZE;
        const visibleUnis = group.universities.slice(0, shown);
        const isUnassigned = key === "unassigned";
        return (
          <div key={key} style={{ ...card({ padding:0, marginBottom:10, overflow:"hidden", border:isUnassigned?`1px solid ${C.yellow}55`:`1px solid ${C.border}` }) }}>
            <button onClick={()=>setExpanded(p=>({ ...p, [key]: !p[key] }))} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 16px", background:"transparent", border:"none", cursor:"pointer", fontFamily:"inherit" }}>
              <span style={{ fontWeight:800, fontSize:14, color:isUnassigned?C.yellow:"#8B5CF6" }}>{group.name} <span style={{ color:C.muted, fontWeight:400, fontSize:12 }}>({group.universities.length})</span></span>
              <span style={{ color:C.muted, fontSize:14 }}>{isExpanded?"▲":"▼"}</span>
            </button>
            {isExpanded && (
              <div style={{ padding:"0 12px 12px" }}>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {visibleUnis.map(u=>{
                    const mapDoc = uniMap[u.university];
                    return (
                      <div key={u.university} style={{ background:C.card2, borderRadius:8, padding:"10px 12px" }}>
                        <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                          <div style={{ flex:1, minWidth:140 }}>
                            <div style={{ fontSize:13, fontWeight:600 }}>{u.university}</div>
                            <div style={{ fontSize:10, color:C.muted }}>🌍 {u.country}</div>
                          </div>
                          <select value={mapDoc?.currentAggregatorId||""} onChange={e=>switchAggregator(u.university, u.country, e.target.value)} style={inp({ width:160 })}>
                            <option value="">— কেউ না —</option>
                            {aggregators.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
                          </select>
                          <button onClick={()=>openHistory(u.university, u.country)} style={btn("#8B5CF6",false,true)}>📜 History</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {group.universities.length > shown && (
                  <button onClick={()=>setGroupPage(p=>({ ...p, [key]: shown+PAGE_SIZE }))} style={{ ...btn(C.accent2,false,true), width:"100%", marginTop:10 }}>
                    আরও দেখুন ({group.universities.length - shown} বাকি)
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {historyModal && (
        <div onClick={()=>setHistoryModal(null)} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:420, maxHeight:"75vh", overflowY:"auto", border:"1px solid #8B5CF6" }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
              <div style={{ fontWeight:800, fontSize:15 }}>📜 History</div>
              <button onClick={()=>setHistoryModal(null)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer", fontSize:13 }}>✕</button>
            </div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:14 }}>{historyModal.university} · {historyModal.country}</div>
            {historyLoading ? (
              <div style={{ textAlign:"center", color:C.muted, padding:20 }}>লোড হচ্ছে...</div>
            ) : historyEntries.length===0 ? (
              <div style={{ textAlign:"center", color:C.muted, padding:20 }}>এখনো কোনো পরিবর্তনের ইতিহাস নেই।</div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {historyEntries.map((h,i)=>(
                  <div key={h.id||i} style={{ background:C.card2, borderRadius:8, padding:"10px 12px", borderLeft:`3px solid #8B5CF6` }}>
                    <div style={{ fontSize:12 }}>
                      <span style={{ color:C.muted }}>{h.previousAggregatorName||"— কেউ না —"}</span>
                      <span style={{ margin:"0 6px", color:C.muted }}>→</span>
                      <span style={{ fontWeight:700, color:"#8B5CF6" }}>{h.newAggregatorName||"— কেউ না —"}</span>
                    </div>
                    <div style={{ fontSize:10, color:C.muted, marginTop:4 }}>{h.changedBy} · {fmtDateTime(h.createdAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function DocumentConfigTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { isAdmin } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const [newDocLabel, setNewDocLabel] = useState("");
  const [newDocUniversal, setNewDocUniversal] = useState(true);

  const addUniversalDoc = async () => {
    if (!newDocLabel.trim()) return;
    const key = newDocLabel.trim().toLowerCase().replace(/\s+/g,"_");
    const list = settings?.universalDocDefs || [];
    if (list.some(d=>d.key===key)) { showToast("⚠️ আগে থেকেই আছে"); return; }
    const updatedList = [...list, { key, label:newDocLabel.trim(), universal:newDocUniversal }];
    const updatedSettings = { ...settings, universalDocDefs: updatedList };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    setNewDocLabel(""); setNewDocUniversal(true);
    showToast(`✅ "${newDocLabel.trim()}" যোগ হয়েছে`);
  };

  const toggleUniversal = async (key) => {
    const updatedList = (settings?.universalDocDefs||[]).map(d => d.key===key ? { ...d, universal:!d.universal } : d);
    const updatedSettings = { ...settings, universalDocDefs: updatedList };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
  };

  const removeUniversalDoc = async (key) => {
    const updatedList = (settings?.universalDocDefs||[]).filter(d=>d.key!==key);
    const updatedSettings = { ...settings, universalDocDefs: updatedList };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast("🗑️ বাদ দেওয়া হয়েছে");
  };

  const countries = settings?.countries || ["UK","USA","Canada","Australia","Germany","Korea","Other"];
  const [selectedCountry, setSelectedCountry] = useState(countries[0]||"UK");
  const [newChecklistItem, setNewChecklistItem] = useState("");

  const addChecklistItem = async () => {
    if (!newChecklistItem.trim()) return;
    const current = settings?.visaChecklists?.[selectedCountry] || [];
    if (current.includes(newChecklistItem.trim())) { showToast("⚠️ আগে থেকেই আছে"); return; }
    const updatedChecklist = { ...(settings?.visaChecklists||{}), [selectedCountry]: [...current, newChecklistItem.trim()] };
    const updatedSettings = { ...settings, visaChecklists: updatedChecklist };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    setNewChecklistItem("");
    showToast(`✅ "${newChecklistItem.trim()}" যোগ হয়েছে`);
  };

  const removeChecklistItem = async (item) => {
    const current = settings?.visaChecklists?.[selectedCountry] || [];
    const updatedChecklist = { ...(settings?.visaChecklists||{}), [selectedCountry]: current.filter(i=>i!==item) };
    const updatedSettings = { ...settings, visaChecklists: updatedChecklist };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
  };

  if (!isAdmin) {
    return (
      <div>
        <div style={{ ...card({ padding:16, marginBottom:14 }) }}>
          <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>📁 Universal Documents (Read-only)</div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {(settings?.universalDocDefs||[]).map(d=>(
              <span key={d.key} style={{ fontSize:11, background:d.universal?`${C.green}18`:`${C.muted}18`, color:d.universal?C.green:C.muted, borderRadius:20, padding:"4px 10px" }}>{d.label} {d.universal?"🌐":""}</span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.green, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ ...card({ padding:16, marginBottom:14 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:4 }}>🌐 Universal Document Definitions</div>
        <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>যেসব document সব application এ সবসময় লাগে (Passport, Photo...) — Universal মার্ক করলে সব Application এ auto-populate হবে (Phase 5 এ পূর্ণ কার্যকর হবে)।</div>
        <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:12 }}>
          {(settings?.universalDocDefs||[]).map(d=>(
            <div key={d.key} style={{ display:"flex", alignItems:"center", gap:10, background:C.card2, borderRadius:8, padding:"8px 12px" }}>
              <span style={{ flex:1, fontSize:13 }}>{d.label}</span>
              <label style={{ display:"flex", gap:5, alignItems:"center", fontSize:11, color:C.muted, cursor:"pointer" }}>
                <input type="checkbox" checked={d.universal} onChange={()=>toggleUniversal(d.key)}/> Universal
              </label>
              <button onClick={()=>removeUniversalDoc(d.key)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:20, height:20, fontSize:11, cursor:"pointer" }}>✕</button>
            </div>
          ))}
          {(settings?.universalDocDefs||[]).length===0 && <div style={{ fontSize:11, color:C.muted }}>কোনো document definition নেই।</div>}
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          <input value={newDocLabel} onChange={e=>setNewDocLabel(e.target.value)} placeholder="নতুন document নাম..." style={inp({ flex:1, minWidth:140 })}/>
          <label style={{ display:"flex", gap:5, alignItems:"center", fontSize:11, cursor:"pointer" }}>
            <input type="checkbox" checked={newDocUniversal} onChange={e=>setNewDocUniversal(e.target.checked)}/> Universal
          </label>
          <button onClick={addUniversalDoc} style={btn(C.green,true,true)}>+ যোগ</button>
        </div>
      </div>

      <div style={{ ...card({ padding:16 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:4 }}>🌍 Country-wise Visa Checklist</div>
        <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>প্রতিটা country এর জন্য আলাদা visa document checklist — Phase 8 এ Visa Management এ config-driven ব্যবহার হবে।</div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:12 }}>
          {countries.map(c=>(
            <button key={c} onClick={()=>setSelectedCountry(c)} style={{ padding:"5px 12px", borderRadius:20, border:`1px solid ${selectedCountry===c?C.green:C.border}`, background:selectedCountry===c?C.green:"transparent", color:selectedCountry===c?"#fff":C.text, fontSize:11, cursor:"pointer", fontFamily:"inherit", fontWeight:selectedCountry===c?700:400 }}>{c}</button>
          ))}
        </div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:10 }}>
          {(settings?.visaChecklists?.[selectedCountry]||[]).map(item=>(
            <span key={item} style={{ display:"flex", alignItems:"center", gap:6, background:`${C.accent2}18`, color:C.accent2, borderRadius:20, padding:"4px 6px 4px 12px", fontSize:11, fontWeight:600 }}>
              {item}
              <button onClick={()=>removeChecklistItem(item)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:16, height:16, fontSize:9, cursor:"pointer", lineHeight:1 }}>✕</button>
            </span>
          ))}
          {(settings?.visaChecklists?.[selectedCountry]||[]).length===0 && <span style={{ fontSize:11, color:C.muted }}>এই country এর জন্য কোনো checklist নেই।</span>}
        </div>
        <div style={{ display:"flex", gap:6 }}>
          <input value={newChecklistItem} onChange={e=>setNewChecklistItem(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addChecklistItem()} placeholder={`${selectedCountry} এর জন্য নতুন document...`} style={inp({ flex:1 })}/>
          <button onClick={addChecklistItem} style={btn(C.green,true,true)}>+ যোগ</button>
        </div>
      </div>
    </div>
  );
}

function Phase2Harness({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile } = useAuth();
  const [team, setTeam] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  useEffect(() => { (async () => {
    const pf = await getAll(COLLECTIONS.profiles);
    setTeam(pf.filter(p=>p.role!=="student"));
  })(); }, []);

  const [demoStatus, setDemoStatus] = useState("pending");
  const [demoReason, setDemoReason] = useState("");

  const [versionHistory, setVersionHistory] = useState([]);
  const [versionCount, setVersionCount] = useState(0);
  const testSaveVersion = async () => {
    const v = await saveVersion("harnessTest", "demo-doc-1", { note: `Test data #${versionCount+1}` }, profile?.name, "Harness test save");
    setVersionCount(v);
    showToast(`✅ Version ${v} সংরক্ষিত হয়েছে`);
  };
  const testLoadHistory = async () => {
    const h = await getVersionHistory("demo-doc-1");
    setVersionHistory(h);
  };

  const [unread, setUnread] = useState([]);
  const testSendNotification = async () => {
    await dispatchNotification("harness_test", [profile?.id], { title:"Test Notification", message:"এটা Phase 2 Harness থেকে পাঠানো একটা test notification।" });
    showToast("✅ Notification পাঠানো হয়েছে (নিজেকে)");
  };
  const testLoadUnread = async () => {
    const u = await getUnreadNotifications(profile?.id);
    setUnread(u);
  };

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.purple, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}
      <div style={{ fontSize:11, color:C.muted, marginBottom:16 }}>⚠️ এটা developer-testing tab — Blueprint Phase 2 এর ৪টা shared service এখানে verify করা হচ্ছে। Production feature না।</div>

      <div style={{ marginBottom:20 }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:8, color:C.accent2 }}>1️⃣ CommunicationService</div>
        <CommunicationService themeKey={themeKey} threadPath="phase2_harness_demo" currentUser={profile} teamList={team}/>
      </div>

      <div style={{ marginBottom:20 }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:8, color:C.green }}>2️⃣ StatusCard</div>
        <div style={{ display:"flex", gap:6, marginBottom:8 }}>
          <button onClick={()=>setDemoStatus("pending")} style={btn(C.yellow, demoStatus==="pending", true)}>Pending</button>
          <button onClick={()=>setDemoStatus("approved")} style={btn(C.green, demoStatus==="approved", true)}>Approved</button>
          <button onClick={()=>{ setDemoStatus("rejected"); setDemoReason("Photo অস্পষ্ট, আবার তুলুন"); }} style={btn(C.red, demoStatus==="rejected", true)}>Rejected</button>
        </div>
        <StatusCard themeKey={themeKey} title="Test Document (Passport)" status={demoStatus} reason={demoReason}
          suggestionMessages={["Photo আরও স্পষ্ট করে তুলে আবার upload করুন","পুরো document এর ৪ কোণা দেখা যাচ্ছে এমনভাবে scan করুন"]}
          onApprove={()=>{ setDemoStatus("approved"); showToast("✅ Approved করা হয়েছে"); }}
          onReject={(reason)=>{ setDemoStatus("rejected"); setDemoReason(reason); showToast("❌ Rejected করা হয়েছে"); }}
          onSendSuggestion={(msg)=>showToast(`📩 পাঠানো হলো: "${msg.slice(0,30)}..."`)}
          canManage={true}/>
      </div>

      <div style={{ ...card({ padding:16, marginBottom:20 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:C.orange }}>3️⃣ versionControl</div>
        <div style={{ display:"flex", gap:8, marginBottom:10 }}>
          <button onClick={testSaveVersion} style={btn(C.orange,true,true)}>+ Test Version Save করুন</button>
          <button onClick={testLoadHistory} style={btn(C.accent2,false,true)}>📜 History দেখুন</button>
        </div>
        {versionHistory.length>0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            {versionHistory.map((v,i)=>(
              <div key={i} style={{ fontSize:11, color:C.muted, background:C.card2, borderRadius:6, padding:"6px 10px" }}>v{v.versionNumber} — {v.data?.note} · {v.changedBy} · {fmtDateTime(v.createdAt)}</div>
            ))}
          </div>
        )}
      </div>

      <div style={{ ...card({ padding:16 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:"#8B5CF6" }}>4️⃣ dispatchNotification</div>
        <div style={{ display:"flex", gap:8, marginBottom:10 }}>
          <button onClick={testSendNotification} style={btn("#8B5CF6",true,true)}>+ নিজেকে Test Notification পাঠান</button>
          <button onClick={testLoadUnread} style={btn(C.accent2,false,true)}>📬 Unread দেখুন ({unread.length})</button>
        </div>
        {unread.length>0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            {unread.map((n,i)=>(
              <div key={n.id||i} style={{ fontSize:11, background:C.card2, borderRadius:6, padding:"6px 10px" }}><b>{n.payload?.title}</b> — {n.payload?.message}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AgreementTemplatesTab({ themeKey, settings }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const categories = settings?.agreementCategories || ["Student","Agent","Partner","University","Vendor","Employee"];
  const types = settings?.agreementTypes || ["Service Agreement","Commission Agreement","MOU"];
  const BLANK = { name:"", category:categories[0]||"Student", type:types[0]||"Service Agreement", bodyText:"" };
  const [form, setForm] = useState(BLANK);

  const reload = async () => {
    const list = await getAll(COLLECTIONS.agreementTemplates);
    setTemplates(list.filter(t=>!t.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const placeholders = extractPlaceholders(form.bodyText);

  const saveTemplate = async () => {
    if (!form.name.trim() || !form.bodyText.trim()) { showToast("নাম ও content দিন"); return; }
    if (editId) {
      await update(COLLECTIONS.agreementTemplates, editId, form);
      showToast("✅ Template আপডেট হয়েছে");
    } else {
      await add(COLLECTIONS.agreementTemplates, { ...form, createdBy: profile?.name });
      showToast("✅ Template তৈরি হয়েছে");
    }
    setShowForm(false); setEditId(null); setForm(BLANK);
    await reload();
  };

  const startEdit = (t) => { setForm(t); setEditId(t.id); setShowForm(true); };

  const archiveTemplate = async (id) => {
    await update(COLLECTIONS.agreementTemplates, id, { archived: true });
    showToast("🗑️ Archive করা হয়েছে");
    await reload();
  };

  const previewPDF = async (template) => {
    const dummyData = {};
    extractPlaceholders(template.bodyText).forEach(p => { dummyData[p] = `[${p}]`; });
    const filled = fillTemplate(template.bodyText, dummyData);
    await downloadAgreementPDF(template.name, filled, `${template.name.replace(/\s+/g,"_")}_preview.pdf`);
    showToast("📥 Preview PDF ডাউনলোড হচ্ছে");
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  if (!isAdmin) return (
    <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>⛔ Template edit শুধু Admin করতে পারবেন। মোট {templates.length}টি template আছে।</div>
  );

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:"#E91E63", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>
        {`{{placeholder}}`} সিনট্যাক্স ব্যবহার করুন (যেমন {`{{student_name}}`}, {`{{university}}`}, {`{{fee_amount}}`}) — Agreement তৈরির সময় স্বয়ংক্রিয়ভাবে আসল data দিয়ে পূরণ হবে।
      </div>

      <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:12 }}>
        <button onClick={()=>{ setShowForm(!showForm); setEditId(null); setForm(BLANK); }} style={btn("#E91E63", showForm)}>+ নতুন Template</button>
      </div>

      {showForm && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:"1px solid #E91E63" }) }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:10 }}>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Template নাম *</div><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} style={inp()}/></div>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Category</div><select value={form.category} onChange={e=>setForm(p=>({...p,category:e.target.value}))} style={inp()}>{categories.map(c=><option key={c}>{c}</option>)}</select></div>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Type</div><select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))} style={inp()}>{types.map(t=><option key={t}>{t}</option>)}</select></div>
          </div>
          <div style={{ marginBottom:8 }}>
            <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Agreement Content *</div>
            <textarea value={form.bodyText} onChange={e=>setForm(p=>({...p,bodyText:e.target.value}))} rows={8} placeholder={`This agreement is made between {{company_name}} and {{student_name}} for the course {{course_name}} at {{university}}...`} style={inp({ resize:"vertical", fontFamily:"monospace", fontSize:12 })}/>
          </div>
          {placeholders.length>0 && (
            <div style={{ marginBottom:12 }}>
              <div style={{ fontSize:10, color:C.muted, marginBottom:4 }}>এই template এ ব্যবহৃত Placeholder:</div>
              <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                {placeholders.map(p=>(<span key={p} style={{ fontSize:10, background:`${C.accent2}18`, color:C.accent2, borderRadius:5, padding:"3px 8px", fontFamily:"monospace" }}>{`{{${p}}}`}</span>))}
              </div>
            </div>
          )}
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={saveTemplate} style={btn("#E91E63",true)}>✅ Save</button>
            <button onClick={()=>{ setShowForm(false); setEditId(null); }} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {templates.map(t=>(
          <div key={t.id} style={{ ...card({ padding:14 }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
              <div>
                <div style={{ fontWeight:800, fontSize:14 }}>{t.name}</div>
                <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{t.category} · {t.type} · {extractPlaceholders(t.bodyText).length}টি placeholder</div>
              </div>
              <div style={{ display:"flex", gap:6 }}>
                <button onClick={()=>previewPDF(t)} style={btn(C.accent2,false,true)}>📥 Preview PDF</button>
                <button onClick={()=>startEdit(t)} style={btn(C.yellow,false,true)}>✏️</button>
                <button onClick={()=>archiveTemplate(t.id)} style={btn(C.red,false,true)}>🗑️</button>
              </div>
            </div>
          </div>
        ))}
        {templates.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো Agreement Template তৈরি করা হয়নি।</div>}
      </div>
    </div>
  );
}

function AgreementAccessTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const btn = mkBtn(C); const card = mkCard(C);
  const { isAdmin } = useAuth();
  const [selectedRole, setSelectedRole] = useState("admin");
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const DEFAULT_ACCESS = {
    admin:          { viewOwnOnly:false, canDownload:true, canEdit:true,  canDelete:true  },
    branch_manager: { viewOwnOnly:false, canDownload:true, canEdit:true,  canDelete:true  },
    team_member:    { viewOwnOnly:false, canDownload:true, canEdit:false, canDelete:false },
    intern:         { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
    partner:        { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
    aggregator:     { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
    student:        { viewOwnOnly:true,  canDownload:true, canEdit:false, canDelete:false },
  };
  const ac = settings?.agreementConfig?.accessControl?.[selectedRole] || DEFAULT_ACCESS[selectedRole] || { viewOwnOnly:true, canDownload:true, canEdit:false, canDelete:false };

  const toggle = async (key) => {
    if (!isAdmin) return;
    const updatedRole = { ...ac, [key]: !ac[key] };
    const updatedSettings = {
      ...settings,
      agreementConfig: {
        ...settings.agreementConfig,
        accessControl: { ...settings.agreementConfig.accessControl, [selectedRole]: updatedRole },
      },
    };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast("✅ আপডেট হয়েছে");
  };

  const ACCESS_LABELS = {
    viewOwnOnly: "শুধু নিজের সাথে assigned agreement দেখবে (বন্ধ করলে সব দেখবে)",
    canDownload: "Download করতে পারবে",
    canEdit: "Edit/নতুন Version করতে পারবে",
    canDelete: "Archive/Delete করতে পারবে",
  };

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:"#E91E63", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}
      <div style={{ fontSize:11, color:C.muted, marginBottom:14 }}>প্রতিটা role এর জন্য Agreement দেখা/Download/Edit/Delete এর অনুমতি এখান থেকে নিয়ন্ত্রণ করুন (Admin-only)।</div>
      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
        {Object.entries(ROLES).map(([key,r])=>(
          <button key={key} onClick={()=>setSelectedRole(key)} style={{ padding:"6px 12px", borderRadius:20, border:`1px solid ${selectedRole===key?r.color:C.border}`, background:selectedRole===key?r.color:"transparent", color:selectedRole===key?"#fff":C.text, fontSize:12, cursor:"pointer", fontFamily:"inherit", fontWeight:selectedRole===key?700:400 }}>{r.label}</button>
        ))}
      </div>
      <div style={{ ...card({ padding:16 }) }}>
        <div style={{ fontWeight:700, fontSize:14, marginBottom:12, color:ROLES[selectedRole]?.color }}>{ROLES[selectedRole]?.label} — Agreement Access</div>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {Object.entries(ACCESS_LABELS).map(([key,label])=>(
            <label key={key} style={{ display:"flex", gap:8, alignItems:"center", cursor: isAdmin?"pointer":"default", fontSize:12, background:C.card2, borderRadius:8, padding:"9px 12px", opacity:isAdmin?1:0.7 }}>
              <input type="checkbox" checked={!!ac[key]} onChange={()=>toggle(key)} disabled={!isAdmin}/>
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function FinanceConfigTab({ themeKey, settings, setSettings }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { isAdmin } = useAuth();
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };
  const [section, setSection] = useState("feeTypes");

  const feeTypes = settings?.feeTypes || [];
  const [newFeeLabel, setNewFeeLabel] = useState("");
  const [newFeeWorkflow, setNewFeeWorkflow] = useState("application");
  const [dragIndex, setDragIndex] = useState(null);

  const saveFeeTypes = async (updated) => {
    const updatedSettings = { ...settings, feeTypes: updated };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
  };

  const addFeeType = async () => {
    if (!newFeeLabel.trim()) return;
    const key = newFeeLabel.trim().toLowerCase().replace(/\s+/g,"_");
    if (feeTypes.some(f=>f.key===key)) { showToast("⚠️ আগে থেকেই আছে"); return; }
    await saveFeeTypes([...feeTypes, { key, label:newFeeLabel.trim(), workflow:newFeeWorkflow }]);
    setNewFeeLabel("");
    showToast(`✅ "${newFeeLabel.trim()}" যোগ হয়েছে`);
  };

  const removeFeeType = async (key) => {
    await saveFeeTypes(feeTypes.filter(f=>f.key!==key));
    showToast("🗑️ বাদ দেওয়া হয়েছে");
  };

  const onDragStart = (idx) => setDragIndex(idx);
  const onDragOver = (e) => e.preventDefault();
  const onDrop = async (idx) => {
    if (dragIndex===null || dragIndex===idx) return;
    const reordered = [...feeTypes];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(idx, 0, moved);
    setDragIndex(null);
    await saveFeeTypes(reordered);
    showToast("✅ ক্রম পরিবর্তন হয়েছে");
  };

  const currencies = settings?.financeCurrencies || [];
  const [newCurrency, setNewCurrency] = useState("");
  const addCurrency = async () => {
    const c = newCurrency.trim().toUpperCase();
    if (!c || currencies.includes(c)) return;
    const updatedSettings = { ...settings, financeCurrencies: [...currencies, c] };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    setNewCurrency("");
    showToast(`✅ ${c} যোগ হয়েছে`);
  };
  const removeCurrency = async (c) => {
    const updatedSettings = { ...settings, financeCurrencies: currencies.filter(x=>x!==c) };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
  };

  const [selectedRole, setSelectedRole] = useState("admin");
  const ac = settings?.financeConfig?.accessControl?.[selectedRole] || { canCreateItem:false, canRecordPayment:false, canVerify:false, canRefund:false, canManageConfig:false };
  const ACCESS_LABELS = {
    canCreateItem: "নতুন Fee/Financial Item তৈরি করতে পারবে",
    canRecordPayment: "Payment রেকর্ড করতে পারবে",
    canVerify: "Payment Verify/Reject করতে পারবে",
    canRefund: "Refund/Adjustment দিতে পারবে",
    canManageConfig: "Finance Config (এই পেজ) পরিবর্তন করতে পারবে",
  };
  const toggleAccess = async (key) => {
    const updatedRole = { ...ac, [key]: !ac[key] };
    const updatedSettings = {
      ...settings,
      financeConfig: { ...settings.financeConfig, accessControl: { ...settings.financeConfig?.accessControl, [selectedRole]: updatedRole } },
    };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast("✅ আপডেট হয়েছে");
  };

  const gateway = settings?.financeConfig?.paymentGateway || { mode:"sandbox", provider:"SSLCommerz", apiKey:"", apiSecret:"" };
  const [gatewayForm, setGatewayForm] = useState(gateway);
  const saveGateway = async () => {
    const updatedSettings = { ...settings, financeConfig: { ...settings.financeConfig, paymentGateway: gatewayForm } };
    setSettings(updatedSettings);
    await saveSettings(updatedSettings);
    showToast("✅ Gateway config সংরক্ষিত হয়েছে");
  };

  if (!isAdmin) return <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>⛔ Finance Config শুধু Admin দেখতে/পরিবর্তন করতে পারবেন।</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.green, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:16 }}>
        <button onClick={()=>setSection("feeTypes")} style={btn(C.green, section==="feeTypes", true)}>📋 Fee Types</button>
        <button onClick={()=>setSection("access")} style={btn(C.green, section==="access", true)}>🔐 দায়িত্ব বণ্টন</button>
        <button onClick={()=>setSection("gateway")} style={btn(C.green, section==="gateway", true)}>💳 Payment Gateway</button>
      </div>

      {section==="feeTypes" && (
        <div>
          <div style={{ ...card({ padding:16, marginBottom:14 }) }}>
            <div style={{ fontWeight:700, fontSize:13, marginBottom:4 }}>📋 Fee Types (টেনে ক্রম বদলান)</div>
            <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>নতুন Service Type (Add-on) এখানে যোগ করলেই সব জায়গায় (Finance tab, Dashboard) অটো available হবে — কোনো code পরিবর্তন লাগবে না।</div>
            <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:12 }}>
              {feeTypes.map((f,idx)=>(
                <div key={f.key} draggable onDragStart={()=>onDragStart(idx)} onDragOver={onDragOver} onDrop={()=>onDrop(idx)}
                  style={{ display:"flex", alignItems:"center", gap:10, background:C.card2, borderRadius:8, padding:"8px 12px", cursor:"grab", border: dragIndex===idx?`1px dashed ${C.green}`:"1px solid transparent" }}>
                  <span style={{ color:C.muted }}>⠿</span>
                  <span style={{ flex:1, fontSize:13 }}>{f.label}</span>
                  <span style={{ fontSize:10, background:`${C.accent2}18`, color:C.accent2, borderRadius:12, padding:"2px 8px" }}>{f.workflow}</span>
                  <button onClick={()=>removeFeeType(f.key)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:20, height:20, fontSize:11, cursor:"pointer" }}>✕</button>
                </div>
              ))}
              {feeTypes.length===0 && <div style={{ fontSize:11, color:C.muted }}>কোনো Fee Type নেই।</div>}
            </div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              <input value={newFeeLabel} onChange={e=>setNewFeeLabel(e.target.value)} placeholder="নতুন Fee Type নাম..." style={inp({ flex:1, minWidth:140 })}/>
              <select value={newFeeWorkflow} onChange={e=>setNewFeeWorkflow(e.target.value)} style={inp({ width:130 })}>
                <option value="application">Application</option>
                <option value="visa">Visa</option>
                <option value="other">Other</option>
              </select>
              <button onClick={addFeeType} style={btn(C.green,true,true)}>+ যোগ</button>
            </div>
          </div>

          <div style={{ ...card({ padding:16 }) }}>
            <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>💱 Currencies</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:10 }}>
              {currencies.map(c=>(
                <span key={c} style={{ display:"flex", alignItems:"center", gap:6, background:`${C.green}18`, color:C.green, borderRadius:20, padding:"4px 6px 4px 12px", fontSize:11, fontWeight:600 }}>
                  {c}<button onClick={()=>removeCurrency(c)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:16, height:16, fontSize:9, cursor:"pointer" }}>✕</button>
                </span>
              ))}
            </div>
            <div style={{ display:"flex", gap:6 }}>
              <input value={newCurrency} onChange={e=>setNewCurrency(e.target.value)} placeholder="যেমন: JPY" style={inp({ width:120 })}/>
              <button onClick={addCurrency} style={btn(C.green,true,true)}>+ যোগ</button>
            </div>
          </div>
        </div>
      )}

      {section==="access" && (
        <div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:14 }}>যেকোনো role কে Finance এর নির্দিষ্ট দায়িত্ব দিন — dynamic, hard-coded না।</div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
            {Object.entries(ROLES).map(([key,r])=>(
              <button key={key} onClick={()=>setSelectedRole(key)} style={{ padding:"6px 12px", borderRadius:20, border:`1px solid ${selectedRole===key?r.color:C.border}`, background:selectedRole===key?r.color:"transparent", color:selectedRole===key?"#fff":C.text, fontSize:12, cursor:"pointer", fontFamily:"inherit", fontWeight:selectedRole===key?700:400 }}>{r.label}</button>
            ))}
          </div>
          <div style={{ ...card({ padding:16 }) }}>
            <div style={{ fontWeight:700, fontSize:14, marginBottom:12, color:ROLES[selectedRole]?.color }}>{ROLES[selectedRole]?.label} — Finance দায়িত্ব</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {Object.entries(ACCESS_LABELS).map(([key,label])=>(
                <label key={key} style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer", fontSize:12, background:C.card2, borderRadius:8, padding:"9px 12px" }}>
                  <input type="checkbox" checked={!!ac[key]} onChange={()=>toggleAccess(key)}/>
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {section==="gateway" && (
        <div style={{ ...card({ padding:16 }) }}>
          <div style={{ fontWeight:700, fontSize:13, marginBottom:4 }}>💳 Online Payment Gateway</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:14 }}>এখন "Sandbox" mode এ demo checkout কাজ করে। ভবিষ্যতে সত্যিকারের API Key যোগ করে "Live" করলেই পুরো sistem automatically real gateway ব্যবহার করবে — কোনো code পরিবর্তন লাগবে না।</div>
          <div style={{ display:"flex", gap:8, marginBottom:12 }}>
            <button onClick={()=>setGatewayForm(p=>({...p,mode:"sandbox"}))} style={btn(C.yellow, gatewayForm.mode==="sandbox", true)}>🧪 Sandbox</button>
            <button onClick={()=>setGatewayForm(p=>({...p,mode:"live"}))} style={btn(C.green, gatewayForm.mode==="live", true)}>🟢 Live</button>
          </div>
          {gatewayForm.mode==="live" && <div style={{ fontSize:11, color:C.orange, background:`${C.orange}12`, padding:"8px 10px", borderRadius:6, marginBottom:12 }}>🔵 Live mode এর জন্য Cloud Function (Blaze) প্রয়োজন — এখনো সংযুক্ত হয়নি।</div>}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Provider</div><input value={gatewayForm.provider} onChange={e=>setGatewayForm(p=>({...p,provider:e.target.value}))} style={inp()}/></div>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>API Key</div><input type="password" value={gatewayForm.apiKey} onChange={e=>setGatewayForm(p=>({...p,apiKey:e.target.value}))} style={inp()}/></div>
          </div>
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>API Secret</div>
            <input type="password" value={gatewayForm.apiSecret} onChange={e=>setGatewayForm(p=>({...p,apiSecret:e.target.value}))} style={inp()}/>
          </div>
          <button onClick={saveGateway} style={btn(C.green,true)}>✅ Save</button>
        </div>
      )}
    </div>
  );
}
