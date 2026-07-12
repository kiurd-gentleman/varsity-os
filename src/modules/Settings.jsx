// VarsityOS · Central Settings Module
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
        <button style={T(tab==="agreementTpl","#E91E63")} onClick={()=>setTab("agreementTpl")}>📄 Agreement Templates</button>
      </div>
      {tab==="permissions" && canManageRoles && <PermissionsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="lists" && <ListsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="widgets" && <WidgetsTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="unimap" && <UniversityAggregatorTab themeKey={themeKey} settings={settings}/>}
      {tab==="docconfig" && <DocumentConfigTab themeKey={themeKey} settings={settings} setSettings={setSettings}/>}
      {tab==="harness" && <Phase2Harness themeKey={themeKey}/>}
      {tab==="agreementTpl" && <AgreementTemplatesTab themeKey={themeKey} settings={settings}/>}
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

  const previewPDF = (template) => {
    const dummyData = {};
    extractPlaceholders(template.bodyText).forEach(p => { dummyData[p] = `[${p}]`; });
    const filled = fillTemplate(template.bodyText, dummyData);
    downloadAgreementPDF(template.name, filled, `${template.name.replace(/\s+/g,"_")}_preview.pdf`);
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
