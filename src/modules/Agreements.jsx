// VarsityOS · Agreement Management (Blueprint Phase 3b — Dashboard + Creation Flow)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, uploadFile, logActivity } from "../lib/firestore-helpers";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../lib/firebase";
import { COLLECTIONS, nowISO, fmtDate, fmtDateTime } from "../lib/datamodel";
import { fillTemplate, extractPlaceholders, generateAgreementPDF } from "../lib/agreementEngine";
import { saveVersion, getVersionHistory } from "../lib/versionControl";

export default function Agreements({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, can } = useAuth();
  const canManage = isAdmin || isBranchManager || can("manageAgreements");

  const [loading, setLoading] = useState(true);
  const [agreements, setAgreements] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [clients, setClients] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showNewModal, setShowNewModal] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [historyFor, setHistoryFor] = useState(null);
  const [historyEntries, setHistoryEntries] = useState([]);

  const reload = async () => {
    const [ag, tpl, cl, pf] = await Promise.all([
      getAll(COLLECTIONS.agreements), getAll(COLLECTIONS.agreementTemplates),
      getAll(COLLECTIONS.clients), getAll(COLLECTIONS.profiles),
    ]);
    setAgreements(ag.filter(a=>!a.archived));
    setTemplates(tpl.filter(t=>!t.archived));
    setClients(cl.filter(c=>!c.archived));
    setProfiles(pf);
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const derivedStatus = (a) => {
    if (a.status === "draft") return "draft";
    if (a.expiryDate && new Date(a.expiryDate) < new Date()) return "expired";
    return "active";
  };
  const daysToExpiry = (a) => a.expiryDate ? Math.ceil((new Date(a.expiryDate)-new Date())/86400000) : null;

  const total = agreements.length;
  const activeCount = agreements.filter(a=>derivedStatus(a)==="active").length;
  const draftCount = agreements.filter(a=>derivedStatus(a)==="draft").length;
  const expiredCount = agreements.filter(a=>derivedStatus(a)==="expired").length;
  const expiringSoon = agreements.filter(a=>{ const d=daysToExpiry(a); return d!=null && d>=0 && d<=90 && derivedStatus(a)==="active"; }).length;
  const thisMonthSigned = agreements.filter(a=>{
    if (!a.createdAt) return false;
    const d = new Date(a.createdAt); const now = new Date();
    return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear();
  }).length;

  const filtered = agreements.filter(a => {
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      const hay = `${a.name} ${a.assignedToName} ${a.agreementNumber||""} ${a.category||""}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    if (typeFilter!=="all" && a.assignedToType!==typeFilter) return false;
    if (statusFilter!=="all" && derivedStatus(a)!==statusFilter) return false;
    return true;
  }).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));

  const openHistory = async (agreementId) => {
    setHistoryFor(agreementId);
    const h = await getVersionHistory(agreementId);
    setHistoryEntries(h);
  };

  const archiveAgreement = async (a) => {
    await update(COLLECTIONS.agreements, a.id, { archived: true });
    await logActivity(profile?.id, profile?.name, "Agreement archive", a.name);
    showToast("🗑️ Archive করা হয়েছে");
    setOpenMenuId(null);
    await reload();
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>📄 Agreements load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:"#E91E63", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))", gap:8, marginBottom:16 }}>
        <KPI C={C} label="📄 মোট" value={total} color={C.accent2}/>
        <KPI C={C} label="✅ Active" value={activeCount} color={C.green}/>
        <KPI C={C} label="📝 Draft" value={draftCount} color={C.muted}/>
        <KPI C={C} label="⚠️ ৯০ দিনে শেষ" value={expiringSoon} color={C.yellow}/>
        <KPI C={C} label="❌ Expired" value={expiredCount} color={C.red}/>
        <KPI C={C} label="📊 এই মাসে তৈরি" value={thisMonthSigned} color="#E91E63"/>
      </div>

      <div style={{ ...card({ padding:12, marginBottom:14, display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }) }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 নাম/Assigned To/Agreement No..." style={inp({ flex:1, minWidth:160 })}/>
        <select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)} style={inp({ width:130 })}>
          <option value="all">সব Category</option>
          {["Student","Agent","Partner","University","Vendor","Employee"].map(t=><option key={t} value={t}>{t}</option>)}
        </select>
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} style={inp({ width:120 })}>
          <option value="all">সব Status</option>
          <option value="draft">Draft</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
        </select>
        {canManage && <button onClick={()=>setShowNewModal(true)} style={btn("#E91E63",true)}>➕ New Agreement</button>}
      </div>

      <div style={{ fontSize:12, color:C.muted, marginBottom:10 }}>{filtered.length}টি agreement</div>

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {filtered.map(a=>{
          const st = derivedStatus(a);
          const dLeft = daysToExpiry(a);
          const stColor = st==="active"?C.green:st==="expired"?C.red:C.muted;
          return (
            <div key={a.id} style={{ ...card({ padding:14, border:`1px solid ${stColor}44`, position:"relative" }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:800, fontSize:14 }}>{a.name}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{a.category} · {a.type} · v{a.currentVersion||1}</div>
                  <div style={{ fontSize:11, color:C.muted }}>👤 {a.assignedToType}: {a.assignedToName}</div>
                  {a.expiryDate && <div style={{ fontSize:11, color: dLeft<0?C.red:dLeft<30?C.yellow:C.muted, marginTop:2 }}>
                    {dLeft<0 ? `⚠️ ${Math.abs(dLeft)} দিন আগে expire হয়েছে` : `📅 ${fmtDate(a.expiryDate)} এ expire (${dLeft} দিন বাকি)`}
                  </div>}
                </div>
                <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
                  <span style={{ fontSize:10, fontWeight:700, color:stColor, background:`${stColor}18`, borderRadius:20, padding:"3px 10px" }}>
                    {st==="active"?"✅ Active":st==="expired"?"❌ Expired":"📝 Draft"}
                  </span>
                  <div style={{ display:"flex", gap:6 }}>
                    {a.currentFileUrl && <a href={a.currentFileUrl} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,false,true), textDecoration:"none" }}>⬇</a>}
                    <button onClick={()=>setOpenMenuId(openMenuId===a.id?null:a.id)} style={btn(C.muted,false,true)}>⋮</button>
                  </div>
                </div>
              </div>
              {openMenuId===a.id && (
                <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${C.border}`, display:"flex", gap:8, flexWrap:"wrap" }}>
                  <button onClick={()=>openHistory(a.id)} style={btn(C.accent2,false,true)}>📜 Version History</button>
                  {canManage && <button onClick={()=>archiveAgreement(a)} style={btn(C.red,false,true)}>🗑️ Archive</button>}
                </div>
              )}
            </div>
          );
        })}
        {filtered.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো Agreement পাওয়া যায়নি।</div>}
      </div>

      {historyFor && (
        <div onClick={()=>setHistoryFor(null)} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:400, maxHeight:"70vh", overflowY:"auto", border:"1px solid #E91E63" }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
              <div style={{ fontWeight:800 }}>📜 Version History</div>
              <button onClick={()=>setHistoryFor(null)} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer" }}>✕</button>
            </div>
            {historyEntries.length===0 ? <div style={{ color:C.muted, textAlign:"center", padding:16 }}>কোনো ভার্সন নেই।</div> : historyEntries.map((v,i)=>(
              <div key={i} style={{ background:C.card2, borderRadius:8, padding:10, marginBottom:8 }}>
                <div style={{ fontWeight:700, fontSize:12 }}>Version {v.versionNumber}</div>
                <div style={{ fontSize:11, color:C.muted }}>{v.reason} · {v.changedBy} · {fmtDateTime(v.createdAt)}</div>
                {v.data?.fileUrl && <a href={v.data.fileUrl} target="_blank" rel="noreferrer" style={{ fontSize:11, color:C.accent2 }}>ফাইল দেখুন →</a>}
              </div>
            ))}
          </div>
        </div>
      )}

      {showNewModal && (
        <NewAgreementModal themeKey={themeKey} templates={templates} clients={clients} profiles={profiles} profile={profile}
          onClose={()=>setShowNewModal(false)}
          onCreated={async ()=>{ setShowNewModal(false); showToast("✅ Agreement তৈরি হয়েছে"); await reload(); }}/>
      )}
    </div>
  );
}

