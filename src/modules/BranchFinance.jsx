// VarsityOS · Branch Finance Module (Accounts part 3)
import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, EXPENSE_CATEGORIES, DEFAULT_BRANCH_REVENUE_SHARE, nowISO, fmtDate, fmtDateTime, fmtMoney } from "../lib/datamodel";

const generateAgreementPDF = (a) => {
  const doc = new jsPDF();
  doc.setFontSize(18); doc.setTextColor(15,31,77);
  doc.text("Student Council", 14, 20);
  doc.setFontSize(12); doc.setTextColor(80);
  doc.text("Branch Partnership Agreement", 14, 28);
  doc.setDrawColor(220); doc.line(14, 33, 196, 33);

  autoTable(doc, {
    startY: 40,
    head: [["Field","Details"]],
    body: [
      ["Branch Name", a.branchName],
      ["Effective Date", fmtDate(a.effectiveDate)],
      ["Head Office Revenue Share", `${a.revenueSharePercent}%`],
      ["Agreement Notes", a.notes || "—"],
      ["Generated On", fmtDateTime(nowISO())],
    ],
    theme:"grid", headStyles:{ fillColor:[15,31,77] }, styles:{ fontSize:10 },
  });

  const y = (doc.lastAutoTable?.finalY||100)+20;
  doc.setFontSize(10); doc.setTextColor(60);
  doc.text("এই চুক্তি অনুযায়ী উক্ত ব্রাঞ্চ তার সংগৃহীত রাজস্বের উপরোক্ত শতাংশ Head Office কে প্রদান করতে সম্মত।", 14, y, { maxWidth:180 });
  doc.text("_______________________", 14, y+30);
  doc.text("Branch Representative", 14, y+36);
  doc.text("_______________________", 120, y+30);
  doc.text("Head Office (Student Council)", 120, y+36);

  doc.save(`agreement-${a.branchName.replace(/\s+/g,"-")}.pdf`);
};

