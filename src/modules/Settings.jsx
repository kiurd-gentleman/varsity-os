// VarsityOS · Central Settings Module
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { saveSettings, getAll, getWhere, update, add, logActivity } from "../lib/firestore-helpers";
import { ROLES, COLLECTIONS, nowISO, fmtDateTime } from "../lib/datamodel";
import { saveVersion, getVersionHistory } from "../lib/versionControl";
import { dispatchNotification, getUnreadNotifications } from "../lib/notifications";
import CommunicationService from "./CommunicationService";
import StatusCard from "./StatusCard";

const PERM_LABELS = {
  dashboard:"Dashboard দেখা", leads:"Leads", clients:"Client", tasks:"Task", team:"Team",
  branches:"Branches", scholarships:"Scholarship", marketing:"Marketing", coursefinder:"Course Finder",
  appointments:"Appointment", payments:"Payments", accounts:"Accounts", chat:"Chat", blog:"Blog",
  settings:"Settings (এই পেজ)", seeAllBranches:"সব Branch দেখা", manageSalary:"Salary ব্যবস্থাপনা",
  manageCommission:"Commission ব্যবস্থাপনা", approveDocuments:"Document Approve", manageRoles:"Role/Permission বদল",
  viewAgreements:"Agreement দেখা", seeReferralStatus:"Referral Student এর Status দেখা", manageAggregators:"Aggregator ব্যবস্থাপনা", viewCommissionSheet:"Commission Sheet দেখা",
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
        <button style={T(tab==="unimap","#8B5CF6")} onClick={()=>setTab("unimap")}>🏛️ University-Aggregator</button>
        <button style={T(tab==="docconfig",C.green)} onClick={()=>setTab("docconfig")}>📁 Document Config</button>
        <button style={T(tab==="harness",C.purple)} onClick={()=>setTab("harness")}>🧪 Phase 2 Harness</button>
      </div>
      {tab==="permissions" && canManageRoles && <PermissionsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="lists" && <ListsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="widgets" && <WidgetsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="unimap" && <UniversityAggregatorTab themeKey={themeKey} settings={settings}/>}
      {tab==="docconfig" && <DocumentConfigTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="harness" && <Phase2Harness themeKey={themeKey}/>}
    </div>
  );
}

// ... (PermissionsTab, ListsTab, WidgetsTab, UniversityAggregatorTab, DocumentConfigTab ফাংশনগুলো এখানে যথারীতি থাকবে)
// [আপনার আগের কোডের বাকি অংশ ঠিক আগের মতোই এখানে বসবে]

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
