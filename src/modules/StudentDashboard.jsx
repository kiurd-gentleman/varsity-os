// src/modules/StudentDashboard.jsx (Optimized for Premium Look)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkBtn, mkCard } from "../lib/theme";
import { getAll, update, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, APPLICATION_STAGES, VISA_STAGES, fmtMoney, fmtDate, nowISO } from "../lib/datamodel";

// ... (waLink এবং MiniStageBar ফাংশনগুলো আগের মতোই থাকবে)

export default function StudentDashboard({ themeKey, setActive }) {
  const C = THEMES[themeKey];
  const card = mkCard(C); 
  const btn = mkBtn(C);
  const { profile } = useAuth();
  
  // ... (সব useState এবং useEffect আগের মতোই থাকবে)

  return (
    <div style={{ padding: "0 4px" }}>
      {/* Welcome Card */}
      <div style={{ ...card({ padding: "24px", marginBottom: "20px", background: `linear-gradient(135deg, ${C.accent}15, ${C.card})` }) }}>
        <div style={{ fontWeight: 800, fontSize: 20 }}>স্বাগতম, {profile?.name}! 🎓</div>
        <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>আজ {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
      </div>

      {!client ? (
        <div style={{ ...card({ padding: "30px", textAlign: "center", color: C.muted }) }}>
          এখনো কোনো Application শুরু হয়নি।
          <div style={{ marginTop: 14 }}><button onClick={() => setActive("coursefinder")} style={btn(C.accent, true)}>🔗 Course Finder</button></div>
        </div>
      ) : (
        <>
          {/* Counselor Card */}
          <div style={{ ...card({ padding: "20px", marginBottom: "20px" }) }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 15, color: C.accent2 }}>👤 আপনার Counselor</div>
            {counselor ? (
              <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
                <div style={{ width: 50, height: 50, borderRadius: "50%", background: C.accent2, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 20 }}>
                  {(counselor.name || "?")[0].toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{counselor.name}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>{counselor.position}</div>
                </div>
              </div>
            ) : <div style={{ fontSize: 13, color: C.muted }}>শীঘ্রই এসাইন করা হবে।</div>}
          </div>

          {/* Progress Card */}
          <div style={{ ...card({ padding: "20px", marginBottom: "20px" }) }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 15 }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>📄 আমার Application Progress</div>
            </div>
            <MiniStageBar label="Application" stages={APPLICATION_STAGES} current={client.applicationStage || 0} color={C.accent2} C={C} />
            <MiniStageBar label="Visa" stages={VISA_STAGES} current={client.visaStage || 0} color={C.green} C={C} />
          </div>

          {/* Document Stats Card */}
          <div style={{ ...card({ padding: "20px", marginBottom: "20px" }) }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 15 }}>📎 Document অবস্থা</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
              {[["Pending", docCounts.pending, C.muted], ["Uploaded", docCounts.uploaded, C.accent2], ["Approved", docCounts.approved, C.green], ["Rejected", docCounts.rejected, C.red]].map(([l, v, col]) => (
                <div key={l} style={{ background: C.card2, borderRadius: 12, padding: "10px 5px", textAlign: "center" }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: col }}>{v}</div>
                  <div style={{ fontSize: 10, color: C.muted }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
