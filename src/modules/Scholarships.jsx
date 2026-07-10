// VarsityOS · Scholarships Module (v3)
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, COUNTRIES, nowISO, fmtDate, daysLeft } from "../lib/datamodel";

const LEVELS = ["Bachelor","Master","PhD","Diploma","Any Level"];
const TAGS = ["Fully Funded","Partial","Merit-based","Need-based","IELTS Required","STEM","Business","Women Only","Country-specific"];

const parseDeadlineDays = (d) => {
  if (!d) return null;
  const t = Date.parse(d);
  if (isNaN(t)) return null;
  return daysLeft(d);
};
const isFlexibleDeadline = (d) => d && isNaN(Date.parse(d));

const slugify = (s) => (s||"").toString().toLowerCase().trim()
  .replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").replace(/(^-|-$)/g,"");
const makeSlug = (raw, name, university) => {
  const given = (raw||"").trim();
  return given ? slugify(given) : slugify(`${name}-${university}`);
};

const timeAgo = (iso) => {
  if (!iso) return "—";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs/60000);
  if (mins < 1) return "এইমাত্র";
  if (mins < 60) return `${mins} মিনিট আগে`;
  const hrs = Math.floor(mins/60);
  if (hrs < 24) return `${hrs} ঘন্টা আগে`;
  const days = Math.floor(hrs/24);
  if (days < 30) return `${days} দিন আগে`;
  const months = Math.floor(days/30);
  if (months < 12) return `${months} মাস আগে`;
  return `${Math.floor(months/12)} বছর আগে`;
};

const downloadJSON = (data, filename) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type:"application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const SAMPLE = [
  { id:"s1", name:"Chevening Scholarship", university:"UK Government", country:"UK", amount:"Full funding", eligibility:"2 years work exp, leadership", levels:["Master"], deadline:"2026-11-01", link:"https://chevening.org", tags:["Fully Funded","Merit-based"], featured:true, sample:true },
  { id:"s2", name:"DAAD Scholarship", university:"DAAD Germany", country:"Germany", amount:"€934/month", eligibility:"Bachelor degree", levels:["Master"], deadline:"2026-10-15", link:"https://daad.de", tags:["Fully Funded","STEM"], featured:false, sample:true },
  { id:"s3", name:"KGSP Government", university:"Korean Government", country:"Korea", amount:"Full + ₩900,000/month", eligibility:"Under 40", levels:["Bachelor","Master"], deadline:"October (Annual, varies by country)", link:"https://niied.go.kr", tags:["Fully Funded","Country-specific"], featured:true, sample:true },
];

const normLevels = (s) => {
  if (Array.isArray(s.levels) && s.levels.length) return s.levels;
  if (s.level) return [s.level];
  return ["Any Level"];
};

const normalizeScholarship = (s) => ({
  slug: (s.slug||"").trim(),
  name: s.name || "", university: s.university || "", country: s.country || "Other",
  amount: s.amount || "", eligibility: s.eligibility || "",
  levels: Array.isArray(s.levels) && s.levels.length ? s.levels : (s.level ? [s.level] : ["Any Level"]),
  deadline: s.deadline || "", link: s.link || "",
  tags: Array.isArray(s.tags) ? s.tags : [], featured: !!s.featured,
});

