// VarsityOS · Partner Dashboard (Smart Partner)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkBtn, mkCard } from "../lib/theme";
import { getAll, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, fmtMoney, fmtDate, fmtDateTime } from "../lib/datamodel";

export default function PartnerDashboard({ themeKey }) {
  const C = THEMES[themeKey];
  const card = mkCard(C); const btn = mkBtn(C);
  const { profile, can } = useAuth();
  const canSeeStatus = can("seeReferralStatus");

  const [loading, setLoading] = useState(true);
  const [referred, setReferred] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [branches, setBranches] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [clients, comms, br] = await Promise.all([ getAll(COLLECTIONS.clients), getAll(COLLECTIONS.commissions), getAll(COLLECTIONS.branches) ]);
      setReferred(clients.filter(c => c.referredByPartnerId === profile?.id && !c.archived));
      setCommissions(comms.filter(c => c.partnerId === profile?.id && c.commissionFor === "partner" && !c.archived));
      setBranches(br.filter(b=>!b.archived).map(b=>({ id:b.id, name:b.name })));
      setLoading(false);
    })();
  }, [profile]);

  const bName = (id) => branches.find(b=>b.id===id)?.name || "নির্ধারিত হয়নি";
  const setStudentBranch = async (clientId, branchId) => {
    await update(COLLECTIONS.clients, clientId, { branchId, branchSuggestedByPartner: true });
    await logActivity(profile?.id, profile?.name, "Partner branch suggest করেছেন", clientId);
    setReferred(prev => prev.map(c => c.id===clientId ? { ...c, branchId } : c));
  };

  const shareLink = typeof window !== "undefined"
    ? `${window.location.origin}${window.location.pathname}?ref=${profile?.id||""}`
    : "";

  const copyLink = () => {
    navigator.clipboard?.writeText(shareLink);
    setCopied(true); setTimeout(()=>setCopied(false), 2000);
  };

  const totalEarned = commissions.filter(c=>c.status==="paid").reduce((s,c)=>s+Number(c.amount||0),0);
  const totalPending = commissions.filter(c=>c.status==="pending").reduce((s,c)=>s+Number(c.amount||0),0);

  const confirmedCount = referred.filter(c=>c.partnerConfirmed===true).length;
  const pendingConfirmCount = referred.filter(c=>c.partnerConfirmed===false).length;

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🤝 Dashboard load হচ্ছে...</div>;

  return (
    <div>
      <div style={{ ...card({ padding:"16px 18px", marginBottom:16, background:`linear-gradient(135deg,#FF6B9D11,${C.accent2}11)`, border:`1px solid #FF6B9D33` }) }}>
        <div style={{ fontWeight:800, fontSize:18 }}>স্বাগতম, {profile?.name}! 🤝</div>
        <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>Smart Partner Dashboard · আজ {new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
      </div>

      <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #FF6B9D44" }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:8, color:"#FF6B9D" }}>🔗 আপনার Share Link</div>
        <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>এই link যেকোনো platform এ (Facebook, WhatsApp, ইত্যাদি) share করুন — কেউ এই link দিয়ে join করলে আপনার সাথে যুক্ত হবে।</div>
        <div style={{ background:C.card2, borderRadius:8, padding:"10px 12px", fontFamily:"monospace", fontSize:11, color:C.accent2, wordBreak:"break-all", marginBottom:10 }}>{shareLink}</div>
        <button onClick={copyLink} style={btn(copied?C.green:"#FF6B9D", true)}>{copied?"✅ Copied!":"📋 Link Copy করুন"}</button>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))", gap:10, marginBottom:16 }}>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.accent2}44` }) }}><div style={{ fontSize:11, color:C.muted }}>মোট Referral</div><div style={{ fontSize:20, fontWeight:800, color:C.accent2 }}>{referred.length}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.green}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Confirmed</div><div style={{ fontSize:20, fontWeight:800, color:C.green }}>{confirmedCount}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.yellow}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Confirm বাকি</div><div style={{ fontSize:20, fontWeight:800, color:C.yellow }}>{pendingConfirmCount}</div></div>
      </div>

      <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>👥 আপনার রেফার করা Student</div>
        {referred.length===0 ? (
          <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>এখনো কেউ আপনার link দিয়ে join করেনি। Share link ব্যবহার করুন!</div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {referred.map(c=>(
              <div key={c.id} style={{ background:C.card2, borderRadius:8, padding:"10px 12px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:6 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{c.name}</div>
                  <span style={{ fontSize:10, fontWeight:700, color: c.partnerConfirmed===true?C.green:c.partnerConfirmed===false?C.yellow:C.muted, background:`${c.partnerConfirmed===true?C.green:c.partnerConfirmed===false?C.yellow:C.muted}18`, borderRadius:10, padding:"2px 9px" }}>
                    {c.partnerConfirmed===true?"✅ Confirmed":c.partnerConfirmed===false?"⏳ Confirm বাকি":"—"}
                  </span>
                </div>
                {canSeeStatus ? (
                  <div style={{ fontSize:11, color:C.muted, marginTop:4 }}>{c.country} · {c.course||"—"} · Application: ধাপ {(c.applicationStage??0)+1}</div>
                ) : (
                  <div style={{ fontSize:10, color:C.muted, marginTop:4 }}>বিস্তারিত status team এর অনুমতি সাপেক্ষে দেখা যাবে।</div>
                )}
                <div style={{ marginTop:8, display:"flex", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                  <span style={{ fontSize:11, color:C.muted }}>🏢 Branch:</span>
                  <select value={c.branchId||""} onChange={e=>setStudentBranch(c.id, e.target.value)} style={{ fontSize:11, padding:"4px 8px", borderRadius:6, background:C.card, color:C.text, border:`1px solid ${C.border}` }}>
                    <option value="">— নির্বাচন করুন —</option>
                    {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                  {!c.branchId && <span style={{ fontSize:9, color:C.yellow }}>⚠️ Branch নির্ধারণ বাকি</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>💰 Commission Ledger</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:12 }}>
          <div style={{ background:C.card2, borderRadius:8, padding:12, textAlign:"center" }}>
            <div style={{ fontSize:10, color:C.muted }}>প্রাপ্ত (Paid)</div>
            <div style={{ fontSize:18, fontWeight:800, color:C.green }}>{fmtMoney(totalEarned)}</div>
          </div>
          <div style={{ background:C.card2, borderRadius:8, padding:12, textAlign:"center" }}>
            <div style={{ fontSize:10, color:C.muted }}>Pending</div>
            <div style={{ fontSize:18, fontWeight:800, color:C.yellow }}>{fmtMoney(totalPending)}</div>
          </div>
        </div>
        {commissions.length===0 ? (
          <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:12 }}>এখনো কোনো commission তৈরি হয়নি।</div>
        ) : (
          commissions.map(c=>(
            <div key={c.id} style={{ display:"flex", justifyContent:"space-between", padding:"7px 0", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>
              <span>{c.clientName} <span style={{ color:C.muted }}>· {c.milestone||"—"}</span></span>
              <span style={{ fontWeight:700, color: c.status==="paid"?C.green:C.yellow }}>{fmtMoney(c.amount)}</span>
            </div>
          ))
        )}
      </div>

      <div style={{ ...card({ padding:16, border:`1px solid ${C.border}` }) }}>
        <div style={{ fontWeight:700, fontSize:13, marginBottom:8 }}>📄 আপনার Agreement</div>
        {profile?.agreementFile ? (
          <a href={profile.agreementFile.url} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,true), textDecoration:"none", display:"inline-block" }}>⬇ Download Agreement (PDF)</a>
        ) : (
          <div style={{ fontSize:12, color:C.muted }}>এখনো কোনো agreement upload হয়নি। Admin এর সাথে যোগাযোগ করুন।</div>
        )}
        <div style={{ fontSize:10, color:C.muted, marginTop:8 }}>🔒 এই document শুধু দেখা/download যাবে, পরিবর্তন করা যাবে না।</div>
      </div>
    </div>
  );
}
