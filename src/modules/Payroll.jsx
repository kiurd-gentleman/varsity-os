// VarsityOS · Payroll Module (Accounts part 1)
import { useState, useEffect, useMemo } from "react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, DEFAULT_PAYROLL_RULES, nowISO, fmtDate, fmtMoney } from "../lib/datamodel";

const monthLabel = (ym) => { const [y,m]=ym.split("-"); return new Date(y,m-1).toLocaleDateString("en-GB",{month:"long",year:"numeric"}); };
const thisMonth = () => new Date().toISOString().slice(0,7);

const generatePayslipPDF = (s) => {
  const doc = new jsPDF();
  doc.setFontSize(18); doc.setTextColor(15,31,77);
  doc.text("Student Council", 14, 20);
  doc.setFontSize(10); doc.setTextColor(100);
  doc.text(`Payslip — ${monthLabel(s.month)}`, 14, 27);
  doc.setDrawColor(220); doc.line(14, 32, 196, 32);

  autoTable(doc, {
    startY: 40,
    head: [["বিবরণ","টাকা (BDT)"]],
    body: [
      ["Employee", s.memberName],
      ["Month", monthLabel(s.month)],
      ["Base Salary", fmtMoney(s.baseSalary)],
      ["দেরি কর্তন (Late Deduction)", `- ${fmtMoney(s.lateDeduction)}`],
      ["Leave কর্তন (No Notice)", `- ${fmtMoney(s.leaveDeduction)}`],
      ["অতিরিক্ত কর্তন", s.deductionExtra?`- ${fmtMoney(s.deductionExtra)} (${s.deductionReason||""})`:"—"],
      ["Bonus", s.bonus?`+ ${fmtMoney(s.bonus)} (${s.bonusReason||""})`:"—"],
      ["নীট বেতন (Net Salary)", fmtMoney(s.netSalary)],
    ],
    theme:"grid", headStyles:{ fillColor:[15,31,77] }, styles:{ fontSize:10 },
  });
  const y = (doc.lastAutoTable?.finalY||120)+15;
  doc.setFontSize(9); doc.setTextColor(140);
  doc.text("এটি একটি কম্পিউটার-জেনারেটেড পে-স্লিপ। Student Council · VarsityOS System", 14, y);
  doc.save(`payslip-${s.memberName.replace(/\s+/g,"-")}-${s.month}.pdf`);
};

