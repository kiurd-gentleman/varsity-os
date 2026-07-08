// VarsityOS · Tasks Module
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO, fmtDateTime, daysLeft } from "../lib/datamodel";

export default function Tasks({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager } = useAuth();

  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [team, setTeam] = useState([]);
  const [tab, setTab] = useState("pending");
  const [showNew, setShowNew] = useState(false);
  const [drafts, setDrafts] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const [nf, setNf] = useState({ assignTo:[], purpose:"", dueAt:"", reminderTo:"", priority:"Medium" });

  const reload = async () => {
    const [tk, pf] = await Promise.all([ getAll(COLLECTIONS.tasks), getAll(COLLECTIONS.profiles) ]);
    setTasks(tk.filter(t=>!t.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const mine = useMemo(()=>{
    let t = tasks;
    if (!isAdmin && !isBranchManager) {
      t = t.filter(x => x.assignedTo===profile?.id || (x.assignTo||[]).includes(profile?.id) || x.assignedBy===profile?.id || x.reminderTo===profile?.id);
    }
    return t;
  }, [tasks, isAdmin, isBranchManager, profile]);

  const filtered = mine.filter(t=>{
    if (tab==="pending") return !t.finishedAt;
    if (tab==="done") return t.finishedAt;
    if (tab==="assigned-by-me") return t.assignedBy===profile?.id;
    return true;
  });

  const memberName = (id) => team.find(m=>m.id===id)?.name || "—";

  const createTask = async () => {
    if (!nf.assignTo.length || !nf.purpose.trim()) { showToast("কাকে ও কী কাজ দিন","err"); return; }
    for (const memberId of nf.assignTo) {
      const assignee = team.find(m=>m.id===memberId);
      await add(COLLECTIONS.tasks, {
        leadId: null, leadName: "সরাসরি Task",
        assignedTo: memberId, assignedToName: assignee?.name,
        assignedBy: profile?.id, assignedByName: profile?.name,
        reminderTo: nf.reminderTo || null,
        reminderToName: nf.reminderTo ? memberName(nf.reminderTo) : null,
        purpose: nf.purpose, dueAt: nf.dueAt || null, priority: nf.priority,
        statusText: "নতুন task — শুরু হয়নি", finishedAt: null,
        history: [{ text:"Task তৈরি", by:profile?.name, at:nowISO() }],
        archived: false, source:"direct",
      });
    }
    await logActivity(profile?.id, profile?.name, "task দিয়েছেন", `${nf.assignTo.length} জনকে`);
    setShowNew(false);
    setNf({ assignTo:[], purpose:"", dueAt:"", reminderTo:"", priority:"Medium" });
    await reload();
    showToast(`✅ ${nf.assignTo.length} জনকে task দেওয়া হয়েছে`);
  };

  const toggleAssign = (id) => setNf(p=>({ ...p, assignTo: p.assignTo.includes(id) ? p.assignTo.filter(x=>x!==id) : [...p.assignTo, id] }));

  const updateStatus = async (id, text) => {
    if (!text?.trim()) return;
    const t = tasks.find(x=>x.id===id);
    const history = [...(t.history||[]), { text, by:profile?.name, at:nowISO() }];
    await update(COLLECTIONS.tasks, id, { statusText: text, history });
    setTasks(prev=>prev.map(x=>x.id===id?{...x, statusText:text, history}:x));
    setDrafts(p=>({...p, [id]:""}));
    showToast("Status আপডেট হয়েছে");
  };

  const finishTask = async (id) => {
    const t = tasks.find(x=>x.id===id);
    const history = [...(t.history||[]), { text:"✅ সম্পন্ন", by:profile?.name, at:nowISO() }];
    await update(COLLECTIONS.tasks, id, { finishedAt: nowISO(), statusText:"✅ সম্পন্ন", history });
    setTasks(prev=>prev.map(x=>x.id===id?{...x, finishedAt:nowISO(), statusText:"✅ সম্পন্ন", history}:x));
    await logActivity(profile?.id, profile?.name, "task সম্পন্ন করেছেন", t.purpose);
    showToast("🎉 Task সম্পন্ন");
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🗂️ Tasks load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"flex", gap:6, marginBottom:14, flexWrap:"wrap", alignItems:"center" }}>
        {[["pending",`⏳ চলমান (${mine.filter(t=>!t.finishedAt).length})`],["done",`✅ সম্পন্ন (${mine.filter(t=>t.finishedAt).length})`],["assigned-by-me","📤 আমি দিয়েছি"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={btn(k==="done"?C.green:k==="assigned-by-me"?C.accent2:C.yellow, tab===k, true)}>{l}</button>
        ))}
        <button onClick={()=>setShowNew(!showNew)} style={{ ...btn(C.purple, showNew), marginLeft:"auto" }}>+ নতুন Task</button>
      </div>

      {showNew && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}` }) }}>
          <div style={{ fontWeight:700, color:C.purple, marginBottom:12 }}>+ নতুন Task (একসাথে কয়েকজনকে দেওয়া যায়)</div>

          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>কাকে কাকে দেবেন * (একাধিক নির্বাচন করুন)</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {team.map(m=>(
                <button key={m.id} onClick={()=>toggleAssign(m.id)}
                  style={{ padding:"5px 12px", borderRadius:20, border:`1px solid ${nf.assignTo.includes(m.id)?C.purple:C.border}`, background:nf.assignTo.includes(m.id)?C.purple:"transparent", color:nf.assignTo.includes(m.id)?"#fff":C.text, fontSize:12, cursor:"pointer", fontFamily:"inherit", fontWeight:nf.assignTo.includes(m.id)?700:400 }}>
                  {nf.assignTo.includes(m.id)?"✓ ":""}{m.name}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>কী কাজ *</div>
            <textarea value={nf.purpose} onChange={e=>setNf(p=>({...p,purpose:e.target.value}))} rows={2} placeholder="কাজের বিবরণ..." style={inp({ resize:"vertical" })}/>
          </div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:12 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>সময়সীমা</div><input type="datetime-local" value={nf.dueAt} onChange={e=>setNf(p=>({...p,dueAt:e.target.value}))} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অগ্রাধিকার</div><select value={nf.priority} onChange={e=>setNf(p=>({...p,priority:e.target.value}))} style={inp()}><option>High</option><option>Medium</option><option>Low</option></select></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>🔔 Reminder দেবে কে (ঐচ্ছিক)</div>
              <select value={nf.reminderTo} onChange={e=>setNf(p=>({...p,reminderTo:e.target.value}))} style={inp()}>
                <option value="">— কেউ না —</option>
                {team.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display:"flex", gap:8 }}>
            <button onClick={createTask} style={btn(C.purple,true)}>✅ {nf.assignTo.length||""} জনকে Task দিন</button>
            <button onClick={()=>setShowNew(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {filtered.map(t=>{
          const overdue = t.dueAt && !t.finishedAt && new Date(t.dueAt) < new Date();
          const canUpdate = isAdmin || t.assignedTo===profile?.id || t.assignedBy===profile?.id;
          const dl = daysLeft(t.dueAt);
          return (
            <div key={t.id} style={{ ...card({ padding:14, border:`1px solid ${t.finishedAt?C.green+"55":overdue?C.red+"66":C.border}` }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:6, marginBottom:8 }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:14 }}>
                    {t.purpose} {t.priority==="High" && <span style={{ color:C.red, fontSize:10 }}>● HIGH</span>}
                  </div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                    {t.leadName && t.leadName!=="সরাসরি Task" ? `Lead: ${t.leadName} · ` : ""}
                    → {t.assignedToName} · দিয়েছেন: {t.assignedByName}
                    {t.reminderToName && ` · 🔔 ${t.reminderToName}`}
                  </div>
                </div>
                {t.finishedAt
                  ? <span style={{ fontSize:11, fontWeight:700, color:C.green, background:`${C.green}18`, borderRadius:6, padding:"3px 9px", height:"fit-content" }}>✅ সম্পন্ন</span>
                  : overdue
                    ? <span style={{ fontSize:11, fontWeight:700, color:C.red, height:"fit-content" }}>⏰ সময় পার</span>
                    : <span style={{ fontSize:11, fontWeight:700, color:C.yellow, height:"fit-content" }}>{dl!==null?`⏳ ${dl}d বাকি`:"⏳ চলমান"}</span>}
              </div>

              <div style={{ fontSize:10, color:C.muted, marginBottom:8 }}>
                তৈরি: {fmtDateTime(t.createdAt)} {t.dueAt && `· শেষ: ${fmtDateTime(t.dueAt)}`} {t.finishedAt && `· সম্পন্ন: ${fmtDateTime(t.finishedAt)}`}
              </div>

              <div style={{ background:C.card2, borderRadius:8, padding:"7px 11px", marginBottom: canUpdate&&!t.finishedAt?8:0, fontSize:12 }}>
                <span style={{ color:C.muted }}>Status: </span><span style={{ fontWeight:600 }}>{t.statusText}</span>
              </div>

              {canUpdate && !t.finishedAt && (
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                  <input value={drafts[t.id]||""} onChange={e=>setDrafts(p=>({...p,[t.id]:e.target.value}))} placeholder="নতুন status লিখুন..." style={inp({ flex:1, minWidth:120 })}/>
                  <button onClick={()=>updateStatus(t.id, drafts[t.id])} style={btn(C.accent2,false,true)}>Update</button>
                  <button onClick={()=>finishTask(t.id)} style={btn(C.green,false,true)}>✅ শেষ</button>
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
        {filtered.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো task নেই।</div>}
      </div>
    </div>
  );
}
