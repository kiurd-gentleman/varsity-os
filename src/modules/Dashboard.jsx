// VarsityOS · Dashboard (v2)
import { useState, useEffect, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkCard, mkBtn } from "../lib/theme";
import { getAll } from "../lib/firestore-helpers";
import { COLLECTIONS, LEAD_STATUS_COLOR, DEFAULT_COMMISSION_RULES, fmtMoney, fmtDateTime } from "../lib/datamodel";

const STATUS_WEIGHT = { "New":0.1, "Contacted":0.2, "Counseling":0.4, "Interested":0.6, "Documents":0.8, "Ready to Convert":0.95 };
const ASSUMED_REVENUE_BASE = 150000;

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
  const { profile, settings, isAdmin, isBranchManager, isTeamMember, isStudent } = useAuth();

  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activity, setActivity] = useState([]);
  const [team, setTeam] = useState([]);
  const [payments, setPayments] = useState([]);
  const [branches, setBranches] = useState([]);

  const commissionRules = settings?.commissionRules || DEFAULT_COMMISSION_RULES;

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [ld, cl, tk, ac, pf, pm, br] = await Promise.all([
        getAll(COLLECTIONS.leads), getAll(COLLECTIONS.clients), getAll(COLLECTIONS.tasks),
        getAll(COLLECTIONS.activityLog), getAll(COLLECTIONS.profiles),
        getAll(COLLECTIONS.payments), getAll(COLLECTIONS.branches),
      ]);
      setLeads(ld.filter(l=>!l.archived));
      setClients(cl.filter(c=>!c.archived));
      setTasks(tk.filter(t=>!t.archived));
      setActivity(ac);
      setTeam(pf.filter(p=>p.role!=="student"));
      setPayments(pm.filter(p=>!p.archived && p.status==="success"));
      setBranches(br.filter(b=>!b.archived));
      setLoading(false);
    })();
  }, []);

  const myLeads = isTeamMember ? leads.filter(l=>l.counselorId===profile?.id) : leads;
  const myTasks = isTeamMember ? tasks.filter(t=>t.assignedTo===profile?.id) : tasks;

  const today = new Date().toDateString();
  const todayActivity = activity.filter(a => new Date(a.at).toDateString()===today);

  const doneTasks = myTasks.filter(t=>t.finishedAt).length;
  const taskPct = myTasks.length ? Math.round((doneTasks/myTasks.length)*100) : 0;

  const ruleFor = (country) => commissionRules[country] || commissionRules.Other || DEFAULT_COMMISSION_RULES.Other;
  const forecastLeads = useMemo(()=>{
    return myLeads.filter(l=>!["Lost","Converted"].includes(l.status)).map(l=>{
      const rule = ruleFor(l.country);
      const value = rule.type==="fixed" ? rule.amount : Math.round(ASSUMED_REVENUE_BASE*(rule.amount/100));
      const weight = STATUS_WEIGHT[l.status] ?? 0.1;
      return { ...l, forecastValue:value, weightedValue:Math.round(value*weight), weight };
    }).sort((a,b)=>b.weightedValue-a.weightedValue);
  }, [myLeads, commissionRules]);

  const maxPotential = forecastLeads.reduce((s,l)=>s+l.forecastValue,0);
  const weightedForecast = forecastLeads.reduce((s,l)=>s+l.weightedValue,0);

  const pipelineData = ["New","Contacted","Counseling","Interested","Documents","Ready to Convert","Converted","Lost"].map(s=>({
    name:s, count: myLeads.filter(l=>l.status===s).length, fill: LEAD_STATUS_COLOR[s]||C.accent,
  }));

  const branchRevenueData = branches.map(b=>({
    name: b.name, revenue: payments.filter(p=>p.branchId===b.id).reduce((s,p)=>s+Number(p.amount||0),0),
  }));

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
        {isAdmin && <Stat label="Team Members" value={team.length} color={C.orange} C={C} card={card}/>}
        {isAdmin && <Stat label="আজকের কার্যক্রম" value={todayActivity.length} sub="সব team" color={C.accent} C={C} card={card}/>}
      </div>

      {(isTeamMember || isAdmin || isBranchManager) && (
        <div style={{ ...card({ padding:16, marginBottom:16, border:`1px solid ${C.green}44`, background:`${C.green}08` }) }}>
          <div style={{ fontWeight:700, fontSize:14, color:C.green, marginBottom:4 }}>💰 {isTeamMember?"আমার":"Team এর"} Future Revenue Forecast</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>Active lead গুলো commission rule ও status-probability অনুযায়ী আনুমানিক হিসাব (percent-type দেশে ধরে নেওয়া হয়েছে ~{fmtMoney(ASSUMED_REVENUE_BASE)} tuition ভিত্তিতে)</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:14 }}>
            <div style={{ background:C.card2, borderRadius:8, padding:12, textAlign:"center" }}>
              <div style={{ fontSize:10, color:C.muted }}>সর্বোচ্চ সম্ভাবনা (সব convert হলে)</div>
              <div style={{ fontSize:18, fontWeight:800, color:C.accent2 }}>{fmtMoney(maxPotential)}</div>
            </div>
            <div style={{ background:C.card2, borderRadius:8, padding:12, textAlign:"center" }}>
              <div style={{ fontSize:10, color:C.muted }}>Weighted Forecast (বাস্তবসম্মত)</div>
              <div style={{ fontSize:18, fontWeight:800, color:C.green }}>{fmtMoney(weightedForecast)}</div>
            </div>
          </div>
          {forecastLeads.length>0 ? (
            <div style={{ maxHeight:200, overflowY:"auto" }}>
              {forecastLeads.slice(0,8).map(l=>(
                <div key={l.id} style={{ display:"flex", justifyContent:"space-between", padding:"6px 0", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>
                  <span>{l.name} <span style={{ color:C.muted }}>· {l.country} · {l.status}</span></span>
                  <span style={{ fontWeight:700, color:C.green }}>{fmtMoney(l.weightedValue)}</span>
                </div>
              ))}
            </div>
          ) : <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:12 }}>কোনো active lead নেই।</div>}
        </div>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))", gap:14, marginBottom:16 }}>
        <div style={{ ...card({ padding:16 }) }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>📊 Lead Pipeline</div>
          {myLeads.length===0 ? (
            <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>এখনো কোনো lead নেই।</div>
          ) : (
            <div style={{ width:"100%", height:220 }}>
              <ResponsiveContainer>
                <BarChart data={pipelineData} margin={{ top:5, right:5, left:-20, bottom:5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="name" tick={{ fontSize:9, fill:C.muted }} angle={-30} textAnchor="end" height={60}/>
                  <YAxis tick={{ fontSize:10, fill:C.muted }} allowDecimals={false}/>
                  <Tooltip contentStyle={{ background:C.card, border:`1px solid ${C.border}`, fontSize:12 }}/>
                  <Bar dataKey="count" radius={[4,4,0,0]}>
                    {pipelineData.map((d,i)=><Cell key={i} fill={d.fill}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div style={{ ...card({ padding:16 }) }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>📋 আজকের কার্যক্রম (Daily Report)</div>
          {todayActivity.length===0 ? (
            <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>আজ এখনো কোনো কার্যক্রম রেকর্ড হয়নি।</div>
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

      {(isAdmin||isBranchManager) && branches.length>0 && (
        <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12 }}>🏢 Branch-wise Revenue (সফল Payment থেকে)</div>
          <div style={{ width:"100%", height:220 }}>
            <ResponsiveContainer>
              <BarChart data={branchRevenueData} margin={{ top:5, right:5, left:0, bottom:5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                <XAxis dataKey="name" tick={{ fontSize:10, fill:C.muted }}/>
                <YAxis tick={{ fontSize:10, fill:C.muted }}/>
                <Tooltip contentStyle={{ background:C.card, border:`1px solid ${C.border}`, fontSize:12 }} formatter={(v)=>fmtMoney(v)}/>
                <Bar dataKey="revenue" fill={C.accent} radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {(isAdmin||isBranchManager) && (
        <div style={{ ...card({ padding:16, marginBottom:16 }) }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ fontWeight:700, fontSize:14 }}>🕐 আজকের হাজিরা (Attendance)</div>
            <span style={{ fontSize:10, color:C.orange, background:`${C.orange}18`, padding:"3px 9px", borderRadius:6 }}>🔵 Blaze এ IP-tracking চালু হবে</span>
          </div>
          {team.length===0 ? (
            <div style={{ fontSize:12, color:C.muted, textAlign:"center", padding:16 }}>Team member নেই।</div>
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
            ? "এখনো যথেষ্ট data নেই। Lead ও কাজ যোগ হলে AI আপনার team এর performance বিশ্লেষণ করে পরামর্শ দেবে।"
            : `আপনার ${myLeads.length}টি active lead আছে। ${myLeads.filter(l=>l.status==="New").length}টি এখনো New — এগুলোতে আজই যোগাযোগ করলে conversion বাড়বে। আনুমানিক weighted revenue: ${fmtMoney(weightedForecast)}।`}
        </div>
      </div>
    </div>
  );
}
