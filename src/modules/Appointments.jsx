// VarsityOS · Appointments Module
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO, fmtDate, fmtDateTime } from "../lib/datamodel";

const PURPOSES_FALLBACK = ["General Counseling","Application Guidance","Visa Guidance","Document Review","Scholarship Discussion","Course Selection"];
const STATUSES = { pending:{label:"Pending",color:"#FFC107"}, confirmed:{label:"Confirmed",color:"#0080FF"}, completed:{label:"সম্পন্ন",color:"#4CAF50"}, cancelled:{label:"বাতিল",color:"#F44336"} };

const generateZoomLink = () => {
  const id = Math.floor(100000000 + Math.random()*900000000);
  return { meetingId: id, joinUrl: `https://zoom.us/j/${id}`, password: Math.random().toString(36).slice(2,8) };
};

export default function Appointments({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, isStudent, settings } = useAuth();
  const PURPOSES = settings?.appointmentPurposes || PURPOSES_FALLBACK;
  const canManage = isAdmin || isBranchManager || isTeamMember;

  const [loading, setLoading] = useState(true);
  const [appts, setAppts] = useState([]);
  const [branches, setBranches] = useState([]);
  const [team, setTeam] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [tab, setTab] = useState("upcoming");
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const BLANK = { name:"", phone:"", branchId:"", counselorId:"", date:"", time:"", type:"online", purpose:"General Counseling", notes:"" };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const [ap, br, pf] = await Promise.all([ getAll(COLLECTIONS.appointments), getAll(COLLECTIONS.branches), getAll(COLLECTIONS.profiles) ]);
    setAppts(ap.filter(a=>!a.archived));
    setBranches(br.filter(b=>!b.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const mine = useMemo(()=>{
    let list = appts;
    if (isTeamMember) list = list.filter(a=>a.counselorId===profile?.id);
    return list.sort((a,b)=> new Date(`${a.date}T${a.time||"00:00"}`) - new Date(`${b.date}T${b.time||"00:00"}`));
  }, [appts, isTeamMember, profile]);

  const now = new Date();
  const upcoming = mine.filter(a=> new Date(`${a.date}T${a.time||"00:00"}`) >= now && a.status!=="cancelled" && a.status!=="completed");
  const past = mine.filter(a=> new Date(`${a.date}T${a.time||"00:00"}`) < now || a.status==="completed" || a.status==="cancelled");
  const visible = tab==="upcoming" ? upcoming : tab==="past" ? past : mine;

  const soon = upcoming.filter(a=>{ const d = new Date(`${a.date}T${a.time||"00:00"}`) - now; return d>0 && d<=24*3600*1000; });

  const bName = (id)=>branches.find(b=>b.id===id)?.name||"—";
  const cName = (id)=>team.find(t=>t.id===id)?.name||"Unassigned";

  const book = async () => {
    if (!form.name.trim() || !form.date || !form.time) { showToast("নাম, তারিখ, সময় দিন","err"); return; }
    const data = {
      ...form,
      counselorId: isTeamMember ? profile.id : (form.counselorId || null),
      status: "pending", zoom: null, createdBy: profile?.name,
    };
    await add(COLLECTIONS.appointments, data);
    await logActivity(profile?.id, profile?.name, "appointment book করেছেন", form.name);
    setShowForm(false); setForm(BLANK);
    showToast("✅ Appointment request পাঠানো হয়েছে");
    await reload();
  };

  const setStatus = async (a, status) => {
    await update(COLLECTIONS.appointments, a.id, { status });
    await logActivity(profile?.id, profile?.name, "appointment status बदल", `${a.name} → ${status}`);
    showToast(`✅ ${STATUSES[status]?.label}`);
    await reload();
  };

  const doGenerateZoom = async (a) => {
    const zoom = generateZoomLink();
    await update(COLLECTIONS.appointments, a.id, { zoom, status: a.status==="pending"?"confirmed":a.status });
    showToast("🎥 Zoom link তৈরি হয়েছে");
    await reload();
  };

  const assignCounselor = async (a, counselorId) => {
    await update(COLLECTIONS.appointments, a.id, { counselorId });
    await reload();
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>📅 Appointments load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      {soon.length>0 && (
        <div style={{ ...card({ padding:12, marginBottom:14, border:`1px solid ${C.yellow}`, background:`${C.yellow}12` }) }}>
          <div style={{ fontWeight:700, color:C.yellow, fontSize:13 }}>🔔 {soon.length}টি appointment আগামী ২৪ ঘণ্টায়!</div>
          {soon.map(a=>(
            <div key={a.id} style={{ fontSize:12, color:C.text, marginTop:4 }}>{a.name} — {fmtDate(a.date)} {a.time} ({bName(a.branchId)})</div>
          ))}
        </div>
      )}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
        <div style={{ display:"flex", gap:4 }}>
          {[["upcoming",`⏳ আসন্ন (${upcoming.length})`],["past","✅ পুরনো"],["all","🌍 সব"]].map(([k,l])=>(
            <button key={k} onClick={()=>setTab(k)} style={btn(C.accent2, tab===k, true)}>{l}</button>
          ))}
        </div>
        <button onClick={()=>{ setShowForm(!showForm); setForm(BLANK); }} style={btn(C.accent, showForm)}>+ Appointment নিন</button>
      </div>

      {showForm && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.accent}` }) }}>
          <div style={{ fontWeight:700, color:C.accent, marginBottom:12 }}>📅 নতুন Appointment</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নাম *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ফোন</div><input value={form.phone} onChange={e=>setF("phone",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch</div>
              <select value={form.branchId} onChange={e=>setF("branchId",e.target.value)} style={inp()}>
                <option value="">— নির্বাচন —</option>
                {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ধরন</div>
              <select value={form.type} onChange={e=>setF("type",e.target.value)} style={inp()}>
                <option value="online">🎥 Online (Zoom)</option>
                <option value="in-person">🏢 In-person</option>
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>তারিখ *</div><input type="date" value={form.date} onChange={e=>setF("date",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>সময় *</div><input type="time" value={form.time} onChange={e=>setF("time",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>উদ্দেশ্য</div>
              <select value={form.purpose} onChange={e=>setF("purpose",e.target.value)} style={inp()}>{PURPOSES.map(p=><option key={p}>{p}</option>)}</select>
            </div>
            {!isTeamMember && <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Counselor (ঐচ্ছিক)</div>
              <select value={form.counselorId} onChange={e=>setF("counselorId",e.target.value)} style={inp()}>
                <option value="">— Unassigned —</option>
                {team.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>}
          </div>
          <div style={{ marginBottom:12 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নোট</div><textarea value={form.notes} onChange={e=>setF("notes",e.target.value)} rows={2} style={inp({ resize:"vertical" })}/></div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={book} style={btn(C.accent,true)}>✅ Book করুন</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {visible.map(a=>{
          const si = STATUSES[a.status]||STATUSES.pending;
          return (
            <div key={a.id} style={{ ...card({ padding:14, border:`1px solid ${si.color}44` }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:800, fontSize:14 }}>{a.name} {a.type==="online"?"🎥":"🏢"}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{fmtDate(a.date)} · {a.time} · {a.purpose}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{bName(a.branchId)} · {cName(a.counselorId)}</div>
                  {a.notes && <div style={{ fontSize:11, color:C.muted, marginTop:4, fontStyle:"italic" }}>"{a.notes}"</div>}
                </div>
                <span style={{ background:`${si.color}18`, color:si.color, borderRadius:20, padding:"3px 10px", fontSize:11, fontWeight:700, height:"fit-content" }}>{si.label}</span>
              </div>

              {a.zoom && (
                <div style={{ marginTop:10, background:`${C.accent2}12`, border:`1px solid ${C.accent2}33`, borderRadius:8, padding:"8px 12px" }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.accent2 }}>🎥 Zoom Meeting</div>
                  <a href={a.zoom.joinUrl} target="_blank" rel="noreferrer" style={{ fontSize:12, color:C.accent2 }}>{a.zoom.joinUrl}</a>
                  <div style={{ fontSize:10, color:C.muted }}>Meeting ID: {a.zoom.meetingId} · Password: {a.zoom.password}</div>
                </div>
              )}

              {canManage && (
                <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
                  {a.status==="pending" && <button onClick={()=>setStatus(a,"confirmed")} style={btn(C.accent2,false,true)}>✅ Confirm</button>}
                  {a.status!=="completed" && a.status!=="cancelled" && a.type==="online" && !a.zoom && <button onClick={()=>doGenerateZoom(a)} style={btn(C.purple,false,true)}>🎥 Zoom Generate</button>}
                  {a.status!=="completed" && a.status!=="cancelled" && <button onClick={()=>setStatus(a,"completed")} style={btn(C.green,false,true)}>✅ সম্পন্ন করুন</button>}
                  {a.status!=="cancelled" && a.status!=="completed" && <button onClick={()=>setStatus(a,"cancelled")} style={btn(C.red,false,true)}>❌ বাতিল</button>}
                  {!a.counselorId && (
                    <select onChange={e=>assignCounselor(a,e.target.value)} defaultValue="" style={inp({ width:140 })}>
                      <option value="" disabled>Assign করুন</option>
                      {team.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {visible.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো appointment নেই।</div>}
      </div>
    </div>
  );
}
