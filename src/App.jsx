import { useState, useEffect } from 'react'
import { auth, db } from './lib/firebase'
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp } from 'firebase/firestore'

const THEMES = {
  midnight: { bg:"#070D1A", card:"#0F1923", border:"#1A2D4A", text:"#E8EAF0", muted:"#5A7090", accent:"#00C896", accent2:"#0080FF", red:"#F44336", yellow:"#FFC107", purple:"#9C5CFF" },
  emerald:  { bg:"#08130F", card:"#0F1F18", border:"#1A3A2C", text:"#E6F4EC", muted:"#5C8870", accent:"#2EE6A6", accent2:"#22C0E8", red:"#FF5C5C", yellow:"#FFD24A", purple:"#A78BFA" },
  royal:    { bg:"#0E0A1A", card:"#181128", border:"#2E2150", text:"#ECE7F8", muted:"#8675AC", accent:"#B084FF", accent2:"#FF7AC6", red:"#FF6B6B", yellow:"#FFD93D", purple:"#B084FF" },
  light:    { bg:"#F4F6FB", card:"#FFFFFF", border:"#E2E8F0", text:"#1A2233", muted:"#6B7C99", accent:"#0E9F6E", accent2:"#2563EB", red:"#DC2626", yellow:"#D97706", purple:"#7C3AED" },
}