function KPI({ C, label, value, color }) {
  return (
    <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:10, padding:"10px 8px", textAlign:"center" }}>
      <div style={{ fontSize:10, color:C.muted, marginBottom:3 }}>{label}</div>
      <div style={{ fontSize:18, fontWeight:800, color }}>{value}</div>
    </div>
  );
}

function NewAgreementModal({ themeKey, templates, clients, profiles, profile, onClose, onCreated }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);

  const [step, setStep] = useState(1);
  const [templateId, setTemplateId] = useState("");
  const [assignedToType, setAssignedToType] = useState("Student");
  const [assignedToQuery, setAssignedToQuery] = useState("");
  const [assignedTo, setAssignedTo] = useState(null);
  const [effectiveDate, setEffectiveDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [placeholderData, setPlaceholderData] = useState({});
  const [saving, setSaving] = useState(false);

  const template = templates.find(t=>t.id===templateId);
  const placeholders = template ? extractPlaceholders(template.bodyText) : [];

  const searchPool = assignedToType==="Student" ? clients.map(c=>({id:c.id,name:c.name}))
    : ["Partner","Agent","Employee"].includes(assignedToType) ? profiles.filter(p=>p.role!=="student").map(p=>({id:p.id,name:p.name}))
    : [];
  const searchResults = assignedToQuery.trim().length>0 ? searchPool.filter(p=>p.name.toLowerCase().includes(assignedToQuery.trim().toLowerCase())).slice(0,6) : [];

  const goToStep2 = () => {
    if (!templateId) return;
    setStep(2);
  };

  const createAgreement = async () => {
    alert("১) বাটন ক্লিক হয়েছে, function শুরু হচ্ছে...");
    if (!assignedTo?.name && !assignedToQuery.trim()) { alert("⚠️ Assigned To ফাঁকা — নাম দিন"); return; }
    alert("২) Assigned To ঠিক আছে: " + (assignedTo?.name || assignedToQuery));
    if (!template) { alert("❌ সমস্যা: Template পাওয়া যাচ্ছে না (template = " + template + ")"); return; }
    alert("৩) Template ঠিক আছে: " + template.name);
    setSaving(true);
    try {
      const finalAssignedName = assignedTo?.name || assignedToQuery.trim();
      const filled = fillTemplate(template.bodyText, placeholderData);
      alert("৪) Template fill হয়েছে, length: " + filled.length);

      const blob = generateAgreementPDF(template.name, filled);
      alert("৫) PDF blob তৈরি হয়েছে, size: " + blob.size);

      const file = new File([blob], `${template.name.replace(/\s+/g,"_")}_${finalAssignedName.replace(/\s+/g,"_")}.pdf`, { type:"application/pdf" });
      alert("৬) File object তৈরি হয়েছে: " + file.name);

      const uploaded = await (async () => {
        alert("৭ক) Upload শুরু হচ্ছে...");
        try {
          const fileRef = ref(storage, `agreements/${Date.now()}-${file.name}`);
          alert("৭খ) File reference তৈরি হয়েছে, এখন uploadBytes শুরু হবে (এখানেই সবচেয়ে বেশি সময় লাগতে পারে)...");
          const timeoutPromise = new Promise((_, reject) => setTimeout(()=>reject(new Error("⏰ TIMEOUT: ১৫ সেকেন্ডেও uploadBytes শেষ হয়নি — এটা Firebase Storage Security Rules ব্লক করছে বলে সবচেয়ে বেশি সম্ভাবনা")), 15000));
          await Promise.race([uploadBytes(fileRef, file), timeoutPromise]);
          alert("৭গ) uploadBytes সফল! এখন URL আনা হচ্ছে...");
          const url = await getDownloadURL(fileRef);
          alert("৭ঘ) URL পাওয়া গেছে: " + url.slice(0,60));
          return { url, name: file.name };
        } catch (innerErr) {
          alert("❌ Upload এর ভেতরে ERROR — code: " + (innerErr?.code || "নেই") + " | message: " + (innerErr?.message || String(innerErr)));
          throw innerErr;
        }
      })();
      alert("৭) Storage upload সম্পূর্ণ, URL: " + uploaded.url.slice(0,50));

      const saved = await add(COLLECTIONS.agreements, {
        name: `${template.name} — ${finalAssignedName}`,
        agreementNumber: `AGR-${Date.now().toString(36).toUpperCase()}`,
        category: template.category, type: template.type, templateId: template.id,
        assignedToType, assignedToId: assignedTo?.id||null, assignedToName: finalAssignedName,
        status: "active", currentVersion: 1, currentFileUrl: uploaded.url,
        filledData: placeholderData, effectiveDate: effectiveDate||null, expiryDate: expiryDate||null,
        owner: profile?.name, createdBy: profile?.name,
      });
      alert("৮) Firestore এ Agreement সংরক্ষিত হয়েছে, id: " + saved.id);

      await saveVersion(COLLECTIONS.agreements, saved.id, { fileUrl: uploaded.url, filledData: placeholderData }, profile?.name, "প্রাথমিক তৈরি (Version 1)");
      alert("৯) Version history সংরক্ষিত হয়েছে — সব শেষ! ✅");

      await logActivity(profile?.id, profile?.name, "নতুন Agreement তৈরি", saved.id ? `${template.name} — ${finalAssignedName}` : "");

      onCreated();
    } catch (e) {
      alert("❌ ERROR ধরা পড়েছে: " + (e?.message || String(e)));
      console.error(e);
    }
    setSaving(false);
  };

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:460, maxHeight:"85vh", overflowY:"auto", border:"1px solid #E91E63" }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", marginBottom:14 }}>
          <div style={{ fontWeight:800, fontSize:16 }}>➕ নতুন Agreement</div>
          <button onClick={onClose} style={{ background:C.red, color:"#fff", border:"none", borderRadius:"50%", width:24, height:24, cursor:"pointer" }}>✕</button>
        </div>

        {step===1 && (
          <div>
            <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Template নির্বাচন করুন</div>
            <select value={templateId} onChange={e=>setTemplateId(e.target.value)} style={inp({ marginBottom:14 })}>
              <option value="">— নির্বাচন করুন —</option>
              {templates.map(t=><option key={t.id} value={t.id}>{t.name} ({t.category})</option>)}
            </select>
            {templates.length===0 && <div style={{ fontSize:12, color:C.yellow, marginBottom:10 }}>⚠️ কোনো Template নেই। Settings → 📄 Agreement Templates এ গিয়ে একটা বানান।</div>}
            <button onClick={goToStep2} disabled={!templateId} style={{ ...btn("#E91E63",true), width:"100%", opacity:templateId?1:0.5 }}>পরবর্তী ধাপ →</button>
          </div>
        )}

        {step===2 && template && (
          <div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:12 }}>Template: <b>{template.name}</b></div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
              <div>
                <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Assigned To Type</div>
                <select value={assignedToType} onChange={e=>{ setAssignedToType(e.target.value); setAssignedTo(null); setAssignedToQuery(""); }} style={inp()}>
                  {["Student","Agent","Partner","University","Vendor","Employee"].map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ position:"relative" }}>
                <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>নাম</div>
                <input value={assignedTo?.name || assignedToQuery} onChange={e=>{ setAssignedToQuery(e.target.value); setAssignedTo(null); }} placeholder="নাম লিখুন/খুঁজুন..." style={inp()}/>
                {searchResults.length>0 && !assignedTo && (
                  <div style={{ position:"absolute", top:"100%", left:0, right:0, background:C.card, border:`1px solid ${C.border}`, borderRadius:8, marginTop:4, zIndex:50, maxHeight:160, overflowY:"auto" }}>
                    {searchResults.map(r=>(
                      <div key={r.id} onClick={()=>{ setAssignedTo(r); setAssignedToQuery(""); }} style={{ padding:"8px 10px", cursor:"pointer", fontSize:12, borderBottom:`1px solid ${C.border}` }}>{r.name}</div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Effective Date</div><input type="date" value={effectiveDate} onChange={e=>setEffectiveDate(e.target.value)} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Expiry Date</div><input type="date" value={expiryDate} onChange={e=>setExpiryDate(e.target.value)} style={inp()}/></div>
            </div>

            {placeholders.length>0 && (
              <div style={{ marginBottom:14 }}>
                <div style={{ fontSize:11, fontWeight:700, marginBottom:6 }}>Placeholder পূরণ করুন:</div>
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {placeholders.map(p=>(
                    <div key={p}>
                      <div style={{ fontSize:10, color:C.muted, marginBottom:2, fontFamily:"monospace" }}>{`{{${p}}}`}</div>
                      <input value={placeholderData[p]||""} onChange={e=>setPlaceholderData(pd=>({...pd,[p]:e.target.value}))} style={inp()}/>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display:"flex", gap:8 }}>
              <button onClick={()=>setStep(1)} style={btn(C.muted)}>← পেছনে</button>
              <button onClick={createAgreement} disabled={saving} style={{ ...btn("#E91E63",true), flex:1 }}>{saving?"⏳ তৈরি হচ্ছে...":"✅ Agreement তৈরি করুন"}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
