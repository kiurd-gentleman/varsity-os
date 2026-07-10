// VarsityOS · Payments Module
import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, PAYMENT_METHODS, PAYMENT_PURPOSES, nowISO, fmtDate, fmtDateTime, fmtMoney } from "../lib/datamodel";

const STATUS_INFO = {
  pending: { label:"⏳ Pending যাচাই", color:"#FFC107" },
  success: { label:"✅ Success", color:"#4CAF50" },
  failed:  { label:"❌ Failed", color:"#F44336" },
};

const generateInvoicePDF = (p) => {
  const doc = new jsPDF();
  doc.setFontSize(18); doc.setTextColor(15,31,77);
  doc.text("Student Council", 14, 20);
  doc.setFontSize(10); doc.setTextColor(100);
  doc.text("Study Abroad Consultancy · Payment Invoice", 14, 27);
  doc.setDrawColor(220); doc.line(14, 32, 196, 32);

  autoTable(doc, {
    startY: 40,
    head: [["Field", "Details"]],
    body: [
      ["Invoice No", p.invoiceNo],
      ["Student Name", p.studentName],
      ["Phone", p.phone || "—"],
      ["Email", p.email || "—"],
      ["Purpose", p.purpose],
      ["Payment Method", p.method],
      ["Amount", fmtMoney(p.amount, p.currency||"BDT")],
      ["Status", p.status.toUpperCase()],
      ["Transaction ID", p.transactionId || "—"],
      ["Date", fmtDateTime(p.createdAt)],
    ],
    theme: "grid",
    headStyles: { fillColor: [15,31,77] },
    styles: { fontSize: 10 },
  });

  const y = (doc.lastAutoTable?.finalY || 100) + 15;
  doc.setFontSize(9); doc.setTextColor(140);
  doc.text("এটি একটি কম্পিউটার-জেনারেটেড ইনভয়েস। কোনো স্বাক্ষরের প্রয়োজন নেই।", 14, y);
  doc.text("Student Council · VarsityOS System", 14, y+6);

  doc.save(`invoice-${p.invoiceNo}.pdf`);
};

