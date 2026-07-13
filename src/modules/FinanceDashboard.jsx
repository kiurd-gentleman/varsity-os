// VarsityOS · Finance Dashboard (Blueprint Phase 4 — সব Student এর সম্মিলিত view)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll } from "../lib/firestore-helpers";
import { COLLECTIONS } from "../lib/datamodel";
import { getAllFinancialItems, getPendingVerificationPayments, verifyPayment, rejectPayment } from "../lib/financeCore";
import FinanceTimeline from "./FinanceTimeline";

export default function FinanceDashboard({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { settings, profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [clients, setClients] = useState([]);
  const [branches, setBranches] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [workflowFilter, setWorkflowFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [branchFilter, setBranchFilter] = useState("all");
  const [openStudentId, setOpenStudentId] = useState(null);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const reload = async () => {
    const [it, cl, br, pv] = await Promise.all([
      getAllFinancialItems(), getAll(COLLECTIONS.clients), getAll(COLLECTIONS.branches), getPendingVerificationPayments(),
    ]);
    setItems(it);
    setClients(cl.filter(c=>!c.archived));
    setBranches(br.filter(b=>!b.archived));
    setPendingPayments(pv);
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const bName = (id) => branches.find(b=>b.id===id)?.name || "শাখা নির্ধারিত নয়";

  const doVerify = async (paymentId) => {
    await verifyPayment(paymentId, profile?.name);
    showToast("✅ Payment verify হয়েছে");
    await reload();
  };
  const doReject = async (paymentId) => {
    await rejectPayment(paymentId, profile?.name);
    showToast("❌ Payment reject হয়েছে");
    await reload();
  };

  const cName = (id) => clients.find(c=>c.id===id)?.name || "—";

  const summary = {};
  items.forEach(i => {
    if (!summary[i.currency]) summary[i.currency] = { charged:0, paid:0, count:0 };
    summary[i.currency].charged += Number(i.amount||0);
    summary[i.currency].paid += Number(i.totalPaid||0);
    summary[i.currency].count += 1;
  });

  const workflowCounts = {};
  items.forEach(i => { workflowCounts[i.workflow||"other"] = (workflowCounts[i.workflow||"other"]||0)+1; });

  const filtered = items.filter(i => {
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      const hay = `${cName(i.studentId)} ${i.feeLabel}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    if (workflowFilter!=="all" && i.workflow!==workflowFilter) return false;
    if (branchFilter!=="all" && i.branchId!==branchFilter) return false;
    if (statusFilter!=="all" && i.status!==statusFilter) return false;
    return true;
  }).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));

  const statusColor = (s) => s==="paid"?C.green : s==="partially_paid"?C.yellow : s==="invoiced"?C.accent2 : C.muted;
  const statusLabel = (s) => s==="paid"?"✅ Paid" : s==="partially_paid"?"🟡 আংশিক" : s==="invoiced"?"📄 Invoiced" : "⏳ Pending";

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>💰 Finance load হচ্ছে...</div>;

  if (openStudentId) {
    return (
      <div>
        <button onClick={()=>{ setOpenStudentId(null); reload(); }} style={{ ...btn(C.muted,false,true), marginBottom:14 }}>← ফিরে যান</button>
        <div style={{ fontWeight:800, fontSize:15, marginBottom:12 }}>💰 {cName(openStudentId)} এর Financial Timeline</div>
        <FinanceTimeline themeKey={themeKey} studentId={openStudentId} settings={settings} canManage={true}/>
      </div>
    );
  }

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.green, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      {pendingPayments.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:`1px solid ${C.yellow}44` }) }}>
          <div style={{ fontWeight:700, fontSize:13, color:C.yellow, marginBottom:10 }}>⏳ যাচাই-অপেক্ষমাণ Payment ({pendingPayments.length}টি)</div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {pendingPayments.map(p=>(
              <div key={p.id} style={{ background:C.card2, borderRadius:8, padding:"10px 12px", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:8 }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:13 }}>{clients.find(c=>c.id===p.studentId)?.name||"—"}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{p.currency} {p.amount} · {p.method} · Ref: {p.reference||"—"}</div>
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  <button onClick={()=>doVerify(p.id)} style={btn(C.green,true,true)}>✅ Verify</button>
                  <button onClick={()=>doReject(p.id)} style={btn(C.red,false,true)}>❌ Reject</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:16 }}>
        {Object.entries(summary).map(([cur, s])=>(
          <div key={cur} style={{ ...card({ padding:12 }), flex:1, minWidth:130 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>{cur} ({s.count}টি item)</div>
            <div style={{ fontSize:13 }}>মোট চার্জ: <b>{s.charged.toLocaleString()}</b></div>
            <div style={{ fontSize:13, color:C.green }}>জমা: <b>{s.paid.toLocaleString()}</b></div>
            <div style={{ fontSize:13, color: s.charged-s.paid>0?C.red:C.green }}>বাকি: <b>{(s.charged-s.paid).toLocaleString()}</b></div>
          </div>
        ))}
        {Object.keys(summary).length===0 && <div style={{ ...card({ padding:24, textAlign:"center", color:C.muted }) }}>এখনো কোনো Financial Item নেই।</div>}
      </div>

      {Object.keys(workflowCounts).length>0 && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:16 }}>
          {Object.entries(workflowCounts).map(([wf,count])=>(
            <span key={wf} style={{ fontSize:11, background:`${C.accent2}18`, color:C.accent2, borderRadius:20, padding:"5px 12px", fontWeight:600, textTransform:"capitalize" }}>
              {wf==="application"?"📄 University":wf==="visa"?"🛂 Visa":"📦 Other"}: {count}
            </span>
          ))}
        </div>
      )}

      {branches.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
          <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>🏢 Branch-wise Collection</div>
          <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
            {branches.map(b=>{
              const branchItems = items.filter(i=>i.branchId===b.id);
              const branchPaid = branchItems.reduce((s,i)=>s+Number(i.totalPaid||0),0);
              const branchCharged = branchItems.reduce((s,i)=>s+Number(i.amount||0),0);
              if (branchItems.length===0) return null;
              return (
                <div key={b.id} style={{ display:"flex", justifyContent:"space-between", background:C.card2, borderRadius:8, padding:"7px 12px", fontSize:12 }}>
                  <span>{b.name} ({branchItems.length}টি)</span>
                  <span>জমা: <b style={{color:C.green}}>{branchPaid.toLocaleString()}</b> / চার্জ: {branchCharged.toLocaleString()}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ ...card({ padding:12, marginBottom:14, display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }) }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Student নাম/Fee..." style={inp({ flex:1, minWidth:150 })}/>
        <select value={workflowFilter} onChange={e=>setWorkflowFilter(e.target.value)} style={inp({ width:130 })}>
          <option value="all">সব Workflow</option>
          <option value="application">📄 University</option>
          <option value="visa">🛂 Visa</option>
          <option value="other">📦 Other</option>
        </select>
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} style={inp({ width:120 })}>
          <option value="all">সব Status</option>
          <option value="pending">Pending</option>
          <option value="invoiced">Invoiced</option>
          <option value="partially_paid">আংশিক</option>
          <option value="paid">Paid</option>
        </select>
        <select value={branchFilter} onChange={e=>setBranchFilter(e.target.value)} style={inp({ width:130 })}>
          <option value="all">সব Branch</option>
          {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>

      <div style={{ fontSize:12, color:C.muted, marginBottom:10 }}>{filtered.length}টি Financial Item</div>

      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {filtered.map(i=>(
          <div key={i.id} onClick={()=>setOpenStudentId(i.studentId)} style={{ ...card({ padding:14, cursor:"pointer", border:`1px solid ${statusColor(i.status)}44` }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
              <div>
                <div style={{ fontWeight:700, fontSize:13 }}>{cName(i.studentId)}</div>
                <div style={{ fontSize:11, color:C.muted }}>{i.feeLabel} · {i.currency} {Number(i.amount).toLocaleString()}</div>
              </div>
              <span style={{ fontSize:10, fontWeight:700, color:statusColor(i.status), background:`${statusColor(i.status)}18`, borderRadius:20, padding:"3px 10px", height:"fit-content" }}>{statusLabel(i.status)}</span>
            </div>
          </div>
        ))}
        {filtered.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো ফলাফল পাওয়া যায়নি।</div>}
      </div>
    </div>
  );
}
