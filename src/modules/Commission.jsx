// VarsityOS · Commission Module (Accounts part 2)
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, VISA_STAGES, DEFAULT_COMMISSION_RULES, DEFAULT_REFERRAL_RATES, DEFAULT_VISA_PAYOUT_DELAY_MONTHS, DEFAULT_PARTNER_COMMISSION, nowISO, fmtDate, fmtDateTime, fmtMoney } from "../lib/datamodel";

export default function Commission({ themeKey }) {
  const C = THEMES[themeKey];
  const { profile, settings, isAdmin, isBranchManager, isTeamMember } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const [tab, setTab] = useState("visa");
  const btn = mkBtn(C);

  const CT = (a,col=C.accent) => ({ padding:"9px 14px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:a?C.card:"transparent", color:a?col:C.muted, borderBottom:a?`2px solid ${col}`:"2px solid transparent" });

  return (
    <div>
      <div style={{ display:"flex", gap:2, marginBottom:16, borderBottom:`1px solid ${C.border}`, overflowX:"auto" }}>
        <button style={CT(tab==="visa")} onClick={()=>setTab("visa")}>🎓 Visa Commission</button>
        <button style={CT(tab==="referral",C.purple)} onClick={()=>setTab("referral")}>🎁 Share & Earn</button>
        <button style={CT(tab==="partner","#FF6B9D")} onClick={()=>setTab("partner")}>🤝 Partner Commission</button>
      </div>
      {tab==="visa" && <VisaCommission themeKey={themeKey}/>}
      {tab==="referral" && <ReferralLedger themeKey={themeKey}/>}
      {tab==="partner" && <PartnerCommission themeKey={themeKey}/>}
    </div>
  );
}

function VisaCommission({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager, isTeamMember } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const rules = settings?.commissionRules || DEFAULT_COMMISSION_RULES;

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [team, setTeam] = useState([]);
  const [toast, setToast] = useState(null);
  const [revenueInput, setRevenueInput] = useState({});
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const reload = async () => {
    const [cl, cm, pf] = await Promise.all([ getAll(COLLECTIONS.clients), getAll(COLLECTIONS.commissions), getAll(COLLECTIONS.profiles) ]);
    setClients(cl.filter(c=>!c.archived));
    setCommissions(cm.filter(c=>!c.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const lastVisaIdx = VISA_STAGES.length - 1;
  const visaApproved = clients.filter(c => (c.visaStage ?? 0) === lastVisaIdx);
  const withCommission = new Set(commissions.map(c=>c.clientId));
  const pendingGeneration = visaApproved.filter(c => !withCommission.has(c.id));

  const cName = (id)=>team.find(t=>t.id===id)?.name||"Unassigned";

  const ruleFor = (country) => rules[country] || rules.Other || DEFAULT_COMMISSION_RULES.Other;

  const generateCommission = async (client) => {
    const rule = ruleFor(client.country);
    let amount = 0;
    if (rule.type === "fixed") amount = rule.amount;
    else { const base = Number(revenueInput[client.id]||0); amount = Math.round(base * (rule.amount/100)); }
    if (rule.type === "percent" && amount === 0) { showToast("Percent-based দেশে revenue amount দিন","err"); return; }

    await add(COLLECTIONS.commissions, {
      clientId: client.id, clientName: client.name, counselorId: client.counselorId||null,
      counselorName: cName(client.counselorId), country: client.country,
      type: rule.type, rate: rule.amount, revenueBase: rule.type==="percent"?Number(revenueInput[client.id]||0):null,
      amount, status:"pending", createdBy: profile?.name, commissionFor:"counselor",
    });
    await logActivity(profile?.id, profile?.name, "commission generate", `${client.name} — ${fmtMoney(amount)}`);
    showToast(`✅ ${fmtMoney(amount)} commission তৈরি হয়েছে`);
    await reload();
  };

  const markPaid = async (c) => {
    await update(COLLECTIONS.commissions, c.id, { status:"paid", paidAt: nowISO(), paidBy: profile?.name });
    showToast("✅ Paid করা হয়েছে");
    await reload();
  };

  const visible = (isTeamMember ? commissions.filter(c=>c.counselorId===profile?.id) : commissions).filter(c=>c.commissionFor!=="partner");
  const totalPending = visible.filter(c=>c.status==="pending").reduce((s,c)=>s+c.amount,0);
  const totalPaid = visible.filter(c=>c.status==="paid").reduce((s,c)=>s+c.amount,0);

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, marginBottom:14 }}>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.yellow}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Pending</div><div style={{ fontSize:18, fontWeight:800, color:C.yellow }}>{fmtMoney(totalPending)}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.green}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Paid</div><div style={{ fontSize:18, fontWeight:800, color:C.green }}>{fmtMoney(totalPaid)}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.accent2}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Visa Approved</div><div style={{ fontSize:18, fontWeight:800, color:C.accent2 }}>{visaApproved.length}</div></div>
      </div>

      {canManage && pendingGeneration.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:`1px solid ${C.orange}44` }) }}>
          <div style={{ fontWeight:700, color:C.orange, marginBottom:10 }}>🔔 Commission তৈরি বাকি ({pendingGeneration.length})</div>
          {pendingGeneration.map(c=>{
            const rule = ruleFor(c.country);
            return (
              <div key={c.id} style={{ background:C.card2, borderRadius:8, padding:12, marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8, alignItems:"center" }}>
                  <div>
                    <div style={{ fontWeight:700, fontSize:13 }}>{c.name}</div>
                    <div style={{ fontSize:11, color:C.muted }}>{c.country} · {cName(c.counselorId)} · {rule.type==="fixed"?`Fixed ${fmtMoney(rule.amount)}`:`${rule.amount}% commission`}</div>
                  </div>
                  {rule.type==="percent" && <input type="number" placeholder="Revenue amount" value={revenueInput[c.id]||""} onChange={e=>setRevenueInput(p=>({...p,[c.id]:e.target.value}))} style={inp({ width:130 })}/>}
                  <button onClick={()=>generateCommission(c)} style={btn(C.accent,true,true)}>✅ Generate</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {visible.map(c=>(
          <div key={c.id} style={{ ...card({ padding:14, border:`1px solid ${c.status==="paid"?C.green+"44":C.yellow+"44"}` }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
              <div>
                <div style={{ fontWeight:800, fontSize:14 }}>{c.clientName}</div>
                <div style={{ fontSize:11, color:C.muted }}>{c.country} · Counselor: {c.counselorName} · {c.type==="fixed"?"Fixed":`${c.rate}% of ${fmtMoney(c.revenueBase)}`}</div>
                <div style={{ fontSize:10, color:C.muted }}>{fmtDateTime(c.createdAt)}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:16, fontWeight:800, color:C.accent }}>{fmtMoney(c.amount)}</div>
                <span style={{ background:`${c.status==="paid"?C.green:C.yellow}18`, color:c.status==="paid"?C.green:C.yellow, borderRadius:20, padding:"2px 9px", fontSize:10, fontWeight:700 }}>{c.status==="paid"?"✅ Paid":"⏳ Pending"}</span>
              </div>
            </div>
            {canManage && c.status==="pending" && <button onClick={()=>markPaid(c)} style={{ ...btn(C.green,true,true), marginTop:8 }}>✅ Paid করুন</button>}
          </div>
        ))}
        {visible.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো commission নেই। Client এর Visa "Approved" হলে এখানে আসবে।</div>}
      </div>
    </div>
  );
}

function ReferralLedger({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager, isStudent } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const rates = settings?.referralRates || DEFAULT_REFERRAL_RATES;

  const [loading, setLoading] = useState(true);
  const [refs, setRefs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const BLANK = { referrerName: isStudent?profile?.name:"", referrerPhone:"", referredName:"", referredPhone:"", stage1Done:false, stage2Done:false };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const rf = await getAll(COLLECTIONS.referrals);
    setRefs(rf.filter(r=>!r.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const visible = isStudent ? refs.filter(r=>r.referrerPhone===profile?.phone || r.referrerName===profile?.name) : refs;

  const save = async () => {
    if (!form.referrerName.trim() || !form.referredName.trim()) { showToast("Referrer ও Referred নাম দিন","err"); return; }
    const stage1Amount = form.stage1Done ? rates.stage1 : 0;
    const stage2Amount = form.stage2Done ? rates.stage2 : 0;
    await add(COLLECTIONS.referrals, { ...form, stage1Amount, stage2Amount, totalEarned: stage1Amount+stage2Amount, createdBy: profile?.name });
    setShowForm(false); setForm(BLANK);
    showToast("✅ Referral যোগ হয়েছে");
    await reload();
  };

  const toggleStage = async (r, stage) => {
    const key = stage===1 ? "stage1Done" : "stage2Done";
    const amtKey = stage===1 ? "stage1Amount" : "stage2Amount";
    const newVal = !r[key];
    const amount = newVal ? (stage===1?rates.stage1:rates.stage2) : 0;
    const total = (stage===1 ? amount : (r.stage1Amount||0)) + (stage===2 ? amount : (r.stage2Amount||0));
    await update(COLLECTIONS.referrals, r.id, { [key]: newVal, [amtKey]: amount, totalEarned: total });
    showToast(newVal ? `✅ Stage ${stage} credited: ${fmtMoney(amount)}` : "Stage বাতিল হয়েছে");
    await reload();
  };

  const totalLedger = visible.reduce((s,r)=>s+(r.totalEarned||0),0);

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}44`, background:`${C.purple}0a` }) }}>
        <div style={{ fontWeight:800, fontSize:15, color:C.purple }}>🎁 Share & Earn with Friends & Family</div>
        <div style={{ fontSize:12, color:C.muted, marginTop:4 }}>
          Stage 1 — File Opened হলে: <b style={{ color:C.accent }}>{fmtMoney(rates.stage1)}</b> · Stage 2 — Visa Approved হলে: <b style={{ color:C.accent }}>{fmtMoney(rates.stage2)}</b>
        </div>
        <div style={{ fontSize:20, fontWeight:800, color:C.green, marginTop:8 }}>মোট আয়: {fmtMoney(totalLedger)}</div>
      </div>

      <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:12 }}>
        <button onClick={()=>{ setShowForm(!showForm); setForm(BLANK); }} style={btn(C.purple, showForm)}>+ Referral যোগ করুন</button>
      </div>

      {showForm && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}` }) }}>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:12 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Referrer নাম *</div><input value={form.referrerName} onChange={e=>setF("referrerName",e.target.value)} disabled={isStudent} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Referrer ফোন</div><input value={form.referrerPhone} onChange={e=>setF("referrerPhone",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Referred (নতুন student) নাম *</div><input value={form.referredName} onChange={e=>setF("referredName",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Referred ফোন</div><input value={form.referredPhone} onChange={e=>setF("referredPhone",e.target.value)} style={inp()}/></div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={save} style={btn(C.purple,true)}>✅ Save</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {visible.map(r=>(
          <div key={r.id} style={{ ...card({ padding:14 }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
              <div>
                <div style={{ fontWeight:700, fontSize:13 }}>{r.referrerName} → <span style={{ color:C.accent2 }}>{r.referredName}</span></div>
                <div style={{ fontSize:11, color:C.muted }}>{r.referrerPhone} · রেফার করেছেন: {r.referredName}</div>
              </div>
              <div style={{ fontSize:15, fontWeight:800, color:C.green }}>{fmtMoney(r.totalEarned||0)}</div>
            </div>
            {canManage && (
              <div style={{ display:"flex", gap:8, marginTop:10 }}>
                <button onClick={()=>toggleStage(r,1)} style={btn(r.stage1Done?C.green:C.muted, r.stage1Done, true)}>{r.stage1Done?"✅":"⬜"} File Opened ({fmtMoney(rates.stage1)})</button>
                <button onClick={()=>toggleStage(r,2)} style={btn(r.stage2Done?C.green:C.muted, r.stage2Done, true)}>{r.stage2Done?"✅":"⬜"} Visa Approved ({fmtMoney(rates.stage2)})</button>
              </div>
            )}
            {!canManage && (
              <div style={{ display:"flex", gap:10, marginTop:8, fontSize:11 }}>
                <span style={{ color:r.stage1Done?C.green:C.muted }}>{r.stage1Done?"✅":"⏳"} File Opened</span>
                <span style={{ color:r.stage2Done?C.green:C.muted }}>{r.stage2Done?"✅":"⏳"} Visa Approved</span>
              </div>
            )}
          </div>
        ))}
        {visible.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো referral নেই।</div>}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PARTNER COMMISSION — Smart Partner এর File Open + Visa Approved কমিশন
// Country-wise visa payout delay সহ (যেমন UK: visa approved এর ৪ মাস পর)
// ═══════════════════════════════════════════════════════════════
function PartnerCommission({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const delayMonths = settings?.visaPayoutDelayMonths || DEFAULT_VISA_PAYOUT_DELAY_MONTHS;
  const defaultAmounts = DEFAULT_PARTNER_COMMISSION;

  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [partners, setPartners] = useState([]);
  const [toast, setToast] = useState(null);
  const [amountInput, setAmountInput] = useState({});
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),3000); };

  const reload = async () => {
    const [cl, cm, pf] = await Promise.all([ getAll(COLLECTIONS.clients), getAll(COLLECTIONS.commissions), getAll(COLLECTIONS.profiles) ]);
    setClients(cl.filter(c=>!c.archived && c.referredByPartnerId && c.partnerConfirmed===true));
    setCommissions(cm.filter(c=>!c.archived && c.commissionFor==="partner"));
    setPartners(pf.filter(p=>p.role==="partner"));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const pName = (id) => partners.find(p=>p.id===id)?.name || "—";
  const hasCommission = (clientId, milestone) => commissions.some(c=>c.clientId===clientId && c.milestone===milestone);
  const eligibleDate = (client) => {
    if (!client.visaApprovedAt) return null;
    const d = new Date(client.visaApprovedAt);
    const months = delayMonths[client.country] ?? delayMonths.Other ?? 3;
    d.setMonth(d.getMonth() + months);
    return d;
  };

  const generateCommission = async (client, milestone, amount) => {
    if (!amount || Number(amount) <= 0) { showToast("সঠিক amount দিন"); return; }
    await add(COLLECTIONS.commissions, {
      clientId: client.id, clientName: client.name, partnerId: client.referredByPartnerId,
      partnerName: pName(client.referredByPartnerId), country: client.country,
      milestone, amount: Number(amount), status:"pending", commissionFor:"partner", createdBy: profile?.name,
    });
    await logActivity(profile?.id, profile?.name, "Partner commission generate", `${client.name} — ${milestone} — ${fmtMoney(amount)}`);
    showToast(`✅ ${milestone} commission তৈরি হয়েছে`);
    await reload();
  };

  const markPaid = async (c) => {
    await update(COLLECTIONS.commissions, c.id, { status:"paid", paidAt: nowISO(), paidBy: profile?.name });
    showToast("✅ Paid করা হয়েছে");
    await reload();
  };

  const fileOpenPending = clients.filter(c => !hasCommission(c.id, "File Open"));
  const visaPending = clients.filter(c => {
    if (c.visaStage !== VISA_STAGES.length-1) return false;
    if (hasCommission(c.id, "Visa Approved")) return false;
    return true;
  });

  const totalPending = commissions.filter(c=>c.status==="pending").reduce((s,c)=>s+Number(c.amount||0),0);
  const totalPaid = commissions.filter(c=>c.status==="paid").reduce((s,c)=>s+Number(c.amount||0),0);

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:"#FF6B9D", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, marginBottom:16 }}>
        <div style={{ ...card({ padding:12, textAlign:"center", border:"1px solid #FF6B9D44" }) }}><div style={{ fontSize:11, color:C.muted }}>Confirmed Referral</div><div style={{ fontSize:18, fontWeight:800, color:"#FF6B9D" }}>{clients.length}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.yellow}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Pending</div><div style={{ fontSize:18, fontWeight:800, color:C.yellow }}>{fmtMoney(totalPending)}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.green}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Paid</div><div style={{ fontSize:18, fontWeight:800, color:C.green }}>{fmtMoney(totalPaid)}</div></div>
      </div>

      {canManage && fileOpenPending.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #FF6B9D44" }) }}>
          <div style={{ fontWeight:700, color:"#FF6B9D", marginBottom:10 }}>📂 File-Open Commission বাকি ({fileOpenPending.length})</div>
          {fileOpenPending.map(c=>(
            <div key={c.id} style={{ background:C.card2, borderRadius:8, padding:12, marginBottom:8 }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8, alignItems:"center" }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:13 }}>{c.name}</div>
                  <div style={{ fontSize:11, color:C.muted }}>Partner: {pName(c.referredByPartnerId)} · {c.country}</div>
                </div>
                <input type="number" placeholder="Amount" defaultValue={defaultAmounts.fileOpenAmount} onChange={e=>setAmountInput(p=>({...p,[c.id+"_fo"]:e.target.value}))} style={inp({ width:110 })}/>
                <button onClick={()=>generateCommission(c,"File Open", amountInput[c.id+"_fo"] ?? defaultAmounts.fileOpenAmount)} style={btn("#FF6B9D",true,true)}>✅ Generate</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {canManage && visaPending.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #FF6B9D44" }) }}>
          <div style={{ fontWeight:700, color:"#FF6B9D", marginBottom:10 }}>🛂 Visa Commission বাকি ({visaPending.length})</div>
          {visaPending.map(c=>{
            const eDate = eligibleDate(c);
            const isEligible = eDate && eDate <= new Date();
            return (
              <div key={c.id} style={{ background:C.card2, borderRadius:8, padding:12, marginBottom:8 }}>
                <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8, alignItems:"center" }}>
                  <div>
                    <div style={{ fontWeight:700, fontSize:13 }}>{c.name}</div>
                    <div style={{ fontSize:11, color:C.muted }}>Partner: {pName(c.referredByPartnerId)} · {c.country} · {delayMonths[c.country]??delayMonths.Other??3} মাস delay</div>
                    {!isEligible && eDate && <div style={{ fontSize:11, color:C.yellow }}>⏳ Eligible: {fmtDate(eDate.toISOString())}</div>}
                  </div>
                  {isEligible ? (<>
                    <input type="number" placeholder="Amount" defaultValue={defaultAmounts.visaAmount} onChange={e=>setAmountInput(p=>({...p,[c.id+"_va"]:e.target.value}))} style={inp({ width:110 })}/>
                    <button onClick={()=>generateCommission(c,"Visa Approved", amountInput[c.id+"_va"] ?? defaultAmounts.visaAmount)} style={btn("#FF6B9D",true,true)}>✅ Generate</button>
                  </>) : (
                    <span style={{ fontSize:11, color:C.muted, background:C.border, padding:"5px 10px", borderRadius:6 }}>⏳ এখনো সময় হয়নি</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {commissions.map(c=>(
          <div key={c.id} style={{ ...card({ padding:14, border:`1px solid ${c.status==="paid"?C.green+"44":C.yellow+"44"}` }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
              <div>
                <div style={{ fontWeight:800, fontSize:14 }}>{c.clientName}</div>
                <div style={{ fontSize:11, color:C.muted }}>Partner: {c.partnerName} · {c.milestone} · {c.country}</div>
                <div style={{ fontSize:10, color:C.muted }}>{fmtDateTime(c.createdAt)}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:16, fontWeight:800, color:"#FF6B9D" }}>{fmtMoney(c.amount)}</div>
                <span style={{ background:`${c.status==="paid"?C.green:C.yellow}18`, color:c.status==="paid"?C.green:C.yellow, borderRadius:20, padding:"2px 9px", fontSize:10, fontWeight:700 }}>{c.status==="paid"?"✅ Paid":"⏳ Pending"}</span>
              </div>
            </div>
            {canManage && c.status==="pending" && <button onClick={()=>markPaid(c)} style={{ ...btn(C.green,true,true), marginTop:8 }}>✅ Paid করুন</button>}
          </div>
        ))}
        {commissions.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো partner commission নেই।</div>}
      </div>
    </div>
  );
}
