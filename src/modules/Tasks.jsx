// VarsityOS · Tasks Module (v2)
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, ROLES, nowISO, fmtDateTime, daysLeft } from "../lib/datamodel";

const TASK_TYPES_FALLBACK = ["Call","Email","Document Review","Meeting","Follow-up","Internal","Other"];
const ASSIGNABLE_ROLES = ["admin","branch_manager","team_member","intern","partner","aggregator"]; // Student বাদে সবাই task পাবে

export default function Tasks({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager, isTeamMember } = useAuth();
  const TASK_TYPES = settings?.taskTypes || TASK_TYPES_FALLBACK;

  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [team, setTeam] = useState([]);
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState("pending");
  const [drafts, setDrafts] = useState({});

  const showToast = (msg, type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const reload = async () => {
    const [tk, pf, ld, cl] = await Promise.all([getAll(COLLECTIONS.tasks), getAll(COLLECTIONS.profiles), getAll(COLLECTIONS.leads), getAll(COLLECTIONS.clients)]);
    setTasks(tk.filter(t=>!t.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setLeads(ld.filter(l=>!l.archived));
    setClients(cl.filter(c=>!c.archived));
    setLoading(false);
  };
  useEffect(() => { reload(); }, []);

  const assignableTeam = useMemo(() =>
    team.filter(t=>ASSIGNABLE_ROLES.includes(t.role))
      .sort((a,b) => (ROLES[b.role]?.rank||0)-(ROLES[a.role]?.rank||0) || a.name.localeCompare(b.name)),
  [team]);

  const myTasks = useMemo(() => {
    if (isAdmin) return tasks;
    return tasks.filter(t =>
      t.assignedTo === profile?.id ||
      (t.assignees && t.assignees.includes(profile?.id)) ||
      t.assignedBy === profile?.id ||
      t.reminderTo === profile?.id
    );
  }, [tasks, isAdmin, profile]);

  const filtered = myTasks.filter(t => tab==="pending" ? !t.finishedAt : t.finishedAt);

  const BLANK = { title:"", purpose:"", taskType: TASK_TYPES[0]||"Call", assignees:[], dueAt:"", reminderTo:"", priority:"Medium" };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v) => setForm(p=>({...p,[k]:v}));
  const toggleAssignee = (id) => setForm(p=>({...p, assignees: p.assignees.includes(id) ? p.assignees.filter(x=>x!==id) : [...p.assignees, id]}));

  const [linkQuery, setLinkQuery] = useState("");
  const [linkedItem, setLinkedItem] = useState(null);
  const linkResults = useMemo(() => {
    const q = linkQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const lm = leads.filter(l=>l.name?.toLowerCase().includes(q)||(l.phone||"").includes(q)).slice(0,4).map(l=>({ id:l.id, name:l.name, phone:l.phone, type:"Lead" }));
    const cm = clients.filter(c=>c.name?.toLowerCase().includes(q)||(c.phone||"").includes(q)).slice(0,4).map(c=>({ id:c.id, name:c.name, phone:c.phone, type:"Client" }));
    return [...lm, ...cm].slice(0,6);
  }, [linkQuery, leads, clients]);
  const selectLink = (item) => { setLinkedItem(item); setLinkQuery(""); };
  const clearLink = () => setLinkedItem(null);

  const createTask = async () => {
    if (!form.title || form.assignees.length===0) { showToast("Title ও অন্তত ১ জন দিন","err"); return; }
    const names = form.assignees.map(id => team.find(t=>t.id===id)?.name).filter(Boolean);
    const reminderName = team.find(t=>t.id===form.reminderTo)?.name || "";
    const data = {
      title: form.title, purpose: form.purpose, taskType: form.taskType,
      assignees: form.assignees, assigneeNames: names,
      assignedTo: form.assignees[0], assignedToName: names[0],
      assignedBy: profile?.id, assignedByName: profile?.name,
      reminderTo: form.reminderTo || null, reminderToName: reminderName,
      dueAt: form.dueAt || null, priority: form.priority,
      linkedType: linkedItem?.type || null, linkedId: linkedItem?.id || null, linkedName: linkedItem?.name || null,
      statusText: "নতুন task — শুরু হয়নি", finishedAt: null,
      history: [{ text:"Task তৈরি", by:profile?.name, at:nowISO() }],
      archived: false, source:"direct",
    };
    await add(COLLECTIONS.tasks, data);
    await logActivity(profile?.id, profile?.name, "task assign করেছেন", `${names.join(", ")} — ${form.title}`);
    setForm(BLANK); setLinkedItem(null); setLinkQuery(""); setTab("pending"); await reload();
    showToast(`✅ ${names.length} জনকে task দেওয়া হয়েছে`);
  };

  const updateStatus = async (id, text) => {
    if (!text?.trim()) return;
    const t = tasks.find(x=>x.id===id);
    const history = [...(t.history||[]), { text, by:profile?.name, at:nowISO() }];
    await update(COLLECTIONS.tasks, id, { statusText:text, history });
    setDrafts(p=>({...p,[id]:""}));
    await reload();
    showToast("Status update হয়েছে");
  };

  const finishTask = async (id) => {
    const t = tasks.find(x=>x.id===id);
    const history = [...(t.history||[]), { text:"✅ সম্পন্ন", by:profile?.name, at:nowISO() }];
    await update(COLLECTIONS.tasks, id, { finishedAt:nowISO(), statusText:"✅ সম্পন্ন", history });
    await logActivity(profile?.id, profile?.name, "task সম্পন্ন করেছেন", t.title);
    await reload();
    showToast("✅ Task সম্পন্ন");
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🗂️ Tasks load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"flex", gap:6, marginBottom:14, flexWrap:"wrap" }}>
        <button onClick={()=>setTab("pending")} style={btn(C.yellow, tab==="pending", true)}>⏳ চলমান ({myTasks.filter(t=>!t.finishedAt).length})</button>
        <button onClick={()=>setTab("done")} style={btn(C.accent, tab==="done", true)}>✅ সম্পন্ন ({myTasks.filter(t=>t.finishedAt).length})</button>
        <button onClick={()=>setTab("assign")} style={btn(C.purple, tab==="assign", true)}>+ নতুন Task দিন</button>
      </div>

      {tab==="assign" && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}` }) }}>
          <div style={{ fontWeight:700, color:C.purple, marginBottom:12 }}>🗂️ নতুন Task (একসাথে কয়েকজনকে দেওয়া যাবে)</div>
          <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Task শিরোনাম *</div><input value={form.title} onChange={e=>setF("title",e.target.value)} placeholder="যেমন: Mehedi এর document verify করুন" style={inp()}/></div>
          <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>বিস্তারিত</div><textarea value={form.purpose} onChange={e=>setF("purpose",e.target.value)} rows={2} style={inp({ resize:"vertical" })}/></div>

          <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>কাজের ধরন (Task Type)</div>
            <select value={form.taskType} onChange={e=>setF("taskType",e.target.value)} style={inp()}>{TASK_TYPES.map(t=><option key={t}>{t}</option>)}</select>
          </div>

          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>🔗 Lead/Client যুক্ত করুন (ঐচ্ছিক — না দিলে internal office task)</div>
            {linkedItem ? (
              <div style={{ display:"flex", alignItems:"center", gap:8, background:C.card2, borderRadius:8, padding:"8px 12px" }}>
                <span style={{ fontSize:10, fontWeight:700, color:linkedItem.type==="Lead"?C.accent2:C.green, background:`${linkedItem.type==="Lead"?C.accent2:C.green}18`, borderRadius:5, padding:"2px 7px" }}>{linkedItem.type==="Lead"?"🧲 Lead":"🎓 Client"}</span>
                <span style={{ flex:1, fontSize:13, fontWeight:600 }}>{linkedItem.name}</span>
                <span style={{ fontSize:11, color:C.muted }}>{linkedItem.phone}</span>
                <button onClick={clearLink} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:20, height:20, fontSize:11, cursor:"pointer" }}>✕</button>
              </div>
            ) : (
              <div style={{ position:"relative" }}>
                <input value={linkQuery} onChange={e=>setLinkQuery(e.target.value)} placeholder="নাম/ফোন লিখে খুঁজুন (২+ অক্ষর)..." style={inp()}/>
                {linkResults.length>0 && (
                  <div style={{ position:"absolute", top:"100%", left:0, right:0, background:C.card, border:`1px solid ${C.border}`, borderRadius:8, marginTop:4, zIndex:50, maxHeight:200, overflowY:"auto", boxShadow:"0 4px 12px rgba(0,0,0,0.3)" }}>
                    {linkResults.map(r=>(
                      <div key={r.type+r.id} onClick={()=>selectLink(r)} style={{ display:"flex", alignItems:"center", gap:8, padding:"9px 12px", cursor:"pointer", borderBottom:`1px solid ${C.border}` }}>
                        <span style={{ fontSize:10, fontWeight:700, color:r.type==="Lead"?C.accent2:C.green, background:`${r.type==="Lead"?C.accent2:C.green}18`, borderRadius:5, padding:"2px 7px" }}>{r.type==="Lead"?"🧲":"🎓"} {r.type}</span>
                        <span style={{ fontSize:13, flex:1 }}>{r.name}</span>
                        <span style={{ fontSize:11, color:C.muted }}>{r.phone}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>কাদের দেবেন (একাধিক নির্বাচন করা যাবে) *</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {assignableTeam.map(t=>{
                const rInfo = ROLES[t.role] || { label:t.role, color:C.muted };
                const sel = form.assignees.includes(t.id);
                return (
                  <button key={t.id} onClick={()=>toggleAssignee(t.id)}
                    style={{ padding:"5px 12px", borderRadius:20, border:`1px solid ${sel?rInfo.color:C.border}`, background:sel?rInfo.color:"transparent", color:sel?"#fff":rInfo.color, fontSize:11, cursor:"pointer", fontFamily:"inherit", fontWeight:600 }}>
                    {sel?"✓ ":""}{t.name} <span style={{ opacity:0.75 }}>· {rInfo.label}</span>
                  </button>
                );
              })}
              {assignableTeam.length===0 && <span style={{ fontSize:11, color:C.muted }}>কোনো internal team member নেই।</span>}
            </div>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:12 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>সময়সীমা</div><input type="datetime-local" value={form.dueAt} onChange={e=>setF("dueAt",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অগ্রাধিকার</div><select value={form.priority} onChange={e=>setF("priority",e.target.value)} style={inp()}><option>High</option><option>Medium</option><option>Low</option></select></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Reminder দেবে (soft reminder)</div>
              <select value={form.reminderTo} onChange={e=>setF("reminderTo",e.target.value)} style={inp()}>
                <option value="">— কেউ না —</option>
                {assignableTeam.map(t=><option key={t.id} value={t.id}>{t.name} — {ROLES[t.role]?.label}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={createTask} style={btn(C.purple,true)}>✅ Task দিন</button>
            <button onClick={()=>{setForm(BLANK);setLinkedItem(null);setLinkQuery("");setTab("pending");}} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      {tab!=="assign" && (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.map(t=>{
            const overdue = t.dueAt && !t.finishedAt && new Date(t.dueAt) < new Date();
            const canUpdate = isAdmin || t.assignees?.includes(profile?.id) || t.assignedTo===profile?.id;
            const dl = t.dueAt ? daysLeft(t.dueAt) : null;
            return (
              <div key={t.id} style={{ ...card({ padding:14, border:`1px solid ${t.finishedAt?C.accent+"55":overdue?C.red+"66":C.border}` }) }}>
                <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:6, marginBottom:8 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:14 }}>
                      {t.title} {t.priority==="High" && <span style={{ color:C.red, fontSize:10 }}>● HIGH</span>}
                    </div>
                    <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                      → {t.assigneeNames?.join(", ") || t.assignedToName} · assigned by {t.assignedByName} {t.taskType && `· 🏷️ ${t.taskType}`}
                    </div>
                    {t.reminderToName && <div style={{ fontSize:10, color:C.orange }}>🔔 Reminder: {t.reminderToName}</div>}
                    {t.linkedName && <div style={{ fontSize:10, color:t.linkedType==="Lead"?C.accent2:C.green }}>{t.linkedType==="Lead"?"🧲":"🎓"} {t.linkedType}: {t.linkedName}</div>}
                  </div>
                  {t.finishedAt
                    ? <span style={{ fontSize:11, fontWeight:700, color:C.accent, background:`${C.accent}18`, borderRadius:6, padding:"3px 9px", height:"fit-content" }}>✅ Done</span>
                    : overdue
                      ? <span style={{ fontSize:11, fontWeight:700, color:C.red, height:"fit-content" }}>⏰ Overdue</span>
                      : <span style={{ fontSize:11, fontWeight:700, color:C.yellow, height:"fit-content" }}>⏳ {dl!==null?`${dl}d বাকি`:"চলমান"}</span>}
                </div>
                {t.purpose && <div style={{ fontSize:12, marginBottom:6, color:C.text }}>{t.purpose}</div>}
                <div style={{ fontSize:10, color:C.muted, marginBottom:8 }}>
                  তৈরি: {fmtDateTime(t.createdAt)} {t.dueAt && `· শেষ সময়: ${fmtDateTime(t.dueAt)}`} {t.finishedAt && `· সম্পন্ন: ${fmtDateTime(t.finishedAt)}`}
                </div>
                <div style={{ background:C.card2, borderRadius:8, padding:"7px 11px", marginBottom:canUpdate&&!t.finishedAt?8:0, fontSize:12 }}>
                  <span style={{ color:C.muted }}>বর্তমান অবস্থা: </span><span style={{ fontWeight:600 }}>{t.statusText}</span>
                </div>
                {canUpdate && !t.finishedAt && (
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    <input value={drafts[t.id]||""} onChange={e=>setDrafts(p=>({...p,[t.id]:e.target.value}))} placeholder="নতুন অবস্থা লিখুন..." style={inp({ flex:1, minWidth:140 })}/>
                    <button onClick={()=>updateStatus(t.id, drafts[t.id])} style={btn(C.accent2,false,true)}>Update</button>
                    <button onClick={()=>finishTask(t.id)} style={btn(C.accent,false,true)}>✅ Finish</button>
                  </div>
                )}
                {t.history?.length>1 && (
                  <details style={{ marginTop:8 }}>
                    <summary style={{ fontSize:11, color:C.muted, cursor:"pointer" }}>ইতিহাস ({t.history.length})</summary>
                    <div style={{ marginTop:6 }}>
                      {t.history.map((h,i)=>(
                        <div key={i} style={{ fontSize:11, color:C.muted, padding:"3px 0", borderBottom:`1px solid ${C.border}` }}>
                          {h.text} — {h.by} · {fmtDateTime(h.at)}
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            );
          })}
          {filtered.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো {tab==="pending"?"চলমান":"সম্পন্ন"} task নেই।</div>}
        </div>
      )}
    </div>
  );
}
