// VarsityOS · Document Workflow
import { useState, useRef } from "react";
import { THEMES, mkInp, mkBtn } from "../lib/theme";
import { uploadFile, update } from "../lib/firestore-helpers";
import { DOC_STATUS, nowISO, fmtDate, fmtDateTime } from "../lib/datamodel";

export default function DocumentWorkflow({ themeKey, docs, onChange, canApprove, isStudent, profile, collName, recordId }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C);
  const [busy, setBusy] = useState(null);
  const [rejectFor, setRejectFor] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectDays, setRejectDays] = useState("3");
  const fileRefs = useRef({});

  const patchDoc = async (idx, patch) => {
    const next = docs.map((d,i)=> i===idx ? { ...d, ...patch } : d);
    onChange(next);
    if (collName && recordId) { await update(collName, recordId, { docs: next }); }
  };

  const doUpload = async (idx, file) => {
    if (!file) return;
    setBusy(idx);
    try {
      const res = await uploadFile(`documents/${recordId||"tmp"}`, file);
      await patchDoc(idx, {
        status: "uploaded",
        file: { url: res.url, name: res.name, path: res.path },
        uploadedAt: nowISO(), uploadedBy: profile?.name,
        rejectReason: "", resubmitBy: "",
      });
    } catch (e) {
      await patchDoc(idx, { status:"uploaded", uploadedAt:nowISO(), uploadedBy:profile?.name, file:{ name:file.name } });
    }
    setBusy(null);
  };

  const approve = async (idx) => {
    await patchDoc(idx, { status:"approved", approvedAt:nowISO(), approvedBy:profile?.name, rejectReason:"", resubmitBy:"" });
  };

  const doReject = async () => {
    const idx = rejectFor;
    const resubmitDate = new Date(Date.now() + (+rejectDays||3)*86400000).toISOString();
    await patchDoc(idx, {
      status:"rejected", rejectReason: rejectReason.trim() || "মান সঠিক নয়",
      resubmitBy: resubmitDate, rejectedAt: nowISO(), rejectedBy: profile?.name,
    });
    setRejectFor(null); setRejectReason(""); setRejectDays("3");
  };

  const statusInfo = (s) => DOC_STATUS[s] || DOC_STATUS.pending;

  return (
    <div>
      {rejectFor!==null && (
        <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }} onClick={()=>setRejectFor(null)}>
          <div style={{ background:C.card, border:`1px solid ${C.red}`, borderRadius:14, padding:20, width:"100%", maxWidth:380 }} onClick={e=>e.stopPropagation()}>
            <div style={{ fontWeight:700, fontSize:15, marginBottom:12, color:C.red }}>❌ Document Reject</div>
            <div style={{ marginBottom:10 }}>
              <div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>কারণ (student দেখবে) *</div>
              <textarea value={rejectReason} onChange={e=>setRejectReason(e.target.value)} rows={3} placeholder="যেমন: ছবি ঝাপসা, মেয়াদ শেষ..." style={inp({ resize:"vertical" })}/>
            </div>
            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>কত দিনে আবার দিতে হবে</div>
              <select value={rejectDays} onChange={e=>setRejectDays(e.target.value)} style={inp()}>
                {["1","2","3","5","7","10","15"].map(d=><option key={d} value={d}>{d} দিন</option>)}
              </select>
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={doReject} style={btn(C.red,true)}>❌ Reject করুন</button>
              <button onClick={()=>setRejectFor(null)} style={btn(C.muted)}>বাতিল</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {docs.map((d,idx)=>{
          const si = statusInfo(d.status);
          return (
            <div key={idx} style={{ background:C.card, border:`1px solid ${si.color}44`, borderRadius:10, padding:"12px 14px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8, flexWrap:"wrap" }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>
                    {d.name} {d.required && <span style={{ color:C.red, fontSize:10 }}>*</span>}
                  </div>
                  {d.note && <div style={{ fontSize:11, color:C.muted, marginTop:3, lineHeight:1.5 }}>💡 {d.note}</div>}
                </div>
                <span style={{ background:`${si.color}18`, color:si.color, borderRadius:20, padding:"3px 10px", fontSize:10, fontWeight:700, whiteSpace:"nowrap" }}>
                  {si.label}
                </span>
              </div>

              {d.file && (
                <div style={{ marginTop:8, fontSize:11 }}>
                  {d.file.url
                    ? <a href={d.file.url} target="_blank" rel="noreferrer" style={{ color:C.accent2 }}>📎 {d.file.name} — দেখুন</a>
                    : <span style={{ color:C.muted }}>📎 {d.file.name} (link পরে)</span>}
                  <span style={{ color:C.muted }}> · {fmtDateTime(d.uploadedAt)}</span>
                </div>
              )}

              {d.status==="rejected" && (
                <div style={{ marginTop:8, background:`${C.red}12`, border:`1px solid ${C.red}33`, borderRadius:8, padding:"8px 10px" }}>
                  <div style={{ fontSize:11, color:C.red, fontWeight:700 }}>❌ কারণ: {d.rejectReason}</div>
                  {d.resubmitBy && <div style={{ fontSize:10, color:C.muted, marginTop:2 }}>⏰ আবার দিতে হবে: {fmtDate(d.resubmitBy)} এর মধ্যে</div>}
                </div>
              )}

              {d.status==="approved" && (
                <div style={{ marginTop:8, fontSize:11, color:C.green }}>✅ {d.approvedBy} অনুমোদন করেছেন · {fmtDateTime(d.approvedAt)}</div>
              )}

              <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
                {isStudent && (d.status==="pending" || d.status==="rejected") && (
                  <>
                    <input ref={el=>fileRefs.current[idx]=el} type="file" style={{ display:"none" }} onChange={e=>e.target.files[0]&&doUpload(idx, e.target.files[0])}/>
                    <button onClick={()=>fileRefs.current[idx]?.click()} disabled={busy===idx} style={btn(C.accent2, true, true)}>
                      {busy===idx ? "⏳ upload হচ্ছে..." : (d.status==="rejected"?"🔄 আবার Upload":"📤 Upload করুন")}
                    </button>
                  </>
                )}

                {canApprove && (d.status==="uploaded" || d.status==="review") && (
                  <>
                    <button onClick={()=>approve(idx)} style={btn(C.green, true, true)}>✅ Approve</button>
                    <button onClick={()=>{ setRejectFor(idx); setRejectReason(""); setRejectDays("3"); }} style={btn(C.red, false, true)}>❌ Reject</button>
                  </>
                )}

                {canApprove && !isStudent && (d.status==="pending" || d.status==="rejected") && (
                  <>
                    <input ref={el=>fileRefs.current[`c${idx}`]=el} type="file" style={{ display:"none" }} onChange={e=>e.target.files[0]&&doUpload(idx, e.target.files[0])}/>
                    <button onClick={()=>fileRefs.current[`c${idx}`]?.click()} disabled={busy===idx} style={btn(C.purple, false, true)}>
                      {busy===idx ? "⏳..." : "📤 হয়ে upload"}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
