// VarsityOS · Client Management
import { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, getWhere, add, update, archive, logActivity } from "../lib/firestore-helpers";
import {
  COLLECTIONS, APPLICATION_STAGES, VISA_STAGES,
  DEFAULT_APP_DOCS, DEFAULT_VISA_DOCS, COUNTRIES,
  nowISO, fmtDate, fmtDateTime,
} from "../lib/datamodel";
import DocumentWorkflow from "./DocumentWorkflow";
import FinanceTimeline from "./FinanceTimeline";
import DocumentEngine from "./DocumentEngine";
import CourseRanking from "./CourseRanking";

export default function Clients({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, isStudent, can } = useAuth();

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [team, setTeam] = useState([]);
  const [branches, setBranches] = useState([]);
  const [allTasks, setAllTasks] = useState([]);
  const [aggregators, setAggregators] = useState([]);
  const [open, setOpen] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const reload = async () => {
    const [cl, pf, br, tk, ag] = await Promise.all([
      getAll(COLLECTIONS.clients), getAll(COLLECTIONS.profiles), getAll(COLLECTIONS.branches), getAll(COLLECTIONS.tasks), getAll(COLLECTIONS.aggregators),
    ]);
    setClients(cl.filter(c=>!c.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setBranches(br.filter(b=>!b.archived));
    setAllTasks(tk.filter(t=>!t.archived));
    setAggregators(ag.filter(a=>!a.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const visible = useMemo(()=>{
    let c = clients;
    if (isTeamMember) c = c.filter(x=>x.counselorId===profile?.id || (x.assignedTeam||[]).some(t=>t.id===profile?.id));
    else if (isBranchManager) c = c.filter(x=>x.branchId===profile?.branch);
    else if (isStudent) c = c.filter(x=>x.email===profile?.email || x.fromLeadId===profile?.leadId);
    if (search.trim()) { const s=search.toLowerCase(); c=c.filter(x=>(x.name||"").toLowerCase().includes(s)||(x.phone||"").includes(s)||(x.email||"").toLowerCase().includes(s)); }
    return c.sort((a,b)=>new Date(b.updatedAt||b.createdAt)-new Date(a.updatedAt||a.createdAt));
  }, [clients, isTeamMember, isBranchManager, isStudent, profile, search]);

  const cName = (id)=>team.find(t=>t.id===id)?.name||"—";
  const bName = (id)=>branches.find(b=>b.id===id)?.name||"—";

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🎓 Clients load হচ্ছে...</div>;

  if (open) return (
    <ClientDetail themeKey={themeKey} client={open} setOpen={setOpen} team={team} branches={branches} allTasks={allTasks} aggregators={aggregators}
      profile={profile} canApprove={can("approveDocuments")} isStudent={isStudent} isAdmin={isAdmin}
      reload={reload} cName={cName} bName={bName} showToast={showToast}/>
  );

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ ...card({ padding:12, marginBottom:12, display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }) }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 নাম/ফোন..." style={inp({ width:180 })}/>
        <div style={{ marginLeft:"auto", fontSize:12, color:C.muted }}>{visible.length}টি client</div>
      </div>

      {visible.length===0 && (
        <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>
          এখনো কোনো client নেই।<br/>
          <span style={{ fontSize:12 }}>Leads menu → একটা lead খুলে "🎓 Convert to Client" চাপলে এখানে আসবে।</span>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {visible.map(c=>{
          const appPct = Math.round(((c.applicationStage+1)/APPLICATION_STAGES.length)*100);
          const visaPct = Math.round(((c.visaStage+1)/VISA_STAGES.length)*100);
          return (
            <div key={c.id} style={{ ...card({ padding:14, cursor:"pointer" }) }} onClick={()=>setOpen(c)}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:800, fontSize:15 }}>{c.name}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{c.phone} · {c.country} · {c.course||"—"}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{bName(c.branchId)} · {cName(c.counselorId)}</div>
                </div>
                <div style={{ minWidth:140 }}>
                  <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>📄 Application {appPct}%</div>
                  <div style={{ height:4, background:C.border, borderRadius:2, marginBottom:6 }}><div style={{ height:"100%", width:`${appPct}%`, background:C.accent2, borderRadius:2 }}/></div>
                  <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>🛂 Visa {visaPct}%</div>
                  <div style={{ height:4, background:C.border, borderRadius:2 }}><div style={{ height:"100%", width:`${visaPct}%`, background:C.green, borderRadius:2 }}/></div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ClientDetail({ themeKey, client, setOpen, team, branches, allTasks, aggregators, profile, canApprove, isStudent, isAdmin, reload, cName, bName, showToast }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { settings: settingsForFinance } = useAuth();

  const [local, setLocal] = useState(() => ({
    ...client,
    appDocs: client.appDocs || DEFAULT_APP_DOCS.map(d=>({ ...d, status:"pending" })),
    visaDocs: client.visaDocs || DEFAULT_VISA_DOCS.map(d=>({ ...d, status:"pending" })),
    applicationStage: client.applicationStage ?? 0,
    visaStage: client.visaStage ?? 0,
    university: client.university || "",
    chat: client.chat || [], notes: client.notes || [], tasks: client.tasks || [],
    assignedTeam: client.assignedTeam || [],
  }));
  const [tab, setTab] = useState("application");
  const [chatText, setChatText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [addMemberId, setAddMemberId] = useState("");
  const [addDept, setAddDept] = useState("Marketing");
  const DEPARTMENTS = ["Marketing","Sales","Counselor","Admission","Visa","Documentation","Other"];

  const addTeamMember = async () => {
    if (!addMemberId) return;
    const m = team.find(t=>t.id===addMemberId);
    if (!m) return;
    const next = [...(local.assignedTeam||[]), { id:m.id, name:m.name, department:addDept, addedBy:profile?.name, addedAt:nowISO() }];
    setLocal(p=>({...p, assignedTeam:next}));
    await update(COLLECTIONS.clients, client.id, { assignedTeam: next });
    setAddMemberId("");
    showToast("✅ Team member যোগ হয়েছে");
  };
  const removeTeamMember = async (id) => {
    const next = (local.assignedTeam||[]).filter(t=>t.id!==id);
    setLocal(p=>({...p, assignedTeam:next}));
    await update(COLLECTIONS.clients, client.id, { assignedTeam: next });
  };
  const changeCounselor = async (val) => {
    setLocal(p=>({...p, counselorId: val||null }));
    await update(COLLECTIONS.clients, client.id, { counselorId: val||null });
    showToast("✅ Primary Counselor আপডেট হয়েছে");
  };
  const changeBranch = async (val) => {
    setLocal(p=>({...p, branchId: val||"" }));
    await update(COLLECTIONS.clients, client.id, { branchId: val||"", branchSuggestedByPartner: false });
    showToast("✅ Branch আপডেট হয়েছে (Admin কর্তৃক নিশ্চিত)");
  };

  const initialUniversityRef = useRef(client.university||"");

  const findOrCreateApplication = async (uniName, country) => {
    const apps = await getWhere(COLLECTIONS.applications, "clientId", client.id);
    let appDoc = apps.find(a => a.university === uniName);
    if (!appDoc) {
      const saved = await add(COLLECTIONS.applications, {
        clientId: client.id, clientName: client.name, university: uniName, country: country||local.country,
        applicationStage: local.applicationStage||0, assignedAggregatorId:null, assignedAggregatorName:null,
      });
      appDoc = { id: saved.id, clientId: client.id, university: uniName, country: country||local.country, assignedAggregatorId:null, assignedAggregatorName:null };
    }
    return appDoc;
  };

  const lockAggregatorForUniversity = async (uniName) => {
    if (!uniName) return;
    if (local.applicationId && uniName === initialUniversityRef.current) return;
    const appDoc = await findOrCreateApplication(uniName, local.country);
    const allMaps = await getAll(COLLECTIONS.universityAggregators);
    const mapDoc = allMaps.find(m => (m.university||"").trim().toLowerCase() === uniName.trim().toLowerCase());
    const newAggId = mapDoc?.currentAggregatorId || null;
    const newAggName = mapDoc?.currentAggregatorName || null;
    await update(COLLECTIONS.applications, appDoc.id, { assignedAggregatorId:newAggId, assignedAggregatorName:newAggName });
    const patch = { assignedAggregatorId:newAggId, assignedAggregatorName:newAggName, aggregatorAssignedAt: nowISO(), applicationId: appDoc.id };
    await update(COLLECTIONS.clients, client.id, patch);
    setLocal(p=>({ ...p, ...patch }));
    initialUniversityRef.current = uniName;
    if (newAggId) {
      await add(COLLECTIONS.universityAggregatorHistory, {
        applicationId: appDoc.id, university: uniName,
        previousAggregatorId: null, previousAggregatorName: null,
        newAggregatorId: newAggId, newAggregatorName: newAggName, changedBy: profile?.name,
      });
      showToast(`🏛️ Aggregator locked: ${newAggName}`);
    }
  };

  const overrideAggregator = async (newAggId) => {
    const newAgg = aggregators.find(a=>a.id===newAggId);
    if (!local.applicationId) { showToast("⚠️ প্রথমে University সেট করুন","err"); return; }
    const prevId = local.assignedAggregatorId, prevName = local.assignedAggregatorName;
    await update(COLLECTIONS.applications, local.applicationId, { assignedAggregatorId:newAggId||null, assignedAggregatorName:newAgg?.name||null });
    const patch = { assignedAggregatorId:newAggId||null, assignedAggregatorName:newAgg?.name||null, aggregatorAssignedAt: nowISO() };
    await update(COLLECTIONS.clients, client.id, patch);
    setLocal(p=>({ ...p, ...patch }));
    await add(COLLECTIONS.universityAggregatorHistory, {
      applicationId: local.applicationId, university: local.university,
      previousAggregatorId: prevId||null, previousAggregatorName: prevName||null,
      newAggregatorId: newAggId||null, newAggregatorName: newAgg?.name||null, changedBy: profile?.name,
    });
    showToast("🔓 Aggregator reassign (unlock) করা হয়েছে — শুধু এই student এর এই application এ");
  };

  const [appHistoryOpen, setAppHistoryOpen] = useState(false);
  const [appHistoryEntries, setAppHistoryEntries] = useState([]);
  const openAppHistory = async () => {
    if (!local.applicationId) return;
    setAppHistoryOpen(true);
    const entries = await getWhere(COLLECTIONS.universityAggregatorHistory, "applicationId", local.applicationId);
    setAppHistoryEntries(entries.sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt)));
  };

  useEffect(() => {
    if (local.university && !local.applicationId) {
      lockAggregatorForUniversity(local.university.trim());
    }
  }, []);

  const save = async (patch) => {
    const next = { ...local, ...patch };
    setLocal(next);
    await update(COLLECTIONS.clients, client.id, patch);
  };

  const setAppDocs = async (docs) => { setLocal(p=>({...p, appDocs:docs})); await update(COLLECTIONS.clients, client.id, { appDocs:docs }); };
  const setVisaDocs = async (docs) => { setLocal(p=>({...p, visaDocs:docs})); await update(COLLECTIONS.clients, client.id, { visaDocs:docs }); };

  const setStage = async (which, val) => {
    if (which==="app") await save({ applicationStage: val });
    else {
      const patch = { visaStage: val };
      if (val === VISA_STAGES.length-1 && local.visaStage !== VISA_STAGES.length-1) patch.visaApprovedAt = nowISO();
      await save(patch);
    }
    await logActivity(profile?.id, profile?.name, "client stage বদলেছেন", `${local.name} — ${which}`);
  };

  const sendChat = async () => {
    if (!chatText.trim()) return;
    const chat = [...(local.chat||[]), { text:chatText.trim(), by:profile?.name, byId:profile?.id, at:nowISO() }];
    setLocal(p=>({...p, chat})); setChatText("");
    await update(COLLECTIONS.clients, client.id, { chat });
  };
  const addNote = async () => {
    if (!noteText.trim()) return;
    const notes = [...(local.notes||[]), { text:noteText.trim(), by:profile?.name, byId:profile?.id, at:nowISO() }];
    setLocal(p=>({...p, notes})); setNoteText("");
    await update(COLLECTIONS.clients, client.id, { notes });
    showToast("📝 Note যোগ হয়েছে");
  };

  const appPct = Math.round(((local.applicationStage+1)/APPLICATION_STAGES.length)*100);
  const visaPct = Math.round(((local.visaStage+1)/VISA_STAGES.length)*100);

  const timeline = [
    ...(local.chat||[]).map(m=>({...m, kind:"chat"})),
    ...(!isStudent ? (local.notes||[]).map(m=>({...m, kind:"note"})) : []),
  ].sort((a,b)=>new Date(a.at)-new Date(b.at));

  const linkedTasks = (allTasks||[]).filter(t => t.linkedType==="Client" && t.linkedId===client.id)
    .sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12, flexWrap:"wrap" }}>
        <button onClick={()=>{ setOpen(null); reload(); }} style={btn(C.muted,false,true)}>← ফিরে যান</button>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:800, fontSize:16 }}>{local.name} <span style={{ fontSize:11, color:C.green }}>🎓 Client</span></div>
          <div style={{ fontSize:11, color:C.muted }}>{local.phone} · {local.country} · {local.course||"—"} · {bName(local.branchId)}</div>
        </div>
      </div>

      <div style={{ ...card({ padding:12, marginBottom:12 }) }}>
        <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>University (যেখানে apply)</div>
        <input value={local.university} onChange={e=>setLocal(p=>({...p,university:e.target.value}))} onBlur={e=>{ save({university:e.target.value}); lockAggregatorForUniversity(e.target.value.trim()); }} placeholder="University নাম..." style={inp()} disabled={isStudent}/>
      </div>

      {!isStudent && local.university && (
        <div style={{ ...card({ padding:12, marginBottom:12, border:"1px solid #8B5CF644" }) }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>🏛️ Aggregator (এই University এর জন্য — locked)</div>
          {local.assignedAggregatorId ? (() => {
            const agg = aggregators.find(a=>a.id===local.assignedAggregatorId);
            return (
              <div>
                <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:8 }}>
                  <span style={{ fontWeight:700, fontSize:14, color:"#8B5CF6" }}>{local.assignedAggregatorName}</span>
                  {agg?.portalUrl && <a href={agg.portalUrl} target="_blank" rel="noreferrer" style={{ ...btn("#8B5CF6",true,true), textDecoration:"none" }}>🚀 Portal এ যান</a>}
                </div>
                {agg?.contacts?.length>0 && (
                  <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                    {agg.contacts.map(c=>(
                      <div key={c.id} style={{ display:"flex", alignItems:"center", gap:8, background:C.card2, borderRadius:8, padding:"6px 10px", flexWrap:"wrap" }}>
                        <span style={{ fontSize:12, flex:1, minWidth:100 }}>{c.name} <span style={{ color:C.muted, fontSize:10 }}>{c.position}</span></span>
                        {c.phone && <a href={`tel:${c.phone}`} style={{ textDecoration:"none", fontSize:14 }}>📞</a>}
                        {c.phone && <a href={`https://wa.me/${c.phone.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" style={{ textDecoration:"none", fontSize:14 }}>💬</a>}
                        {c.email && <a href={`mailto:${c.email}`} style={{ textDecoration:"none", fontSize:14 }}>✉️</a>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })() : <div style={{ fontSize:12, color:C.muted }}>এই University এর জন্য কোনো Aggregator বরাদ্দ নেই।</div>}
          {isAdmin && (
            <div style={{ marginTop:10, display:"flex", gap:8, alignItems:"flex-end", flexWrap:"wrap" }}>
              <div>
                <div style={{ fontSize:10, color:C.muted, marginBottom:3 }}>🔓 Unlock/Reassign (Aggregator offer দিতে ব্যর্থ হলে — শুধু এই student):</div>
                <select value={local.assignedAggregatorId||""} onChange={e=>overrideAggregator(e.target.value)} style={inp({ width:180 })}>
                  <option value="">— কেউ না —</option>
                  {aggregators.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              {local.applicationId && <button onClick={openAppHistory} style={btn("#8B5CF6",false,true)}>📜 History</button>}
            </div>
          )}
        </div>
      )}

      {appHistoryOpen && (
        <div onClick={()=>setAppHistoryOpen(false)} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:400, maxHeight:"70vh", overflowY:"auto", border:"1px solid #8B5CF6" }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
              <div style={{ fontWeight:800, fontSize:15 }}>📜 Aggregator History</div>
              <button onClick={()=>setAppHistoryOpen(false)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer" }}>✕</button>
            </div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:14 }}>{local.name} · {local.university}</div>
            {appHistoryEntries.length===0 ? (
              <div style={{ textAlign:"center", color:C.muted, padding:20 }}>এখনো কোনো পরিবর্তন হয়নি।</div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {appHistoryEntries.map((h,i)=>(
                  <div key={h.id||i} style={{ background:C.card2, borderRadius:8, padding:"10px 12px", borderLeft:"3px solid #8B5CF6" }}>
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

      {isAdmin && (
        <div style={{ ...card({ padding:12, marginBottom:12 }) }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>👤 প্রাথমিক Counselor (Student এর কাছে দেখাবে)</div>
          <select value={local.counselorId||""} onChange={e=>changeCounselor(e.target.value)} style={inp()}>
            <option value="">— Unassigned —</option>
            {team.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      )}

      {isAdmin && (
        <div style={{ ...card({ padding:12, marginBottom:12, border: !local.branchId ? `1px solid ${C.yellow}` : undefined }) }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>
            🏢 Branch {local.branchSuggestedByPartner && <span style={{ color:C.orange }}>(Partner suggest করেছেন — confirm করুন)</span>} {!local.branchId && <span style={{ color:C.yellow }}>⚠️ নির্ধারণ বাকি</span>}
          </div>
          <select value={local.branchId||""} onChange={e=>changeBranch(e.target.value)} style={inp()}>
            <option value="">— নির্বাচন করুন —</option>
            {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          {local.branchSource && (
            <div style={{ fontSize:10, color:C.muted, marginTop:5 }}>
              📋 উৎস: {local.branchSource==="utm"?"🎯 UTM Campaign Link":local.branchSource==="geo-suggested"?"📍 Location-based (suggested)":local.branchSource==="manual"?"✋ Student নিজে নির্বাচন করেছেন":local.branchSource}
            </div>
          )}
        </div>
      )}

      <div style={{ display:"flex", gap:4, marginBottom:12, flexWrap:"wrap" }}>
        {[["ranking","🎯 Ranking"],["application",`📄 Application ${appPct}%`],["visa",`🛂 Visa ${visaPct}%`],["finance","💰 Finance"],["chat","💬 Chat/Notes"],["task","🗂️ Tasks"],["team","👥 Team"],["moreapps","➕ অন্যান্য University"]].map(([k,l])=>(
          !((k==="team"||k==="moreapps") && isStudent) && <button key={k} onClick={()=>setTab(k)} style={btn(k==="ranking"?"#0080FF":k==="visa"?C.green:k==="finance"?"#4CAF50":k==="chat"?C.yellow:k==="task"?C.purple:k==="team"?C.orange:k==="moreapps"?"#8B5CF6":C.accent2, tab===k, true)}>{l}</button>
        ))}
      </div>

      {tab==="ranking" && (
        <CourseRanking themeKey={themeKey} studentId={client.id} studentName={local.name} canManage={true} isAdmin={isAdmin}/>
      )}

      {tab==="application" && (
        <div>
          <StageBar themeKey={themeKey} stages={APPLICATION_STAGES} current={local.applicationStage} onSet={(v)=>setStage("app",v)} canEdit={!isStudent} color={C.accent2}/>
          <div style={{ fontWeight:700, fontSize:13, margin:"14px 0 8px" }}>🌐 Universal Documents</div>
          <DocumentEngine themeKey={themeKey} studentId={client.id} applicationId={local.applicationId} settings={settingsForFinance} canManage={!isStudent}/>
          <div style={{ fontWeight:700, fontSize:13, margin:"14px 0 8px" }}>📄 Application Documents (University/Course-specific)</div>
          <DocumentWorkflow themeKey={themeKey} docs={local.appDocs} onChange={setAppDocs} canApprove={canApprove} isStudent={isStudent} profile={profile} collName={COLLECTIONS.clients} recordId={client.id}/>
        </div>
      )}

      {tab==="visa" && (
        <div>
          <StageBar themeKey={themeKey} stages={VISA_STAGES} current={local.visaStage} onSet={(v)=>setStage("visa",v)} canEdit={!isStudent} color={C.green}/>
          <div style={{ fontWeight:700, fontSize:13, margin:"14px 0 8px" }}>🌐 Universal Documents</div>
          <DocumentEngine themeKey={themeKey} studentId={client.id} applicationId={local.applicationId} settings={settingsForFinance} canManage={!isStudent}/>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", margin:"14px 0 8px" }}>
            <div style={{ fontWeight:700, fontSize:13 }}>🛂 Visa Documents ({local.country})</div>
            <span style={{ fontSize:10, color:C.orange, background:`${C.orange}18`, padding:"3px 9px", borderRadius:6 }}>🔵 AI country-checklist Blaze এ</span>
          </div>
          <DocumentWorkflow themeKey={themeKey} docs={local.visaDocs} onChange={setVisaDocs} canApprove={canApprove} isStudent={isStudent} profile={profile} collName={COLLECTIONS.clients} recordId={client.id}/>
        </div>
      )}

      {tab==="finance" && (
        <FinanceTimeline themeKey={themeKey} studentId={client.id} settings={settingsForFinance} canManage={!isStudent}/>
      )}

      {tab==="chat" && (
        <div style={{ ...card({ padding:14 }) }}>
          <div style={{ maxHeight:280, overflowY:"auto", marginBottom:12 }}>
            {timeline.length===0 && <div style={{ color:C.muted, fontSize:12, textAlign:"center", padding:20 }}>এখনো কোনো message/note নেই।</div>}
            {timeline.map((m,i)=>(
              <div key={i} style={{ marginBottom:8, display:"flex", justifyContent:m.byId===profile?.id?"flex-end":"flex-start" }}>
                <div style={{ maxWidth:"75%", background:m.kind==="note"?`${C.yellow}18`:(m.byId===profile?.id?`${C.accent2}22`:C.card2), border:m.kind==="note"?`1px solid ${C.yellow}44`:"none", borderRadius:10, padding:"8px 12px" }}>
                  {m.kind==="note" && <span style={{ fontSize:9, color:C.yellow, fontWeight:700 }}>📝 NOTE</span>}
                  <div style={{ fontSize:13 }}>{m.text}</div>
                  <div style={{ fontSize:9, color:C.muted, marginTop:3 }}>{m.by} · {fmtDateTime(m.at)}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ display:"flex", gap:8, marginBottom:8 }}>
            <input value={chatText} onChange={e=>setChatText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendChat()} placeholder="Message..." style={inp({ flex:1 })}/>
            <button onClick={sendChat} style={btn(C.accent2,true)}>পাঠান</button>
          </div>
          {!isStudent && (
            <div style={{ display:"flex", gap:8 }}>
              <input value={noteText} onChange={e=>setNoteText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addNote()} placeholder="Internal note (student দেখবে না)..." style={inp({ flex:1 })}/>
              <button onClick={addNote} style={btn(C.yellow,true)}>+ Note</button>
            </div>
          )}
        </div>
      )}

      {tab==="task" && (
        <div style={{ ...card({ padding:14 }) }}>
          <div style={{ fontSize:12, color:C.muted, marginBottom:10 }}>এই client এর সাথে link করা task সমূহ (Task menu থেকে "🔗 Lead/Client যুক্ত করুন" দিয়ে যুক্ত হয়):</div>
          {linkedTasks.length===0 ? (
            <div style={{ color:C.muted, fontSize:12, textAlign:"center", padding:20 }}>কোনো task link করা নেই। Task menu থেকে নতুন task দিয়ে এই client কে link করুন।</div>
          ) : (
            linkedTasks.map((t)=>(
              <div key={t.id} style={{ background:C.card2, borderRadius:8, padding:"10px 12px", marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:6 }}>
                  <span style={{ fontWeight:700, fontSize:13 }}>{t.title}</span>
                  <span style={{ fontSize:10, fontWeight:700, color: t.finishedAt?C.green:C.yellow }}>{t.finishedAt?"✅ সম্পন্ন":"⏳ চলমান"}</span>
                </div>
                <div style={{ fontSize:11, color:C.muted, marginTop:3 }}>→ {t.assigneeNames?.join(", ")||t.assignedToName} {t.taskType && `· 🏷️ ${t.taskType}`}</div>
                {t.statusText && <div style={{ fontSize:11, color:C.text, marginTop:3 }}>অবস্থা: {t.statusText}</div>}
                <div style={{ fontSize:10, color:C.muted, marginTop:3 }}>{fmtDateTime(t.createdAt)} {t.dueAt && `· শেষ সময়: ${fmtDateTime(t.dueAt)}`}</div>
              </div>
            ))
          )}
        </div>
      )}

      {tab==="team" && !isStudent && (
        <div style={{ ...card({ padding:14 }) }}>
          <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>👥 এই Client এ কাজ করছেন যারা</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>এখানে যাদের যোগ করবেন তারাই শুধু Chat/Notes এর internal আলাপ দেখবেন ও এই client access করতে পারবেন — Student কখনো দেখবে না।</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:14 }}>
            {(local.assignedTeam||[]).length===0 && <div style={{ color:C.muted, fontSize:12 }}>এখনো কেউ যোগ হয়নি। শুধু Primary Counselor এই client দেখছেন।</div>}
            {(local.assignedTeam||[]).map((t)=>(
              <div key={t.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:C.card2, borderRadius:8, padding:"9px 12px" }}>
                <div>
                  <span style={{ fontWeight:700, fontSize:13 }}>{t.name}</span>
                  <span style={{ fontSize:11, color:C.orange, marginLeft:6, background:`${C.orange}18`, padding:"1px 8px", borderRadius:10 }}>{t.department}</span>
                </div>
                <button onClick={()=>removeTeamMember(t.id)} style={btn(C.red,false,true)}>✕ সরান</button>
              </div>
            ))}
          </div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <select value={addMemberId} onChange={e=>setAddMemberId(e.target.value)} style={inp({ flex:1, minWidth:130 })}>
              <option value="">— সদস্য নির্বাচন —</option>
              {team.filter(t=>!(local.assignedTeam||[]).some(x=>x.id===t.id) && t.id!==local.counselorId).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select value={addDept} onChange={e=>setAddDept(e.target.value)} style={inp({ width:140 })}>
              {DEPARTMENTS.map(d=><option key={d}>{d}</option>)}
            </select>
            <button onClick={addTeamMember} style={btn(C.orange,true)}>+ যোগ করুন</button>
          </div>
        </div>
      )}

      {tab==="moreapps" && !isStudent && (
        <OtherApplications themeKey={themeKey} client={local} aggregators={aggregators} profile={profile} showToast={showToast}/>
      )}
    </div>
  );
}

function OtherApplications({ themeKey, client, aggregators, profile, showToast }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);

  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newUni, setNewUni] = useState(""); const [newCountry, setNewCountry] = useState(client.country||"");

  const reload = async () => {
    const all = await getWhere(COLLECTIONS.applications, "clientId", client.id);
    setApps(all.filter(a => a.id !== client.applicationId));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const addApplication = async () => {
    if (!newUni.trim()) { showToast("University নাম দিন","err"); return; }
    const allMaps = await getAll(COLLECTIONS.universityAggregators);
    const mapDoc = allMaps.find(m => (m.university||"").trim().toLowerCase() === newUni.trim().toLowerCase());
    const assignedAggregatorId = mapDoc?.currentAggregatorId || null;
    const assignedAggregatorName = mapDoc?.currentAggregatorName || null;
    const saved = await add(COLLECTIONS.applications, {
      clientId: client.id, clientName: client.name, university: newUni.trim(), country: newCountry||client.country,
      applicationStage: 0, visaStage: 0, assignedAggregatorId, assignedAggregatorName,
    });
    if (assignedAggregatorId) {
      await add(COLLECTIONS.universityAggregatorHistory, {
        applicationId: saved.id, university: newUni.trim(),
        previousAggregatorId:null, previousAggregatorName:null,
        newAggregatorId: assignedAggregatorId, newAggregatorName: assignedAggregatorName, changedBy: profile?.name,
      });
    }
    await logActivity(profile?.id, profile?.name, "নতুন University Application যোগ", `${client.name} — ${newUni.trim()}`);
    showToast("✅ নতুন University Application যোগ হয়েছে");
    setShowAdd(false); setNewUni(""); await reload();
  };

  const removeApp = async (appId) => {
    await archive(COLLECTIONS.applications, appId);
    showToast("Application সরানো হয়েছে");
    await reload();
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:20 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>এই student একাধিক University তে apply করলে (২য়, ৩য়...) এখানে আলাদা করে track করুন — প্রতিটার নিজস্ব stage ও Aggregator থাকবে।</div>
      <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:12 }}>
        <button onClick={()=>setShowAdd(!showAdd)} style={btn("#8B5CF6", showAdd)}>+ নতুন University Application</button>
      </div>
      {showAdd && (
        <div style={{ ...card({ padding:14, marginBottom:14, border:"1px solid #8B5CF6" }) }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>University নাম *</div><input value={newUni} onChange={e=>setNewUni(e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Country</div><input value={newCountry} onChange={e=>setNewCountry(e.target.value)} style={inp()}/></div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={addApplication} style={btn("#8B5CF6",true)}>✅ যোগ করুন</button>
            <button onClick={()=>setShowAdd(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        {apps.map(a=>(
          <OtherApplicationCard key={a.id} themeKey={themeKey} application={a} aggregators={aggregators} profile={profile} showToast={showToast} onRemove={()=>removeApp(a.id)} onChanged={reload}/>
        ))}
        {apps.length===0 && <div style={{ ...card({ padding:24, textAlign:"center", color:C.muted }) }}>এখনো কোনো অতিরিক্ত University Application নেই।</div>}
      </div>
    </div>
  );
}

function OtherApplicationCard({ themeKey, application, aggregators, profile, showToast, onRemove, onChanged }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const [a, setA] = useState(application);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyEntries, setHistoryEntries] = useState([]);

  const setStage = async (which, idx) => {
    const patch = which==="app" ? { applicationStage: idx } : { visaStage: idx };
    await update(COLLECTIONS.applications, a.id, patch);
    setA(p=>({ ...p, ...patch }));
  };

  const overrideAgg = async (newAggId) => {
    const newAgg = aggregators.find(x=>x.id===newAggId);
    const prevId = a.assignedAggregatorId, prevName = a.assignedAggregatorName;
    await update(COLLECTIONS.applications, a.id, { assignedAggregatorId:newAggId||null, assignedAggregatorName:newAgg?.name||null });
    setA(p=>({ ...p, assignedAggregatorId:newAggId||null, assignedAggregatorName:newAgg?.name||null }));
    await add(COLLECTIONS.universityAggregatorHistory, {
      applicationId: a.id, university: a.university,
      previousAggregatorId: prevId||null, previousAggregatorName: prevName||null,
      newAggregatorId: newAggId||null, newAggregatorName: newAgg?.name||null, changedBy: profile?.name,
    });
    showToast("🔓 Aggregator reassign করা হয়েছে");
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    const entries = await getWhere(COLLECTIONS.universityAggregatorHistory, "applicationId", a.id);
    setHistoryEntries(entries.sort((x,y)=>new Date(y.createdAt)-new Date(x.createdAt)));
  };

  const agg = aggregators.find(x=>x.id===a.assignedAggregatorId);

  return (
    <div style={{ ...card({ padding:14, border:"1px solid #8B5CF644" }) }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
        <div>
          <div style={{ fontWeight:800, fontSize:14 }}>{a.university}</div>
          <div style={{ fontSize:11, color:C.muted }}>🌍 {a.country}</div>
        </div>
        <button onClick={onRemove} style={btn(C.red,false,true)}>🗑️</button>
      </div>

      <div style={{ marginBottom:8 }}>
        <div style={{ fontSize:10, color:C.muted, marginBottom:4 }}>📄 Application: {APPLICATION_STAGES[a.applicationStage||0]}</div>
        <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
          {APPLICATION_STAGES.map((s,i)=>(
            <button key={s} onClick={()=>setStage("app",i)} style={{ fontSize:9, padding:"3px 7px", borderRadius:5, border:"none", cursor:"pointer", fontFamily:"inherit", background:i<=(a.applicationStage||0)?`${C.accent2}22`:C.border, color:i<=(a.applicationStage||0)?C.accent2:C.muted, fontWeight:i===(a.applicationStage||0)?700:400 }}>{i+1}</button>
          ))}
        </div>
      </div>
      <div style={{ marginBottom:10 }}>
        <div style={{ fontSize:10, color:C.muted, marginBottom:4 }}>🛂 Visa: {VISA_STAGES[a.visaStage||0]}</div>
        <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
          {VISA_STAGES.map((s,i)=>(
            <button key={s} onClick={()=>setStage("visa",i)} style={{ fontSize:9, padding:"3px 7px", borderRadius:5, border:"none", cursor:"pointer", fontFamily:"inherit", background:i<=(a.visaStage||0)?`${C.green}22`:C.border, color:i<=(a.visaStage||0)?C.green:C.muted, fontWeight:i===(a.visaStage||0)?700:400 }}>{i+1}</button>
          ))}
        </div>
      </div>

      <div style={{ background:C.card2, borderRadius:8, padding:10 }}>
        <div style={{ fontSize:10, color:C.muted, marginBottom:4 }}>🏛️ Aggregator</div>
        {a.assignedAggregatorId ? (
          <div style={{ display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:6 }}>
            <span style={{ fontWeight:700, fontSize:13, color:"#8B5CF6" }}>{a.assignedAggregatorName}</span>
            {agg?.portalUrl && <a href={agg.portalUrl} target="_blank" rel="noreferrer" style={{ ...btn("#8B5CF6",true,true), textDecoration:"none" }}>🚀 Portal</a>}
          </div>
        ) : <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>বরাদ্দ নেই</div>}
        <div style={{ display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
          <select value={a.assignedAggregatorId||""} onChange={e=>overrideAgg(e.target.value)} style={inp({ width:150 })}>
            <option value="">— কেউ না —</option>
            {aggregators.map(ag=><option key={ag.id} value={ag.id}>{ag.name}</option>)}
          </select>
          <button onClick={openHistory} style={btn("#8B5CF6",false,true)}>📜 History</button>
        </div>
      </div>

      {historyOpen && (
        <div onClick={()=>setHistoryOpen(false)} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:380, maxHeight:"70vh", overflowY:"auto", border:"1px solid #8B5CF6" }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
              <div style={{ fontWeight:800 }}>📜 History — {a.university}</div>
              <button onClick={()=>setHistoryOpen(false)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:22, height:22, cursor:"pointer" }}>✕</button>
            </div>
            {historyEntries.length===0 ? <div style={{ color:C.muted, textAlign:"center", padding:16 }}>কোনো ইতিহাস নেই।</div> : historyEntries.map((h,i)=>(
              <div key={h.id||i} style={{ background:C.card2, borderRadius:8, padding:10, marginBottom:8, fontSize:12 }}>
                <div>{h.previousAggregatorName||"— কেউ না —"} → <b style={{ color:"#8B5CF6" }}>{h.newAggregatorName||"— কেউ না —"}</b></div>
                <div style={{ fontSize:10, color:C.muted, marginTop:3 }}>{h.changedBy} · {fmtDateTime(h.createdAt)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StageBar({ themeKey, stages, current, onSet, canEdit, color }) {
  const C = THEMES[themeKey];
  const pct = Math.round(((current+1)/stages.length)*100);
  return (
    <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:10, padding:14 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, marginBottom:6 }}>
        <span style={{ color:C.muted }}>বর্তমান: <b style={{ color }}>{stages[current]}</b></span>
        <span style={{ fontWeight:700, color }}>{pct}%</span>
      </div>
      <div style={{ height:6, background:C.border, borderRadius:3, marginBottom:10 }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:3, transition:"width 0.3s" }}/>
      </div>
      <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
        {stages.map((s,i)=>(
          <button key={s} onClick={()=>canEdit&&onSet(i)} disabled={!canEdit}
            style={{ fontSize:9, padding:"3px 7px", borderRadius:5, border:"none", cursor:canEdit?"pointer":"default", fontFamily:"inherit",
              background: i<=current ? `${color}22` : C.border, color: i<=current ? color : C.muted, fontWeight:i===current?700:400 }}>
            {i+1}. {s}
          </button>
        ))}
      </div>
    </div>
  );
}