export default function BranchFinance({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const defaultShare = settings?.branchRevenueShare ?? DEFAULT_BRANCH_REVENUE_SHARE;

  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [agreements, setAgreements] = useState([]);
  const [sub, setSub] = useState("summary");
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const EX_BLANK = { branchId:"", category:"Office Rent", amount:"", description:"", date: new Date().toISOString().slice(0,10), isCentral:false };
  const [exForm, setExForm] = useState(EX_BLANK);
  const setEx = (k,v)=>setExForm(p=>({...p,[k]:v}));

  const AG_BLANK = { branchId:"", revenueSharePercent: defaultShare, effectiveDate:new Date().toISOString().slice(0,10), notes:"" };
  const [agForm, setAgForm] = useState(AG_BLANK);
  const setAg = (k,v)=>setAgForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const [br, pm, ex, ag] = await Promise.all([
      getAll(COLLECTIONS.branches), getAll(COLLECTIONS.payments), getAll(COLLECTIONS.expenses), getAll(COLLECTIONS.agreements),
    ]);
    setBranches(br.filter(b=>!b.archived));
    setPayments(pm.filter(p=>!p.archived));
    setExpenses(ex.filter(e=>!e.archived));
    setAgreements(ag.filter(a=>!a.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const summary = useMemo(()=>{
    const headBranch = branches.find(b=>b.isHead);
    return branches.map(b=>{
      const revenue = payments.filter(p=>p.branchId===b.id && p.status==="success").reduce((s,p)=>s+Number(p.amount||0),0);
      const branchExpenses = expenses.filter(e=>e.branchId===b.id).reduce((s,e)=>s+Number(e.amount||0),0);
      const centralExpenses = expenses.filter(e=>e.branchId===b.id && e.isCentral).reduce((s,e)=>s+Number(e.amount||0),0);
      const agreement = agreements.find(a=>a.branchId===b.id);
      const sharePct = agreement?.revenueSharePercent ?? defaultShare;
      const headShare = b.isHead ? 0 : Math.round(revenue * (sharePct/100));
      const net = revenue - branchExpenses - headShare;
      return { branch:b, revenue, branchExpenses, centralExpenses, headShare, sharePct, net, agreement };
    });
  }, [branches, payments, expenses, agreements, defaultShare]);

  const headBranchReceives = summary.filter(s=>!s.branch.isHead).reduce((s,x)=>s+x.headShare,0);
  const totalRevenue = summary.reduce((s,x)=>s+x.revenue,0);
  const totalExpenses = summary.reduce((s,x)=>s+x.branchExpenses,0);

  const saveExpense = async () => {
    if (!exForm.branchId || !exForm.amount) { showToast("Branch ও Amount দিন","err"); return; }
    await add(COLLECTIONS.expenses, { ...exForm, amount:Number(exForm.amount), createdBy: profile?.name });
    await logActivity(profile?.id, profile?.name, "expense যোগ", `${exForm.category} — ${fmtMoney(exForm.amount)}`);
    setShowForm(false); setExForm(EX_BLANK);
    showToast("✅ Expense যোগ হয়েছে");
    await reload();
  };

  const saveAgreement = async () => {
    if (!agForm.branchId) { showToast("Branch নির্বাচন করুন","err"); return; }
    const existing = agreements.find(a=>a.branchId===agForm.branchId);
    const bName = branches.find(b=>b.id===agForm.branchId)?.name || "—";
    const data = { ...agForm, branchName: bName, revenueSharePercent:Number(agForm.revenueSharePercent), createdBy: profile?.name };
    if (existing) await update(COLLECTIONS.agreements, existing.id, data);
    else await add(COLLECTIONS.agreements, data);
    showToast("✅ Agreement সংরক্ষণ হয়েছে");
    await reload();
  };

  const bName = (id) => branches.find(b=>b.id===id)?.name || "—";

  const S1 = (a,col) => ({ padding:"9px 14px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:a?C.card:"transparent", color:a?col:C.muted, borderBottom:a?`2px solid ${col}`:"2px solid transparent" });

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:30 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"flex", gap:2, marginBottom:16, borderBottom:`1px solid ${C.border}`, overflowX:"auto" }}>
        <button style={S1(sub==="summary",C.accent)} onClick={()=>setSub("summary")}>📊 Summary</button>
        <button style={S1(sub==="expenses",C.red)} onClick={()=>setSub("expenses")}>💸 Expenses</button>
        <button style={S1(sub==="agreement",C.purple)} onClick={()=>setSub("agreement")}>📄 Agreement</button>
      </div>

      {sub==="summary" && (
        <div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))", gap:10, marginBottom:16 }}>
            <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.green}44` }) }}><div style={{ fontSize:11, color:C.muted }}>মোট Revenue</div><div style={{ fontSize:16, fontWeight:800, color:C.green }}>{fmtMoney(totalRevenue)}</div></div>
            <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.red}44` }) }}><div style={{ fontSize:11, color:C.muted }}>মোট Expenses</div><div style={{ fontSize:16, fontWeight:800, color:C.red }}>{fmtMoney(totalExpenses)}</div></div>
            <div style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${C.purple}44` }) }}><div style={{ fontSize:11, color:C.muted }}>Head Branch পাবে</div><div style={{ fontSize:16, fontWeight:800, color:C.purple }}>{fmtMoney(headBranchReceives)}</div></div>
          </div>

          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {summary.map(s=>(
              <div key={s.branch.id} style={{ ...card({ padding:14, border:`1px solid ${s.branch.isHead?C.purple+"55":C.border}` }) }}>
                <div style={{ fontWeight:800, fontSize:14 }}>{s.branch.name} {s.branch.isHead && <span style={{ fontSize:10, color:C.purple }}>👑 HEAD</span>}</div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(100px,1fr))", gap:8, marginTop:8 }}>
                  <div><div style={{ fontSize:10, color:C.muted }}>Revenue</div><div style={{ fontSize:13, fontWeight:700, color:C.green }}>{fmtMoney(s.revenue)}</div></div>
                  <div><div style={{ fontSize:10, color:C.muted }}>Expenses</div><div style={{ fontSize:13, fontWeight:700, color:C.red }}>{fmtMoney(s.branchExpenses)}</div></div>
                  {!s.branch.isHead && <div><div style={{ fontSize:10, color:C.muted }}>Head Share ({s.sharePct}%)</div><div style={{ fontSize:13, fontWeight:700, color:C.purple }}>-{fmtMoney(s.headShare)}</div></div>}
                  <div><div style={{ fontSize:10, color:C.muted }}>Net</div><div style={{ fontSize:13, fontWeight:800, color:C.accent }}>{fmtMoney(s.net)}</div></div>
                </div>
                {s.centralExpenses>0 && <div style={{ fontSize:10, color:C.orange, marginTop:6 }}>🔵 Central Office খরচ: {fmtMoney(s.centralExpenses)} (revenue থেকে কর্তনযোগ্য)</div>}
              </div>
            ))}
            {summary.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো branch নেই।</div>}
          </div>
        </div>
      )}

      {sub==="expenses" && (
        <div>
          {canManage && (
            <div style={{ display:"flex", justifyContent:"flex-end", marginBottom:12 }}>
              <button onClick={()=>{ setShowForm(!showForm); setExForm(EX_BLANK); }} style={btn(C.red, showForm)}>+ Expense যোগ করুন</button>
            </div>
          )}
          {showForm && (
            <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.red}` }) }}>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch *</div>
                  <select value={exForm.branchId} onChange={e=>setEx("branchId",e.target.value)} style={inp()}>
                    <option value="">— নির্বাচন —</option>
                    {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Category</div>
                  <select value={exForm.category} onChange={e=>setEx("category",e.target.value)} style={inp()}>{(settings?.expenseCategories||EXPENSE_CATEGORIES).map(c=><option key={c}>{c}</option>)}</select>
                </div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Amount (BDT) *</div><input type="number" value={exForm.amount} onChange={e=>setEx("amount",e.target.value)} style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>তারিখ</div><input type="date" value={exForm.date} onChange={e=>setEx("date",e.target.value)} style={inp()}/></div>
                <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>বিবরণ</div><input value={exForm.description} onChange={e=>setEx("description",e.target.value)} style={inp()}/></div>
              </div>
              <label style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer", fontSize:13, marginBottom:12 }}>
                <input type="checkbox" checked={exForm.isCentral} onChange={e=>setEx("isCentral",e.target.checked)}/> 🔵 এটি Central Office থেকে করা খরচ (branch revenue থেকে কর্তন হবে)
              </label>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={saveExpense} style={btn(C.accent,true)}>✅ Save</button>
                <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
              </div>
            </div>
          )}
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {expenses.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(e=>(
              <div key={e.id} style={{ ...card({ padding:12, display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }) }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:13 }}>{e.category} {e.isCentral && <span style={{ fontSize:9, color:C.orange }}>🔵 CENTRAL</span>}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{bName(e.branchId)} · {fmtDate(e.date)} {e.description&&`· ${e.description}`}</div>
                </div>
                <div style={{ fontSize:15, fontWeight:800, color:C.red }}>- {fmtMoney(e.amount)}</div>
              </div>
            ))}
            {expenses.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো expense নেই।</div>}
          </div>
        </div>
      )}

      {sub==="agreement" && (
        <div>
          {canManage && (
            <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}44` }) }}>
              <div style={{ fontWeight:700, color:C.purple, marginBottom:12 }}>📄 Branch Agreement তৈরি/আপডেট</div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch *</div>
                  <select value={agForm.branchId} onChange={e=>{ setAg("branchId",e.target.value); const ex=agreements.find(a=>a.branchId===e.target.value); if(ex) setAgForm({branchId:e.target.value, revenueSharePercent:ex.revenueSharePercent, effectiveDate:ex.effectiveDate, notes:ex.notes}); }} style={inp()}>
                    <option value="">— নির্বাচন —</option>
                    {branches.filter(b=>!b.isHead).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Revenue Share (%)</div><input type="number" value={agForm.revenueSharePercent} onChange={e=>setAg("revenueSharePercent",e.target.value)} style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>কার্যকর তারিখ</div><input type="date" value={agForm.effectiveDate} onChange={e=>setAg("effectiveDate",e.target.value)} style={inp()}/></div>
              </div>
              <div style={{ marginBottom:12 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নোট</div><textarea value={agForm.notes} onChange={e=>setAg("notes",e.target.value)} rows={2} style={inp({ resize:"vertical" })}/></div>
              <button onClick={saveAgreement} style={btn(C.purple,true)}>✅ Save Agreement</button>
            </div>
          )}
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {agreements.map(a=>(
              <div key={a.id} style={{ ...card({ padding:14 }) }}>
                <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                  <div>
                    <div style={{ fontWeight:800, fontSize:14 }}>{a.branchName}</div>
                    <div style={{ fontSize:11, color:C.muted }}>Revenue Share: {a.revenueSharePercent}% · কার্যকর: {fmtDate(a.effectiveDate)}</div>
                    {a.notes && <div style={{ fontSize:11, color:C.muted, marginTop:4 }}>{a.notes}</div>}
                  </div>
                  <button onClick={()=>generateAgreementPDF(a)} style={btn(C.accent2,true,true)}>📄 PDF Download</button>
                </div>
              </div>
            ))}
            {agreements.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো agreement তৈরি হয়নি।</div>}
          </div>
        </div>
      )}
    </div>
  );
}
