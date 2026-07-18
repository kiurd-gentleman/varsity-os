// VarsityOS · CourseRanking (Blueprint Phase 6 — Priority Ranking UI)
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import {
  getOrCreateRanking, removeCourseFromRanking, reorderRanking, lockRanking, unlockRanking,
  confirmRanking, downloadRankingPDF, downloadRankingExcel, getRankingHistory,
} from "../lib/courseRankingEngine";

export default function CourseRanking({ themeKey, studentId, studentName, canManage, isAdmin }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [ranking, setRanking] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(null),2500); };

  const reload = async () => {
    const r = await getOrCreateRanking(studentId, studentName);
    setRanking(r);
    setLoading(false);
  };
  useEffect(() => { reload(); }, [studentId]);

  const onDragStart = (idx) => setDragIndex(idx);
  const onDragOver = (e) => e.preventDefault();
  const onDrop = async (idx) => {
    if (dragIndex === null || dragIndex === idx || ranking.locked) { setDragIndex(null); return; }
    const reordered = [...ranking.rankedCourses];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(idx, 0, moved);
    setDragIndex(null);
    setRanking(p => ({ ...p, rankedCourses: reordered }));
    await reorderRanking(studentId, reordered.map(c => c.courseId), profile?.name);
    showToast("✅ ক্রম পরিবর্তন হয়েছে");
  };

  const doRemove = async (courseId) => {
    try {
      await removeCourseFromRanking(studentId, courseId, profile?.name);
      showToast("🗑️ সরানো হয়েছে");
      await reload();
    } catch (e) { showToast("⚠️ " + e.message); }
  };

  const doLock = async () => {
    await lockRanking(studentId, profile?.name);
    showToast("🔒 Lock করা হয়েছে");
    await reload();
  };

  const doUnlock = async () => {
    await unlockRanking(studentId, profile?.name);
    showToast("🔓 Unlock করা হয়েছে");
    await reload();
  };

  const doConfirm = async () => {
    try {
      await confirmRanking(studentId, studentName, profile?.name);
      showToast("✅ Confirm হয়েছে — সব University তে Application লাইভ হয়েছে");
      await reload();
    } catch (e) { showToast("⚠️ " + e.message); }
  };

  const doPdf = async () => { await downloadRankingPDF(ranking); showToast("📥 PDF ডাউনলোড হচ্ছে"); };
  const doExcel = async () => { await downloadRankingExcel(ranking); showToast("📥 Excel ডাউনলোড হচ্ছে"); };

  const toggleHistory = async () => {
    if (!showHistory) { const h = await getRankingHistory(studentId); setHistory(h); }
    setShowHistory(!showHistory);
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:20 }}>লোড হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:"#0080FF", color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast}</div>}

      {ranking.confirmedAt ? (
        <div style={{ ...card({ padding:12, marginBottom:12, border:`1px solid ${C.green}` }) }}>
          <span style={{ color:C.green, fontWeight:700, fontSize:12 }}>✅ Confirmed — সব University তে Application লাইভ হয়েছে</span>
        </div>
      ) : ranking.locked ? (
        <div style={{ ...card({ padding:12, marginBottom:12, border:`1px solid ${C.yellow}` }) }}>
          <span style={{ color:C.yellow, fontWeight:700, fontSize:12 }}>🔒 Locked — {ranking.lockedBy} · reorder বন্ধ</span>
        </div>
      ) : (
        <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>
          Course Finder থেকে "+ Ranking এ যোগ করুন" চেপে course যোগ করুন, তারপর টেনে ক্রম সাজান।
        </div>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:14 }}>
        {ranking.rankedCourses.map((c, idx) => (
          <div key={c.courseId} draggable={!ranking.locked && canManage}
            onDragStart={()=>onDragStart(idx)} onDragOver={onDragOver} onDrop={()=>onDrop(idx)}
            style={{ ...card({ padding:12, cursor: ranking.locked?"default":"grab", border: dragIndex===idx?`1px dashed #0080FF`:undefined }) }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              {!ranking.locked && canManage && <span style={{ color:C.muted }}>⠿</span>}
              <span style={{ fontWeight:800, fontSize:14, color:"#0080FF", minWidth:22 }}>{idx+1}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:13 }}>{c.courseName}</div>
                <div style={{ fontSize:11, color:C.muted }}>{c.university} · {c.country}</div>
              </div>
              {!ranking.locked && canManage && <button onClick={()=>doRemove(c.courseId)} style={btn(C.red,false,true)}>✕</button>}
            </div>
          </div>
        ))}
        {ranking.rankedCourses.length===0 && <div style={{ ...card({ padding:24, textAlign:"center", color:C.muted }) }}>এখনো কোনো Course Ranking এ যোগ করা হয়নি।</div>}
      </div>

      {ranking.rankedCourses.length>0 && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:14 }}>
          <button onClick={doPdf} style={btn("#0080FF",false,true)}>📥 PDF ডাউনলোড</button>
          <button onClick={doExcel} style={btn(C.green,false,true)}>📊 Excel ডাউনলোড</button>
          <button onClick={toggleHistory} style={btn(C.muted,false,true)}>{showHistory?"▲ History লুকান":"▼ History দেখুন"}</button>
        </div>
      )}

      {canManage && ranking.rankedCourses.length>0 && !ranking.confirmedAt && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
          {!ranking.locked ? (
            <button onClick={doLock} style={btn(C.yellow,true)}>🔒 আলোচনা শেষ — Lock করুন</button>
          ) : (
            <>
              <button onClick={doConfirm} style={btn(C.green,true)}>✅ Confirm করুন (Application লাইভ)</button>
              {isAdmin && <button onClick={doUnlock} style={btn(C.orange,false,true)}>🔓 Unlock করুন</button>}
            </>
          )}
        </div>
      )}

      {showHistory && (
        <div style={{ ...card({ padding:14, marginTop:14 }) }}>
          <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>📜 History</div>
          {history.length===0 ? <div style={{ fontSize:12, color:C.muted }}>কোনো ইতিহাস নেই।</div> : (
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              {history.map((h,i)=>(
                <div key={h.id||i} style={{ fontSize:11, color:C.muted, borderBottom:`1px solid ${C.border}`, paddingBottom:6 }}>
                  <b style={{ color:C.text }}>{h.userName}</b> — {h.action} {h.detail && `(${h.detail})`}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
