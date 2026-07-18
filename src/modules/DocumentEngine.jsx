// VarsityOS · DocumentEngine (Blueprint Phase 5 — Universal Document SSOT UI)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import {
  uploadUniversalDocument, getStudentDocuments, approveUniversalDocument,
  rejectUniversalDocument, setStatusOverride, removeStatusOverride, resolveStatusForApplication,
} from "../lib/documentEngine";
import StatusCard from "./StatusCard";

export default function DocumentEngine({ themeKey, studentId, applicationId, settings, canManage }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin } = useAuth();

  const [loading, setLoading] = useState(true);
  const [docs, setDocs] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };
  const [uploadingFor, setUploadingFor] = useState(null);
  const [overridingFor, setOverridingFor] = useState(null);

  const docDefs = settings?.universalDocDefs || [];

  const reload = async () => {
    const d = await getStudentDocuments(studentId);
    setDocs(d);
    setLoading(false);
  };
  useEffect(() => { reload(); }, [studentId]);

  const handleUpload = async (docDef, file) => {
    if (!file) return;
    await uploadUniversalDocument(studentId, docDef.key, docDef.label, file, profile?.name);
    setUploadingFor(null);
    showToast(`✅ ${docDef.label} আপলোড হয়েছে — সব Application এ auto-sync হবে`);
    await reload();
  };

  const handleApprove = async (docId) => {
    await approveUniversalDocument(docId, profile?.name);
    showToast("✅ Approve হয়েছে — সব Application এ (০ extra write) প্রতিফলিত হবে");
    await reload();
  };

  const handleReject = async (docId, reason) => {
    await rejectUniversalDocument(docId, reason, profile?.name);
    showToast("❌ Reject হয়েছে");
    await reload();
  };

  const doOverride = async (docId, overrideStatus, reason) => {
    if (!applicationId) return;
    await setStatusOverride(docId, applicationId, overrideStatus, reason, profile?.name);
    setOverridingFor(null);
    showToast("✅ এই Application এর জন্য Override সেট হয়েছে");
    await reload();
  };

  const clearOverride = async (docId) => {
    if (!applicationId) return;
    await removeStatusOverride(docId, applicationId, profile?.name);
    showToast("✅ Override সরানো হয়েছে");
    await reload();
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:20 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:C.green, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>
        🌐 এই Document গুলো <b>Universal</b> — একবার আপলোড/approve করলে এই student এর সব University+Visa Application এ automatically প্রতিফলিত হবে।
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {docDefs.filter(d=>d.universal).map(docDef => {
          const ssotDoc = docs.find(d=>d.docKey===docDef.key);
          const resolved = ssotDoc ? resolveStatusForApplication(ssotDoc, applicationId) : { status:"not_uploaded", reason:null, isOverride:false };
          const displayStatus = resolved.status === "not_uploaded" ? "pending" : resolved.status;

          return (
            <div key={docDef.key}>
              {!ssotDoc ? (
                <div style={{ ...card({ padding:14, border:`1px dashed ${C.border}` }) }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                    <span style={{ fontWeight:700, fontSize:13 }}>{docDef.label}</span>
                    <span style={{ fontSize:10, color:C.muted, background:C.card2, borderRadius:20, padding:"3px 10px" }}>📤 আপলোড হয়নি</span>
                  </div>
                  {docDef.sampleFileUrl && <a href={docDef.sampleFileUrl} target="_blank" rel="noreferrer" style={{ fontSize:11, color:C.accent2 }}>নমুনা ফাইল দেখুন →</a>}
                  {canManage && (
                    uploadingFor===docDef.key ? (
                      <input type="file" onChange={e=>handleUpload(docDef, e.target.files[0])} style={{ fontSize:11, marginTop:8 }}/>
                    ) : (
                      <button onClick={()=>setUploadingFor(docDef.key)} style={{ ...btn(C.green,true,true), marginTop:8 }}>📤 আপলোড করুন</button>
                    )
                  )}
                </div>
              ) : (
                <div>
                  <StatusCard themeKey={themeKey} title={`${docDef.label}${resolved.isOverride?" (এই Application এ Override)":""}`}
                    status={displayStatus} reason={resolved.reason}
                    suggestionMessages={docDef.suggestionMessages || []}
                    onApprove={()=>handleApprove(ssotDoc.id)}
                    onReject={(reason)=>handleReject(ssotDoc.id, reason)}
                    onSendSuggestion={(msg)=>showToast(`📩 পাঠানো হলো: "${msg.slice(0,30)}..."`)}
                    canManage={canManage && !resolved.isOverride}/>
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:6 }}>
                    <a href={ssotDoc.fileUrl} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,false,true), textDecoration:"none" }}>⬇ ফাইল দেখুন</a>
                    {canManage && (
                      uploadingFor===docDef.key ? (
                        <input type="file" onChange={e=>handleUpload(docDef, e.target.files[0])} style={{ fontSize:11 }}/>
                      ) : (
                        <button onClick={()=>setUploadingFor(docDef.key)} style={btn(C.muted,false,true)}>🔄 নতুন Version আপলোড</button>
                      )
                    )}
                    {isAdmin && applicationId && (
                      resolved.isOverride ? (
                        <button onClick={()=>clearOverride(ssotDoc.id)} style={btn(C.orange,false,true)}>Override সরান</button>
                      ) : (
                        <button onClick={()=>setOverridingFor(overridingFor===docDef.key?null:docDef.key)} style={btn(C.orange,false,true)}>⚠️ এই Application এ Override</button>
                      )
                    )}
                  </div>
                  {overridingFor===docDef.key && (
                    <OverrideForm C={C} inp={inp} btn={btn} card={card} onSubmit={(status,reason)=>doOverride(ssotDoc.id,status,reason)} onCancel={()=>setOverridingFor(null)}/>
                  )}
                </div>
              )}
            </div>
          );
        })}
        {docDefs.filter(d=>d.universal).length===0 && <div style={{ ...card({ padding:24, textAlign:"center", color:C.muted }) }}>Settings এ কোনো Universal Document সংজ্ঞায়িত নেই।</div>}
      </div>
    </div>
  );
}

function OverrideForm({ C, inp, btn, card, onSubmit, onCancel }) {
  const [status, setStatus] = useState("rejected");
  const [reason, setReason] = useState("");
  return (
    <div style={{ ...card({ padding:12, marginTop:6, border:`1px solid ${C.orange}` }) }}>
      <div style={{ fontSize:11, color:C.muted, marginBottom:8 }}>এই University/Application যদি globally-approved এই ডকুমেন্ট নিজে reject করতে চায় (অন্য Application এ প্রভাব পড়বে না):</div>
      <select value={status} onChange={e=>setStatus(e.target.value)} style={inp({ marginBottom:8 })}>
        <option value="rejected">Reject (শুধু এই Application এ)</option>
        <option value="approved">Approve (শুধু এই Application এ)</option>
      </select>
      <input value={reason} onChange={e=>setReason(e.target.value)} placeholder="কারণ লিখুন" style={inp({ marginBottom:8 })}/>
      <div style={{ display:"flex", gap:6 }}>
        <button onClick={()=>onSubmit(status,reason)} style={btn(C.orange,true,true)}>✅ নিশ্চিত করুন</button>
        <button onClick={onCancel} style={btn(C.muted,false,true)}>বাতিল</button>
      </div>
    </div>
  );
}
