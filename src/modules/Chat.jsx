// VarsityOS · Internal Chat Module
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, listen } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO, fmtDateTime } from "../lib/datamodel";

const convId = (a,b) => [a,b].filter(Boolean).sort().join("__");
const isOnline = (p) => p?.lastSeen && (Date.now() - new Date(p.lastSeen).getTime()) < 2*60*1000;

export default function Chat({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, isStudent, isPartner } = useAuth();

  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [lastMsgMap, setLastMsgMap] = useState({});
  const bottomRef = useRef();

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [pf, cl] = await Promise.all([ getAll(COLLECTIONS.profiles), getAll(COLLECTIONS.clients) ]);
      let list = [];
      if (isStudent) {
        const myClient = cl.find(c => c.email===profile?.email && !c.archived);
        if (myClient?.counselorId) {
          const c = pf.find(p=>p.id===myClient.counselorId);
          if (c) list.push({ ...c, subtitle:"আপনার Counselor" });
        }
        if (myClient?.referredByPartnerId && myClient?.partnerConfirmed===true) {
          const p = pf.find(x=>x.id===myClient.referredByPartnerId);
          if (p) list.push({ ...p, subtitle:"আপনার Partner" });
        }
      } else if (isPartner) {
        const myReferred = cl.filter(c=>c.referredByPartnerId===profile?.id && c.partnerConfirmed===true && !c.archived);
        list = myReferred.map(c => {
          const sp = pf.find(p => p.email === c.email);
          return sp ? { ...sp, subtitle:`Referred Student — ${c.name}` } : null;
        }).filter(Boolean);
      } else {
        const colleagues = pf.filter(p => p.id!==profile?.id && p.role!=="student" && (isAdmin || (p.role!=="partner" && p.role!=="aggregator")));
        list = colleagues.map(p=>({ ...p, subtitle: p.position||p.role }));
        if (isTeamMember) {
          const myStudents = cl.filter(c=>c.counselorId===profile?.id && !c.archived);
          const studentContacts = myStudents.map(c => {
            const sp = pf.find(p => p.email === c.email);
            return sp ? { ...sp, subtitle:`Student — ${c.name}` } : null;
          }).filter(Boolean);
          list = [...list, ...studentContacts];
        }
      }
      setContacts(list);
      setLoading(false);
    })();
  }, [profile, isStudent, isTeamMember, isPartner]);

  useEffect(() => {
    if (!selected || !profile?.id) return;
    const cid = convId(profile.id, selected.id);
    const unsub = listen(COLLECTIONS.messages, (msgs) => {
      setMessages(msgs.filter(m=>m.conversationId===cid).sort((a,b)=>new Date(a.at)-new Date(b.at)));
    }, { field:"conversationId", value:cid });
    return () => unsub();
  }, [selected, profile]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [messages]);

  const send = async () => {
    if (!text.trim() || !selected) return;
    const cid = convId(profile.id, selected.id);
    await add(COLLECTIONS.messages, {
      conversationId: cid, fromId: profile.id, fromName: profile.name,
      toId: selected.id, toName: selected.name, text: text.trim(), at: nowISO(),
    });
    setText("");
  };

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>💬 Chat load হচ্ছে...</div>;

  if (selected) {
    return (
      <div>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12, paddingBottom:10, borderBottom:`1px solid ${C.border}` }}>
          <button onClick={()=>setSelected(null)} style={btn(C.muted,false,true)}>←</button>
          <div style={{ width:38, height:38, borderRadius:"50%", background:`linear-gradient(135deg,${C.accent2},${C.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, color:"#fff", flexShrink:0 }}>
            {(selected.name||"?")[0].toUpperCase()}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:700, fontSize:14 }}>{selected.name}</div>
            <div style={{ fontSize:10, color: isOnline(selected)?C.green:C.muted }}>{isOnline(selected)?"🟢 Online":"অফলাইন"}</div>
          </div>
          {selected.phone && <a href={`tel:${selected.phone}`} style={{ ...btn(C.green,false,true), textDecoration:"none" }}>📞</a>}
        </div>

        <div style={{ background:C.card2, borderRadius:10, padding:12, height:"55vh", overflowY:"auto", marginBottom:10, display:"flex", flexDirection:"column" }}>
          {messages.length===0 && <div style={{ color:C.muted, fontSize:12, textAlign:"center", margin:"auto" }}>এখনো কোনো message নেই। কথা শুরু করুন!</div>}
          {messages.map(m=>(
            <div key={m.id} style={{ display:"flex", justifyContent: m.fromId===profile.id?"flex-end":"flex-start", marginBottom:8 }}>
              <div style={{ maxWidth:"75%", background: m.fromId===profile.id?C.accent2:C.card, color: m.fromId===profile.id?"#fff":C.text, borderRadius:12, padding:"8px 12px" }}>
                <div style={{ fontSize:13 }}>{m.text}</div>
                <div style={{ fontSize:9, opacity:0.7, marginTop:3, textAlign:"right" }}>{fmtDateTime(m.at)}</div>
              </div>
            </div>
          ))}
          <div ref={bottomRef}/>
        </div>

        <div style={{ display:"flex", gap:8 }}>
          <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Message লিখুন..." style={inp({ flex:1 })}/>
          <button onClick={send} style={btn(C.accent2,true)}>পাঠান</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>💬 Chat</div>
      {contacts.length===0 && (
        <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>
          {isStudent ? "এখনো কোনো counselor assign হয়নি।" : "কোনো contact পাওয়া যায়নি।"}
        </div>
      )}
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {contacts.map(c=>(
          <div key={c.id} onClick={()=>setSelected(c)} style={{ ...card({ padding:12, display:"flex", alignItems:"center", gap:12, cursor:"pointer" }) }}>
            <div style={{ position:"relative" }}>
              <div style={{ width:42, height:42, borderRadius:"50%", background:`linear-gradient(135deg,${C.accent2},${C.purple})`, display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, color:"#fff" }}>
                {(c.name||"?")[0].toUpperCase()}
              </div>
              {isOnline(c) && <div style={{ position:"absolute", bottom:0, right:0, width:11, height:11, borderRadius:"50%", background:C.green, border:`2px solid ${C.bg}` }}/>}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:700, fontSize:13 }}>{c.name}</div>
              <div style={{ fontSize:11, color:C.muted }}>{c.subtitle}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ fontSize:10, color:C.orange, marginTop:14, textAlign:"center" }}>🔵 In-app audio/video calling Blaze তে যুক্ত হবে — এখন 📞 button সত্যিকারের phone call দেয়</div>
    </div>
  );
}