export default function Payments({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, isStudent, settings } = useAuth();
  const canManage = isAdmin || isBranchManager || isTeamMember;

  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [branches, setBranches] = useState([]);
  const [tab, setTab] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState(null);
  const [sandboxFor, setSandboxFor] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const BLANK = { studentName: profile?.name && isStudent ? profile.name : "", phone:"", email: isStudent?profile?.email:"", branchId:"", purpose:"Service Charge", method:"SSLCommerz", amount:"", reference:"" };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const [pm, br] = await Promise.all([ getAll(COLLECTIONS.payments), getAll(COLLECTIONS.branches) ]);
    setPayments(pm.filter(p=>!p.archived));
    setBranches(br.filter(b=>!b.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const visible = useMemo(()=>{
    let list = payments;
    if (isStudent) list = list.filter(p=>p.email===profile?.email);
    else if (isTeamMember) list = list.filter(p=>p.counselorId===profile?.id || p.createdBy===profile?.name);
    else if (isBranchManager) list = list.filter(p=>p.branchId===profile?.branch);
    if (tab==="pending") list = list.filter(p=>p.status==="pending");
    if (tab==="success") list = list.filter(p=>p.status==="success");
    return list.sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
  }, [payments, isStudent, isTeamMember, isBranchManager, profile, tab]);

  const totalCollected = payments.filter(p=>p.status==="success").reduce((s,p)=>s+Number(p.amount||0),0);
  const pendingCount = payments.filter(p=>p.status==="pending").length;
  const thisMonth = payments.filter(p=>p.status==="success" && new Date(p.createdAt).getMonth()===new Date().getMonth()).reduce((s,p)=>s+Number(p.amount||0),0);

  const bName = (id)=>branches.find(b=>b.id===id)?.name||"—";

  const savePayment = async (statusOverride, transactionId) => {
    if (!form.studentName.trim() || !form.amount) { showToast("নাম ও Amount দিন","err"); return; }
    const invoiceNo = `INV-${Date.now().toString().slice(-8)}`;
    const status = statusOverride || (canManage ? "success" : "pending");
    const data = {
      ...form, amount: Number(form.amount), currency:"BDT",
      status, invoiceNo, transactionId: transactionId || null,
      counselorId: isTeamMember ? profile.id : null,
      createdBy: profile?.name,
    };
    await add(COLLECTIONS.payments, data);
    await logActivity(profile?.id, profile?.name, "payment রেকর্ড করেছেন", `${form.studentName} — ${fmtMoney(form.amount)}`);
    setShowForm(false); setForm(BLANK);
    showToast(status==="success" ? "✅ Payment সফল হয়েছে!" : "⏳ Payment জমা হয়েছে — যাচাই বাকি");
    await reload();
  };

  const submit = () => {
    if (!form.studentName.trim() || !form.amount) { showToast("নাম ও Amount দিন","err"); return; }
    if (form.method === "SSLCommerz") { setSandboxFor(form); return; }
    savePayment();
  };

  const verifyPayment = async (p) => {
    await update(COLLECTIONS.payments, p.id, { status:"success", verifiedBy:profile?.name, verifiedAt:nowISO() });
    await logActivity(profile?.id, profile?.name, "payment verify করেছেন", p.studentName);
    showToast("✅ Verified");
    await reload();
  };
  const rejectPayment = async (p) => {
    await update(COLLECTIONS.payments, p.id, { status:"failed", rejectedBy:profile?.name });
    showToast("❌ Reject করা হয়েছে");
    await reload();
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>💳 Payments load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      {sandboxFor && <SSLCommerzSandboxModal C={C} btn={btn} form={sandboxFor} onClose={()=>setSandboxFor(null)}
        onSuccess={async (txnId)=>{ setSandboxFor(null); await savePayment("success", txnId); }}/>}

      {canManage && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, marginBottom:14 }}>
          <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.green}44` }) }}><div style={{ fontSize:11, color:C.muted }}>মোট আদায়</div><div style={{ fontSize:18, fontWeight:800, color:C.green }}>{fmtMoney(totalCollected)}</div></div>
          <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.accent2}44` }) }}><div style={{ fontSize:11, color:C.muted }}>এই মাসে</div><div style={{ fontSize:18, fontWeight:800, color:C.accent2 }}>{fmtMoney(thisMonth)}</div></div>
          <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.yellow}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Pending যাচাই</div><div style={{ fontSize:18, fontWeight:800, color:C.yellow }}>{pendingCount}</div></div>
        </div>
      )}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
        <div style={{ display:"flex", gap:4 }}>
          {[["all","🌍 সব"],["pending","⏳ Pending"],["success","✅ Success"]].map(([k,l])=>(
            <button key={k} onClick={()=>setTab(k)} style={btn(C.accent2, tab===k, true)}>{l}</button>
          ))}
        </div>
        <button onClick={()=>{ setShowForm(!showForm); setForm(BLANK); }} style={btn(C.accent, showForm)}>+ {isStudent?"Payment করুন":"Record Payment"}</button>
      </div>

      {showForm && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.accent}` }) }}>
          <div style={{ fontWeight:700, color:C.accent, marginBottom:12 }}>💳 {isStudent?"নতুন Payment":"Payment রেকর্ড করুন"}</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নাম *</div><input value={form.studentName} onChange={e=>setF("studentName",e.target.value)} disabled={isStudent} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ফোন</div><input value={form.phone} onChange={e=>setF("phone",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ইমেইল</div><input value={form.email} onChange={e=>setF("email",e.target.value)} disabled={isStudent} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>উদ্দেশ্য</div><select value={form.purpose} onChange={e=>setF("purpose",e.target.value)} style={inp()}>{(settings?.paymentPurposes||PAYMENT_PURPOSES).map(p=><option key={p}>{p}</option>)}</select></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Amount (BDT) *</div><input type="number" value={form.amount} onChange={e=>setF("amount",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Method</div>
              <select value={form.method} onChange={e=>setF("method",e.target.value)} style={inp()}>{(settings?.paymentMethods||PAYMENT_METHODS).map(m=><option key={m}>{m}</option>)}</select>
            </div>
            {form.method!=="SSLCommerz" && form.method!=="Cash" && (
              <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Reference/Transaction ID</div><input value={form.reference} onChange={e=>setF("reference",e.target.value)} placeholder="bKash TrxID ইত্যাদি" style={inp()}/></div>
            )}
            {!isTeamMember && canManage && <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch</div>
              <select value={form.branchId} onChange={e=>setF("branchId",e.target.value)} style={inp()}>
                <option value="">— নির্বাচন —</option>
                {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>}
          </div>
          {form.method==="SSLCommerz" && <div style={{ fontSize:11, color:C.orange, marginBottom:10, background:`${C.orange}12`, padding:"8px 10px", borderRadius:6 }}>🔵 SSLCommerz Sandbox mode — এখন demo checkout দেখাবে, Blaze এ সত্যি payment হবে।</div>}
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={submit} style={btn(C.accent,true)}>{form.method==="SSLCommerz"?"💳 Checkout করুন":"✅ Submit"}</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {visible.map(p=>{
          const si = STATUS_INFO[p.status]||STATUS_INFO.pending;
          return (
            <div key={p.id} style={{ ...card({ padding:14, border:`1px solid ${si.color}44` }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:800, fontSize:14 }}>{p.studentName}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{p.purpose} · {p.method} · {bName(p.branchId)}</div>
                  <div style={{ fontSize:10, color:C.muted }}>{p.invoiceNo} · {fmtDateTime(p.createdAt)}</div>
                  {p.reference && <div style={{ fontSize:10, color:C.muted }}>Ref: {p.reference}</div>}
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:16, fontWeight:800, color:C.accent }}>{fmtMoney(p.amount, p.currency)}</div>
                  <span style={{ background:`${si.color}18`, color:si.color, borderRadius:20, padding:"2px 9px", fontSize:10, fontWeight:700 }}>{si.label}</span>
                </div>
              </div>
              <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
                {p.status==="success" && <button onClick={()=>generateInvoicePDF(p)} style={btn(C.accent2,false,true)}>📄 Invoice PDF</button>}
                {canManage && p.status==="pending" && <>
                  <button onClick={()=>verifyPayment(p)} style={btn(C.green,true,true)}>✅ Verify</button>
                  <button onClick={()=>rejectPayment(p)} style={btn(C.red,false,true)}>❌ Reject</button>
                </>}
              </div>
            </div>
          );
        })}
        {visible.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো payment নেই।</div>}
      </div>
    </div>
  );
}

function SSLCommerzSandboxModal({ C, btn, form, onClose, onSuccess }) {
  const [processing, setProcessing] = useState(false);
  const pay = () => {
    setProcessing(true);
    setTimeout(()=>{
      const txnId = "SSLCZ" + Date.now().toString().slice(-10);
      onSuccess(txnId);
    }, 1500);
  };
  return (
    <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.75)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div style={{ background:"#fff", borderRadius:14, padding:24, width:"100%", maxWidth:360, textAlign:"center" }}>
        <div style={{ fontWeight:800, fontSize:16, color:"#0F1F4D" }}>🔒 SSLCommerz</div>
        <div style={{ fontSize:11, color:"#F44336", fontWeight:700, marginBottom:14 }}>SANDBOX / TEST MODE</div>
        <div style={{ background:"#f5f5f5", borderRadius:10, padding:16, marginBottom:16, textAlign:"left" }}>
          <div style={{ fontSize:12, color:"#666" }}>পরিশোধ করছেন</div>
          <div style={{ fontWeight:800, fontSize:20, color:"#0F1F4D" }}>৳ {Number(form.amount).toLocaleString()}</div>
          <div style={{ fontSize:11, color:"#888", marginTop:4 }}>{form.purpose} — {form.studentName}</div>
        </div>
        {processing ? (
          <div style={{ padding:20, color:"#666" }}>⏳ Processing payment...</div>
        ) : (
          <>
            <button onClick={pay} style={{ width:"100%", background:"#22C0E8", color:"#fff", border:"none", borderRadius:8, padding:"12px", fontWeight:700, fontSize:14, cursor:"pointer", marginBottom:8 }}>💳 Pay Now (Test Card)</button>
            <button onClick={onClose} style={{ width:"100%", background:"transparent", color:"#999", border:"none", padding:"8px", cursor:"pointer" }}>বাতিল করুন</button>
          </>
        )}
      </div>
    </div>
  );
}
