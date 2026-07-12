// VarsityOS · StatusCard (Blueprint Phase 2 — Shared Service)
import { useState } from "react";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";

export default function StatusCard({
  themeKey, title, status = "pending", reason = "", suggestionMessages = [],
  onApprove, onReject, onSendSuggestion, canManage = false,
}) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const statusColor = status === "approved" ? C.green : status === "rejected" ? C.red : C.yellow;
  const statusLabel = status === "approved" ? "✅ Approved" : status === "rejected" ? "❌ Rejected" : "⏳ Pending";

  const submitReject = () => {
    if (!rejectReason.trim()) return;
    onReject?.(rejectReason.trim());
    setShowRejectForm(false);
    setRejectReason("");
  };

  return (
    <div style={{ ...card({ padding: 14, border: `1px solid ${statusColor}55` }) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 13 }}>{title}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: statusColor, background: `${statusColor}18`, borderRadius: 20, padding: "3px 10px" }}>{statusLabel}</span>
      </div>

      {status === "rejected" && reason && (
        <div style={{ background: `${C.red}0d`, border: `1px solid ${C.red}33`, borderRadius: 8, padding: "8px 10px", marginBottom: 8, fontSize: 12 }}>
          <b style={{ color: C.red }}>কারণ:</b> {reason}
        </div>
      )}

      {status === "rejected" && suggestionMessages.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 10, color: C.muted, marginBottom: 4 }}>💡 আগের সমাধান-মেসেজ (এক ক্লিকে পাঠান):</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {suggestionMessages.map((msg, i) => (
              <button key={i} onClick={() => onSendSuggestion?.(msg)} style={{ ...btn(C.accent2, false, true), textAlign: "left", whiteSpace: "normal" }}>📩 {msg}</button>
            ))}
          </div>
        </div>
      )}

      {canManage && status === "pending" && (
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onApprove} style={btn(C.green, true, true)}>✅ Approve</button>
          <button onClick={() => setShowRejectForm(!showRejectForm)} style={btn(C.red, showRejectForm, true)}>❌ Reject</button>
        </div>
      )}

      {showRejectForm && (
        <div style={{ marginTop: 8 }}>
          <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} rows={2} placeholder="Reject করার কারণ লিখুন..." style={inp({ resize: "vertical" })}/>
          <button onClick={submitReject} style={{ ...btn(C.red, true, true), marginTop: 6 }}>নিশ্চিত করুন</button>
        </div>
      )}
    </div>
  );
}
