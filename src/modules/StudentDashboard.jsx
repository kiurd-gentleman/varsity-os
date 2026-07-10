// VarsityOS · Student Dashboard
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkBtn, mkCard } from "../lib/theme";
import { getAll, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, APPLICATION_STAGES, VISA_STAGES, fmtMoney, fmtDate, nowISO } from "../lib/datamodel";

const waLink = (phone) => {
  if (!phone) return null;
  let digits = phone.replace(/\D/g,"");
  if (digits.startsWith("0")) digits = "880" + digits.slice(1);
  return `https://wa.me/${digits}`;
};

function MiniStageBar({ label, stages, current, color, C }) {
  const pct = Math.round(((current+1)/stages.length)*100);
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, marginBottom:4 }}>
        <span style={{ color:C.muted }}>{label}: <b style={{ color }}>{stages[current]}</b></span>
        <span style={{ fontWeight:700, color }}>{pct}%</span>
      </div>
      <div style={{ height:6, background:C.border, borderRadius:3 }}>
        <div style={{ height:"100%", width:`${pct}%`, background:color, borderRadius:3, transition:"width 0.3s" }}/>
      </div>
    </div>
  );
}

export default function StudentDashboard({ themeKey, setActive }) {
  const C = THEMES[themeKey];
  const card = mkCard(C); const btn = mkBtn(C);
  const { profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [client, setClient] = useState(null);
  const [counselor, setCounselor] = useState(null);
  const [branch, setBranch] = useState(null);
  const [payments, setPayments] = useState([]);
  const [partner, setPartner] = useState(null);
  const [showDisconnect, setShowDisconnect] = useState(false);
  const [disconnectReason, setDisconnectReason] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [clients, pf, br, pm] = await Promise.all([
        getAll(COLLECTIONS.clients), getAll(COLLECTIONS.profiles),
        getAll(COLLECTIONS.branches), getAll(COLLECTIONS.payments),
      ]);
      const myClient = clients.find(c => c.email===profile?.email && !c.archived) || null;
      setClient(myClient);
      if (myClient?.counselorId) setCounselor(pf.find(p=>p.id===myClient.counselorId) || null);
      if (myClient?.branchId) setBranch(br.find(b=>b.id===myClient.branchId) || null);
      if (myClient?.referredByPartnerId) setPartner(pf.find(p=>p.id===myClient.referredByPartnerId) || null);
      setPayments(pm.filter(p=>p.email===profile?.email && !p.archived).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)));
      setLoading(false);
    })();
  }, [profile]);

  const allDocs = [...(client?.appDocs||[]), ...(client?.visaDocs||[])];
  const docCounts = {
    pending: allDocs.filter(d=>d.status==="pending"||!d.status).length,
    uploaded: allDocs.filter(d=>d.status==="uploaded"||d.status==="review").length,
    approved: allDocs.filter(d=>d.status==="approved").length,
    rejected: allDocs.filter(d=>d.status==="rejected").length,
  };

  const pendingPayments = payments.filter(p=>p.status==="pending").length;

  const confirmPartner = async () => {
    await update(COLLECTIONS.clients, client.id, { partnerConfirmed: true });
    await logActivity(profile?.id, profile?.name, "Partner referral confirm করেছেন", partner?.name);
    setClient(p=>({ ...p, partnerConfirmed: true }));
  };
  const rejectPartner = async () => {
    await update(COLLECTIONS.clients, client.id, {
      partnerConfirmed: false, previousPartnerId: client.referredByPartnerId, referredByPartnerId: null,
      partnerRemovedReason: "Student চিনতে পারেননি (confirm করেননি)", partnerRemovedAt: nowISO(),
    });
    setClient(p=>({ ...p, referredByPartnerId: null, partnerConfirmed: null })); setPartner(null);
  };
  const disconnectPartner = async () => {
    if (!disconnectReason.trim()) return;
    await update(COLLECTIONS.clients, client.id, {
      previousPartnerId: client.referredByPartnerId, referredByPartnerId: null, partnerConfirmed: null,
      partnerRemovedReason: disconnectReason.trim(), partnerRemovedAt: nowISO(),
    });
    await logActivity(profile?.id, profile?.name, "Partner সংযোগ বিচ্ছিন্ন করেছেন", disconnectReason.trim());
    setClient(p=>({ ...p, referredByPartnerId: null, partnerConfirmed: null })); setPartner(null);
    setShowDisconnect(false); setDisconnectReason("");
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🎓 Dashboard load হচ্ছে...</div>;

  return (
    <div>
      <div style={{ ...card({ padding:"16px 18px", marginBottom:16, background:`linear-gradient(135deg,${C.accent}11,${C.accent2}11)`, border:`1px solid ${C.accent}33` }) }}>
        <div style={{ fontWeight:800, fontSize:18 }}>স্বাগতম, {profile?.name}! 🎓</div>
        <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>আজ {new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
      </div>

      {!client ? (
        <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted, marginBottom:16 }) }}>
          এখনো আপনার কোনো Application শুরু হয়নি।<br/>
          <span style={{ fontSize:12 }}>Course Finder থেকে "Apply Now" করুন অথবা আপনার counselor এর সাথে যোগাযোগ করুন।</span>
          <div style={{ marginTop:14 }}><button onClick={()=>setActive("coursefinder")} style={btn(C.accent,true)}>🔗 Course Finder এ যান</button></div>
        </div>
      ) : (
        <>
          <div style={{ ...card({ padding:16, marginBottom:16, border:`1px solid ${C.accent2}44` }) }}>
            <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:C.accent2 }}>👤 আপনার Counselor</div>
            {counselor ? (
              <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
                <div style={{ width:48, height:48, borderRadius:"50%", background:`linear-gradient(135deg,${C.accent2},${C.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, color:"#fff", fontSize:18, flexShrink:0 }}>
                  {(counselor.name||"?")[0].toUpperCase()}
                </div>
                <div style={{ flex:1, minWidth:140 }}>
                  <div style={{ fontWeight:700, fontSize:14 }}>{counselor.name}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{counselor.position||"Counselor"} · {branch?.name||"—"}</div>
                </div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                  {counselor.phone && <a href={`tel:${counselor.phone}`} style={{ ...btn(C.green,true,true), textDecoration:"none" }}>📞 Call</a>}
                  {counselor.phone && <a href={waLink(counselor.phone)} target="_blank" rel="noreferrer" style={{ ...btn(C.accent,true,true), textDecoration:"none" }}>💬 WhatsApp</a>}
                  {counselor.email && <a href={`mailto:${counselor.email}`} style={{ ...btn(C.accent2,false,true), textDecoration:"none" }}>✉️ Email</a>}
                </div>
              </div>
            ) : (
              <div style={{ fontSize:12, color:C.muted }}>শীঘ্রই একজন counselor assign হবে।</div>
            )}
          </div>

          {client.referredByPartnerId && client.partnerConfirmed === false && (
            <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #FF6B9D66", background:"#FF6B9D0a" }) }}>
              <div style={{ fontWeight:700, fontSize:13, marginBottom:6, color:"#FF6B9D" }}>🤝 Referral Confirmation</div>
              <div style={{ fontSize:12, color:C.muted, marginBottom:12 }}>
                আপনি কি <b style={{ color:C.text }}>{partner?.name||"একজন Partner"}</b> এর মাধ্যমে যোগাযোগ করছেন?
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={confirmPartner} style={btn(C.green,true,true)}>✅ হ্যাঁ, নিশ্চিত করছি</button>
                <button onClick={rejectPartner} style={btn(C.muted,false,true)}>❌ না, চিনি না</button>
              </div>
            </div>
          )}

          {client.referredByPartnerId && client.partnerConfirmed === true && partner && (
            <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #FF6B9D44" }) }}>
              <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:"#FF6B9D" }}>🤝 আপনার Partner</div>
              <div style={{ display:"flex", gap:12, alignItems:"center", flexWrap:"wrap" }}>
                <div style={{ width:44, height:44, borderRadius:"50%", background:"linear-gradient(135deg,#FF6B9D,#9C5CFF)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, color:"#fff", fontSize:17, flexShrink:0 }}>
                  {(partner.name||"?")[0].toUpperCase()}
                </div>
                <div style={{ flex:1, minWidth:120 }}>
                  <div style={{ fontWeight:700, fontSize:14 }}>{partner.name}</div>
                  <div style={{ fontSize:11, color:C.muted }}>Smart Partner</div>
                </div>
                <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                  {partner.phone && <a href={`tel:${partner.phone}`} style={{ ...btn(C.green,true,true), textDecoration:"none" }}>📞 Call</a>}
                  {partner.phone && <a href={waLink(partner.phone)} target="_blank" rel="noreferrer" style={{ ...btn("#25D366",true,true), textDecoration:"none" }}>💬 WhatsApp</a>}
                </div>
              </div>
              {!showDisconnect ? (
                <button onClick={()=>setShowDisconnect(true)} style={{ ...btn(C.red,false,true), marginTop:12 }}>🔌 Partner সংযোগ বিচ্ছিন্ন করুন</button>
              ) : (
                <div style={{ marginTop:12 }}>
                  <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>বিচ্ছিন্ন করার কারণ লিখুন *</div>
                  <textarea value={disconnectReason} onChange={e=>setDisconnectReason(e.target.value)} rows={2} placeholder="কারণ লিখুন..." style={{ width:"100%", background:C.card2, border:`1px solid ${C.border}`, borderRadius:8, padding:10, color:C.text, fontFamily:"inherit", fontSize:12, resize:"vertical" }}/>
                  <div style={{ display:"flex", gap:8, marginTop:8 }}>
                    <button onClick={disconnectPartner} disabled={!disconnectReason.trim()} style={{ ...btn(C.red,true,true), opacity:disconnectReason.trim()?1:0.5 }}>নিশ্চিত করুন</button>
                    <button onClick={()=>{ setShowDisconnect(false); setDisconnectReason(""); }} style={btn(C.muted,false,true)}>বাতিল</button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <div style={{ fontWeight:700, fontSize:13 }}>📄 আমার Progress</div>
              <button onClick={()=>setActive("clients")} style={btn(C.accent2,false,true)}>বিস্তারিত →</button>
            </div>
            {client.university && <div style={{ fontSize:12, color:C.muted, marginBottom:10 }}>🏛️ {client.university}</div>}
            <MiniStageBar label="Application" stages={APPLICATION_STAGES} current={client.applicationStage||0} color={C.accent2} C={C}/>
            <MiniStageBar label="Visa" stages={VISA_STAGES} current={client.visaStage||0} color={C.green} C={C}/>
          </div>

          <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
              <div style={{ fontWeight:700, fontSize:13 }}>📎 Document অবস্থা</div>
              <button onClick={()=>setActive("clients")} style={btn(C.yellow,false,true)}>Upload করুন →</button>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
              {[["Pending",docCounts.pending,C.muted],["Uploaded",docCounts.uploaded,C.accent2],["Approved",docCounts.approved,C.green],["Rejected",docCounts.rejected,C.red]].map(([l,v,col])=>(
                <div key={l} style={{ background:C.card2, borderRadius:8, padding:"8px 6px", textAlign:"center" }}>
                  <div style={{ fontSize:18, fontWeight:800, color:col }}>{v}</div>
                  <div style={{ fontSize:9, color:C.muted }}>{l}</div>
                </div>
              ))}
            </div>
            {docCounts.rejected>0 && <div style={{ fontSize:11, color:C.red, marginTop:8 }}>⚠️ {docCounts.rejected}টি document আবার upload করতে হবে — বিস্তারিত এ দেখুন।</div>}
          </div>
        </>
      )}

      <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
          <div style={{ fontWeight:700, fontSize:13 }}>💳 আমার Payments {pendingPayments>0 && <span style={{ color:C.yellow, fontSize:11 }}>({pendingPayments} pending)</span>}</div>
          <button onClick={()=>setActive("payments")} style={btn(C.accent,false,true)}>+ Payment করুন</button>
        </div>
        {payments.length===0 ? (
          <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:12 }}>কোনো payment নেই।</div>
        ) : (
          payments.slice(0,3).map(p=>(
            <div key={p.id} style={{ display:"flex", justifyContent:"space-between", padding:"6px 0", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>
              <span>{p.purpose} <span style={{ color:C.muted }}>· {fmtDate(p.createdAt)}</span></span>
              <span style={{ fontWeight:700, color: p.status==="success"?C.green:p.status==="pending"?C.yellow:C.red }}>{fmtMoney(p.amount)}</span>
            </div>
          ))
        )}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10 }}>
        {[["coursefinder","🔗","Course Finder",C.accent2],["scholarships","🎓","Scholarship",C.yellow],["appointments","📅","Appointment",C.purple],["chat","💬","Chat",C.accent]].map(([key,icon,label,col])=>(
          <button key={key} onClick={()=>setActive(key)} style={{ ...card({ padding:16, textAlign:"center", cursor:"pointer", border:`1px solid ${col}33` }), color:C.text }}>
            <div style={{ fontSize:24, marginBottom:6 }}>{icon}</div>
            <div style={{ fontSize:12, fontWeight:700, color:col }}>{label}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