export default function Scholarships({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isTeamMember, settings } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const showMeta = isAdmin || isBranchManager || isTeamMember;

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [fCountry, setFCountry] = useState("সব");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [toast, setToast] = useState(null);
  const [selected, setSelected] = useState({});

  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResults, setAiResults] = useState([]);
  const [aiErr, setAiErr] = useState("");

  const [jsonMode, setJsonMode] = useState("bulk");
  const [jsonText, setJsonText] = useState("");
  const [jsonErr, setJsonErr] = useState("");
  const [jsonPreview, setJsonPreview] = useState([]);

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3500); };

  const BLANK = { slug:"", name:"", university:"", country:"UK", amount:"", eligibility:"", levels:["Master"], deadline:"", link:"", tags:[], featured:false };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));
  const toggleTag = (t)=>setForm(p=>({...p, tags:p.tags.includes(t)?p.tags.filter(x=>x!==t):[...p.tags,t]}));
  const toggleLevel = (l)=>setForm(p=>({...p, levels:p.levels.includes(l)?p.levels.filter(x=>x!==l):[...p.levels,l]}));

  const reload = async () => {
    const sc = await getAll(COLLECTIONS.scholarships);
    setItems(sc.filter(s=>!s.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const displayed = items.length>0 ? items : SAMPLE;

  const filtered = useMemo(()=>{
    let list = displayed;
    if (tab==="featured") list = list.filter(s=>s.featured);
    if (tab==="expiring") list = list.filter(s=>{ const d=parseDeadlineDays(s.deadline); return d!==null&&d>=0&&d<=30; });
    if (fCountry!=="সব") list = list.filter(s=>s.country===fCountry);
    if (search.trim()) { const q=search.toLowerCase(); list=list.filter(s=>s.name.toLowerCase().includes(q)||s.university.toLowerCase().includes(q)); }
    return [...list].sort((a,b)=>(parseDeadlineDays(a.deadline)??9999)-(parseDeadlineDays(b.deadline)??9999));
  }, [displayed, tab, fCountry, search]);

  const expiringCount = displayed.filter(s=>{ const d=parseDeadlineDays(s.deadline); return d!==null&&d>=0&&d<=30; }).length;

  const upsertScholarships = async (rawList, sourceTag) => {
    const slugMap = {};
    items.forEach(s => { if (s.slug) slugMap[s.slug] = s.id; });
    let updated = 0, inserted = 0;
    for (const raw of rawList) {
      const cleaned = normalizeScholarship(raw);
      const slug = makeSlug(raw.slug, cleaned.name, cleaned.university);
      cleaned.slug = slug;
      const existingId = slugMap[slug];
      if (existingId) {
        await update(COLLECTIONS.scholarships, existingId, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name, [sourceTag]:true });
        updated++;
      } else {
        const saved = await add(COLLECTIONS.scholarships, { ...cleaned, archived:false, lastUpdated:nowISO(), updatedBy:profile?.name, [sourceTag]:true });
        slugMap[slug] = saved.id;
        inserted++;
      }
    }
    return { updated, inserted };
  };

  const save = async () => {
    if (!form.name.trim()||!form.university.trim()) { showToast("নাম ও university দিন","err"); return; }
    const cleaned = normalizeScholarship(form);
    const slug = makeSlug(form.slug, cleaned.name, cleaned.university);
    cleaned.slug = slug;
    const clash = items.find(s => s.slug===slug && s.id!==editId);
    if (editId) {
      await update(COLLECTIONS.scholarships, editId, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name });
      showToast("✅ আপডেট হয়েছে");
    } else if (clash) {
      await update(COLLECTIONS.scholarships, clash.id, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name });
      showToast("✅ একই slug পাওয়া গেছে — সেই scholarship আপডেট হয়েছে (duplicate হয়নি)");
    } else {
      await add(COLLECTIONS.scholarships, { ...cleaned, archived:false, lastUpdated:nowISO(), updatedBy:profile?.name });
      await logActivity(profile?.id, profile?.name, "scholarship যোগ", cleaned.name);
      showToast("✅ যোগ হয়েছে");
    }
    setShowForm(false); setEditId(null); setForm(BLANK);
    await reload();
  };
  const startEdit = (s) => { setEditId(s.id); setForm({ slug:s.slug||"", name:s.name, university:s.university, country:s.country, amount:s.amount, eligibility:s.eligibility, levels:normLevels(s), deadline:s.deadline||"", link:s.link||"", tags:s.tags||[], featured:s.featured||false }); setShowForm(true); setTab("all"); };
  const doArchive = async (id) => { await archive(COLLECTIONS.scholarships, id); showToast("Archive হয়েছে"); await reload(); };

  const aiSuggest = async () => {
    if (!aiQuery.trim()) return;
    setAiLoading(true); setAiErr(""); setAiResults([]);
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-6", max_tokens:2000,
          messages:[{ role:"user", content:`Suggest 4 real scholarships for Bangladeshi students matching: "${aiQuery}". Return ONLY JSON array (no markdown): [{"name":"","university":"","country":"","amount":"","eligibility":"","levels":["Master"],"deadline":"YYYY-MM-DD or flexible text","link":"","tags":[]}]` }],
        })
      });
      const d = await resp.json();
      const text = d.content?.[0]?.text || "";
      const arr = JSON.parse(text.replace(/```json|```/g,"").trim());
      setAiResults(arr.map(a=>({ ...a, _id:Math.random().toString(36).slice(2) })));
    } catch(e) { setAiErr("AI suggestion ব্যর্থ। আবার চেষ্টা করুন।"); }
    setAiLoading(false);
  };

  const addFromAi = async (s) => {
    const { _id, ...clean } = s;
    const { inserted } = await upsertScholarships([clean], "addedByAi");
    await logActivity(profile?.id, profile?.name, "AI scholarship যোগ", s.name);
    setAiResults(prev=>prev.filter(x=>x._id!==s._id));
    showToast(inserted?`✅ ${s.name} যোগ হয়েছে`:`✅ ${s.name} আপডেট হয়েছে`);
    await reload();
  };

  const parseJson = () => {
    setJsonErr(""); setJsonPreview([]);
    if (!jsonText.trim()) { setJsonErr("JSON লিখুন/paste করুন"); return; }
    try {
      const parsed = JSON.parse(jsonText);
      let list;
      if (jsonMode === "bulk") {
        if (!Array.isArray(parsed)) { setJsonErr("Bulk mode এ একটা JSON array [ ] দিতে হবে।"); return; }
        list = parsed;
      } else {
        if (Array.isArray(parsed)) { setJsonErr("Single mode এ একটা JSON object { } দিন, array না।"); return; }
        list = [parsed];
      }
      const cleaned = list.filter(s => s.name && s.university);
      if (cleaned.length === 0) { setJsonErr("কোনো valid scholarship পাওয়া যায়নি (নাম ও university আবশ্যক)।"); return; }
      setJsonPreview(cleaned);
    } catch (e) {
      setJsonErr("❌ JSON ঠিক নয় (syntax error): " + e.message);
    }
  };

  const importJson = async () => {
    if (jsonPreview.length===0) return;
    const { inserted, updated } = await upsertScholarships(jsonPreview, "addedByJson");
    await logActivity(profile?.id, profile?.name, "JSON import scholarship", `${inserted} নতুন, ${updated} আপডেট (${jsonMode})`);
    showToast(`✅ ${inserted}টি নতুন, ${updated}টি আপডেট হয়েছে`);
    setJsonText(""); setJsonPreview([]); setTab("all");
    await reload();
  };

  const toggleSelect = (id) => setSelected(p=>({ ...p, [id]: !p[id] }));
  const selectedIds = Object.keys(selected).filter(id=>selected[id]);
  const exportSelected = () => {
    const toExport = items.filter(s=>selectedIds.includes(s.id)).map(s=>({
      slug:s.slug, name:s.name, university:s.university, country:s.country, amount:s.amount,
      eligibility:s.eligibility, levels:normLevels(s), deadline:s.deadline, link:s.link,
      tags:s.tags, featured:s.featured,
    }));
    downloadJSON(toExport, `scholarships-export-${new Date().toISOString().slice(0,10)}.json`);
    showToast(`📥 ${toExport.length}টি scholarship export হয়েছে — edit করে আবার JSON Import এ upload করুন`);
    setSelected({});
  };

  const SAMPLE_BULK = `[
  {
    "slug": "example-scholarship-uk",
    "name": "Example Scholarship",
    "university": "Example University",
    "country": "UK",
    "amount": "GBP 5,000",
    "eligibility": "Bachelor degree, IELTS 6.5",
    "levels": ["Master"],
    "deadline": "2026-12-01",
    "link": "https://example.com",
    "tags": ["Partial", "Merit-based"]
  }
]`;
  const SAMPLE_SINGLE = `{
  "slug": "example-scholarship-uk",
  "name": "Example Scholarship",
  "university": "Example University",
  "country": "UK",
  "amount": "GBP 5,000",
  "eligibility": "Bachelor degree, IELTS 6.5",
  "levels": ["Master"],
  "deadline": "2026-12-01",
  "link": "https://example.com",
  "tags": ["Partial", "Merit-based"]
}`;

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🎓 Scholarships load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13, maxWidth:300 }}>{toast.msg}</div>}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(110px,1fr))", gap:10, marginBottom:14 }}>
        {[["মোট",displayed.length,C.accent2],["Featured",displayed.filter(s=>s.featured).length,C.yellow],["শীঘ্রই শেষ",expiringCount,C.red]].map(([l,v,col])=>(
          <div key={l} style={{ ...card({ padding:12, textAlign:"center", border:`1px solid ${col}44` }) }}>
            <div style={{ fontSize:11, color:C.muted }}>{l}</div>
            <div style={{ fontSize:22, fontWeight:800, color:col, marginTop:2 }}>{v}</div>
          </div>
        ))}
      </div>

      <div style={{ display:"flex", gap:4, marginBottom:12, flexWrap:"wrap", alignItems:"center" }}>
        {[["all","🌍 সব"],["featured","⭐ Featured"],["expiring","⏰ শীঘ্রই শেষ"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={btn(k==="expiring"?C.red:k==="featured"?C.yellow:C.accent, tab===k, true)}>{l}</button>
        ))}
        {canManage && <button onClick={()=>setTab("ai")} style={btn(C.purple, tab==="ai", true)}>🤖 AI খুঁজুন</button>}
        {canManage && <button onClick={()=>{ setTab("json"); setJsonPreview([]); setJsonErr(""); }} style={btn(C.orange, tab==="json", true)}>📋 JSON Import</button>}
        {canManage && (tab!=="ai"&&tab!=="json") && (
          <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
            {selectedIds.length>0 && <button onClick={exportSelected} style={btn(C.accent2,true,true)}>📥 Export ({selectedIds.length})</button>}
            <button onClick={()=>{ setShowForm(!showForm); setEditId(null); setForm(BLANK); }} style={btn(C.accent, showForm, true)}>+ যোগ</button>
          </div>
        )}
      </div>

      {tab==="json" && canManage && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.orange}44` }) }}>
          <div style={{ fontWeight:700, color:C.orange, marginBottom:8 }}>📋 JSON দিয়ে Scholarship Import (Upsert)</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>দুইটা option — Bulk (একাধিক array) বা Single (একটা object)। <b>slug</b> দিলে — আগে থেকে থাকলে update হবে, নাহলে নতুন যোগ হবে।</div>

          <div style={{ display:"flex", gap:6, marginBottom:12 }}>
            <button onClick={()=>{ setJsonMode("bulk"); setJsonText(""); setJsonPreview([]); setJsonErr(""); }} style={btn(C.orange, jsonMode==="bulk", true)}>📦 Bulk (একাধিক array)</button>
            <button onClick={()=>{ setJsonMode("single"); setJsonText(""); setJsonPreview([]); setJsonErr(""); }} style={btn(C.accent2, jsonMode==="single", true)}>📄 Single (একটা object)</button>
          </div>

          <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>
            {jsonMode==="bulk" ? "JSON Array [ {...}, {...} ] paste করুন:" : "JSON Object { ... } paste করুন:"}
          </div>
          <textarea
            value={jsonText}
            onChange={e=>{ setJsonText(e.target.value); setJsonPreview([]); setJsonErr(""); }}
            rows={10}
            placeholder={jsonMode==="bulk" ? SAMPLE_BULK : SAMPLE_SINGLE}
            style={{ ...inp({ resize:"vertical", fontFamily:"monospace", fontSize:11 }) }}
          />
          {jsonErr && <div style={{ color:C.red, fontSize:12, marginTop:8 }}>{jsonErr}</div>}

          <div style={{ display:"flex", gap:8, marginTop:10 }}>
            <button onClick={parseJson} style={btn(C.orange,true)}>🔍 Parse করে দেখুন</button>
            <button onClick={()=>{ setJsonText(jsonMode==="bulk"?SAMPLE_BULK:SAMPLE_SINGLE); setJsonPreview([]); setJsonErr(""); }} style={btn(C.muted)}>নمرة বসান</button>
          </div>

          {jsonPreview.length>0 && (
            <div style={{ marginTop:14 }}>
              <div style={{ fontSize:12, color:C.green, fontWeight:700, marginBottom:8 }}>✅ {jsonPreview.length}টি scholarship valid — Preview:</div>
              <div style={{ maxHeight:200, overflowY:"auto", border:`1px solid ${C.border}`, borderRadius:8, marginBottom:10 }}>
                {jsonPreview.map((s,i)=>(
                  <div key={i} style={{ padding:"8px 12px", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>
                    <span style={{ fontWeight:700 }}>{s.name}</span> · <span style={{ color:C.muted }}>{s.university}</span> · <span style={{ color:C.accent2 }}>{s.country}</span>
                    {s.slug && <span style={{ color:C.muted }}> · slug: {s.slug}</span>}
                  </div>
                ))}
              </div>
              <button onClick={importJson} style={btn(C.accent,true)}>✅ {jsonPreview.length}টি Import করুন (Upsert)</button>
            </div>
          )}
        </div>
      )}

      {tab==="ai" && canManage && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}44` }) }}>
          <div style={{ fontWeight:700, color:C.purple, marginBottom:8 }}>🤖 AI Scholarship Finder</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>country/university/course লিখুন — AI খুঁজে দেবে, আপনি approve করলে যোগ হবে।</div>
          <div style={{ display:"flex", gap:8, marginBottom:10 }}>
            <input value={aiQuery} onChange={e=>setAiQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&aiSuggest()} placeholder="যেমন: UK Master fully funded, Canada engineering..." style={inp({ flex:1 })}/>
            <button onClick={aiSuggest} disabled={aiLoading} style={{ ...btn(C.purple,true), opacity:aiLoading?0.6:1 }}>{aiLoading?"⏳":"🔍 খুঁজুন"}</button>
          </div>
          {aiErr && <div style={{ color:C.red, fontSize:12, marginBottom:8 }}>⚠️ {aiErr}</div>}
          {aiResults.map(s=>(
            <div key={s._id} style={{ background:C.card2, borderRadius:10, padding:12, marginBottom:8, border:`1px solid ${C.purple}22` }}>
              <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:8 }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{s.name}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{s.university} · {s.country} · {(s.levels||[s.level]).filter(Boolean).join(", ")}</div>
                  <div style={{ fontSize:12, color:C.accent, fontWeight:600, marginTop:2 }}>{s.amount}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{s.eligibility}</div>
                  {s.deadline && <div style={{ fontSize:11, color:C.muted }}>Deadline: {s.deadline}</div>}
                </div>
                <button onClick={()=>addFromAi(s)} style={btn(C.accent,true,true)}>✅ যোগ করুন</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (tab!=="ai"&&tab!=="json") && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.accent}` }) }}>
          <div style={{ fontWeight:700, color:C.accent, marginBottom:12 }}>{editId?"✏️ Edit":"+ নতুন"} Scholarship</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
            <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নাম *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div style={{ gridColumn:"1/-1" }}>
              <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Slug (ঐচ্ছিক — খালি রাখলে auto তৈরি হবে)</div>
              <input value={form.slug||""} onChange={e=>setF("slug",e.target.value)} placeholder="chevening-scholarship-uk" style={inp()}/>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>University *</div><input value={form.university} onChange={e=>setF("university",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Country</div><select value={form.country} onChange={e=>setF("country",e.target.value)} style={inp()}>{(settings?.countries||COUNTRIES).map(c=><option key={c}>{c}</option>)}</select></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Amount</div><input value={form.amount} onChange={e=>setF("amount",e.target.value)} style={inp()}/></div>
            <div>
              <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Deadline (তারিখ অথবা লিখুন)</div>
              <input value={form.deadline} onChange={e=>setF("deadline",e.target.value)} placeholder="2026-12-01 অথবা 'October (Annual)'" style={inp()}/>
            </div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Link</div><input value={form.link} onChange={e=>setF("link",e.target.value)} style={inp()}/></div>
            <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Eligibility</div><input value={form.eligibility} onChange={e=>setF("eligibility",e.target.value)} style={inp()}/></div>
          </div>

          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Level (একাধিক নির্বাচন করা যাবে)</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {(settings?.scholarshipLevels||LEVELS).map(l=><button key={l} onClick={()=>toggleLevel(l)} style={{ padding:"4px 11px", borderRadius:6, border:"none", cursor:"pointer", fontFamily:"inherit", fontSize:11, fontWeight:600, background:form.levels.includes(l)?C.accent2:`${C.accent2}18`, color:form.levels.includes(l)?"#fff":C.accent2 }}>{l}</button>)}
            </div>
          </div>

          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Tags</div>
            <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
              {(settings?.scholarshipTags||TAGS).map(t=><button key={t} onClick={()=>toggleTag(t)} style={{ padding:"3px 10px", borderRadius:6, border:"none", cursor:"pointer", fontFamily:"inherit", fontSize:11, fontWeight:600, background:form.tags.includes(t)?C.accent2:`${C.accent2}18`, color:form.tags.includes(t)?"#fff":C.accent2 }}>{t}</button>)}
            </div>
          </div>
          <label style={{ display:"flex", gap:6, alignItems:"center", cursor:"pointer", fontSize:13, marginBottom:12 }}><input type="checkbox" checked={form.featured} onChange={e=>setF("featured",e.checked)}/> ⭐ Featured</label>
          <div style={{ display:"flex", gap:8 }}><button onClick={save} style={btn(C.accent,true)}>✅ Save</button><button onClick={()=>{ setShowForm(false); setEditId(null); }} style={btn(C.muted)}>বাতিল</button></div>
        </div>
      )}

      {(tab!=="ai"&&tab!=="json") && (
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:12, alignItems:"center" }}>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 Search..." style={inp({ width:150 })}/>
          <select value={fCountry} onChange={e=>setFCountry(e.target.value)} style={inp({ width:130 })}><option>সব</option>{(settings?.countries||COUNTRIES).map(c=><option key={c}>{c}</option>)}</select>
          {items.length===0 && <span style={{ fontSize:11, color:C.orange }}>নমুনা দেখাচ্ছে — যোগ করলে আপনারটা আসবে</span>}
        </div>
      )}

      {(tab!=="ai"&&tab!=="json") && (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {filtered.map((s,i)=>{
            const dl = parseDeadlineDays(s.deadline);
            const flexible = isFlexibleDeadline(s.deadline);
            const urgent = dl!==null && dl>=0 && dl<=30;
            const levels = normLevels(s);
            return (
              <div key={s.id||i} style={{ ...card({ padding:14, border:`1px solid ${s.featured?C.yellow:urgent?C.red+"55":C.border}` }) }}>
                <div style={{ display:"flex", gap:10, alignItems:"flex-start", flexWrap:"wrap" }}>
                  {canManage && !s.sample && (
                    <input type="checkbox" checked={!!selected[s.id]} onChange={()=>toggleSelect(s.id)} style={{ width:16, height:16, marginTop:4 }}/>
                  )}
                  <div style={{ flex:1, minWidth:180 }}>
                    {s.featured && <span style={{ background:`${C.yellow}22`, color:C.yellow, fontSize:10, fontWeight:700, borderRadius:4, padding:"1px 7px", marginRight:6 }}>⭐ Featured</span>}
                    {urgent && <span style={{ background:`${C.red}22`, color:C.red, fontSize:10, fontWeight:700, borderRadius:4, padding:"1px 7px" }}>🔥 Urgent</span>}
                    {s.addedByAi && <span style={{ background:`${C.purple}22`, color:C.purple, fontSize:10, fontWeight:700, borderRadius:4, padding:"1px 7px", marginLeft:6 }}>🤖 AI</span>}
                    {s.addedByJson && <span style={{ background:`${C.orange}22`, color:C.orange, fontSize:10, fontWeight:700, borderRadius:4, padding:"1px 7px", marginLeft:6 }}>📋 JSON</span>}
                    <div style={{ fontWeight:800, fontSize:14, marginTop:4 }}>{s.name}</div>
                    <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>{s.university} · {s.country} · {levels.join(", ")}</div>
                    <div style={{ fontSize:15, fontWeight:700, color:C.accent, marginTop:4 }}>{s.amount}</div>
                    <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>{s.eligibility}</div>
                    <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:6 }}>{s.tags?.map(t=><span key={t} style={{ background:`${C.muted}18`, color:C.muted, fontSize:10, borderRadius:4, padding:"1px 6px" }}>{t}</span>)}</div>
                    {showMeta && !s.sample && <div style={{ fontSize:10, color:C.muted, marginTop:6 }}>🕐 আপডেট: {timeAgo(s.lastUpdated)} {s.updatedBy?`· ${s.updatedBy}`:""} {s.slug && <span>· slug: {s.slug}</span>}</div>}
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    {!s.deadline ? null : flexible ? (
                      <span style={{ background:`${C.accent2}18`, color:C.accent2, borderRadius:6, padding:"3px 9px", fontSize:11, fontWeight:700, display:"block", textAlign:"center", maxWidth:140 }}>📅 {s.deadline}</span>
                    ) : dl<0 ? (
                      <span style={{ color:C.muted, fontSize:11, textDecoration:"line-through" }}>Expired</span>
                    ) : (
                      <span style={{ background:`${dl<=7?C.red:dl<=30?C.yellow:C.accent}18`, color:dl<=7?C.red:dl<=30?C.yellow:C.accent, borderRadius:6, padding:"3px 9px", fontSize:11, fontWeight:700, display:"block", textAlign:"center" }}>
                        {dl===0?"আজ!":dl===1?"আগামীকাল!":`${dl}d বাকি`}<br/><span style={{ fontWeight:400, fontSize:10 }}>{fmtDate(s.deadline)}</span>
                      </span>
                    )}
                    <div style={{ display:"flex", gap:6, marginTop:8, flexWrap:"wrap", justifyContent:"flex-end" }}>
                      {s.link && <a href={s.link} target="_blank" rel="noreferrer" style={{ ...btn(C.accent2,true,true), textDecoration:"none" }}>🌐 Apply</a>}
                      {canManage && !s.sample && <><button onClick={()=>startEdit(s)} style={btn(C.yellow,false,true)}>✏️</button><button onClick={()=>doArchive(s.id)} style={btn(C.muted,false,true)}>📦</button></>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো scholarship পাওয়া যায়নি।</div>}
        </div>
      )}
    </div>
  );
}
