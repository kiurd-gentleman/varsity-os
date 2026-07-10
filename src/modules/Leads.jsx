// VarsityOS · Leads Module
import { useState, useEffect, useRef, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import * as XLSX from "xlsx";
import {
  getAll, getWhere, add, update, archive, logActivity, listen,
} from "../lib/firestore-helpers";
import {
  COLLECTIONS, LEAD_STATUSES, LEAD_STATUS_COLOR, COUNTRIES,
  uid, nowISO, fmtDate, fmtDateTime,
} from "../lib/datamodel";

const SOURCES_FALLBACK = ["Facebook","Walk-in","Referral","Website","WhatsApp","Agent","Coaching Partner","Other"];

export default function Leads({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, settings } = useAuth();
  const SOURCES = settings?.leadSources || SOURCES_FALLBACK;

  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState([]);
  const [team, setTeam] = useState([]);
  const [branches, setBranches] = useState([]);
  const [toast, setToast] = useState(null);

  const [search, setSearch] = useState("");
  const [statusF, setStatusF] = useState("সব");
  const [showAdd, setShowAdd] = useState(false);

  const [openLead, setOpenLead] = useState(null);
  const [allTasks, setAllTasks] = useState([]);

  const showToast = (msg, type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const reload = async () => {
    const [ld, pf, br, tk] = await Promise.all([
      getAll(COLLECTIONS.leads),
      getAll(COLLECTIONS.profiles),
      getAll(COLLECTIONS.branches),
      getAll(COLLECTIONS.tasks),
    ]);
    setLeads(ld.filter(l=>!l.archived));
    setTeam(pf.filter(p=>p.role==="team_member"||p.role==="branch_manager"||p.role==="admin"));
    setBranches(br.filter(b=>!b.archived));
    setAllTasks(tk.filter(t=>!t.archived));
    setLoading(false);
  };
  useEffect(() => { reload(); }, []);

  const visible = useMemo(() => {
    let l = leads;
    if (isTeamMember) l = l.filter(x => x.counselorId === profile?.id);
    else if (isBranchManager) l = l.filter(x => x.branchId === profile?.branch);
    if (statusF !== "সব") l = l.filter(x => x.status === statusF);
    if (search.trim()) {
      const s = search.toLowerCase();
      l = l.filter(x => (x.name||"").toLowerCase().includes(s) || (x.phone||"").includes(s) || (x.email||"").toLowerCase().includes(s));
    }
    return l.sort((a,b)=> new Date(b.updatedAt||b.createdAt) - new Date(a.updatedAt||a.createdAt));
  }, [leads, isTeamMember, isBranchManager, profile, statusF, search]);

  const cName = (id) => team.find(t=>t.id===id)?.name || "Unassigned";
  const bName = (id) => branches.find(b=>b.id===id)?.name || "—";

  const [form, setForm] = useState({ name:"", phone:"", email:"", country:"UK", course:"", source:"Facebook", priority:"Medium", counselorId:"", branchId:"" });
  const setF = (k,v) => setForm(p=>({...p,[k]:v}));

  const saveLead = async () => {
    if (!form.name.trim()) { showToast("নাম দিন", "err"); return; }
    const data = {
      ...form,
      counselorId: isTeamMember ? profile.id : (form.counselorId || null),
      branchId: form.branchId || profile?.branch || (branches[0]?.id || ""),
      status: "New", archived: false,
      notes: [], chat: [], tasks: [],
      createdBy: profile?.name,
    };
    try {
      const saved = await add(COLLECTIONS.leads, data);
      setLeads(prev => [{ ...data, id: saved.id, createdAt: nowISO() }, ...prev]);
      await logActivity(profile?.id, profile?.name, "নতুন lead যোগ করেছেন", form.name);
      setShowAdd(false);
      setForm({ name:"", phone:"", email:"", country:"UK", course:"", source:"Facebook", priority:"Medium", counselorId:"", branchId:"" });
      showToast(`✅ ${data.name} যোগ হয়েছে`);
    } catch (e) { showToast("❌ Save সমস্যা", "err"); }
  };

  const changeStatus = async (id, status) => {
    setLeads(prev => prev.map(l => l.id===id ? {...l, status} : l));
    await update(COLLECTIONS.leads, id, { status });
    await logActivity(profile?.id, profile?.name, "lead status বদলেছেন", `→ ${status}`);
    if (openLead?.id===id) setOpenLead(p=>({...p, status}));
  };

  const doArchive = async (id) => {
    setLeads(prev => prev.filter(l => l.id!==id));
    await archive(COLLECTIONS.leads, id);
    showToast("Lead archive হয়েছে");
    if (openLead?.id===id) setOpenLead(null);
  };

  const fileRef = useRef();
  const handleExcel = (file) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type:"binary" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval:"" });
        const fk = (r, keys) => { const k = Object.keys(r).find(k=>keys.includes(k.toLowerCase().trim())); return k?String(r[k]).trim():""; };
        const newOnes = rows.filter(r=>fk(r,["name","student name","full name"])).map(r=>({
          name: fk(r,["name","student name","full name"]),
          phone: fk(r,["phone","mobile","contact","number"]),
          email: fk(r,["email","e-mail"]),
          country: fk(r,["country","destination"]) || "Other",
          course: fk(r,["course","program","subject"]),
          source: fk(r,["source"]) || "Other",
          priority: "Medium", status:"New", archived:false,
          notes:[], chat:[], tasks:[],
          counselorId: isTeamMember ? profile.id : null,
          branchId: profile?.branch || (branches[0]?.id||""),
          createdBy: profile?.name,
        }));
        for (const lead of newOnes) { await add(COLLECTIONS.leads, lead); }
        await logActivity(profile?.id, profile?.name, "Excel import", `${newOnes.length}টি lead`);
        await reload();
        showToast(`✅ ${newOnes.length}টি lead import হয়েছে`);
      } catch (err) { showToast("❌ File পড়া গেল না", "err"); }
    };
    reader.readAsBinaryString(file);
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🧲 Leads load হচ্ছে...</div>;

  if (openLead) return (
    <LeadDetail
      themeKey={themeKey} lead={openLead} setOpenLead={setOpenLead}
      team={team} branches={branches} profile={profile} isAdmin={isAdmin} allTasks={allTasks}
      onStatus={changeStatus} onArchive={doArchive} reload={reload}
      cName={cName} bName={bName} showToast={showToast}
    />
  );

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13, boxShadow:"0 8px 30px rgba(0,0,0,0.4)" }}>{toast.msg}</div>}

      <div style={{ ...card({ padding:12, marginBottom:12, display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }) }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 নাম/ফোন..." style={inp({ width:150 })}/>
        <select value={statusF} onChange={e=>setStatusF(e.target.value)} style={inp({ width:140 })}>
          <option>সব</option>{LEAD_STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
        <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display:"none" }} onChange={e=>e.target.files[0]&&handleExcel(e.target.files[0])}/>
          <button onClick={()=>fileRef.current?.click()} style={btn(C.purple)}>📤 Excel</button>
          <button onClick={()=>setShowAdd(!showAdd)} style={btn(C.accent2, showAdd)}>+ নতুন Lead</button>
        </div>
      </div>

      {showAdd && (
        <div style={{ ...card({ padding:16, marginBottom:12, border:`1px solid ${C.accent2}` }) }}>
          <div style={{ fontWeight:700, color:C.accent2, marginBottom:12 }}>+ নতুন Lead</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            {[["name","নাম *"],["phone","ফোন"],["email","ইমেইল"],["course","কোর্স"]].map(([k,l])=>(
              <div key={k}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>{l}</div><input value={form[k]} onChange={e=>setF(k,e.target.value)} style={inp()}/></div>
            ))}
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>দেশ</div><select value={form.country} onChange={e=>setF("country",e.target.value)} style={inp()}>{(settings?.countries||COUNTRIES).map(c=><option key={c}>{c}</option>)}</select></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>উৎস</div><select value={form.source} onChange={e=>setF("source",e.target.value)} style={inp()}>{SOURCES.map(s=><option key={s}>{s}</option>)}</select></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অগ্রাধিকার</div><select value={form.priority} onChange={e=>setF("priority",e.target.value)} style={inp()}><option>High</option><option>Medium</option><option>Low</option></select></div>
            {!isTeamMember && <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch</div><select value={form.branchId} onChange={e=>setF("branchId",e.target.value)} style={inp()}><option value="">— নির্বাচন —</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></div>}
            {isAdmin && <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Counselor</div><select value={form.counselorId} onChange={e=>setF("counselorId",e.target.value)} style={inp()}><option value="">— Unassigned —</option>{team.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></div>}
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={saveLead} style={btn(C.accent, true)}>✅ Save</button>
            <button onClick={()=>setShowAdd(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ fontSize:12, color:C.muted, marginBottom:8 }}>{visible.length}টি lead</div>

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {visible.map(l => (
          <div key={l.id} style={{ ...card({ padding:14, border:`1px solid ${l.priority==="High"?C.red+"55":C.border}` }) }}>
            <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
              <div style={{ flex:1, minWidth:160, cursor:"pointer" }} onClick={()=>setOpenLead(l)}>
                <div style={{ fontWeight:800, fontSize:14 }}>
                  {l.name} {l.priority==="High" && <span style={{ color:C.red, fontSize:10 }}>● HIGH</span>}
                </div>
                <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{l.phone} · {l.country} · {l.course||"—"} · {l.source}</div>
                <div style={{ fontSize:11, color:C.muted }}>{bName(l.branchId)} · {cName(l.counselorId)}</div>
              </div>
              <select value={l.status} onChange={e=>changeStatus(l.id, e.target.value)} style={{ ...inp({ width:150 }), fontWeight:700, color:LEAD_STATUS_COLOR[l.status]||C.muted }}>
                {LEAD_STATUSES.map(s=><option key={s}>{s}</option>)}
              </select>
              <div style={{ display:"flex", gap:5 }}>
                <button onClick={()=>setOpenLead(l)} style={btn(C.accent2,false,true)}>
                  💬 {(l.chat?.length||0) + (l.notes?.length||0) > 0 ? (l.chat?.length||0)+(l.notes?.length||0) : ""} খুলুন
                </button>
                <button onClick={()=>doArchive(l.id)} style={btn(C.muted,false,true)} title="Archive">📦</button>
              </div>
            </div>
            {l.notes?.length>0 && <div style={{ fontSize:11, color:C.muted, marginTop:6, fontStyle:"italic" }}>💬 "{l.notes[l.notes.length-1].text}" — {l.notes[l.notes.length-1].by}</div>}
          </div>
        ))}
        {visible.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো lead নেই। উপরে "+ নতুন Lead" চাপুন।</div>}
      </div>
    </div>
  );
}

function LeadDetail({ themeKey, lead, setOpenLead, team, branches, profile, isAdmin, allTasks, onStatus, onArchive, reload, cName, bName, showToast }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);

  const [tab, setTab] = useState("chat");
  const [local, setLocal] = useState(lead);
  const [chatText, setChatText] = useState("");
  const [noteText, setNoteText] = useState("");
  const [taskForm, setTaskForm] = useState({ assignedTo:"", purpose:"", dueAt:"" });

  const sendChat = async () => {
    if (!chatText.trim()) return;
    const msg = { text: chatText.trim(), by: profile?.name, byId: profile?.id, at: nowISO(), type:"chat" };
    const chat = [...(local.chat||[]), msg];
    setLocal(p=>({...p, chat})); setChatText("");
    await update(COLLECTIONS.leads, local.id, { chat });
    await logActivity(profile?.id, profile?.name, "lead এ message দিয়েছেন", local.name);
  };

  const addNote = async () => {
    if (!noteText.trim()) return;
    const note = { text: noteText.trim(), by: profile?.name, byId: profile?.id, at: nowISO() };
    const notes = [...(local.notes||[]), note];
    setLocal(p=>({...p, notes})); setNoteText("");
    await update(COLLECTIONS.leads, local.id, { notes });
    await logActivity(profile?.id, profile?.name, "lead এ note দিয়েছেন", local.name);
    showToast("📝 Note যোগ হয়েছে");
  };

  const addTask = async () => {
    if (!taskForm.assignedTo || !taskForm.purpose) { showToast("সব পূরণ করুন","err"); return; }
    const assignee = team.find(t=>t.id===taskForm.assignedTo);
    const task = {
      title: taskForm.purpose, purpose: taskForm.purpose, taskType:"Follow-up",
      assignees: [taskForm.assignedTo], assigneeNames: [assignee?.name],
      assignedTo: taskForm.assignedTo, assignedToName: assignee?.name,
      assignedBy: profile?.id, assignedByName: profile?.name,
      dueAt: taskForm.dueAt || null, priority:"Important",
      linkedType: "Lead", linkedId: local.id, linkedName: local.name,
      statusText: "নতুন task — শুরু হয়নি", finishedAt: null,
      history: [{ text:"Task তৈরি", by:profile?.name, at:nowISO() }],
      archived: false, source:"lead",
    };
    await add(COLLECTIONS.tasks, task);
    await logActivity(profile?.id, profile?.name, "task দিয়েছেন", `${assignee?.name} — ${taskForm.purpose}`);
    setTaskForm({ assignedTo:"", purpose:"", dueAt:"" });
    showToast("✅ Task assign হয়েছে");
    await reload();
  };

  const linkedTasks = (allTasks||[]).filter(t => t.linkedType==="Lead" && t.linkedId===local.id)
    .sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));

  const convertToClient = async () => {
    const clientData = {
      name: local.name, phone: local.phone, email: local.email,
      country: local.country, course: local.course,
      counselorId: local.counselorId, branchId: local.branchId,
      fromLeadId: local.id,
      chat: local.chat || [], notes: local.notes || [],
      applicationStage: 0, visaStage: 0, archived: false,
      createdBy: profile?.name,
    };
    const savedClient = await add(COLLECTIONS.clients, clientData);
    for (const t of linkedTasks) {
      await update(COLLECTIONS.tasks, t.id, { linkedType:"Client", linkedId: savedClient.id, linkedName: local.name });
    }
    await update(COLLECTIONS.leads, local.id, { status:"Converted", convertedAt: nowISO() });
    await logActivity(profile?.id, profile?.name, "lead কে Client করেছেন", local.name);
    showToast(`🎉 ${local.name} এখন Client! (chat+${linkedTasks.length}টি task সহ transfer হয়েছে)`);
    setTimeout(()=>{ setOpenLead(null); reload(); }, 1500);
  };

  const timeline = [
    ...(local.chat||[]).map(m=>({...m, kind:"chat"})),
    ...(local.notes||[]).map(m=>({...m, kind:"note"})),
  ].sort((a,b)=> new Date(a.at)-new Date(b.at));

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12, flexWrap:"wrap" }}>
        <button onClick={()=>{ setOpenLead(null); reload(); }} style={btn(C.muted,false,true)}>← ফিরে যান</button>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:800, fontSize:16 }}>{local.name}</div>
          <div style={{ fontSize:11, color:C.muted }}>{local.phone} · {local.country} · {local.course||"—"}</div>
        </div>
        <select value={local.status} onChange={e=>{ onStatus(local.id, e.target.value); setLocal(p=>({...p,status:e.target.value})); }} style={{ ...inp({ width:150 }), fontWeight:700, color:LEAD_STATUS_COLOR[local.status]||C.muted }}>
          {LEAD_STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
      </div>

      <div style={{ ...card({ padding:14, marginBottom:12 }) }}>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, fontSize:12 }}>
          <div><span style={{ color:C.muted }}>Branch:</span> {bName(local.branchId)}</div>
          <div><span style={{ color:C.muted }}>Counselor:</span> {cName(local.counselorId)}</div>
          <div><span style={{ color:C.muted }}>Source:</span> {local.source}</div>
          <div><span style={{ color:C.muted }}>Priority:</span> {local.priority}</div>
          <div><span style={{ color:C.muted }}>যোগ:</span> {fmtDate(local.createdAt)}</div>
        </div>
        {local.status!=="Converted" ? (
          <button onClick={convertToClient} style={{ ...btn(C.green,true), marginTop:12, width:"100%" }}>🎓 Convert to Client (chat+task সহ)</button>
        ) : (
          <div style={{ marginTop:12, padding:"8px 12px", background:`${C.green}18`, color:C.green, borderRadius:8, fontSize:12, fontWeight:700, textAlign:"center" }}>✅ এই lead Client হয়ে গেছে</div>
        )}
      </div>

      <div style={{ display:"flex", gap:4, marginBottom:12 }}>
        {[["chat","💬 Chat"],["notes","📝 Notes"],["task","🗂️ Task দিন"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={btn(k==="task"?C.purple:k==="notes"?C.yellow:C.accent2, tab===k, true)}>{l}</button>
        ))}
      </div>

      {(tab==="chat" || tab==="notes") && (
        <div style={{ ...card({ padding:14 }) }}>
          <div style={{ maxHeight:300, overflowY:"auto", marginBottom:12 }}>
            {timeline.length===0 && <div style={{ color:C.muted, fontSize:12, textAlign:"center", padding:20 }}>এখনো কোনো message/note নেই।</div>}
            {timeline.map((m,i)=>(
              <div key={i} style={{ marginBottom:8, display:"flex", justifyContent: m.byId===profile?.id ? "flex-end":"flex-start" }}>
                <div style={{ maxWidth:"75%", background: m.kind==="note" ? `${C.yellow}18` : (m.byId===profile?.id ? `${C.accent2}22` : C.card2), border: m.kind==="note"?`1px solid ${C.yellow}44`:"none", borderRadius:10, padding:"8px 12px" }}>
                  {m.kind==="note" && <span style={{ fontSize:9, color:C.yellow, fontWeight:700 }}>📝 NOTE</span>}
                  <div style={{ fontSize:13 }}>{m.text}</div>
                  <div style={{ fontSize:9, color:C.muted, marginTop:3 }}>{m.by} · {fmtDateTime(m.at)}</div>
                </div>
              </div>
            ))}
          </div>
          {tab==="chat" ? (
            <div style={{ display:"flex", gap:8 }}>
              <input value={chatText} onChange={e=>setChatText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendChat()} placeholder="Message লিখুন..." style={inp({ flex:1 })}/>
              <button onClick={sendChat} style={btn(C.accent2,true)}>পাঠান</button>
            </div>
          ) : (
            <div style={{ display:"flex", gap:8 }}>
              <input value={noteText} onChange={e=>setNoteText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addNote()} placeholder="Note লিখুন (team দেখবে)..." style={inp({ flex:1 })}/>
              <button onClick={addNote} style={btn(C.yellow,true)}>+ Note</button>
            </div>
          )}
        </div>
      )}

      {tab==="task" && (
        <div style={{ ...card({ padding:14 }) }}>
          <div style={{ fontWeight:700, color:C.purple, marginBottom:10 }}>🗂️ এই lead এর জন্য Task দিন</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>কাকে</div>
              <select value={taskForm.assignedTo} onChange={e=>setTaskForm(p=>({...p,assignedTo:e.target.value}))} style={inp()}>
                <option value="">— নির্বাচন —</option>
                {team.map(t=><option key={t.id} value={t.id}>{t.name} · {t.role}</option>)}
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>সময়সীমা</div><input type="datetime-local" value={taskForm.dueAt} onChange={e=>setTaskForm(p=>({...p,dueAt:e.target.value}))} style={inp()}/></div>
          </div>
          <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>কী কাজ *</div><textarea value={taskForm.purpose} onChange={e=>setTaskForm(p=>({...p,purpose:e.target.value}))} rows={2} style={inp({ resize:"vertical" })}/></div>
          <button onClick={addTask} style={btn(C.purple,true)}>✅ Task Assign করুন</button>

          {linkedTasks.length>0 && (
            <div style={{ marginTop:14 }}>
              <div style={{ fontSize:12, fontWeight:700, marginBottom:6 }}>দেওয়া Task সমূহ ({linkedTasks.length}):</div>
              {linkedTasks.map((t)=>(
                <div key={t.id} style={{ background:C.card2, borderRadius:8, padding:"8px 12px", marginBottom:6, fontSize:12 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:6 }}>
                    <span style={{ fontWeight:600 }}>{t.title||t.purpose}</span>
                    <span style={{ fontSize:10, fontWeight:700, color: t.finishedAt?C.green:C.yellow }}>{t.finishedAt?"✅ সম্পন্ন":"⏳ চলমান"}</span>
                  </div>
                  <div style={{ color:C.muted }}>→ {t.assigneeNames?.join(", ")||t.assignedToName} {t.taskType && `· 🏷️ ${t.taskType}`}</div>
                  <div style={{ fontSize:10, color:C.muted }}>{fmtDateTime(t.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
