// VarsityOS · Dashboard
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkCard, mkBtn } from "../lib/theme";
import { getAll } from "../lib/firestore-helpers";
import { COLLECTIONS, LEAD_STATUS_COLOR, fmtMoney, fmtDateTime } from "../lib/datamodel";

function Stat({ label, value, color, sub, C, card }) {
  return (
    <div style={{ ...card({ padding:14, border:`1px solid ${color}44` }) }}>
      <div style={{ fontSize:11, color:C.muted }}>{label}</div>
      <div style={{ fontSize:24, fontWeight:800, color, marginTop:4 }}>{value}</div>
      {sub && <div style={{ fontSize:10, color:C.muted, marginTop:2 }}>{sub}</div>}
    </div>
  );
}

export default function Dashboard({ themeKey }) {
  const C = THEMES[themeKey];
  const card = mkCard(C); const btn = mkBtn(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, isStudent } = useAuth();

  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activity, setActivity] = useState([]);
  const [team, setTeam] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [ld, cl, tk, ac, pf] = await Promise.all([
        getAll(COLLECTIONS.leads),
        getAll(COLLECTIONS.clients),
        getAll(COLLECTIONS.tasks),
        getAll(COLLECTIONS.activityLog),
        getAll(COLLECTIONS.profiles),
      ]);
      setLeads(ld.filter(l=>!l.archived));
      setClients(cl.filter(c=>!c.archived));
      setTasks(tk.filter(t=>!t.archived));
      setActivity(ac);
      setTeam(pf.filter(p=>p.role!=="student"));
      setLoading(false);
    })();
  }, []);

  const myLeads = isTeamMember ? leads.filter(l=>l.counselorId===profile?.id) : leads;
  const myTasks = isTeamMember ? tasks.filter(t=>t.assignedTo===profile?.id) : tasks;

  const today = new Date().toDateString();
  const todayActivity = activity.filter(a => new Date(a.at).toDateString()===today);

  const doneTasks = myTasks.filter(t=>t.finishedAt).length;
  const taskPct = myTasks.length ? Math.round((doneTasks/myTasks.length)*100) : 0;

  const AVG_REVENUE = 15000;
  const potentialRevenue = myLeads.filter(l=>!["Lost","Converted"].includes(l.status)).length * AVG_REVENUE;

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>📊 Dashboard load হচ্ছে...</div>;

  return (
    <div>
      <div style={{ ...card({ padding:"16px 18px", marginBottom:16, background:`linear-gradient(135deg,${C.accent}11,${C.accent2}11)`, border:`1px solid ${C.accent}33` }) }}>
        <div style={{ fontWeight:800, fontSize:18 }}>স্বাগতম, {profile?.name}! 👋</div>
        <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>আজ {new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:12, marginBottom:16 }}>
        <Stat label={isTeamMember?"আমার Leads":"মোট Leads"} value={myLeads.length} color={C.accent2} C={C} card={card}/>
        <Stat label="Clients" value={clients.length} color={C.purple} C={C} card={card}/>
        <Stat label="Task সম্পন্ন" value={`${taskPct}%`} sub={`${doneTasks}/${myTasks.length}`} color={C.yellow} C={C} card={card}/>
        {(isTeamMember||isBranchManager) && <Stat label="সম্ভাব্য Revenue" value={fmtMoney(potentialRevenue)} sub="lead থেকে আনুমানিক" color={C.green} C={C} card={card}/>}
        {isAdmin && <Stat label="Team Members" value={team.length} color={C.orange} C={C} card={card}/>}
        {isAdmin && <Stat label="আজকের কার্যক্রম" value={todayActivity.length} sub="সব team" color={C.accent} C={C} card={card}/>}
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))", gap:14, marginBottom:16 }}>
        <div style={{ ...card({ padding:16 }) }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>📊 Lead Pipeline</div>
          {["New","Contacted","Counseling","Interested","Documents","Ready to Convert","Converted","Lost"].map(s=>{
            const count = myLeads.filter(l=>l.status===s).length;
            const pct = myLeads.length ? (count/myLeads.length)*100 : 0;
            return (
              <div key={s} style={{ marginBottom:7 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:2 }}>
                  <span>{s}</span><span style={{ fontWeight:700 }}>{count}</span>
                </div>
                <div style={{ height:5, background:C.border, borderRadius:3 }}>
                  <div style={{ height:"100%", width:`${pct}%`, background:LEAD_STATUS_COLOR[s]||C.accent, borderRadius:3, transition:"width 0.3s" }}/>
                </div>
              </div>
            );
          })}
          {myLeads.length===0 && <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>এখনো কোনো lead নেই। ধাপ ৫ এ Leads যোগ হবে।</div>}
        </div>

        <div style={{ ...card({ padding:16 }) }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>📋 আজকের কার্যক্রম (Daily Report)</div>
          {todayActivity.length===0 ? (
            <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>আজ এখনো কোনো কার্যক্রম রেকর্ড হয়নি।<br/>Lead/Task যোগ করলে এখানে দেখা যাবে।</div>
          ) : (
            <div style={{ maxHeight:220, overflowY:"auto" }}>
              {todayActivity.slice(0,15).map((a,i)=>(
                <div key={i} style={{ padding:"7px 0", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>
                  <span style={{ color:C.accent2, fontWeight:600 }}>{a.userName}</span> <span style={{ color:C.text }}>{a.action}</span>
                  {a.detail && <span style={{ color:C.muted }}> — {a.detail}</span>}
                  <div style={{ fontSize:10, color:C.muted }}>{fmtDateTime(a.at)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {(isAdmin||isBranchManager) && (
        <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ fontWeight:700, fontSize:14 }}>🕐 আজকের হাজিরা (Attendance)</div>
            <span style={{ fontSize:10, color:C.orange, background:`${C.orange}18`, padding:"3px 9px", borderRadius:6 }}>🔵 Blaze এ IP-tracking চালু হবে</span>
          </div>
          {team.length===0 ? (
            <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>Team member যোগ হলে হাজিরা এখানে দেখা যাবে (ধাপ ৭)।</div>
          ) : (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:8 }}>
              {team.map(m=>(
                <div key={m.id} style={{ background:C.card2, borderRadius:8, padding:"8px 12px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span style={{ fontSize:12 }}>{m.name}</span>
                  <span style={{ fontSize:10, color:C.muted }}>— (demo)</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ ...card({ padding:16, border:`1px solid ${C.purple}33`, background:`${C.purple}08` }) }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
          <div style={{ fontWeight:700, fontSize:14, color:C.purple }}>🤖 AI Insight & পরামর্শ</div>
          <button style={btn(C.purple,false,true)}>রিপোর্ট Study করুন</button>
        </div>
        <div style={{ fontSize:12, color:C.muted, lineHeight:1.7 }}>
          {myLeads.length===0
            ? "এখনো যথেষ্ট data নেই। Lead ও কাজ যোগ হলে AI আপনার team এর performance বিশ্লেষণ করে পরামর্শ দেবে — কোন counselor ভালো করছে, কোথায় উন্নতি দরকার, কোন lead গুলোতে ফোকাস করতে হবে।"
            : `আপনার ${myLeads.length}টি active lead আছে। ${myLeads.filter(l=>l.status==="New").length}টি এখনো New — এগুলোতে আজই যোগাযোগ করলে conversion বাড়বে।`}
        </div>
      </div>
    </div>
  );
}
