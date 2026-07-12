// VarsityOS · CommunicationService (Blueprint Phase 2 — Shared Service)
import { useState, useEffect, useMemo } from "react";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, getWhere, add, update } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO, fmtDateTime } from "../lib/datamodel";

export default function CommunicationService({ themeKey, threadPath, currentUser, teamList = [] }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);

  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState("");
  const [showLoopAdd, setShowLoopAdd] = useState(false);
  const [loopQuery, setLoopQuery] = useState("");

  const reload = async () => {
    const [msgs, threads] = await Promise.all([
      getWhere(COLLECTIONS.messages, "threadPath", threadPath),
      getWhere(COLLECTIONS.communicationThreads, "threadPath", threadPath),
    ]);
    setMessages(msgs.sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt)));
    setThread(threads[0] || null);
    setLoading(false);
  };
  useEffect(() => { reload(); }, [threadPath]);

  const ensureThread = async () => {
    if (thread) return thread;
    const saved = await add(COLLECTIONS.communicationThreads, { threadPath, loopMembers: [] });
    const t = { id: saved.id, threadPath, loopMembers: [] };
    setThread(t);
    return t;
  };

  const sendMessage = async () => {
    if (!text.trim()) return;
    await add(COLLECTIONS.messages, {
      threadPath, text: text.trim(), byId: currentUser?.id, byName: currentUser?.name,
    });
    setText("");
    await reload();
  };

  const addToLoop = async (member) => {
    const t = await ensureThread();
    if ((t.loopMembers || []).some(m => m.id === member.id)) return;
    const loopMembers = [...(t.loopMembers || []), { id: member.id, name: member.name }];
    await update(COLLECTIONS.communicationThreads, t.id, { loopMembers });
    setThread({ ...t, loopMembers });
    setLoopQuery("");
  };

  const removeFromLoop = async (memberId) => {
    if (!thread) return;
    const loopMembers = (thread.loopMembers || []).filter(m => m.id !== memberId);
    await update(COLLECTIONS.communicationThreads, thread.id, { loopMembers });
    setThread({ ...thread, loopMembers });
  };

  const loopResults = useMemo(() => {
    const q = loopQuery.trim().toLowerCase();
    if (q.length < 1) return [];
    const existingIds = new Set((thread?.loopMembers || []).map(m => m.id));
    return teamList.filter(t => !existingIds.has(t.id) && t.name.toLowerCase().includes(q)).slice(0, 6);
  }, [loopQuery, teamList, thread]);

  if (loading) return <div style={{ color: C.muted, textAlign: "center", padding: 20 }}>লোড হচ্ছে...</div>;

  return (
    <div style={{ ...card({ padding: 14 }) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          {(thread?.loopMembers || []).map(m => (
            <span key={m.id} style={{ display: "flex", alignItems: "center", gap: 4, background: `${C.accent2}18`, color: C.accent2, borderRadius: 14, padding: "3px 4px 3px 10px", fontSize: 11, fontWeight: 600 }}>
              {m.name}
              <button onClick={() => removeFromLoop(m.id)} style={{ background: C.accent2, color: "#fff", border: "none", borderRadius: "50%", width: 15, height: 15, fontSize: 9, cursor: "pointer" }}>✕</button>
            </span>
          ))}
          {(thread?.loopMembers || []).length === 0 && <span style={{ fontSize: 11, color: C.muted }}>Loop এ কেউ নেই।</span>}
        </div>
        <button onClick={() => setShowLoopAdd(!showLoopAdd)} style={btn(C.accent2, showLoopAdd, true)}>👥 Loop এ যোগ করুন</button>
      </div>

      {showLoopAdd && (
        <div style={{ position: "relative", marginBottom: 10 }}>
          <input value={loopQuery} onChange={e => setLoopQuery(e.target.value)} placeholder="নাম লিখে খুঁজুন..." style={inp()}/>
          {loopResults.length > 0 && (
            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, marginTop: 4, zIndex: 50, maxHeight: 200, overflowY: "auto", boxShadow: "0 4px 12px rgba(0,0,0,0.3)" }}>
              {loopResults.map(t => (
                <div key={t.id} onClick={() => addToLoop(t)} style={{ padding: "9px 12px", cursor: "pointer", borderBottom: `1px solid ${C.border}`, fontSize: 13 }}>{t.name}</div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ maxHeight: 260, overflowY: "auto", marginBottom: 10, background: C.card2, borderRadius: 8, padding: 10 }}>
        {messages.length === 0 && <div style={{ color: C.muted, fontSize: 12, textAlign: "center", padding: 16 }}>এখনো কোনো message নেই।</div>}
        {messages.map((m, i) => (
          <div key={m.id || i} style={{ marginBottom: 8, display: "flex", justifyContent: m.byId === currentUser?.id ? "flex-end" : "flex-start" }}>
            <div style={{ maxWidth: "75%", background: m.byId === currentUser?.id ? `${C.accent2}22` : C.card, borderRadius: 10, padding: "8px 12px" }}>
              <div style={{ fontSize: 13 }}>{m.text}</div>
              <div style={{ fontSize: 9, color: C.muted, marginTop: 3 }}>{m.byName} · {fmtDateTime(m.createdAt)}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage()} placeholder="Message লিখুন..." style={inp({ flex: 1 })}/>
        <button onClick={sendMessage} style={btn(C.accent2, true)}>পাঠান</button>
      </div>
    </div>
  );
}