export default function Payroll({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, settings, isAdmin, isBranchManager, isTeamMember } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const rules = settings?.payrollRules || DEFAULT_PAYROLL_RULES;

  const [loading, setLoading] = useState(true);
  const [salaries, setSalaries] = useState([]);
  const [team, setTeam] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [month, setMonth] = useState(thisMonth());
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const BLANK = { memberId:"", baseSalary:"", lateMinutes:"0", leavesWithoutNotice:"0", targetAchieved:false, bonusExtra:"0", bonusReason:"", deductionExtra:"0", deductionReason:"" };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const [sl, pf] = await Promise.all([ getAll(COLLECTIONS.salaries), getAll(COLLECTIONS.profiles) ]);
    setSalaries(sl.filter(s=>!s.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const visible = useMemo(()=>{
    let list = salaries;
    if (isTeamMember) list = list.filter(s=>s.memberId===profile?.id);
    else if (isBranchManager) { const ids = team.filter(t=>t.branch===profile?.branch).map(t=>t.id); list = list.filter(s=>ids.includes(s.memberId)); }
    return list.sort((a,b)=> b.month.localeCompare(a.month));
  }, [salaries, isTeamMember, isBranchManager, team, profile]);

  const onSelectMember = (memberId) => {
    const m = team.find(t=>t.id===memberId);
    setF("memberId", memberId);
    setF("baseSalary", m?.salary || "");
  };

  const calc = useMemo(()=>{
    const base = Number(form.baseSalary)||0;
    const lateMin = Number(form.lateMinutes)||0;
    const extraLate = Math.max(0, lateMin - (rules.gracePeriodMinutes||0));
    const lateDeduction = extraLate * (rules.latePerMinute||0);
    const leaves = Number(form.leavesWithoutNotice)||0;
    const leaveDeduction = leaves * (rules.leaveWithoutNoticeCut||0);
    const bonus = (form.targetAchieved ? (rules.bonusOnTarget||0) : 0) + (Number(form.bonusExtra)||0);
    const deductionExtra = Number(form.deductionExtra)||0;
    const netSalary = base - lateDeduction - leaveDeduction + bonus - deductionExtra;
    return { lateDeduction, leaveDeduction, bonus, netSalary };
  }, [form, rules]);

  const saveSalary = async () => {
    if (!form.memberId || !form.baseSalary) { showToast("Member ও Base Salary দিন","err"); return; }
    const member = team.find(t=>t.id===form.memberId);
    const data = {
      memberId: form.memberId, memberName: member?.name||"—", month,
      baseSalary: Number(form.baseSalary),
      lateMinutes: Number(form.lateMinutes), lateDeduction: calc.lateDeduction,
      leavesWithoutNotice: Number(form.leavesWithoutNotice), leaveDeduction: calc.leaveDeduction,
      bonus: calc.bonus, bonusReason: form.targetAchieved ? `Target achieved${form.bonusReason?" · "+form.bonusReason:""}` : form.bonusReason,
      deductionExtra: Number(form.deductionExtra), deductionReason: form.deductionReason,
      netSalary: calc.netSalary, status:"draft", createdBy: profile?.name,
    };
    const existing = salaries.find(s=>s.memberId===form.memberId && s.month===month);
    if (existing) { await update(COLLECTIONS.salaries, existing.id, data); showToast("✅ আপডেট হয়েছে"); }
    else { await add(COLLECTIONS.salaries, data); await logActivity(profile?.id, profile?.name, "payroll তৈরি", `${member?.name} — ${month}`); showToast("✅ Payroll তৈরি হয়েছে"); }
    setShowForm(false); setForm(BLANK);
    await reload();
  };

  const markPaid = async (s) => {
    await update(COLLECTIONS.salaries, s.id, { status:"paid", paidAt: nowISO(), paidBy: profile?.name });
    await logActivity(profile?.id, profile?.name, "payroll paid করেছেন", `${s.memberName} — ${s.month}`);
    showToast("✅ Paid হিসেবে মার্ক হয়েছে");
    await reload();
  };

  const startEdit = (s) => {
    setMonth(s.month);
    setForm({ memberId:s.memberId, baseSalary:s.baseSalary, lateMinutes:s.lateMinutes, leavesWithoutNotice:s.leavesWithoutNotice, targetAchieved:(s.bonusReason||"").includes("Target achieved"), bonusExtra: s.bonus - ((s.bonusReason||"").includes("Target achieved")?rules.bonusOnTarget:0), bonusReason: s.bonusReason?.replace("Target achieved · ","").replace("Target achieved",""), deductionExtra:s.deductionExtra, deductionReason:s.deductionReason });
    setShowForm(true);
  };

  const eligibleMembers = team.filter(t=> isAdmin || (isBranchManager && t.branch===profile?.branch));

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>💰 Payroll load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      {canManage && (
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <span style={{ fontSize:12, color:C.muted }}>মাস:</span>
            <input type="month" value={month} onChange={e=>setMonth(e.target.value)} style={inp({ width:150 })}/>
          </div>
          <button onClick={()=>{ setShowForm(!showForm); setForm(BLANK); }} style={btn(C.accent, showForm)}>+ Payroll তৈরি করুন</button>
        </div>
      )}

      {showForm && canManage && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.accent}` }) }}>
          <div style={{ fontWeight:700, color:C.accent, marginBottom:12 }}>💰 Payroll — {monthLabel(month)}</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Team Member *</div>
              <select value={form.memberId} onChange={e=>onSelectMember(e.target.value)} style={inp()}>
                <option value="">— নির্বাচন —</option>
                {eligibleMembers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Base Salary (BDT) *</div><input type="number" value={form.baseSalary} onChange={e=>setF("baseSalary",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>মোট দেরি (মিনিট, এই মাসে)</div><input type="number" value={form.lateMinutes} onChange={e=>setF("lateMinutes",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Notice ছাড়া Leave (দিন)</div><input type="number" value={form.leavesWithoutNotice} onChange={e=>setF("leavesWithoutNotice",e.target.value)} style={inp()}/></div>
          </div>

          <label style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer", fontSize:13, marginBottom:10 }}>
            <input type="checkbox" checked={form.targetAchieved} onChange={e=>setF("targetAchieved",e.target.checked)}/> 🎯 Target achieved (bonus {fmtMoney(rules.bonusOnTarget)})
          </label>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অতিরিক্ত Bonus (ঐচ্ছিক)</div><input type="number" value={form.bonusExtra} onChange={e=>setF("bonusExtra",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Bonus কারণ</div><input value={form.bonusReason} onChange={e=>setF("bonusReason",e.target.value)} placeholder="ভালো performance..." style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অতিরিক্ত কর্তন (ঐচ্ছিক)</div><input type="number" value={form.deductionExtra} onChange={e=>setF("deductionExtra",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>কর্তনের কারণ</div><input value={form.deductionReason} onChange={e=>setF("deductionReason",e.target.value)} placeholder="খারাপ performance..." style={inp()}/></div>
          </div>

          <div style={{ background:C.card2, borderRadius:8, padding:12, marginBottom:12, fontSize:12 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}><span style={{ color:C.muted }}>দেরি কর্তন:</span><span style={{ color:C.red }}>- {fmtMoney(calc.lateDeduction)}</span></div>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}><span style={{ color:C.muted }}>Leave কর্তন:</span><span style={{ color:C.red }}>- {fmtMoney(calc.leaveDeduction)}</span></div>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:3 }}><span style={{ color:C.muted }}>Bonus:</span><span style={{ color:C.green }}>+ {fmtMoney(calc.bonus)}</span></div>
            <div style={{ display:"flex", justifyContent:"space-between", marginTop:6, paddingTop:6, borderTop:`1px solid ${C.border}`, fontWeight:800, fontSize:14 }}><span>নীট বেতন:</span><span style={{ color:C.accent }}>{fmtMoney(calc.netSalary)}</span></div>
          </div>

          <div style={{ display:"flex", gap:8 }}>
            <button onClick={saveSalary} style={btn(C.accent,true)}>✅ Save</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {visible.map(s=>(
          <div key={s.id} style={{ ...card({ padding:14, border:`1px solid ${s.status==="paid"?C.green+"44":C.yellow+"44"}` }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap" }}>
              <div>
                <div style={{ fontWeight:800, fontSize:14 }}>{s.memberName}</div>
                <div style={{ fontSize:11, color:C.muted }}>{monthLabel(s.month)}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:16, fontWeight:800, color:C.accent }}>{fmtMoney(s.netSalary)}</div>
                <span style={{ background:`${s.status==="paid"?C.green:C.yellow}18`, color:s.status==="paid"?C.green:C.yellow, borderRadius:20, padding:"2px 9px", fontSize:10, fontWeight:700 }}>{s.status==="paid"?"✅ Paid":"⏳ Draft"}</span>
              </div>
            </div>
            <div style={{ display:"flex", gap:10, marginTop:8, fontSize:11, color:C.muted, flexWrap:"wrap" }}>
              <span>Base: {fmtMoney(s.baseSalary)}</span>
              <span style={{ color:C.red }}>দেরি: -{fmtMoney(s.lateDeduction)}</span>
              <span style={{ color:C.red }}>Leave: -{fmtMoney(s.leaveDeduction)}</span>
              <span style={{ color:C.green }}>Bonus: +{fmtMoney(s.bonus)}</span>
            </div>
            <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
              <button onClick={()=>generatePayslipPDF(s)} style={btn(C.accent2,false,true)}>📄 Payslip PDF</button>
              {canManage && s.status==="draft" && <button onClick={()=>startEdit(s)} style={btn(C.yellow,false,true)}>✏️ Edit</button>}
              {canManage && s.status==="draft" && <button onClick={()=>markPaid(s)} style={btn(C.green,true,true)}>✅ Paid করুন</button>}
            </div>
          </div>
        ))}
        {visible.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো payroll রেকর্ড নেই।</div>}
      </div>
    </div>
  );
}