const STATUSES = ["New","Contacted","Counseling","Documents","Applied","Visa","Closed-Won","Closed-Lost"]
const COUNTRIES = ["UK","USA","Canada","Australia","Germany","Korea","Belgium","Other"]
const SOURCES = ["Facebook","Walk-in","Referral","Website","Agent","Other"]
const GEMINI_KEY = "AQ.Ab8RN6LVp1J0uR7APhQSDoxrV5tR2Y7SN9Ip4b0chzfvhMQLCA"

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2,6)}`
const fmtDate = (ts) => { if(!ts) return "—"; const d = ts.toDate ? ts.toDate() : new Date(ts); return d.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}) }

export default function App() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [themeKey, setThemeKey] = useState("midnight")
  const C = THEMES[themeKey]
  const inp = (ex={}) => ({ background:C.bg, border:`1px solid ${C.border}`, borderRadius:6, color:C.text, padding:"7px 10px", fontSize:13, fontFamily:"inherit", outline:"none", width:"100%", boxSizing:"border-box", ...ex })
  const btn = (color, active=false, sm=false) => ({ padding:sm?"4px 10px":"8px 16px", borderRadius:8, border:"none", cursor:"pointer", background:active?color:`${color}22`, color:active?"#fff":color, fontWeight:700, fontSize:sm?11:13, fontFamily:"inherit" })
  const card = (ex={}) => ({ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, ...ex })

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if(u) {
        setUser(u)
        try {
          const snap = await getDocs(query(collection(db,"profiles")))
          const p = snap.docs.map(d=>({id:d.id,...d.data()})).find(p=>p.email===u.email)
          setProfile(p||{role:"counselor",name:u.email})
        } catch(e) { setProfile({role:"counselor",name:u.email}) }
      } else { setUser(null); setProfile(null) }
      setLoading(false)
    })
    return unsub
  }, [])

  if(loading) return (
    <div style={{background:C.bg,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",color:C.text,fontFamily:"Inter,sans-serif"}}>
      <div style={{textAlign:"center"}}><div style={{fontSize:40}}>🎓</div><div style={{marginTop:10}}>VarsityOS loading...</div></div>
    </div>
  )

  if(!user) return <LoginPage C={C} inp={inp} btn={btn} card={card} themeKey={themeKey} setThemeKey={setThemeKey}/>

  return <Dashboard C={C} inp={inp} btn={btn} card={card} user={user} profile={profile} themeKey={themeKey} setThemeKey={setThemeKey} GEMINI_KEY={GEMINI_KEY}/>
}

function LoginPage({C, inp, btn, card, themeKey, setThemeKey}) {
  const [email, setEmail] = useState("")
  const [pass, setPass] = useState("")
  const [err, setErr] = useState("")
  const [loading, setLoading] = useState(false)

  const login = async () => {
    if(!email||!pass) return
    setLoading(true); setErr("")
    try { await signInWithEmailAndPassword(auth, email, pass) }
    catch(e) { setErr("❌ Email বা Password ভুল") }
    setLoading(false)
  }

  return (
    <div style={{background:C.bg,minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"Inter,sans-serif",color:C.text,padding:20}}>
      <div style={{...card(),padding:32,width:"100%",maxWidth:380,border:`1px solid ${C.accent}44`}}>
        <div style={{textAlign:"center",marginBottom:24}}>
          <div style={{fontSize:40}}>🎓</div>
          <div style={{fontWeight:800,fontSize:22,marginTop:8}}>VarsityOS</div>
          <div style={{fontSize:12,color:C.muted,marginTop:4}}>Student Council · Study Abroad CRM</div>
        </div>
        <div style={{marginBottom:12}}><div style={{fontSize:11,color:C.muted,marginBottom:4}}>Email</div><input value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com" style={inp()} onKeyDown={e=>e.key==="Enter"&&login()}/></div>
        <div style={{marginBottom:16}}><div style={{fontSize:11,color:C.muted,marginBottom:4}}>Password</div><input type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="••••••••" style={inp()} onKeyDown={e=>e.key==="Enter"&&login()}/></div>
        {err&&<div style={{color:C.red,fontSize:12,marginBottom:12}}>{err}</div>}
        <button onClick={login} disabled={loading} style={{...btn(C.accent,true),width:"100%",padding:"12px",opacity:loading?0.6:1}}>
          {loading?"⏳ Logging in...":"প্রবেশ করুন"}
        </button>
        <div style={{marginTop:16,textAlign:"center"}}>
          <span style={{fontSize:11,color:C.muted}}>Theme: </span>
          {Object.entries(THEMES).map(([k,t])=><button key={k} onClick={()=>setThemeKey(k)} style={{width:18,height:18,borderRadius:"50%",border:themeKey===k?`2px solid ${C.text}`:"2px solid transparent",background:`linear-gradient(135deg,${t.accent},${t.accent2})`,cursor:"pointer",marginLeft:4}}/>)}
        </div>
      </div>
    </div>
  )
}

function Dashboard({C, inp, btn, card, user, profile, themeKey, setThemeKey, GEMINI_KEY}) {
  const [tab, setTab] = useState("dashboard")
  const [leads, setLeads] = useState([])
  const [counselors, setCounselors] = useState([])
  const [branches, setBranches] = useState([])
  const [scholarships, setScholarships] = useState([])
  const [toast, setToast] = useState(null)

  const isAdmin = profile?.role === "admin"

  const showToast = (msg, type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000) }

  useEffect(()=>{
    loadLeads()
    loadCounselors()
    loadBranches()
    loadScholarships()
  },[])

  const loadLeads = async () => {
    try {
      const snap = await getDocs(query(collection(db,"leads"),orderBy("createdAt","desc")))
      setLeads(snap.docs.map(d=>({id:d.id,...d.data()})))
    } catch(e) { console.error(e) }
  }

  const loadCounselors = async () => {
    try {
      const snap = await getDocs(collection(db,"profiles"))
      setCounselors(snap.docs.map(d=>({id:d.id,...d.data()})).filter(p=>p.role==="counselor"||p.role==="admin"))
    } catch(e) {}
  }

  const loadBranches = async () => {
    try {
      const snap = await getDocs(collection(db,"branches"))
      setBranches(snap.docs.map(d=>({id:d.id,...d.data()})))
    } catch(e) {}
  }

  const loadScholarships = async () => {
    try {
      const snap = await getDocs(query(collection(db,"scholarships"),orderBy("deadline","asc")))
      setScholarships(snap.docs.map(d=>({id:d.id,...d.data()})))
    } catch(e) {}
  }

  const addLead = async (f) => {
    try {
      const docRef = await addDoc(collection(db,"leads"), {...f, status:"New", createdAt:serverTimestamp(), createdBy:user.uid, counselorId:isAdmin?f.counselorId:user.uid })
      setLeads(prev=>[{id:docRef.id,...f,status:"New",createdAt:new Date()},...prev])
      showToast(`✅ ${f.name} যোগ হয়েছে`)
    } catch(e) { showToast("❌ Error: "+e.message,"err") }
  }

  const updateLead = async (id, fields) => {
    try {
      await updateDoc(doc(db,"leads",id), {...fields, updatedAt:serverTimestamp()})
      setLeads(prev=>prev.map(l=>l.id===id?{...l,...fields}:l))
    } catch(e) { showToast("❌ Update failed","err") }
  }

  const deleteLead = async (id) => {
    try {
      await deleteDoc(doc(db,"leads",id))
      setLeads(prev=>prev.filter(l=>l.id!==id))
      showToast("🗑️ Lead সরানো হয়েছে")
    } catch(e) {}
  }

  const TS = (a,col=C.accent) => ({ padding:"10px 16px", borderRadius:"8px 8px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:13, background:a?C.card:"transparent", color:a?col:C.muted, borderBottom:a?`2px solid ${col}`:"2px solid transparent", whiteSpace:"nowrap" })

  const myLeads = isAdmin ? leads : leads.filter(l=>l.counselorId===user.uid)

  return (
    <div style={{background:C.bg,minHeight:"100vh",fontFamily:"Inter,-apple-system,sans-serif",color:C.text}}>
      {toast&&<div style={{position:"fixed",top:20,right:20,zIndex:9999,background:toast.type==="err"?C.red:C.accent,color:"#fff",borderRadius:10,padding:"12px 20px",fontWeight:700,fontSize:13,boxShadow:"0 8px 32px rgba(0,0,0,0.4)"}}>{toast.msg}</div>}

      {/* Header */}
      <div style={{background:`linear-gradient(135deg,${C.bg},${C.card})`,borderBottom:`1px solid ${C.border}`,padding:"12px 20px",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:40,height:40,background:`linear-gradient(135deg,${C.accent},${C.accent2})`,borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>🎓</div>
          <div>
            <div style={{fontWeight:800,fontSize:18}}>VarsityOS</div>
            <div style={{fontSize:11,color:C.muted}}>{profile?.name||user.email} · <span style={{color:isAdmin?C.purple:C.accent2}}>{isAdmin?"ADMIN":"COUNSELOR"}</span></div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {Object.entries(THEMES).map(([k,t])=><button key={k} onClick={()=>setThemeKey(k)} style={{width:20,height:20,borderRadius:"50%",border:themeKey===k?`2px solid ${C.text}`:"2px solid transparent",background:`linear-gradient(135deg,${t.accent},${t.accent2})`,cursor:"pointer"}}/>)}
          <button onClick={()=>signOut(auth)} style={btn(C.red,false,true)}>🚪 Logout</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{background:C.bg,borderBottom:`1px solid ${C.border}`,padding:"0 20px",overflowX:"auto",display:"flex"}}>
        <button style={TS(tab==="dashboard")} onClick={()=>setTab("dashboard")}>📊 Dashboard</button>
        <button style={TS(tab==="leads",C.accent2)} onClick={()=>setTab("leads")}>🧲 Leads</button>
        {isAdmin&&<button style={TS(tab==="counselors",C.purple)} onClick={()=>setTab("counselors")}>👥 Counselors</button>}
        {isAdmin&&<button style={TS(tab==="branches",C.yellow)} onClick={()=>setTab("branches")}>🏢 Branches</button>}
        <button style={TS(tab==="scholarships",C.yellow)} onClick={()=>setTab("scholarships")}>🎓 Scholarships</button>
        <button style={TS(tab==="coursefinder",C.purple)} onClick={()=>setTab("coursefinder")}>🤖 AI Finder</button>
      </div>

      <div style={{maxWidth:1100,margin:"0 auto",padding:"16px 20px"}}>

        {/* DASHBOARD */}
        {tab==="dashboard"&&(
          <div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:12,marginBottom:16}}>
              {[["Total Leads",myLeads.length,C.accent2],["New",myLeads.filter(l=>l.status==="New").length,C.accent],["In Progress",myLeads.filter(l=>["Contacted","Counseling","Documents"].includes(l.status)).length,C.yellow],["Closed Won",myLeads.filter(l=>l.status==="Closed-Won").length,C.purple]].map(([l,v,col])=>(
                <div key={l} style={{...card(),padding:14,textAlign:"center",border:`1px solid ${col}44`}}>
                  <div style={{fontSize:11,color:C.muted}}>{l}</div>
                  <div style={{fontSize:26,fontWeight:800,color:col,marginTop:4}}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{...card(),padding:16}}>
              <div style={{fontWeight:700,fontSize:14,marginBottom:12}}>📊 Pipeline Status</div>
              {STATUSES.map(s=>{
                const count = myLeads.filter(l=>l.status===s).length
                const pct = myLeads.length ? (count/myLeads.length)*100 : 0
                return(
                  <div key={s} style={{marginBottom:8}}>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
                      <span>{s}</span><span style={{fontWeight:700}}>{count}</span>
                    </div>
                    <div style={{height:6,background:C.border,borderRadius:3}}>
                      <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${C.accent},${C.accent2})`,borderRadius:3,transition:"width 0.3s"}}/>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* LEADS */}
        {tab==="leads"&&<LeadsTab C={C} inp={inp} btn={btn} card={card} leads={myLeads} counselors={counselors} branches={branches} isAdmin={isAdmin} onAdd={addLead} onUpdate={updateLead} onDelete={deleteLead} userId={user.uid}/>}

        {/* COUNSELORS */}
        {tab==="counselors"&&isAdmin&&<CounselorsTab C={C} inp={inp} btn={btn} card={card} counselors={counselors} leads={leads} showToast={showToast} reload={loadCounselors}/>}

        {/* BRANCHES */}
        {tab==="branches"&&isAdmin&&<BranchesTab C={C} inp={inp} btn={btn} card={card} branches={branches} leads={leads} showToast={showToast} reload={loadBranches}/>}

        {/* SCHOLARSHIPS */}
        {tab==="scholarships"&&<ScholarshipsTab C={C} inp={inp} btn={btn} card={card} scholarships={scholarships} isAdmin={isAdmin} showToast={showToast} reload={loadScholarships}/>}

        {/* AI COURSE FINDER */}
        {tab==="coursefinder"&&<CourseFinderTab C={C} inp={inp} btn={btn} card={card} GEMINI_KEY={GEMINI_KEY}/>}
      </div>
    </div>
  )
}

