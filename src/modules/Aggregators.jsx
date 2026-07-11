// VarsityOS · Aggregator Management (Phase B)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, uploadFile, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO, fmtDateTime } from "../lib/datamodel";

const GENDERS = ["Male","Female","Other"];
const PLATFORMS = ["Email","WhatsApp","Skype","Zoom","Phone","Slack","Other"];

export default function Aggregators({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, can } = useAuth();
  const canManage = can("manageAggregators");
  const COMPANY_LIST = settings?.aggregatorCompanies || ["ApplyBoard","Edvoy","Study Reach","KC","Other"];

  const [loading, setLoading] = useState(true);
  const [aggregators, setAggregators] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [open, setOpen] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState(COMPANY_LIST[0]||"");
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const reload = async () => {
    const [ag, pf] = await Promise.all([ getAll(COLLECTIONS.aggregators), getAll(COLLECTIONS.profiles) ]);
    setAggregators(ag.filter(a=>!a.archived));
    setProfiles(pf.filter(p=>p.role==="aggregator"));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  if (!canManage) return <div style={{ textAlign:"center", padding:40, color:C.muted }}>⛔ আপনার এই পেজ দেখার অনুমতি নেই।</div>;

  const createCompany = async () => {
    if (!newName.trim()) return;
    if (aggregators.some(a=>a.name===newName)) { showToast("এই company আগে থেকেই আছে","err"); return; }
    await add(COLLECTIONS.aggregators, {
      name: newName, portalUrl:"", portalEmail:"", portalPassword:"",
      credentialHistory: [], commissionSheetFile: null, contacts: [],
      createdBy: profile?.name,
    });
    await logActivity(profile?.id, profile?.name, "Aggregator company যোগ", newName);
    showToast(`✅ ${newName} যোগ হয়েছে`);
    setShowAdd(false); await reload();
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🏛️ Aggregators load হচ্ছে...</div>;

  if (open) {
    const linkedLogins = profiles.filter(p=>p.aggregatorCompanyId===open.id);
    return <AggregatorDetail themeKey={themeKey} company={open} setOpen={setOpen} reload={reload} profile={profile}
      linkedLogins={linkedLogins} showToast={showToast}/>;
  }

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
        <div style={{ fontWeight:700, fontSize:15 }}>🏛️ Aggregators ({aggregators.length})</div>
        <button onClick={()=>{ setShowAdd(!showAdd); setNewName(COMPANY_LIST[0]||""); }} style={btn("#8B5CF6", showAdd)}>+ নতুন Company</button>
      </div>

      {showAdd && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:"1px solid #8B5CF6" }) }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Company নির্বাচন করুন (Settings → Lists এ নতুন যোগ করা যায়)</div>
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            <select value={newName} onChange={e=>setNewName(e.target.value)} style={inp({ flex:1, minWidth:150 })}>
              {COMPANY_LIST.map(c=><option key={c}>{c}</option>)}
            </select>
            <button onClick={createCompany} style={btn("#8B5CF6",true)}>✅ যোগ করুন</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {aggregators.map(a=>{
          const loginCount = profiles.filter(p=>p.aggregatorCompanyId===a.id).length;
          return (
            <div key={a.id} onClick={()=>setOpen(a)} style={{ ...card({ padding:14, cursor:"pointer" }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
                <div>
                  <div style={{ fontWeight:800, fontSize:15 }}>{a.name}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>
                    {a.portalEmail ? "🔐 Credential set" : "⚠️ Credential নেই"} · 👥 {(a.contacts||[]).length} contact · {loginCount} internal login
                  </div>
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  {a.commissionSheetFile && <span style={{ fontSize:10, color:C.green, background:`${C.green}18`, borderRadius:6, padding:"3px 8px" }}>📄 Commission Sheet</span>}
                </div>
              </div>
            </div>
          );
        })}
        {aggregators.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো Aggregator company যোগ করা হয়নি।</div>}
      </div>
    </div>
  );
}

function AggregatorDetail({ themeKey, company, setOpen, reload, profile, linkedLogins, showToast }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);

  const [local, setLocal] = useState(company);
  const [showPw, setShowPw] = useState(false);
  const [editingCred, setEditingCred] = useState(false);
  const [credForm, setCredForm] = useState({ portalUrl:local.portalUrl||"", portalEmail:local.portalEmail||"", portalPassword:local.portalPassword||"" });
  const [uploading, setUploading] = useState(false);

  const [showContactForm, setShowContactForm] = useState(false);
  const [editContactId, setEditContactId] = useState(null);
  const CONTACT_BLANK = { name:"", email:"", phone:"", gender:"Male", location:"", position:"", whatsappGroup:false, platform:"Email", comment:"" };
  const [contactForm, setContactForm] = useState(CONTACT_BLANK);

  const [showLoginForm, setShowLoginForm] = useState(false);
  const [editLoginId, setEditLoginId] = useState(null);
  const [showLoginPw, setShowLoginPw] = useState({});
  const LOGIN_BLANK = { name:"", position:"", phone:"", email:"", portalEmail:"", portalPassword:"", isAdmin:false };
  const [loginForm, setLoginForm] = useState(LOGIN_BLANK);

  const saveTeamLogin = async () => {
    if (!loginForm.name.trim()) { showToast("নাম দিন","err"); return; }
    let teamLogins;
    if (editLoginId) {
      teamLogins = (local.teamLogins||[]).map(l => l.id===editLoginId ? { ...loginForm, id:editLoginId } : l);
    } else {
      teamLogins = [...(local.teamLogins||[]), { ...loginForm, id: Date.now().toString(36), addedBy:profile?.name, addedAt:nowISO() }];
    }
    await update(COLLECTIONS.aggregators, local.id, { teamLogins });
    setLocal(p=>({ ...p, teamLogins }));
    setShowLoginForm(false); setEditLoginId(null); setLoginForm(LOGIN_BLANK);
    showToast("✅ Team Login সংরক্ষণ হয়েছে");
  };
  const removeTeamLogin = async (id) => {
    const teamLogins = (local.teamLogins||[]).filter(l=>l.id!==id);
    await update(COLLECTIONS.aggregators, local.id, { teamLogins });
    setLocal(p=>({ ...p, teamLogins }));
  };
  const startEditLogin = (l) => { setLoginForm(l); setEditLoginId(l.id); setShowLoginForm(true); };

  const saveCred = async () => {
    const history = [...(local.credentialHistory||[]), { changedBy:profile?.name, changedAt:nowISO(), note:"Portal credential আপডেট হয়েছে" }];
    const patch = { ...credForm, credentialHistory: history };
    await update(COLLECTIONS.aggregators, local.id, patch);
    setLocal(p=>({ ...p, ...patch }));
    setEditingCred(false);
    showToast("✅ Credential আপডেট হয়েছে (history তে লগ হয়েছে)");
  };

  const { can } = useAuth();
  const canSeeCommission = can("viewCommissionSheet");

  const [intakeInput, setIntakeInput] = useState("");
  const uploadCommissionSheet = async (file) => {
    if (!file) return;
    if (!intakeInput.trim()) { showToast("Intake লিখুন (যেমন: Fall 2026)","err"); return; }
    setUploading(true);
    try {
      const res = await uploadFile(`aggregators/${local.id}/commission`, file);
      const ext = (file.name.split(".").pop()||"").toLowerCase();
      const fileData = { id:Date.now().toString(36), url:res.url, name:res.name, format: ext==="pdf"?"PDF":"Excel", intake: intakeInput.trim(), uploadedAt:nowISO(), uploadedBy:profile?.name };
      const commissionSheets = [...(local.commissionSheets||[]), fileData];
      await update(COLLECTIONS.aggregators, local.id, { commissionSheets });
      setLocal(p=>({ ...p, commissionSheets }));
      setIntakeInput("");
      showToast("✅ Commission Sheet upload হয়েছে");
    } catch(e) { showToast("❌ Upload ব্যর্থ","err"); }
    setUploading(false);
  };
  const removeCommissionSheet = async (id) => {
    const commissionSheets = (local.commissionSheets||[]).filter(s=>s.id!==id);
    await update(COLLECTIONS.aggregators, local.id, { commissionSheets });
    setLocal(p=>({ ...p, commissionSheets }));
  };

  const [editingAgreement, setEditingAgreement] = useState(false);
  const [agreementDates, setAgreementDates] = useState({ startDate: local.agreement?.startDate||"", endDate: local.agreement?.endDate||"" });
  const [agreementUploading, setAgreementUploading] = useState(false);
  const uploadAgreement = async (file) => {
    setAgreementUploading(true);
    try {
      const res = await uploadFile(`aggregators/${local.id}/agreement`, file);
      const agreement = { fileUrl:res.url, fileName:res.name, startDate:agreementDates.startDate, endDate:agreementDates.endDate, uploadedAt:nowISO(), uploadedBy:profile?.name };
      await update(COLLECTIONS.aggregators, local.id, { agreement });
      setLocal(p=>({ ...p, agreement }));
      setEditingAgreement(false);
      showToast("✅ Agreement সংরক্ষণ হয়েছে");
    } catch(e) { showToast("❌ Upload ব্যর্থ","err"); }
    setAgreementUploading(false);
  };
  const daysUntilExpiry = local.agreement?.endDate ? Math.ceil((new Date(local.agreement.endDate)-new Date())/86400000) : null;

  const saveContact = async () => {
    if (!contactForm.name.trim()) { showToast("নাম দিন","err"); return; }
    let contacts;
    if (editContactId) {
      contacts = (local.contacts||[]).map(c => c.id===editContactId ? { ...contactForm, id:editContactId } : c);
    } else {
      contacts = [...(local.contacts||[]), { ...contactForm, id: Date.now().toString(36) }];
    }
    await update(COLLECTIONS.aggregators, local.id, { contacts });
    setLocal(p=>({ ...p, contacts }));
    setShowContactForm(false); setEditContactId(null); setContactForm(CONTACT_BLANK);
    showToast("✅ Contact সংরক্ষণ হয়েছে");
  };
  const removeContact = async (id) => {
    const contacts = (local.contacts||[]).filter(c=>c.id!==id);
    await update(COLLECTIONS.aggregators, local.id, { contacts });
    setLocal(p=>({ ...p, contacts }));
  };
  const startEditContact = (c) => { setContactForm(c); setEditContactId(c.id); setShowContactForm(true); };

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:14 }}>
        <button onClick={()=>{ setOpen(null); reload(); }} style={btn(C.muted,false,true)}>← ফিরে যান</button>
        <div style={{ fontWeight:800, fontSize:17 }}>🏛️ {local.name}</div>
      </div>

      <div style={{ ...card({ padding:16, marginBottom:14, border:"1px solid #8B5CF644" }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div style={{ fontWeight:700, fontSize:13, color:"#8B5CF6" }}>🔐 Portal Credential</div>
          {!editingCred && <button onClick={()=>{ setCredForm({ portalUrl:local.portalUrl||"", portalEmail:local.portalEmail||"", portalPassword:local.portalPassword||"" }); setEditingCred(true); }} style={btn(C.yellow,false,true)}>✏️ Edit</button>}
        </div>

        {editingCred ? (
          <div>
            <div style={{ marginBottom:8 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Portal URL</div><input value={credForm.portalUrl} onChange={e=>setCredForm(p=>({...p,portalUrl:e.target.value}))} placeholder="https://portal.applyboard.com" style={inp()}/></div>
            <div style={{ marginBottom:8 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Login Email</div><input value={credForm.portalEmail} onChange={e=>setCredForm(p=>({...p,portalEmail:e.target.value}))} style={inp()}/></div>
            <div style={{ marginBottom:12 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Password</div><input value={credForm.portalPassword} onChange={e=>setCredForm(p=>({...p,portalPassword:e.target.value}))} style={inp()}/></div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={saveCred} style={btn("#8B5CF6",true)}>✅ Save</button>
              <button onClick={()=>setEditingCred(false)} style={btn(C.muted)}>বাতিল</button>
            </div>
          </div>
        ) : (
          <div>
            {local.portalEmail ? (
              <div style={{ display:"flex", flexDirection:"column", gap:6, fontSize:13 }}>
                <div><span style={{ color:C.muted }}>Email:</span> {local.portalEmail}</div>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ color:C.muted }}>Password:</span> {showPw ? local.portalPassword : "••••••••"}
                  <button onClick={()=>setShowPw(!showPw)} style={{ background:"none", border:"none", cursor:"pointer", fontSize:14 }}>{showPw?"🙈":"👁️"}</button>
                </div>
                {local.portalUrl && <a href={local.portalUrl} target="_blank" rel="noreferrer" style={{ ...btn("#8B5CF6",true), textDecoration:"none", width:"fit-content", marginTop:6 }}>🚀 Portal এ যান</a>}
              </div>
            ) : (
              <div style={{ fontSize:12, color:C.muted }}>এখনো credential যোগ করা হয়নি।</div>
            )}
            {(local.credentialHistory||[]).length>0 && (
              <details style={{ marginTop:10 }}>
                <summary style={{ fontSize:11, color:C.muted, cursor:"pointer" }}>Credential পরিবর্তনের ইতিহাস ({local.credentialHistory.length})</summary>
                {local.credentialHistory.slice().reverse().map((h,i)=>(
                  <div key={i} style={{ fontSize:10, color:C.muted, padding:"4px 0", borderBottom:`1px solid ${C.border}` }}>{h.note} — {h.changedBy} · {fmtDateTime(h.changedAt)}</div>
                ))}
              </details>
            )}
          </div>
        )}
      </div>

      <div style={{ ...card({ padding:16, marginBottom:14 }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div style={{ fontWeight:700, fontSize:13 }}>👥 আমাদের Team Login ({(local.teamLogins||[]).length})</div>
          <button onClick={()=>{ setLoginForm(LOGIN_BLANK); setEditLoginId(null); setShowLoginForm(!showLoginForm); }} style={btn(C.accent2, showLoginForm)}>+ যোগ করুন</button>
        </div>
        <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>এই company যাদের পোর্টাল credential দিয়েছে (counselor সহ) — Aggregator যেন সহজে চিনতে ও যোগাযোগ করতে পারে।</div>

        {showLoginForm && (
          <div style={{ background:C.card2, borderRadius:10, padding:14, marginBottom:12 }}>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:8, marginBottom:10 }}>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>নাম *</div><input value={loginForm.name} onChange={e=>setLoginForm(p=>({...p,name:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>পদবি</div><input value={loginForm.position} onChange={e=>setLoginForm(p=>({...p,position:e.target.value}))} placeholder="Counselor / Admission..." style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>ফোন</div><input value={loginForm.phone} onChange={e=>setLoginForm(p=>({...p,phone:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>ইমেইল</div><input value={loginForm.email} onChange={e=>setLoginForm(p=>({...p,email:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Portal Login Email</div><input value={loginForm.portalEmail} onChange={e=>setLoginForm(p=>({...p,portalEmail:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Portal Password</div><input value={loginForm.portalPassword} onChange={e=>setLoginForm(p=>({...p,portalPassword:e.target.value}))} style={inp()}/></div>
            </div>
            <label style={{ display:"flex", gap:6, alignItems:"center", cursor:"pointer", fontSize:12, marginBottom:10 }}><input type="checkbox" checked={loginForm.isAdmin} onChange={e=>setLoginForm(p=>({...p,isAdmin:e.target.checked}))}/> ⭐ Admin-level (commission sheet + সব তথ্য দেখতে পায়)</label>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={saveTeamLogin} style={btn(C.accent,true)}>✅ Save</button>
              <button onClick={()=>{ setShowLoginForm(false); setEditLoginId(null); }} style={btn(C.muted)}>বাতিল</button>
            </div>
          </div>
        )}

        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {(local.teamLogins||[]).map(l=>(
            <div key={l.id} style={{ background:C.card2, borderRadius:8, padding:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                <div style={{ flex:1, minWidth:140 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{l.name} {l.isAdmin && <span style={{ fontSize:9, color:C.yellow, background:`${C.yellow}18`, borderRadius:5, padding:"1px 6px", marginLeft:4 }}>⭐ Admin</span>}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{l.position||"—"}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:3 }}>Portal: {l.portalEmail||"—"} {l.portalEmail && (
                    <>· {showLoginPw[l.id]?l.portalPassword:"••••••"} <button onClick={()=>setShowLoginPw(p=>({...p,[l.id]:!p[l.id]}))} style={{ background:"none", border:"none", cursor:"pointer" }}>{showLoginPw[l.id]?"🙈":"👁️"}</button></>
                  )}</div>
                </div>
                <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                  {l.phone && <a href={`tel:${l.phone}`} style={{ textDecoration:"none", fontSize:15 }}>📞</a>}
                  {l.phone && <a href={`https://wa.me/${l.phone.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" style={{ textDecoration:"none", fontSize:15 }}>💬</a>}
                  {l.email && <a href={`mailto:${l.email}`} style={{ textDecoration:"none", fontSize:15 }}>✉️</a>}
                  <button onClick={()=>startEditLogin(l)} style={btn(C.yellow,false,true)}>✏️</button>
                  <button onClick={()=>removeTeamLogin(l.id)} style={btn(C.red,false,true)}>✕</button>
                </div>
              </div>
            </div>
          ))}
          {(local.teamLogins||[]).length===0 && <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:12 }}>কোনো Team Login যোগ করা হয়নি।</div>}
        </div>
      </div>

      {canSeeCommission && (
      <div style={{ ...card({ padding:16, marginBottom:14 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>📄 Commission Sheet ({(local.commissionSheets||[]).length})</div>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
          <input value={intakeInput} onChange={e=>setIntakeInput(e.target.value)} placeholder="Intake লিখুন (Fall 2026)..." style={inp({ flex:1, minWidth:140 })}/>
          <label style={{ ...btn(C.orange,true), cursor:"pointer" }}>{uploading?"⏳ আপলোড হচ্ছে...":"📤 Upload (PDF/Excel)"}<input type="file" accept=".pdf,.xlsx,.xls" style={{ display:"none" }} onChange={e=>e.target.files[0]&&uploadCommissionSheet(e.target.files[0])}/></label>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {(local.commissionSheets||[]).slice().reverse().map(s=>(
            <div key={s.id} style={{ display:"flex", alignItems:"center", gap:8, background:C.card2, borderRadius:8, padding:"8px 12px", flexWrap:"wrap" }}>
              <span style={{ fontSize:10, fontWeight:700, color:C.accent2, background:`${C.accent2}18`, borderRadius:5, padding:"2px 7px" }}>{s.intake}</span>
              <span style={{ fontSize:11, color:C.muted }}>{s.format}</span>
              <a href={s.url} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,false,true), textDecoration:"none" }}>⬇ Download</a>
              <span style={{ fontSize:10, color:C.muted }}>{fmtDateTime(s.uploadedAt)} · {s.uploadedBy}</span>
              <button onClick={()=>removeCommissionSheet(s.id)} style={{ marginLeft:"auto", background:"none", border:"none", color:C.red, cursor:"pointer" }}>✕</button>
            </div>
          ))}
          {(local.commissionSheets||[]).length===0 && <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:10 }}>কোনো Commission Sheet upload করা হয়নি।</div>}
        </div>
      </div>
      )}

      {canSeeCommission && (
      <div style={{ ...card({ padding:16, marginBottom:14, border: daysUntilExpiry!=null && daysUntilExpiry<60 ? `1px solid ${C.red}` : undefined }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div style={{ fontWeight:700, fontSize:13 }}>📝 Agreement</div>
          <button onClick={()=>{ setAgreementDates({ startDate: local.agreement?.startDate||"", endDate: local.agreement?.endDate||"" }); setEditingAgreement(!editingAgreement); }} style={btn(C.yellow,false,true)}>{local.agreement?"🔄 Replace":"+ Upload"}</button>
        </div>
        {daysUntilExpiry!=null && (
          daysUntilExpiry < 0 ? <div style={{ fontSize:12, color:C.red, fontWeight:700, marginBottom:8 }}>⚠️ Agreement মেয়াদ শেষ হয়ে গেছে ({Math.abs(daysUntilExpiry)} দিন আগে)!</div>
          : daysUntilExpiry < 60 ? <div style={{ fontSize:12, color:C.yellow, fontWeight:700, marginBottom:8 }}>🔔 মেয়াদ শেষ হতে আর {daysUntilExpiry} দিন বাকি</div>
          : <div style={{ fontSize:11, color:C.muted, marginBottom:8 }}>মেয়াদ শেষ হতে {daysUntilExpiry} দিন বাকি</div>
        )}
        {editingAgreement ? (
          <div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>শুরুর তারিখ</div><input type="date" value={agreementDates.startDate} onChange={e=>setAgreementDates(p=>({...p,startDate:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>শেষের তারিখ</div><input type="date" value={agreementDates.endDate} onChange={e=>setAgreementDates(p=>({...p,endDate:e.target.value}))} style={inp()}/></div>
            </div>
            <label style={{ ...btn(C.accent,true), cursor:"pointer", display:"inline-block" }}>{agreementUploading?"⏳...":"📤 Agreement File (PDF) Upload করুন"}<input type="file" accept=".pdf" style={{ display:"none" }} onChange={e=>e.target.files[0]&&uploadAgreement(e.target.files[0])}/></label>
            <button onClick={()=>setEditingAgreement(false)} style={{ ...btn(C.muted), marginLeft:8 }}>বাতিল</button>
          </div>
        ) : local.agreement ? (
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <a href={local.agreement.fileUrl} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,true), textDecoration:"none" }}>⬇ দেখুন</a>
            <span style={{ fontSize:11, color:C.muted }}>{local.agreement.startDate} → {local.agreement.endDate}</span>
          </div>
        ) : (
          <div style={{ fontSize:12, color:C.muted }}>এখনো কোনো agreement upload করা হয়নি।</div>
        )}
      </div>
      )}

      <div style={{ ...card({ padding:16, marginBottom:14 }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div style={{ fontWeight:700, fontSize:13 }}>👥 Contact Person ({(local.contacts||[]).length})</div>
          <button onClick={()=>{ setContactForm(CONTACT_BLANK); setEditContactId(null); setShowContactForm(!showContactForm); }} style={btn(C.accent2, showContactForm)}>+ যোগ করুন</button>
        </div>

        {showContactForm && (
          <div style={{ background:C.card2, borderRadius:10, padding:14, marginBottom:12 }}>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:8, marginBottom:10 }}>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>নাম *</div><input value={contactForm.name} onChange={e=>setContactForm(p=>({...p,name:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Email</div><input value={contactForm.email} onChange={e=>setContactForm(p=>({...p,email:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>ফোন</div><input value={contactForm.phone} onChange={e=>setContactForm(p=>({...p,phone:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Gender</div><select value={contactForm.gender} onChange={e=>setContactForm(p=>({...p,gender:e.target.value}))} style={inp()}>{GENDERS.map(g=><option key={g}>{g}</option>)}</select></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Location</div><input value={contactForm.location} onChange={e=>setContactForm(p=>({...p,location:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>পদবি</div><input value={contactForm.position} onChange={e=>setContactForm(p=>({...p,position:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>যোগাযোগ Platform</div><select value={contactForm.platform} onChange={e=>setContactForm(p=>({...p,platform:e.target.value}))} style={inp()}>{PLATFORMS.map(p=><option key={p}>{p}</option>)}</select></div>
            </div>
            <label style={{ display:"flex", gap:6, alignItems:"center", cursor:"pointer", fontSize:12, marginBottom:8 }}><input type="checkbox" checked={contactForm.whatsappGroup} onChange={e=>setContactForm(p=>({...p,whatsappGroup:e.target.checked}))}/> WhatsApp Group আছে</label>
            <div style={{ marginBottom:10 }}><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Comment</div><textarea value={contactForm.comment} onChange={e=>setContactForm(p=>({...p,comment:e.target.value}))} rows={2} style={inp({ resize:"vertical" })}/></div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={saveContact} style={btn(C.accent,true)}>✅ Save</button>
              <button onClick={()=>{ setShowContactForm(false); setEditContactId(null); }} style={btn(C.muted)}>বাতিল</button>
            </div>
          </div>
        )}

        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {(local.contacts||[]).map(c=>(
            <div key={c.id} style={{ background:C.card2, borderRadius:8, padding:12 }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:6 }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:13 }}>{c.name} <span style={{ fontSize:10, color:C.muted }}>{c.position && `· ${c.position}`}</span></div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{c.email} · {c.phone} · {c.location}</div>
                  <div style={{ fontSize:10, color:C.muted, marginTop:2 }}>{c.gender} · 📡 {c.platform} {c.whatsappGroup && "· 💬 WhatsApp Group ✓"}</div>
                  {c.comment && <div style={{ fontSize:11, color:C.text, marginTop:4, fontStyle:"italic" }}>"{c.comment}"</div>}
                </div>
                <div style={{ display:"flex", gap:5 }}>
                  <button onClick={()=>startEditContact(c)} style={btn(C.yellow,false,true)}>✏️</button>
                  <button onClick={()=>removeContact(c.id)} style={btn(C.red,false,true)}>✕</button>
                </div>
              </div>
            </div>
          ))}
          {(local.contacts||[]).length===0 && <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:12 }}>কোনো contact person যোগ করা হয়নি।</div>}
        </div>
      </div>

      <div style={{ ...card({ padding:16 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>🔑 এই Company এর Internal Login ({linkedLogins.length})</div>
        {linkedLogins.length===0 ? (
          <div style={{ fontSize:12, color:C.muted }}>কোনো login account link করা নেই। Team menu থেকে "Aggregator" role এর account তৈরি করে এই company তে link করুন।</div>
        ) : (
          linkedLogins.map(p=>(
            <div key={p.id} style={{ fontSize:12, padding:"5px 0", borderBottom:`1px solid ${C.border}` }}>{p.name} — {p.email}</div>
          ))
        )}
      </div>
    </div>
  );
}
