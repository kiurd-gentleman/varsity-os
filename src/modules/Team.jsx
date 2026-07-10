// VarsityOS · Team Module
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, set, uploadFile, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, ROLES, nowISO } from "../lib/datamodel";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";

export default function Team({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager } = useAuth();
  const agreementRefs = useRef({});
  const [uploadingId, setUploadingId] = useState(null);

  const uploadAgreement = async (memberId, file) => {
    if (!file) return;
    setUploadingId(memberId);
    try {
      const res = await uploadFile(`agreements/partners/${memberId}`, file);
      await update(COLLECTIONS.profiles, memberId, {
        agreementFile: { url: res.url, name: res.name, uploadedAt: nowISO(), uploadedBy: profile?.name },
      });
      showToast("✅ Agreement আপলোড হয়েছে");
      await reload();
    } catch (e) { showToast("❌ Upload ব্যর্থ হয়েছে","err"); }
    setUploadingId(null);
  };

  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState(null);
  const [creating, setCreating] = useState(false);
  const [roleFilter, setRoleFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const positions = settings?.positions || ["Counselor","Admission Officer","Visa Officer"];

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),4000); };

  const BLANK = { name:"", email:"", phone:"", password:"", role:"team_member", position:"Counselor", branch:"", salary:"" };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const [pf, br, ld, cl] = await Promise.all([
      getAll(COLLECTIONS.profiles), getAll(COLLECTIONS.branches),
      getAll(COLLECTIONS.leads), getAll(COLLECTIONS.clients),
    ]);
    setMembers(pf.filter(p=>p.role!=="student" && !p.archived));
    setBranches(br.filter(b=>!b.archived));
    setLeads(ld.filter(l=>!l.archived));
    setClients(cl.filter(c=>!c.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const createMember = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      showToast("নাম, email, password দিন","err"); return;
    }
    if (form.password.length < 6) { showToast("Password অন্তত ৬ অক্ষর","err"); return; }
    setCreating(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
      await set(COLLECTIONS.profiles, cred.user.uid, {
        name: form.name, email: form.email.trim(), phone: form.phone,
        role: form.role, position: form.position,
        branch: form.branch || (branches[0]?.id||""),
        salary: form.salary ? Number(form.salary) : 0,
        active: true, archived: false, createdBy: profile?.name,
      });
      await logActivity(profile?.id, profile?.name, "নতুন team member যোগ", form.name);
      showToast(`✅ ${form.name} যোগ হয়েছে! এখন সে login করতে পারবে।`);
      setShowForm(false); setForm(BLANK);
      await reload();
    } catch (e) {
      const code = e?.code||"";
      if (code.includes("email-already-in-use")) showToast("❌ এই email আগে থেকে আছে","err");
      else if (code.includes("invalid-email")) showToast("❌ email সঠিক নয়","err");
      else showToast("❌ "+(e?.message||"সমস্যা"),"err");
    }
    setCreating(false);
  };

  const doArchive = async (id) => {
    await update(COLLECTIONS.profiles, id, { archived:true, active:false });
    showToast("Member archive হয়েছে");
    await reload();
  };
  const toggleActive = async (m) => {
    await update(COLLECTIONS.profiles, m.id, { active: !m.active });
    await reload();
  };

  const startEdit = (m) => {
    setEditingId(m.id);
    setEditForm({ name:m.name||"", phone:m.phone||"", role:m.role, position:m.position||positions[0], branch:m.branch||"", salary:m.salary||"" });
  };
  const saveEdit = async () => {
    if (!editForm.name.trim()) { showToast("নাম দিন","err"); return; }
    await update(COLLECTIONS.profiles, editingId, {
      name: editForm.name, phone: editForm.phone, role: editForm.role,
      position: editForm.position, branch: editForm.branch,
      salary: editForm.salary ? Number(editForm.salary) : 0,
    });
    showToast("✅ আপডেট হয়েছে");
    setEditingId(null); setEditForm(null);
    await reload();
  };

  const bName = (id)=>branches.find(b=>b.id===id)?.name||"—";

  const roleCounts = members.reduce((acc,m)=>{ acc[m.role]=(acc[m.role]||0)+1; return acc; }, {});
  const visibleMembers = roleFilter==="all" ? members : members.filter(m=>m.role===roleFilter);
  const FILTER_ROLES = ["admin","branch_manager","team_member","intern","partner","aggregator"];

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>👥 Team load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13, maxWidth:300 }}>{toast.msg}</div>}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
        <div style={{ fontWeight:700, fontSize:15 }}>👥 Team ({members.length})</div>
        {isAdmin && <button onClick={()=>{ setShowForm(!showForm); setForm(BLANK); }} style={btn(C.accent2, showForm)}>+ নতুন Member</button>}
      </div>

      {showForm && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.accent2}` }) }}>
          <div style={{ fontWeight:700, color:C.accent2, marginBottom:6 }}>+ নতুন Team Member</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>যোগ করলে এই email+password দিয়ে সে login করতে পারবে।</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:12 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নাম *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Email *</div><input value={form.email} onChange={e=>setF("email",e.target.value)} placeholder="member@studentcouncil.com" style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ফোন</div><input value={form.phone} onChange={e=>setF("phone",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Password * (৬+ অক্ষর)</div><input type="text" value={form.password} onChange={e=>setF("password",e.target.value)} placeholder="password" style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Role</div>
              <select value={form.role} onChange={e=>setF("role",e.target.value)} style={inp()}>
                <option value="team_member">Team Member</option>
                <option value="branch_manager">Branch Manager</option>
                <option value="intern">Intern</option>
                <option value="partner">Partner (Smart Partner)</option>
                <option value="aggregator">Aggregator</option>
                {isAdmin && <option value="admin">Admin</option>}
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>পদবি (Position)</div>
              <select value={form.position} onChange={e=>setF("position",e.target.value)} style={inp()}>
                {positions.map(p=><option key={p}>{p}</option>)}
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch</div>
              <select value={form.branch} onChange={e=>setF("branch",e.target.value)} style={inp()}>
                <option value="">— নির্বাচন —</option>
                {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>মাসিক বেতন (BDT)</div><input type="number" value={form.salary} onChange={e=>setF("salary",e.target.value)} placeholder="25000" style={inp()}/></div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={createMember} disabled={creating} style={{ ...btn(C.accent,true), opacity:creating?0.6:1 }}>{creating?"⏳ তৈরি হচ্ছে...":"✅ Account তৈরি করুন"}</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
        <button onClick={()=>setRoleFilter("all")} style={{ padding:"6px 12px", borderRadius:20, border:`1px solid ${roleFilter==="all"?C.accent:C.border}`, background:roleFilter==="all"?C.accent:"transparent", color:roleFilter==="all"?"#fff":C.text, fontSize:11, cursor:"pointer", fontFamily:"inherit", fontWeight:700 }}>সব ({members.length})</button>
        {FILTER_ROLES.filter(r=>roleCounts[r]).map(r=>{
          const rInfo = ROLES[r] || { label:r, color:C.muted };
          return (
            <button key={r} onClick={()=>setRoleFilter(r)} style={{ padding:"6px 12px", borderRadius:20, border:`1px solid ${roleFilter===r?rInfo.color:C.border}`, background:roleFilter===r?rInfo.color:"transparent", color:roleFilter===r?"#fff":rInfo.color, fontSize:11, cursor:"pointer", fontFamily:"inherit", fontWeight:700 }}>{rInfo.label} ({roleCounts[r]})</button>
          );
        })}
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {members.length===0 && (
          <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>
            শুধু আপনি (Admin) আছেন।<br/>
            <span style={{ fontSize:11 }}>"+ নতুন Member" চেপে counselor/team যোগ করুন।</span>
          </div>
        )}
        {visibleMembers.map(m=>{
          const rInfo = ROLES[m.role] || { label:m.role, color:C.muted };
          const isEditing = editingId === m.id;
          return (
            <div key={m.id} style={{ ...card({ padding:14, opacity:m.active===false?0.5:1 }) }}>
              {isEditing ? (
                <div>
                  <div style={{ fontWeight:700, color:C.accent2, marginBottom:10, fontSize:13 }}>✏️ {m.name} — Edit করুন</div>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:8, marginBottom:10 }}>
                    <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>নাম</div><input value={editForm.name} onChange={e=>setEditForm(p=>({...p,name:e.target.value}))} style={inp()}/></div>
                    <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>ফোন</div><input value={editForm.phone} onChange={e=>setEditForm(p=>({...p,phone:e.target.value}))} style={inp()}/></div>
                    <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Role</div>
                      <select value={editForm.role} onChange={e=>setEditForm(p=>({...p,role:e.target.value}))} style={inp()}>
                        <option value="team_member">Team Member</option>
                        <option value="branch_manager">Branch Manager</option>
                        <option value="intern">Intern</option>
                        <option value="partner">Partner</option>
                        <option value="aggregator">Aggregator</option>
                        {isAdmin && <option value="admin">Admin</option>}
                      </select>
                    </div>
                    <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>পদবি</div>
                      <select value={editForm.position} onChange={e=>setEditForm(p=>({...p,position:e.target.value}))} style={inp()}>{positions.map(p=><option key={p}>{p}</option>)}</select>
                    </div>
                    <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Branch</div>
                      <select value={editForm.branch} onChange={e=>setEditForm(p=>({...p,branch:e.target.value}))} style={inp()}>
                        <option value="">— নির্বাচন —</option>
                        {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
                      </select>
                    </div>
                    <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>বেতন (BDT)</div><input type="number" value={editForm.salary} onChange={e=>setEditForm(p=>({...p,salary:e.target.value}))} style={inp()}/></div>
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    <button onClick={saveEdit} style={btn(C.accent,true,true)}>✅ Save</button>
                    <button onClick={()=>{ setEditingId(null); setEditForm(null); }} style={btn(C.muted,false,true)}>বাতিল</button>
                  </div>
                </div>
              ) : (
              <div style={{ display:"flex", alignItems:"center", gap:12, flexWrap:"wrap" }}>
              <div style={{ width:42, height:42, borderRadius:"50%", background:`linear-gradient(135deg,${C.accent2},${C.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, color:"#fff", flexShrink:0 }}>
                {(m.name||"?")[0].toUpperCase()}
              </div>
              <div style={{ flex:1, minWidth:140 }}>
                <div style={{ fontWeight:700 }}>{m.name} {m.id===profile?.id && <span style={{ fontSize:10, color:C.accent }}>(আপনি)</span>}</div>
                <div style={{ fontSize:11, color:C.muted }}>{m.email} · {m.phone||"—"}</div>
                <div style={{ fontSize:11, color:C.muted }}>{m.position||"—"} · {bName(m.branch)}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:11, fontWeight:700, color:rInfo.color }}>{rInfo.label}</div>
                <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                  {leads.filter(l=>l.counselorId===m.id).length} leads · {clients.filter(c=>c.counselorId===m.id).length} clients
                </div>
                {m.active===false && <div style={{ fontSize:10, color:C.red }}>নিষ্ক্রিয়</div>}
              </div>
              {m.role === "partner" && (
                <div style={{ display:"flex", flexDirection:"column", gap:4, alignItems:"flex-end" }}>
                  <div style={{ fontSize:9, color:C.muted }}>📄 Agreement</div>
                  {m.agreementFile ? (
                    <div style={{ display:"flex", gap:4 }}>
                      <a href={m.agreementFile.url} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,false,true), textDecoration:"none" }}>⬇ Download</a>
                      {isAdmin && <button onClick={()=>agreementRefs.current[m.id]?.click()} style={btn(C.yellow,false,true)}>🔄</button>}
                    </div>
                  ) : (
                    isAdmin && <button onClick={()=>agreementRefs.current[m.id]?.click()} disabled={uploadingId===m.id} style={btn(C.orange,false,true)}>{uploadingId===m.id?"⏳":"📤 Upload"}</button>
                  )}
                  {isAdmin && <input ref={el=>agreementRefs.current[m.id]=el} type="file" accept=".pdf" style={{ display:"none" }} onChange={e=>e.target.files[0]&&uploadAgreement(m.id, e.target.files[0])}/>}
                </div>
              )}
              {isAdmin && (
                <div style={{ display:"flex", gap:4, flexDirection:"column" }}>
                  <button onClick={()=>startEdit(m)} style={btn(C.accent2,false,true)}>✏️ Edit</button>
                  {m.id!==profile?.id && <>
                    <button onClick={()=>toggleActive(m)} style={btn(m.active===false?C.green:C.yellow,false,true)}>{m.active===false?"সক্রিয়":"নিষ্ক্রিয়"}</button>
                    <button onClick={()=>doArchive(m.id)} style={btn(C.muted,false,true)}>📦</button>
                  </>}
                </div>
              )}
              </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