function LeadsTab({C,inp,btn,card,leads,counselors,branches,isAdmin,onAdd,onUpdate,onDelete,userId}) {
  const [showForm,setShowForm] = useState(false)
  const [search,setSearch] = useState("")
  const [statusFilter,setStatusFilter] = useState("সব")
  const [form,setForm] = useState({name:"",phone:"",email:"",country:"UK",course:"",source:"Facebook",counselorId:"",branchId:"",priority:"Medium"})
  const setF = (k,v) => setForm(p=>({...p,[k]:v}))

  const filtered = leads.filter(l=>{
    if(statusFilter!=="সব"&&l.status!==statusFilter) return false
    if(search.trim()&&!l.name?.toLowerCase().includes(search.toLowerCase())&&!l.phone?.includes(search)) return false
    return true
  })

  return(
    <div>
      <div style={{...card(),padding:12,marginBottom:12,display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 নাম/ফোন..." style={{...inp({width:160})}}/>
        <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} style={inp({width:140})}>
          <option>সব</option>{STATUSES.map(s=><option key={s}>{s}</option>)}
        </select>
        <button onClick={()=>setShowForm(!showForm)} style={{...btn(C.accent2,showForm),marginLeft:"auto"}}>+ নতুন Lead</button>
      </div>

      {showForm&&(
        <div style={{...card(),padding:16,marginBottom:12,border:`1px solid ${C.accent2}`}}>
          <div style={{fontWeight:700,color:C.accent2,marginBottom:12}}>+ নতুন Lead</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,marginBottom:10}}>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Name *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Phone</div><input value={form.phone} onChange={e=>setF("phone",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Email</div><input value={form.email} onChange={e=>setF("email",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Country</div><select value={form.country} onChange={e=>setF("country",e.target.value)} style={inp()}>{COUNTRIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Course</div><input value={form.course} onChange={e=>setF("course",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Source</div><select value={form.source} onChange={e=>setF("source",e.target.value)} style={inp()}>{SOURCES.map(s=><option key={s}>{s}</option>)}</select></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Priority</div><select value={form.priority} onChange={e=>setF("priority",e.target.value)} style={inp()}><option>High</option><option>Medium</option><option>Low</option></select></div>
            {isAdmin&&<div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Counselor</div><select value={form.counselorId} onChange={e=>setF("counselorId",e.target.value)} style={inp()}><option value="">—</option>{counselors.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>}
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>{if(form.name){onAdd(form);setShowForm(false);setForm({name:"",phone:"",email:"",country:"UK",course:"",source:"Facebook",counselorId:"",branchId:"",priority:"Medium"})}}} style={btn(C.accent,true)}>✅ যোগ করুন</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{fontSize:12,color:C.muted,marginBottom:8}}>{filtered.length}টি lead</div>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {filtered.map(l=>(
          <div key={l.id} style={{...card(),padding:14,border:`1px solid ${l.priority==="High"?C.red+"44":C.border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:800,fontSize:15}}>{l.name} {l.priority==="High"&&<span style={{fontSize:10,color:C.red}}>● HIGH</span>}</div>
                <div style={{fontSize:11,color:C.muted,marginTop:2}}>{l.phone} · {l.country} · {l.course||"—"} · {l.source}</div>
                <div style={{fontSize:11,color:C.muted}}>Added: {fmtDate(l.createdAt)}</div>
              </div>
              <select value={l.status||"New"} onChange={e=>onUpdate(l.id,{status:e.target.value})} style={{...inp({width:140}),fontWeight:700,color:C.accent2,border:`1px solid ${C.accent2}44`}}>
                {STATUSES.map(s=><option key={s}>{s}</option>)}
              </select>
              <button onClick={()=>onDelete(l.id)} style={btn(C.red,false,true)}>🗑️</button>
            </div>
          </div>
        ))}
        {filtered.length===0&&<div style={{...card(),padding:40,textAlign:"center",color:C.muted}}>কোনো lead নেই</div>}
      </div>
    </div>
  )
}

function CounselorsTab({C,inp,btn,card,counselors,leads,showToast,reload}) {
  const [showForm,setShowForm] = useState(false)
  const [form,setForm] = useState({name:"",email:"",phone:"",password:"",role:"counselor",team:"Counseling"})
  const setF=(k,v)=>setForm(p=>({...p,[k]:v}))

  const createCounselor = async () => {
    if(!form.name||!form.email||!form.password) return
    try {
      const {createUserWithEmailAndPassword} = await import("firebase/auth")
      const {auth:a} = await import("./lib/firebase")
      const cred = await createUserWithEmailAndPassword(a, form.email, form.password)
      await addDoc(collection(db,"profiles"),{...form, uid:cred.user.uid, active:true, createdAt:serverTimestamp()})
      showToast(`✅ ${form.name} যোগ হয়েছে`)
      setShowForm(false)
      setForm({name:"",email:"",phone:"",password:"",role:"counselor",team:"Counseling"})
      reload()
    } catch(e) { showToast("❌ "+e.message,"err") }
  }

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}>
        <div style={{fontWeight:700,fontSize:14}}>👥 Counselors ({counselors.length})</div>
        <button onClick={()=>setShowForm(!showForm)} style={btn(C.accent2,showForm)}>+ নতুন Counselor</button>
      </div>
      {showForm&&(
        <div style={{...card(),padding:16,marginBottom:14,border:`1px solid ${C.accent2}`}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,marginBottom:10}}>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Name *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Email *</div><input value={form.email} onChange={e=>setF("email",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Phone</div><input value={form.phone} onChange={e=>setF("phone",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Password *</div><input type="password" value={form.password} onChange={e=>setF("password",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Team</div><select value={form.team} onChange={e=>setF("team",e.target.value)} style={inp()}>{["Counseling","Admission","Visa","Marketing","Documentation"].map(t=><option key={t}>{t}</option>)}</select></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Role</div><select value={form.role} onChange={e=>setF("role",e.target.value)} style={inp()}><option value="counselor">Counselor</option><option value="admin">Admin</option></select></div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={createCounselor} style={btn(C.accent,true)}>✅ Create Account</button>
            <button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {counselors.map(c=>(
          <div key={c.id} style={{...card(),padding:14,display:"flex",alignItems:"center",gap:12}}>
            <div style={{width:38,height:38,borderRadius:"50%",background:`linear-gradient(135deg,${C.accent2},${C.purple})`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,color:"#fff",fontSize:16}}>{(c.name||"?")[0]}</div>
            <div style={{flex:1}}>
              <div style={{fontWeight:700}}>{c.name}</div>
              <div style={{fontSize:11,color:C.muted}}>{c.email} · {c.team||"Counseling"} · <span style={{color:c.role==="admin"?C.purple:C.accent2}}>{c.role}</span></div>
            </div>
            <div style={{fontSize:13,fontWeight:700,color:C.accent}}>{leads.filter(l=>l.counselorId===c.id).length} leads</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function BranchesTab({C,inp,btn,card,branches,leads,showToast,reload}) {
  const [showForm,setShowForm] = useState(false)
  const [form,setForm] = useState({name:"",city:""})

  const addBranch = async () => {
    if(!form.name) return
    try {
      await addDoc(collection(db,"branches"),{...form,createdAt:serverTimestamp()})
      showToast("✅ Branch যোগ হয়েছে")
      setShowForm(false); setForm({name:"",city:""}); reload()
    } catch(e) { showToast("❌ "+e.message,"err") }
  }

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}>
        <div style={{fontWeight:700,fontSize:14}}>🏢 Branches ({branches.length})</div>
        <button onClick={()=>setShowForm(!showForm)} style={btn(C.yellow,showForm)}>+ নতুন Branch</button>
      </div>
      {showForm&&(
        <div style={{...card(),padding:16,marginBottom:14,border:`1px solid ${C.yellow}`}}>
          <div style={{display:"flex",gap:10,marginBottom:10}}>
            <div style={{flex:1}}><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Branch Name *</div><input value={form.name} onChange={e=>setForm(p=>({...p,name:e.target.value}))} style={inp()}/></div>
            <div style={{flex:1}}><div style={{fontSize:11,color:C.muted,marginBottom:3}}>City</div><input value={form.city} onChange={e=>setForm(p=>({...p,city:e.target.value}))} style={inp()}/></div>
          </div>
          <div style={{display:"flex",gap:8}}><button onClick={addBranch} style={btn(C.accent,true)}>✅ যোগ</button><button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button></div>
        </div>
      )}
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:12}}>
        {branches.length===0&&[{name:"Dhaka HQ",city:"Dhaka"},{name:"Chittagong",city:"Chattogram"},{name:"Cumilla",city:"Cumilla"},{name:"Rajshahi",city:"Rajshahi"}].map((b,i)=>(
          <div key={i} style={{...card(),padding:16,border:`1px solid ${C.yellow}44`}}>
            <div style={{fontWeight:800,fontSize:15}}>{b.name}</div>
            <div style={{fontSize:12,color:C.muted,marginTop:2}}>{b.city}</div>
            <div style={{fontSize:12,color:C.muted,marginTop:8}}>📍 Demo data</div>
          </div>
        ))}
        {branches.map(b=>(
          <div key={b.id} style={{...card(),padding:16,border:`1px solid ${C.yellow}44`}}>
            <div style={{fontWeight:800,fontSize:15}}>{b.name}</div>
            <div style={{fontSize:12,color:C.muted,marginTop:2}}>{b.city}</div>
            <div style={{fontSize:13,fontWeight:700,color:C.accent2,marginTop:8}}>{leads.filter(l=>l.branchId===b.id).length} leads</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ScholarshipsTab({C,inp,btn,card,scholarships,isAdmin,showToast,reload}) {
  const [showForm,setShowForm] = useState(false)
  const [form,setForm] = useState({name:"",university:"",country:"UK",amount:"",eligibility:"",deadline:"",link:"",active:true,featured:false})
  const setF=(k,v)=>setForm(p=>({...p,[k]:v}))
  const dLeft=(dl)=>{ if(!dl)return null; return Math.ceil((new Date(dl)-new Date())/86400000) }

  const addScholarship = async () => {
    if(!form.name||!form.university) return
    try {
      await addDoc(collection(db,"scholarships"),{...form,createdAt:serverTimestamp()})
      showToast("✅ Scholarship যোগ হয়েছে"); setShowForm(false); reload()
    } catch(e) { showToast("❌ "+e.message,"err") }
  }

  const INIT=[{name:"Chevening Scholarship",university:"UK Government",country:"UK",amount:"Full funding",eligibility:"2 years work exp",deadline:"2026-11-01",link:"https://chevening.org"},{name:"DAAD Scholarship",university:"DAAD Germany",country:"Germany",amount:"€934/month",eligibility:"Bachelor degree",deadline:"2026-10-15",link:"https://daad.de"},{name:"KGSP",university:"Korean Government",country:"Korea",amount:"Full + ₩900,000/month",eligibility:"Under 40",deadline:"2026-09-01",link:"https://niied.go.kr"}]
  const list = scholarships.length>0 ? scholarships : INIT

  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}>
        <div style={{fontWeight:700,fontSize:14}}>🎓 Scholarships ({list.length})</div>
        {isAdmin&&<button onClick={()=>setShowForm(!showForm)} style={btn(C.yellow,showForm)}>+ নতুন</button>}
      </div>
      {showForm&&(
        <div style={{...card(),padding:16,marginBottom:14,border:`1px solid ${C.yellow}`}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))",gap:10,marginBottom:10}}>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Name *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>University *</div><input value={form.university} onChange={e=>setF("university",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Country</div><select value={form.country} onChange={e=>setF("country",e.target.value)} style={inp()}>{COUNTRIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Amount</div><input value={form.amount} onChange={e=>setF("amount",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Eligibility</div><input value={form.eligibility} onChange={e=>setF("eligibility",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Deadline</div><input type="date" value={form.deadline} onChange={e=>setF("deadline",e.target.value)} style={inp()}/></div>
            <div><div style={{fontSize:11,color:C.muted,marginBottom:3}}>Link</div><input value={form.link} onChange={e=>setF("link",e.target.value)} style={inp()}/></div>
          </div>
          <div style={{display:"flex",gap:8}}><button onClick={addScholarship} style={btn(C.accent,true)}>✅ Save</button><button onClick={()=>setShowForm(false)} style={btn(C.muted)}>বাতিল</button></div>
        </div>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {list.map((s,i)=>{
          const dl=dLeft(s.deadline)
          return(
            <div key={s.id||i} style={{...card(),padding:14,border:`1px solid ${dl!==null&&dl<=30?C.red+"66":C.border}`}}>
              <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
                <div style={{flex:1}}>
                  <div style={{fontWeight:800,fontSize:14}}>{s.name}</div>
                  <div style={{fontSize:12,color:C.muted,marginTop:2}}>{s.university} · {s.country}</div>
                  <div style={{fontSize:14,fontWeight:700,color:C.accent,marginTop:4}}>{s.amount}</div>
                  <div style={{fontSize:11,color:C.muted,marginTop:2}}>{s.eligibility}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  {dl!==null&&<span style={{background:`${dl<=30?C.red:C.accent}18`,color:dl<=30?C.red:C.accent,borderRadius:6,padding:"3px 9px",fontSize:11,fontWeight:700}}>{dl<=0?"Expired":dl<=30?`⏰ ${dl}d left`:`${dl}d left`}</span>}
                  {s.link&&<div style={{marginTop:6}}><a href={s.link} target="_blank" rel="noreferrer" style={{color:C.accent2,fontSize:12}}>🌐 Link</a></div>}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CourseFinderTab({C,inp,btn,card,GEMINI_KEY}) {
  const [query,setQuery] = useState("")
  const [loading,setLoading] = useState(false)
  const [result,setResult] = useState(null)
  const [err,setErr] = useState("")
  const [rtab,setRtab] = useState("courses")

  const search = async () => {
    if(!query.trim()) return
    setLoading(true); setErr(""); setResult(null)
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,{
  method:"POST", headers:{"Content-Type":"application/json","x-goog-api-key":GEMINI_KEY},
        body: JSON.stringify({ contents:[{ parts:[{ text:`You are a university course advisor for Bangladesh students. Return ONLY valid JSON (no markdown):\n{"university_name":"","country":"","summary":"","courses":[{"name":"","level":"","duration":"","tuition_fee":""}],"scholarships":[{"name":"","amount":"","eligibility":""}],"documents":[{"document":"","details":""}],"language":[{"test":"","minimum_score":""}],"why_recommend":""}\n\nQuery: ${query}` }] }] })
      })
      const d = await resp.json()
      const text = d.candidates?.[0]?.content?.parts?.[0]?.text||""
      setResult(JSON.parse(text.replace(/```json|```/g,"").trim()))
      setRtab("courses")
    } catch(e) { setErr("AI query ব্যর্থ। Gemini API key ঠিক আছে কিনা দেখুন।") }
    setLoading(false)
  }

  const COLS={courses:[["name","Course"],["level","Level"],["duration","Duration"],["tuition_fee","Tuition"]],scholarships:[["name","Scholarship"],["amount","Amount"],["eligibility","Eligibility"]],documents:[["document","Document"],["details","Details"]],language:[["test","Test"],["minimum_score","Min Score"]]}

  return(
    <div>
      <div style={{...card(),padding:16,marginBottom:16}}>
        <div style={{fontWeight:700,color:C.purple,marginBottom:8,fontSize:14}}>🤖 AI Course Finder (Powered by Gemini)</div>
        <textarea value={query} onChange={e=>setQuery(e.target.value)} rows={2} placeholder="যেমন: UK তে MSc Data Science, Manchester University scholarship..." style={{...inp({resize:"vertical",marginBottom:10})}}/>
        <button onClick={search} disabled={loading} style={{...btn(C.purple,true),opacity:loading?0.6:1}}>{loading?"⏳ Searching...":"🚀 Search"}</button>
        {err&&<div style={{color:C.red,fontSize:12,marginTop:8}}>⚠️ {err}</div>}
      </div>
      {result&&(
        <div>
          <div style={{...card(),padding:"12px 16px",marginBottom:12,background:`linear-gradient(135deg,${C.purple}18,${C.accent2}18)`}}>
            <div style={{fontWeight:800,fontSize:16}}>{result.university_name}</div>
            <div style={{fontSize:12,color:C.muted}}>{result.country}</div>
            {result.why_recommend&&<div style={{marginTop:8,fontSize:12,background:`${C.accent}12`,borderRadius:8,padding:"8px 12px"}}>💡 {result.why_recommend}</div>}
          </div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:12}}>
            {Object.keys(COLS).map(k=><button key={k} onClick={()=>setRtab(k)} style={{padding:"6px 14px",borderRadius:8,border:"none",cursor:"pointer",fontFamily:"inherit",fontWeight:700,fontSize:12,background:rtab===k?C.purple:`${C.purple}18`,color:rtab===k?"#fff":C.purple}}>{k}</button>)}
          </div>
          <div style={{...card(),overflow:"hidden"}}>
            <table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}>
              <thead><tr>{(COLS[rtab]||[]).map(([k,l])=><th key={k} style={{padding:"10px 14px",textAlign:"left",background:C.bg,color:C.muted,fontSize:11,textTransform:"uppercase",borderBottom:`1px solid ${C.border}`}}>{l}</th>)}</tr></thead>
              <tbody>{(result[rtab]||[]).map((row,i)=><tr key={i} style={{background:i%2?C.bg:"transparent"}}>{(COLS[rtab]||[]).map(([k])=><td key={k} style={{padding:"9px 14px",borderBottom:`1px solid ${C.border}`}}>{row[k]||"—"}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
