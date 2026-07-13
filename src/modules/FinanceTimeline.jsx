// VarsityOS · FinanceTimeline (Blueprint Phase 4 — Student Financial Timeline UI)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import {
  createFinancialItem, generateInvoice, recordPayment, issueAdjustment,
  getStudentFinancialTimeline, getLedgerForItem, uploadInvoiceFile, initiateGatewayPayment,
} from "../lib/financeCore";

export default function FinanceTimeline({ themeKey, studentId, applicationId, settings, canManage }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin } = useAuth();

  const [loading, setLoading] = useState(true);
  const [timeline, setTimeline] = useState({ items: [], payments: [], ledger: [] });
  const [showAdd, setShowAdd] = useState(false);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const feeTypes = settings?.feeTypes || [];
  const currencies = settings?.financeCurrencies || ["BDT","USD"];
  const BLANK_FORM = { feeType: feeTypes[0]?.key||"", amount:"", currency: currencies[0]||"BDT", dueDate:"" };
  const [form, setForm] = useState(BLANK_FORM);

  const reload = async () => {
    const t = await getStudentFinancialTimeline(studentId);
    setTimeline(t);
    setLoading(false);
  };
  useEffect(() => { reload(); }, [studentId]);

  const addFee = async () => {
    const feeTypeDef = feeTypes.find(f=>f.key===form.feeType);
    if (!feeTypeDef || !form.amount) { showToast("Fee Type ও Amount দিন"); return; }
    await createFinancialItem({
      studentId, applicationId: applicationId||null, workflow: feeTypeDef.workflow,
      feeType: feeTypeDef.key, feeLabel: feeTypeDef.label,
      amount: form.amount, currency: form.currency, dueDate: form.dueDate,
      createdBy: profile?.name,
    });
    setShowAdd(false); setForm(BLANK_FORM);
    showToast("✅ Fee item যোগ হয়েছে");
    await reload();
  };

  const [uploadingInvoiceFor, setUploadingInvoiceFor] = useState(null);
  const handleInvoiceFileUpload = async (invoiceId, file) => {
    if (!file) return;
    await uploadInvoiceFile(invoiceId, file, profile?.name);
    setUploadingInvoiceFor(null);
    showToast("✅ Invoice ফাইল আপলোড হয়েছে");
    await reload();
  };

  const [gatewayLoading, setGatewayLoading] = useState(null);
  const payViaGateway = async (item) => {
    setGatewayLoading(item.id);
    try {
      const result = await initiateGatewayPayment(settings?.financeConfig?.paymentGateway, {
        amount: item.amount - (item.totalPaid||0), currency: item.currency, purpose: item.feeLabel,
      });
      if (result.success) {
        await recordPayment(item.id, { amount: item.amount - (item.totalPaid||0), method: `${result.mode==="sandbox"?"🧪 ":""}Online Gateway`, reference: result.transactionId, paidBy: profile?.name });
        showToast("✅ Gateway Payment সফল হয়েছে");
        await reload();
      }
    } catch (e) {
      showToast("❌ " + e.message);
    }
    setGatewayLoading(null);
  };

  const doGenerateInvoice = async (itemId) => {
    await generateInvoice(itemId, profile?.name);
    showToast("✅ Invoice তৈরি হয়েছে");
    await reload();
  };

  const [payingFor, setPayingFor] = useState(null);
  const [paymentForm, setPaymentForm] = useState({ amount:"", method:"bKash", reference:"" });
  const submitPayment = async () => {
    if (!paymentForm.amount) return;
    await recordPayment(payingFor, { amount: paymentForm.amount, method: paymentForm.method, reference: paymentForm.reference, paidBy: profile?.name });
    setPayingFor(null); setPaymentForm({ amount:"", method:"bKash", reference:"" });
    showToast("✅ Payment রেকর্ড হয়েছে");
    await reload();
  };

  const [adjustingFor, setAdjustingFor] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ amount:"", reason:"" });
  const submitAdjustment = async () => {
    if (!adjustForm.amount || !adjustForm.reason.trim()) { showToast("Amount ও Reason দিন"); return; }
    await issueAdjustment(adjustingFor, { amount: adjustForm.amount, reason: adjustForm.reason.trim(), type:"refund", createdBy: profile?.name });
    setAdjustingFor(null); setAdjustForm({ amount:"", reason:"" });
    showToast("✅ Refund/Adjustment সংরক্ষিত হয়েছে");
    await reload();
  };

  const [expandedItem, setExpandedItem] = useState(null);
  const [itemLedger, setItemLedger] = useState([]);
  const toggleLedger = async (itemId) => {
    if (expandedItem === itemId) { setExpandedItem(null); return; }
    const l = await getLedgerForItem(itemId);
    setItemLedger(l);
    setExpandedItem(itemId);
  };

  const visibleItems = applicationId ? timeline.items.filter(i=>i.applicationId===applicationId) : timeline.items;

  const summary = {};
  visibleItems.forEach(i => {
    if (!summary[i.currency]) summary[i.currency] = { charged:0, paid:0 };
    summary[i.currency].charged += Number(i.amount||0);
    summary[i.currency].paid += Number(i.totalPaid||0);
  });

  const statusColor = (s) => s==="paid"?C.green : s==="partially_paid"?C.yellow : s==="invoiced"?C.accent2 : C.muted;
  const statusLabel = (s) => s==="paid"?"✅ Paid" : s==="partially_paid"?"🟡 আংশিক Paid" : s==="invoiced"?"📄 Invoiced" : "⏳ Pending";

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:20 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.green, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      {Object.keys(summary).length>0 && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12 }}>
          {Object.entries(summary).map(([cur, s])=>(
            <div key={cur} style={{ ...card({ padding:"8px 12px" }), flex:1, minWidth:120 }}>
              <div style={{ fontSize:10, color:C.muted }}>{cur}</div>
              <div style={{ fontSize:13 }}>চার্জ: <b>{s.charged.toLocaleString()}</b></div>
              <div style={{ fontSize:13, color:C.green }}>জমা: <b>{s.paid.toLocaleString()}</b></div>
              <div style={{ fontSize:13, color:s.charged-s.paid>0?C.red:C.green }}>বাকি: <b>{(s.charged-s.paid).toLocaleString()}</b></div>
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:10 }}>
          <button onClick={()=>setShowAdd(!showAdd)} style={btn(C.green, showAdd)}>+ নতুন Fee যোগ করুন</button>
        </div>
      )}

      {showAdd && (
        <div style={{ ...card({ padding:14, marginBottom:12, border:`1px solid ${C.green}` }) }}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:10 }}>
            <div>
              <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Fee Type</div>
              <select value={form.feeType} onChange={e=>setForm(p=>({...p,feeType:e.target.value}))} style={inp()}>
                {feeTypes.map(f=><option key={f.key} value={f.key}>{f.label}</option>)}
              </select>
            </div>
            <div>
              <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Currency</div>
              <select value={form.currency} onChange={e=>setForm(p=>({...p,currency:e.target.value}))} style={inp()}>
                {currencies.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Amount</div>
              <input type="number" value={form.amount} onChange={e=>setForm(p=>({...p,amount:e.target.value}))} style={inp()}/>
            </div>
            <div>
              <div style={{ fontSize:10, color:C.muted, marginBottom:2 }}>Due Date (ঐচ্ছিক)</div>
              <input type="date" value={form.dueDate} onChange={e=>setForm(p=>({...p,dueDate:e.target.value}))} style={inp()}/>
            </div>
          </div>
          <button onClick={addFee} style={btn(C.green,true)}>✅ যোগ করুন</button>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {visibleItems.slice().reverse().map(item=>(
          <div key={item.id} style={{ ...card({ padding:14, border:`1px solid ${statusColor(item.status)}44` }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
              <div>
                <div style={{ fontWeight:700, fontSize:13 }}>{item.feeLabel}</div>
                <div style={{ fontSize:11, color:C.muted }}>{item.currency} {Number(item.amount).toLocaleString()} {item.totalPaid>0 && `· জমা: ${Number(item.totalPaid).toLocaleString()}`}</div>
              </div>
              <span style={{ fontSize:10, fontWeight:700, color:statusColor(item.status), background:`${statusColor(item.status)}18`, borderRadius:20, padding:"3px 10px", height:"fit-content" }}>{statusLabel(item.status)}</span>
            </div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:8 }}>
              {canManage && item.status==="pending" && <button onClick={()=>doGenerateInvoice(item.id)} style={btn(C.accent2,false,true)}>📄 Invoice তৈরি করুন</button>}
              {canManage && (item.status==="invoiced" || item.status==="partially_paid") && <button onClick={()=>setPayingFor(item.id)} style={btn(C.green,false,true)}>💳 Payment রেকর্ড করুন</button>}
              {(item.status==="invoiced" || item.status==="partially_paid") && (
                <button onClick={()=>payViaGateway(item)} disabled={gatewayLoading===item.id} style={btn("#8B5CF6",false,true)}>
                  {gatewayLoading===item.id ? "⏳ প্রসেসিং..." : "🌐 অনলাইনে পেমেন্ট করুন"}
                </button>
              )}
              {isAdmin && (item.status==="paid" || item.status==="partially_paid") && <button onClick={()=>setAdjustingFor(item.id)} style={btn(C.red,false,true)}>↩️ Refund/Adjustment</button>}
              <button onClick={()=>toggleLedger(item.id)} style={btn(C.muted,false,true)}>{expandedItem===item.id?"▲ Ledger লুকান":"▼ Ledger দেখুন"}</button>
            </div>

            {item.invoiceId && (() => {
              const inv = timeline.invoices?.find(v=>v.id===item.invoiceId);
              return (
                <div style={{ marginTop:8, display:"flex", gap:6, alignItems:"center", flexWrap:"wrap" }}>
                  {inv?.fileUrl ? (
                    <a href={inv.fileUrl} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,false,true), textDecoration:"none" }}>⬇ Invoice ফাইল ডাউনলোড</a>
                  ) : canManage && (
                    uploadingInvoiceFor===item.invoiceId ? (
                      <input type="file" accept=".pdf,image/*" onChange={e=>handleInvoiceFileUpload(item.invoiceId, e.target.files[0])} style={{ fontSize:11 }}/>
                    ) : (
                      <button onClick={()=>setUploadingInvoiceFor(item.invoiceId)} style={btn(C.muted,false,true)}>📤 Invoice ফাইল আপলোড</button>
                    )
                  )}
                </div>
              );
            })()}

            {payingFor===item.id && (
              <div style={{ marginTop:10, background:C.card2, borderRadius:8, padding:12 }}>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:8 }}>
                  <input type="number" placeholder="Amount" value={paymentForm.amount} onChange={e=>setPaymentForm(p=>({...p,amount:e.target.value}))} style={inp()}/>
                  <select value={paymentForm.method} onChange={e=>setPaymentForm(p=>({...p,method:e.target.value}))} style={inp()}>
                    {(settings?.paymentMethods||["bKash","Nagad","Bank Transfer","Cash","Card"]).map(m=><option key={m}>{m}</option>)}
                  </select>
                </div>
                <input placeholder="Reference (ঐচ্ছিক)" value={paymentForm.reference} onChange={e=>setPaymentForm(p=>({...p,reference:e.target.value}))} style={inp({marginBottom:8})}/>
                <div style={{ display:"flex", gap:6 }}>
                  <button onClick={submitPayment} style={btn(C.green,true,true)}>✅ Save</button>
                  <button onClick={()=>setPayingFor(null)} style={btn(C.muted,false,true)}>বাতিল</button>
                </div>
              </div>
            )}

            {adjustingFor===item.id && (
              <div style={{ marginTop:10, background:C.card2, borderRadius:8, padding:12 }}>
                <input type="number" placeholder="Refund Amount" value={adjustForm.amount} onChange={e=>setAdjustForm(p=>({...p,amount:e.target.value}))} style={inp({marginBottom:8})}/>
                <input placeholder="কারণ লিখুন" value={adjustForm.reason} onChange={e=>setAdjustForm(p=>({...p,reason:e.target.value}))} style={inp({marginBottom:8})}/>
                <div style={{ display:"flex", gap:6 }}>
                  <button onClick={submitAdjustment} style={btn(C.red,true,true)}>✅ নিশ্চিত করুন</button>
                  <button onClick={()=>setAdjustingFor(null)} style={btn(C.muted,false,true)}>বাতিল</button>
                </div>
              </div>
            )}

            {expandedItem===item.id && (
              <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${C.border}` }}>
                {itemLedger.map((l,i)=>(
                  <div key={l.id||i} style={{ fontSize:11, color:C.muted, padding:"4px 0" }}>
                    {l.type==="charge"?"➕":l.type==="payment"?"💳":"↩️"} {l.note} — {l.amount>0?"+":""}{l.currency} {l.amount} · {l.createdBy}
                  </div>
                ))}
                {itemLedger.length===0 && <div style={{ fontSize:11, color:C.muted }}>কোনো ledger entry নেই।</div>}
              </div>
            )}
          </div>
        ))}
        {visibleItems.length===0 && <div style={{ ...card({ padding:24, textAlign:"center", color:C.muted }) }}>এখনো কোনো Fee/Financial Item নেই।</div>}
      </div>
    </div>
  );
}
