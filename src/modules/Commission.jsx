// VarsityOS · Commission Module (Accounts part 2)
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, APPLICATION_STAGES, VISA_STAGES, DEFAULT_COMMISSION_RULES, DEFAULT_REFERRAL_RATES, DEFAULT_VISA_PAYOUT_DELAY_MONTHS, DEFAULT_PARTNER_COMMISSION, nowISO, fmtDate, fmtDateTime, fmtMoney } from "../lib/datamodel";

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
        <button style={CT(tab==="aggregator","#8B5CF6")} onClick={()=>setTab("aggregator")}>🏛️ Aggregator Release</button>
      </div>
      {tab==="visa" && <VisaCommission themeKey={themeKey}/>}
      {tab==="referral" && <ReferralLedger themeKey={themeKey}/>}
      {tab==="partner" && <PartnerCommission themeKey={themeKey}/>}
      {tab==="aggregator" && <AggregatorRelease themeKey={themeKey}/>}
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

const CURRENCIES = ["USD","GBP","EUR","CAD","AUD","BDT"];
const MILESTONES = ["Admission Commission","Visa Commission","Visa Service Charge"];

function AggregatorRelease({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager } = useAuth();
  const canManage = isAdmin || isBranchManager;

  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [clients, setClients] = useState([]);
  const [releases, setReleases] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),3000); };

  const [showForm, setShowForm] = useState(null);
  const FORM_BLANK = { expectedAmount:"", currency:"USD", expectedDate:"", bankAccount:"", taxPercent:"0", fxRate:"" };
  const [form, setForm] = useState(FORM_BLANK);

  const reload = async () => {
    const [apps, cls, rels] = await Promise.all([
      getAll(COLLECTIONS.applications), getAll(COLLECTIONS.clients), getAll(COLLECTIONS.aggregatorCommissions),
    ]);
    setApplications(apps.filter(a=>a.assignedAggregatorId));
    setClients(cls);
    setReleases(rels.filter(r=>!r.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const clientOf = (clientId) => clients.find(c=>c.id===clientId);
  const hasRelease = (applicationId, milestone) => releases.some(r=>r.applicationId===applicationId && r.milestone===milestone);

  const admissionEligible = applications.filter(a => {
    const cl = clientOf(a.clientId);
    return cl && (cl.applicationStage??0) >= 3 && !hasRelease(a.id, "Admission Commission");
  });
  const visaEligible = applications.filter(a => {
    const cl = clientOf(a.clientId);
    return cl && cl.visaStage === VISA_STAGES.length-1;
  });

  const openForm = (application, milestone) => {
    setShowForm({ application, milestone });
    setForm(FORM_BLANK);
  };

  const generateRelease = async () => {
    if (!form.expectedAmount || !form.expectedDate) { showToast("Amount ও Date দিন"); return; }
    const { application, milestone } = showForm;
    const cl = clientOf(application.clientId);
    const taxPct = Number(form.taxPercent||0);
    const netAfterTax = Number(form.expectedAmount) * (1 - taxPct/100);
    const fx = Number(form.fxRate||0);
    const netLocal = fx ? netAfterTax * fx : null;
    await add(COLLECTIONS.aggregatorCommissions, {
      applicationId: application.id, clientId: application.clientId, clientName: cl?.name||application.clientName,
      aggregatorId: application.assignedAggregatorId, aggregatorName: application.assignedAggregatorName,
      university: application.university, country: application.country,
      milestone, expectedAmount: Number(form.expectedAmount), currency: form.currency,
      expectedDate: form.expectedDate, bankAccount: form.bankAccount, taxPercent: taxPct,
      netAfterTax, fxRate: fx||null, netLocalAmount: netLocal,
      status:"pending", createdBy: profile?.name,
    });
    await logActivity(profile?.id, profile?.name, "Aggregator commission release তৈরি", `${cl?.name} — ${milestone} — ${form.currency} ${form.expectedAmount}`);
    showToast("✅ Release তৈরি হয়েছে");
    setShowForm(null); await reload();
  };

  const markReceived = async (r) => {
    await update(COLLECTIONS.aggregatorCommissions, r.id, { status:"received", receivedAt: nowISO() });
    showToast("✅ Received হিসেবে চিহ্নিত হয়েছে");
    await reload();
  };

  const daysUntil = (d) => Math.ceil((new Date(d)-new Date())/86400000);

  const totalPendingLocal = releases.filter(r=>r.status==="pending" && r.netLocalAmount).reduce((s,r)=>s+r.netLocalAmount,0);
  const totalReceivedLocal = releases.filter(r=>r.status==="received" && r.netLocalAmount).reduce((s,r)=>s+r.netLocalAmount,0);

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:"#8B5CF6", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:10, marginBottom:16 }}>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.yellow}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Pending (Net, BDT)</div><div style={{ fontSize:16, fontWeight:800, color:C.yellow }}>{fmtMoney(totalPendingLocal)}</div></div>
        <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.green}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Received (Net, BDT)</div><div style={{ fontSize:16, fontWeight:800, color:C.green }}>{fmtMoney(totalReceivedLocal)}</div></div>
      </div>

      {showForm && (
        <div onClick={()=>setShowForm(null)} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:400, border:"1px solid #8B5CF6" }) }}>
            <div style={{ fontWeight:800, fontSize:15, marginBottom:4 }}>{showForm.milestone}</div>
            <div style={{ fontSize:12, color:C.muted, marginBottom:14 }}>{clientOf(showForm.application.clientId)?.name} · {showForm.application.university}</div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Expected Amount</div><input type="number" value={form.expectedAmount} onChange={e=>setForm(p=>({...p,expectedAmount:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Currency</div><select value={form.currency} onChange={e=>setForm(p=>({...p,currency:e.target.value}))} style={inp()}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Expected Date</div><input type="date" value={form.expectedDate} onChange={e=>setForm(p=>({...p,expectedDate:e.target.value}))} style={inp()}/></div>
              <div><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Tax %</div><input type="number" value={form.taxPercent} onChange={e=>setForm(p=>({...p,taxPercent:e.target.value}))} style={inp()}/></div>
              <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Bank Account</div><input value={form.bankAccount} onChange={e=>setForm(p=>({...p,bankAccount:e.target.value}))} placeholder="যে account এ পাব" style={inp()}/></div>
              <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>FX Rate (1 {form.currency} = ? BDT, ঐচ্ছিক)</div><input type="number" step="any" value={form.fxRate} onChange={e=>setForm(p=>({...p,fxRate:e.target.value}))} placeholder="120.50" style={inp()}/></div>
            </div>
            {form.expectedAmount && (
              <div style={{ background:C.card2, borderRadius:8, padding:10, marginBottom:12, fontSize:12 }}>
                <div>Net (tax বাদে): <b>{form.currency} {(Number(form.expectedAmount)*(1-Number(form.taxPercent||0)/100)).toFixed(2)}</b></div>
                {form.fxRate && <div>Net Local (BDT): <b style={{ color:C.green }}>{fmtMoney(Number(form.expectedAmount)*(1-Number(form.taxPercent||0)/100)*Number(form.fxRate))}</b></div>}
              </div>
            )}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={generateRelease} style={btn("#8B5CF6",true)}>✅ Release তৈরি করুন</button>
              <button onClick={()=>setShowForm(null)} style={btn(C.muted)}>বাতিল</button>
            </div>
          </div>
        </div>
      )}

      {canManage && admissionEligible.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #8B5CF644" }) }}>
          <div style={{ fontWeight:700, color:"#8B5CF6", marginBottom:10 }}>🎓 Admission Commission বাকি ({admissionEligible.length})</div>
          {admissionEligible.map(a=>(
            <div key={a.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:C.card2, borderRadius:8, padding:12, marginBottom:8, flexWrap:"wrap", gap:8 }}>
              <div><div style={{ fontWeight:700, fontSize:13 }}>{clientOf(a.clientId)?.name}</div><div style={{ fontSize:11, color:C.muted }}>{a.university} · {a.assignedAggregatorName}</div></div>
              <button onClick={()=>openForm(a,"Admission Commission")} style={btn("#8B5CF6",true,true)}>✅ Generate</button>
            </div>
          ))}
        </div>
      )}

      {canManage && visaEligible.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:"1px solid #8B5CF644" }) }}>
          <div style={{ fontWeight:700, color:"#8B5CF6", marginBottom:10 }}>🛂 Visa-ভিত্তিক Release বাকি ({visaEligible.length})</div>
          {visaEligible.map(a=>(
            <div key={a.id} style={{ background:C.card2, borderRadius:8, padding:12, marginBottom:8 }}>
              <div style={{ fontWeight:700, fontSize:13 }}>{clientOf(a.clientId)?.name}</div>
              <div style={{ fontSize:11, color:C.muted, marginBottom:8 }}>{a.university} · {a.assignedAggregatorName}</div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {!hasRelease(a.id,"Visa Commission") && <button onClick={()=>openForm(a,"Visa Commission")} style={btn("#8B5CF6",true,true)}>✅ Visa Commission</button>}
                {!hasRelease(a.id,"Visa Service Charge") && <button onClick={()=>openForm(a,"Visa Service Charge")} style={btn(C.orange,true,true)}>✅ Visa Service Charge (Student থেকে)</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {releases.slice().reverse().map(r=>{
          const dLeft = r.status==="pending" ? daysUntil(r.expectedDate) : null;
          return (
            <div key={r.id} style={{ ...card({ padding:14, border:`1px solid ${r.status==="received"?C.green+"44":dLeft<0?C.red+"66":C.yellow+"44"}` }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                <div>
                  <div style={{ fontWeight:800, fontSize:14 }}>{r.clientName} <span style={{ fontSize:11, color:"#8B5CF6" }}>· {r.milestone}</span></div>
                  <div style={{ fontSize:11, color:C.muted }}>{r.university} · {r.aggregatorName} · {r.bankAccount||"—"}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>Expected: {fmtDate(r.expectedDate)} {r.status==="pending" && (dLeft<0 ? <span style={{ color:C.red, fontWeight:700 }}> · ⚠️ {Math.abs(dLeft)} দিন Overdue</span> : dLeft<7 ? <span style={{ color:C.yellow, fontWeight:700 }}> · 🔔 {dLeft} দিন বাকি</span> : null)}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:15, fontWeight:800, color:"#8B5CF6" }}>{r.currency} {r.expectedAmount}</div>
                  <div style={{ fontSize:11, color:C.muted }}>Tax {r.taxPercent}% · Net {r.netAfterTax?.toFixed(2)} {r.currency}</div>
                  {r.netLocalAmount && <div style={{ fontSize:12, color:C.green, fontWeight:700 }}>≈ {fmtMoney(r.netLocalAmount)}</div>}
                  <span style={{ fontSize:10, fontWeight:700, color: r.status==="received"?C.green:C.yellow }}>{r.status==="received"?"✅ Received":"⏳ Pending"}</span>
                </div>
              </div>
              {canManage && r.status==="pending" && <button onClick={()=>markReceived(r)} style={{ ...btn(C.green,true,true), marginTop:8 }}>✅ Received হয়েছে</button>}
            </div>
          );
        })}
        {releases.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো Aggregator commission release নেই।</div>}
      </div>
    </div>
  );
}
