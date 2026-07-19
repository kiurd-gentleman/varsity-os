// VarsityOS · Course Finder Module
// Browse + AI Search + Excel + JSON Import (Bulk/Single, Upsert by slug)
// + Export/Import lifecycle + Manage + Apply Now (Student→Client সহ referral track)
// ═══════════════════════════════════════════════════════════════
import { useState, useEffect, useRef, useMemo } from "react";
import * as XLSX from "xlsx";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity, getWhere } from "../lib/firestore-helpers";
import { COLLECTIONS, COUNTRIES, DEFAULT_APP_DOCS, DEFAULT_VISA_DOCS, uid, nowISO, fmtDate } from "../lib/datamodel";
import { addCourseToRanking } from "../lib/courseRankingEngine";

const QUICK_FILTERS = ["Scholarship Available","Russell Group (UK)","Co-op & Internships","High Job Demand","Low Tuition Deposit","No Interview Required","STEM Programs","Affordable"];
const LEVELS = ["UG","PG","PhD","Diploma","Certificate"];

const BLANK_COURSE = {
  slug:"", university:"", country:"UK", city:"", campus:"", courseUrl:"",
  course:"", level:"UG", studyArea:"", duration:"",
  intakes:[{ month:"Sep", status:"open" }],
  appFee:"", tuitionFee:"", scholarshipAmount:"", scholarshipDeadline:"",
  commission:"", rankings:{ qs:"", usNews:"" },
  englishTests:{ ielts:"", pte:"", toefl:"", det:"" },
  entryRequirements:"", remarks:"", quickFilters:[],
  available:true, featured:false,
};

const slugify = (s) => (s||"").toString().toLowerCase().trim()
  .replace(/[^a-z0-9\s-]/g,"").replace(/\s+/g,"-").replace(/-+/g,"-").replace(/(^-|-$)/g,"");
const makeCourseSlug = (raw, university, course) => {
  const given = (raw||"").trim();
  return given ? slugify(given) : slugify(`${university}-${course}`);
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

const EXCEL_MAP = {
  university:["university","university name"], course:["course","course name","program"],
  country:["country","destination"], city:["city"], level:["level","program level"],
  duration:["duration"], appFee:["application fee","app fee"], tuitionFee:["tuition fee","tuition"],
  scholarshipAmount:["scholarship"], courseUrl:["course url","url","link"],
  ielts:["ielts"], pte:["pte"], toefl:["toefl"], commission:["commission"],
  entryRequirements:["entry requirements","requirements"], remarks:["remarks","notes"], slug:["slug"],
};
const findVal = (row, keys) => { const k = Object.keys(row).find(k=>keys.includes(k.toLowerCase().trim())); return k?String(row[k]).trim():""; };

const normalizeCourse = (s) => ({
  slug: (s.slug||"").trim(),
  university: s.university || "", country: s.country || "Other", city: s.city || "",
  campus: s.campus || "", courseUrl: s.courseUrl || s.course_url || "",
  course: s.course || "", level: s.level || "UG", studyArea: s.studyArea || s.study_area || "",
  duration: s.duration || "",
  intakes: Array.isArray(s.intakes) && s.intakes.length ? s.intakes : [{ month:"Sep", status:"open" }],
  appFee: s.appFee || s.app_fee || "", tuitionFee: s.tuitionFee || s.tuition_fee || "",
  scholarshipAmount: s.scholarshipAmount || s.scholarship || "", scholarshipDeadline: s.scholarshipDeadline || "",
  commission: s.commission || "",
  rankings: s.rankings || { qs: s.qs || "", usNews: s.usNews || "" },
  englishTests: s.englishTests || { ielts: s.ielts || "", pte: s.pte || "", toefl: s.toefl || "", det: s.det || "" },
  entryRequirements: s.entryRequirements || "", remarks: s.remarks || "",
  quickFilters: Array.isArray(s.quickFilters) ? s.quickFilters : [],
  available: s.available !== false, featured: !!s.featured,
});

export default function CourseFinder({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager, isStudent, isTeamMember, settings } = useAuth();
  const canManage = isAdmin || isBranchManager;
  const showMeta = isAdmin || isBranchManager || isTeamMember;

  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [team, setTeam] = useState([]);
  const [clients, setClients] = useState([]);
  const [rankingFor, setRankingFor] = useState(null);
  const [tab, setTab] = useState("browse");
  const [toast, setToast] = useState(null);
  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3500); };

  const [search, setSearch] = useState("");
  const [fCountry, setFCountry] = useState("সব");
  const [fLevel, setFLevel] = useState("সব");
  const [fQuick, setFQuick] = useState([]);
  const [applyFor, setApplyFor] = useState(null);

  const [aiQuery, setAiQuery] = useState(""); const [aiLoading, setAiLoading] = useState(false);
  const [aiResults, setAiResults] = useState([]); const [aiErr, setAiErr] = useState("");

  const fileRef = useRef(); const [excelPreview, setExcelPreview] = useState([]); const [excelErr, setExcelErr] = useState("");

  const [jsonMode, setJsonMode] = useState("bulk");
  const [jsonText, setJsonText] = useState(""); const [jsonErr, setJsonErr] = useState(""); const [jsonPreview, setJsonPreview] = useState([]);

  const [editCourse, setEditCourse] = useState(null); const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState({});

  const reload = async () => {
    const [cs, br, pf, cl] = await Promise.all([ getAll(COLLECTIONS.courses), getAll(COLLECTIONS.branches), getAll(COLLECTIONS.profiles), getAll(COLLECTIONS.clients) ]);
    setCourses(cs.filter(c=>!c.archived));
    setBranches(br.filter(b=>!b.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setClients(cl.filter(c=>!c.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const myClient = isStudent ? clients.find(cl => cl.email === profile?.email) : null;

  const addToRanking = async (course, targetClient) => {
    try {
      await addCourseToRanking(targetClient.id, targetClient.name, { id: course.id, name: course.course, university: course.university, country: course.country }, profile?.name);
      showToast(`✅ ${course.course} — Ranking এ যোগ হয়েছে`);
    } catch (e) { showToast("⚠️ " + e.message, "err"); }
    setRankingFor(null);
  };

  const filtered = useMemo(()=>{
    let list = courses;
    if (!canManage) list = list.filter(c=>c.available);
    if (fCountry!=="সব") list = list.filter(c=>c.country===fCountry);
    if (fLevel!=="সব") list = list.filter(c=>c.level===fLevel);
    if (fQuick.length) list = list.filter(c=>fQuick.every(q=>c.quickFilters?.includes(q)));
    if (search.trim()) { const s=search.toLowerCase(); list=list.filter(c=>c.university.toLowerCase().includes(s)||c.course.toLowerCase().includes(s)); }
    return list;
  }, [courses, canManage, fCountry, fLevel, fQuick, search]);

  const upsertCourses = async (rawList, sourceTag) => {
    const slugMap = {};
    courses.forEach(c => { if (c.slug) slugMap[c.slug] = c.id; });
    let updated = 0, inserted = 0;
    for (const raw of rawList) {
      const cleaned = normalizeCourse(raw);
      const slug = makeCourseSlug(raw.slug, cleaned.university, cleaned.course);
      cleaned.slug = slug;
      const existingId = slugMap[slug];
      if (existingId) {
        await update(COLLECTIONS.courses, existingId, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name, [sourceTag]:true });
        updated++;
      } else {
        const saved = await add(COLLECTIONS.courses, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name, [sourceTag]:true });
        slugMap[slug] = saved.id;
        inserted++;
      }
    }
    return { updated, inserted };
  };

  const [form, setForm] = useState(BLANK_COURSE);
  const saveManual = async (data) => {
    const cleaned = normalizeCourse(data);
    if (!cleaned.university || !cleaned.course) { showToast("University ও Course নাম দিন","err"); return; }
    const slug = makeCourseSlug(data.slug, cleaned.university, cleaned.course);
    cleaned.slug = slug;
    const clash = courses.find(c => c.slug===slug && c.id!==editCourse?.id);
    if (editCourse?.id) {
      await update(COLLECTIONS.courses, editCourse.id, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name });
      showToast("✅ আপডেট হয়েছে");
    } else if (clash) {
      await update(COLLECTIONS.courses, clash.id, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name });
      showToast("✅ একই slug পাওয়া গেছে — সেই course আপডেট হয়েছে (duplicate হয়নি)");
    } else {
      await add(COLLECTIONS.courses, { ...cleaned, lastUpdated:nowISO(), updatedBy:profile?.name });
      await logActivity(profile?.id, profile?.name, "course যোগ", cleaned.course);
      showToast("✅ Course যোগ হয়েছে");
    }
    setShowAdd(false); setEditCourse(null); setForm(BLANK_COURSE); await reload();
  };
  const toggleAvailable = async (c) => { await update(COLLECTIONS.courses, c.id, { available: !c.available }); await reload(); };
  const doArchive = async (id) => { await archive(COLLECTIONS.courses, id); showToast("Archive হয়েছে"); await reload(); };

  const aiSearch = async () => {
    if (!aiQuery.trim()) return;
    setAiLoading(true); setAiErr(""); setAiResults([]);
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:2000,
          messages:[{ role:"user", content:`Find 3 real university courses for Bangladeshi students matching: "${aiQuery}". Return ONLY JSON array (no markdown): [{"university":"","country":"","course":"","level":"UG","duration":"","appFee":"","tuitionFee":"","scholarshipAmount":"","commission":"","courseUrl":"","englishTests":{"ielts":"6.5","pte":"","toefl":""},"entryRequirements":"","remarks":"","quickFilters":[]}]` }] })
      });
      const d = await resp.json(); const text = d.content?.[0]?.text || "";
      const arr = JSON.parse(text.replace(/```json|```/g,"").trim());
      setAiResults(arr.map(a=>({ ...normalizeCourse(a), _id:Math.random().toString(36).slice(2) })));
    } catch(e) { setAiErr("AI খুঁজতে ব্যর্থ। আবার চেষ্টা করুন।"); }
    setAiLoading(false);
  };
  const addFromAi = async (c) => {
    const { _id, ...clean } = c;
    const { inserted, updated } = await upsertCourses([clean], "addedByAi");
    await logActivity(profile?.id, profile?.name, "AI course যোগ", c.course);
    setAiResults(prev=>prev.filter(x=>x._id!==c._id));
    showToast(inserted?`✅ ${c.course} যোগ হয়েছে`:`✅ ${c.course} আপডেট হয়েছে`); await reload();
  };

  const handleExcel = (file) => {
    setExcelErr(""); setExcelPreview([]);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result,{type:"binary"});
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:""});
        const mapped = rows.map(r=>normalizeCourse({
          slug: findVal(r,EXCEL_MAP.slug),
          university: findVal(r,EXCEL_MAP.university), course: findVal(r,EXCEL_MAP.course),
          country: findVal(r,EXCEL_MAP.country)||"Other", city: findVal(r,EXCEL_MAP.city),
          level: findVal(r,EXCEL_MAP.level)||"UG", duration: findVal(r,EXCEL_MAP.duration),
          appFee: findVal(r,EXCEL_MAP.appFee), tuitionFee: findVal(r,EXCEL_MAP.tuitionFee),
          scholarshipAmount: findVal(r,EXCEL_MAP.scholarshipAmount), courseUrl: findVal(r,EXCEL_MAP.courseUrl),
          commission: findVal(r,EXCEL_MAP.commission), entryRequirements: findVal(r,EXCEL_MAP.entryRequirements),
          remarks: findVal(r,EXCEL_MAP.remarks),
          englishTests:{ ielts:findVal(r,EXCEL_MAP.ielts), pte:findVal(r,EXCEL_MAP.pte), toefl:findVal(r,EXCEL_MAP.toefl) },
        })).filter(c=>c.university && c.course);
        if (!mapped.length) { setExcelErr("কোনো valid course পাওয়া যায়নি।"); return; }
        setExcelPreview(mapped);
      } catch(e) { setExcelErr("File পড়া যায়নি: "+e.message); }
    };
    reader.readAsBinaryString(file);
  };
  const importExcel = async () => {
    const { inserted, updated } = await upsertCourses(excelPreview, "addedByExcel");
    await logActivity(profile?.id, profile?.name, "Excel course import", `${inserted} নতুন, ${updated} আপডেট`);
    showToast(`✅ ${inserted}টি নতুন, ${updated}টি আপডেট হয়েছে`);
    setExcelPreview([]); setTab("browse"); await reload();
  };

  const SAMPLE_BULK = `[
  {
    "slug": "manchester-msc-data-science",
    "university": "University of Manchester",
    "country": "UK",
    "course": "MSc Data Science",
    "level": "PG",
    "duration": "12 Months",
    "appFee": "GBP 0",
    "tuitionFee": "GBP 28,000",
    "scholarshipAmount": "GBP 5,000",
    "commission": "GBP 2,000",
    "courseUrl": "https://example.com",
    "englishTests": {"ielts":"6.5","pte":"62","toefl":"90"},
    "entryRequirements": "Bachelor in CS, 60%",
    "quickFilters": ["Scholarship Available"]
  }
]`;
  const SAMPLE_SINGLE = `{
  "slug": "manchester-msc-data-science",
  "university": "University of Manchester",
  "country": "UK",
  "course": "MSc Data Science",
  "level": "PG",
  "duration": "12 Months",
  "appFee": "GBP 0",
  "tuitionFee": "GBP 28,000",
  "scholarshipAmount": "GBP 5,000",
  "commission": "GBP 2,000",
  "courseUrl": "https://example.com",
  "englishTests": {"ielts":"6.5","pte":"62","toefl":"90"},
  "entryRequirements": "Bachelor in CS, 60%",
  "quickFilters": ["Scholarship Available"]
}`;
  const parseJson = () => {
    setJsonErr(""); setJsonPreview([]);
    if (!jsonText.trim()) { setJsonErr("JSON লিখুন/paste করুন"); return; }
    try {
      const parsed = JSON.parse(jsonText);
      let list;
      if (jsonMode==="bulk") { if (!Array.isArray(parsed)) { setJsonErr("Bulk mode এ JSON array [ ] দিন।"); return; } list = parsed; }
      else { if (Array.isArray(parsed)) { setJsonErr("Single mode এ JSON object { } দিন, array না।"); return; } list = [parsed]; }
      const cleaned = list.filter(s=>s.university && s.course);
      if (!cleaned.length) { setJsonErr("কোনো valid course পাওয়া যায়নি (university ও course আবশ্যক)।"); return; }
      setJsonPreview(cleaned);
    } catch(e) { setJsonErr("❌ JSON ঠিক নয়: "+e.message); }
  };
  const importJson = async () => {
    const { inserted, updated } = await upsertCourses(jsonPreview, "addedByJson");
    await logActivity(profile?.id, profile?.name, "JSON course import", `${inserted} নতুন, ${updated} আপডেট (${jsonMode})`);
    showToast(`✅ ${inserted}টি নতুন, ${updated}টি আপডেট হয়েছে`);
    setJsonText(""); setJsonPreview([]); setTab("browse"); await reload();
  };

  const toggleSelect = (id) => setSelected(p=>({ ...p, [id]: !p[id] }));
  const selectedIds = Object.keys(selected).filter(id=>selected[id]);
  const exportSelected = () => {
    const toExport = courses.filter(c=>selectedIds.includes(c.id)).map(c=>({
      slug:c.slug, university:c.university, country:c.country, city:c.city, campus:c.campus,
      courseUrl:c.courseUrl, course:c.course, level:c.level, studyArea:c.studyArea, duration:c.duration,
      intakes:c.intakes, appFee:c.appFee, tuitionFee:c.tuitionFee, scholarshipAmount:c.scholarshipAmount,
      scholarshipDeadline:c.scholarshipDeadline, commission:c.commission, rankings:c.rankings,
      englishTests:c.englishTests, entryRequirements:c.entryRequirements, remarks:c.remarks,
      quickFilters:c.quickFilters, available:c.available, featured:c.featured,
    }));
    downloadJSON(toExport, `courses-export-${new Date().toISOString().slice(0,10)}.json`);
    showToast(`📥 ${toExport.length}টি course export হয়েছে — এখন edit করে আবার JSON Import এ upload করুন`);
  };

  const TB = (a,col=C.accent2) => ({ padding:"9px 13px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:a?C.card:"transparent", color:a?col:C.muted, borderBottom:a?`2px solid ${col}`:"2px solid transparent", whiteSpace:"nowrap" });

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🔗 Course Finder load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13, maxWidth:300 }}>{toast.msg}</div>}
      {applyFor && <ApplyNowModal C={C} inp={inp} btn={btn} card={card} course={applyFor} team={team} branches={branches} profile={profile} isStudent={isStudent} onClose={()=>setApplyFor(null)} showToast={showToast}/>}
      {rankingFor && <RankingClientPicker C={C} inp={inp} btn={btn} card={card} course={rankingFor} clients={clients} onPick={(cl)=>addToRanking(rankingFor, cl)} onClose={()=>setRankingFor(null)}/>}

      <div style={{ borderBottom:`1px solid ${C.border}`, display:"flex", gap:2, marginBottom:16, overflowX:"auto" }}>
        <button style={TB(tab==="browse")} onClick={()=>setTab("browse")}>🎓 Browse ({filtered.length})</button>
        <button style={TB(tab==="ai",C.purple)} onClick={()=>setTab("ai")}>🤖 AI Search</button>
        {canManage && <button style={TB(tab==="excel",C.green)} onClick={()=>setTab("excel")}>📤 Excel</button>}
        {canManage && <button style={TB(tab==="json",C.orange)} onClick={()=>{ setTab("json"); setJsonPreview([]); setJsonErr(""); }}>📋 JSON Import</button>}
        {canManage && <button style={TB(tab==="manage",C.yellow)} onClick={()=>setTab("manage")}>⚙️ Manage ({courses.length})</button>}
      </div>

      {tab==="browse" && (
        <div>
          <div style={{ ...card({ padding:12, marginBottom:12, display:"flex", gap:8, flexWrap:"wrap" }) }}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍 University/Course..." style={inp({ flex:1, minWidth:140 })}/>
            <select value={fCountry} onChange={e=>setFCountry(e.target.value)} style={inp({ width:120 })}><option>সব</option>{(settings?.countries||COUNTRIES).map(c=><option key={c}>{c}</option>)}</select>
            <select value={fLevel} onChange={e=>setFLevel(e.target.value)} style={inp({ width:100 })}><option>সব</option>{(settings?.courseLevels||LEVELS).map(l=><option key={l}>{l}</option>)}</select>
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
            {(settings?.courseQuickFilters||QUICK_FILTERS).map(qf=>(
              <button key={qf} onClick={()=>setFQuick(p=>p.includes(qf)?p.filter(x=>x!==qf):[...p,qf])}
                style={{ padding:"4px 10px", borderRadius:20, border:`1px solid ${fQuick.includes(qf)?C.accent2:C.border}`, background:fQuick.includes(qf)?C.accent2:"transparent", color:fQuick.includes(qf)?"#fff":C.muted, fontSize:10, cursor:"pointer", fontFamily:"inherit" }}>{qf}</button>
            ))}
          </div>
          {filtered.length===0 && <div style={{ ...card({ padding:40, textAlign:"center", color:C.muted }) }}>কোনো course পাওয়া যায়নি। AI Search অথবা Excel/JSON দিয়ে যোগ করুন।</div>}
          {filtered.map(c=>(
            <CourseCard key={c.id} c={c} C={C} card={card} btn={btn} canManage={canManage} showMeta={showMeta}
              onToggle={()=>toggleAvailable(c)} onEdit={()=>{ setEditCourse(c); setForm(c); setTab("manage"); setShowAdd(true); }}
              onApply={()=>setApplyFor(c)} showApply={isStudent||isTeamMember||isAdmin||isBranchManager}
              onAddToRanking={ isStudent ? (myClient ? ()=>addToRanking(c, myClient) : null) : ((isTeamMember||isAdmin||isBranchManager) ? ()=>setRankingFor(c) : null) }/>
          ))}
        </div>
      )}

      {tab==="ai" && (
        <div>
          <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}44` }) }}>
            <div style={{ fontWeight:700, color:C.purple, marginBottom:8 }}>🤖 AI Instant Course Search</div>
            <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>University/course/country লিখুন — AI তথ্য এনে দেবে।</div>
            <div style={{ display:"flex", gap:8 }}>
              <input value={aiQuery} onChange={e=>setAiQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&aiSearch()} placeholder="যেমন: Manchester MSc Data Science, UK MBA..." style={inp({ flex:1 })}/>
              <button onClick={aiSearch} disabled={aiLoading} style={{ ...btn(C.purple,true), opacity:aiLoading?0.6:1 }}>{aiLoading?"⏳":"🔍 খুঁজুন"}</button>
            </div>
            {aiErr && <div style={{ color:C.red, fontSize:12, marginTop:8 }}>⚠️ {aiErr}</div>}
          </div>
          {aiResults.map(c=>(
            <div key={c._id} style={{ marginBottom:10 }}>
              <CourseCard c={c} C={C} card={card} btn={btn} canManage={false} showMeta={false} onApply={()=>{}} showApply={false}/>
              {canManage && <button onClick={()=>addFromAi(c)} style={{ ...btn(C.accent,true), width:"100%", marginTop:-6 }}>✅ এই Course যোগ করুন</button>}
            </div>
          ))}
        </div>
      )}

      {tab==="excel" && canManage && (
        <div style={{ ...card({ padding:16, border:`1px solid ${C.green}44` }) }}>
          <div style={{ fontWeight:700, color:C.green, marginBottom:8 }}>📤 Excel থেকে Course Import</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:12 }}>Columns: University, Course, Country, City, Level, Duration, App Fee, Tuition Fee, Scholarship, IELTS, PTE, TOEFL, Commission, Course URL, Entry Requirements, Remarks, Slug (ঐচ্ছিক)</div>
          <div onClick={()=>fileRef.current?.click()} style={{ border:`2px dashed ${C.green}66`, borderRadius:10, padding:24, textAlign:"center", cursor:"pointer", marginBottom:12 }}>
            <div style={{ fontSize:28 }}>📁</div><div style={{ marginTop:6, fontSize:13 }}>.xlsx/.csv ক্লিক করে upload করুন</div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display:"none" }} onChange={e=>e.target.files[0]&&handleExcel(e.target.files[0])}/>
          </div>
          {excelErr && <div style={{ color:C.red, fontSize:12, marginBottom:8 }}>⚠️ {excelErr}</div>}
          {excelPreview.length>0 && (
            <div>
              <div style={{ fontSize:12, color:C.green, fontWeight:700, marginBottom:8 }}>✅ {excelPreview.length}টি course detected (upsert হবে — পুরনো slug থাকলে update, নাহলে নতুন)</div>
              <div style={{ maxHeight:180, overflowY:"auto", border:`1px solid ${C.border}`, borderRadius:8, marginBottom:10 }}>
                {excelPreview.slice(0,6).map((c,i)=><div key={i} style={{ padding:"6px 10px", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>{c.university} · {c.course} · {c.country}</div>)}
              </div>
              <button onClick={importExcel} style={btn(C.accent,true)}>✅ {excelPreview.length}টি Import করুন</button>
            </div>
          )}
        </div>
      )}

      {tab==="json" && canManage && (
        <div style={{ ...card({ padding:16, border:`1px solid ${C.orange}44` }) }}>
          <div style={{ fontWeight:700, color:C.orange, marginBottom:8 }}>📋 JSON দিয়ে Course Import (Upsert)</div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:10 }}>
            দুইটা option — Bulk (একাধিক) বা Single (একটা)। <b>slug</b> দিলে — আগে থেকে থাকলে update হবে, নাহলে নতুন যোগ হবে।
          </div>
          <div style={{ display:"flex", gap:6, marginBottom:12 }}>
            <button onClick={()=>{ setJsonMode("bulk"); setJsonText(""); setJsonPreview([]); setJsonErr(""); }} style={btn(C.orange, jsonMode==="bulk", true)}>📦 Bulk (array)</button>
            <button onClick={()=>{ setJsonMode("single"); setJsonText(""); setJsonPreview([]); setJsonErr(""); }} style={btn(C.accent2, jsonMode==="single", true)}>📄 Single (object)</button>
          </div>
          <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>{jsonMode==="bulk" ? "JSON Array [ {...}, {...} ] paste করুন:" : "JSON Object { ... } paste করুন:"}</div>
          <textarea value={jsonText} onChange={e=>{ setJsonText(e.target.value); setJsonPreview([]); setJsonErr(""); }} rows={11} placeholder={jsonMode==="bulk"?SAMPLE_BULK:SAMPLE_SINGLE} style={{ ...inp({ resize:"vertical", fontFamily:"monospace", fontSize:11 }) }}/>
          {jsonErr && <div style={{ color:C.red, fontSize:12, marginTop:8 }}>{jsonErr}</div>}
          <div style={{ display:"flex", gap:8, marginTop:10 }}>
            <button onClick={parseJson} style={btn(C.orange,true)}>🔍 Parse করে দেখুন</button>
            <button onClick={()=>{ setJsonText(jsonMode==="bulk"?SAMPLE_BULK:SAMPLE_SINGLE); }} style={btn(C.muted)}>নমুনা বসান</button>
          </div>
          {jsonPreview.length>0 && (
            <div style={{ marginTop:14 }}>
              <div style={{ fontSize:12, color:C.green, fontWeight:700, marginBottom:8 }}>✅ {jsonPreview.length}টি course valid — Preview:</div>
              <div style={{ maxHeight:180, overflowY:"auto", border:`1px solid ${C.border}`, borderRadius:8, marginBottom:10 }}>
                {jsonPreview.map((c,i)=><div key={i} style={{ padding:"6px 10px", borderBottom:`1px solid ${C.border}`, fontSize:12 }}>{c.university} · {c.course} · {c.country} {c.slug&&<span style={{ color:C.muted }}>· slug: {c.slug}</span>}</div>)}
              </div>
              <button onClick={importJson} style={btn(C.accent,true)}>✅ {jsonPreview.length}টি Import করুন (Upsert)</button>
            </div>
          )}
        </div>
      )}

      {tab==="manage" && canManage && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12, flexWrap:"wrap", gap:8 }}>
            <div style={{ fontWeight:700, fontSize:14 }}>⚙️ Course Management</div>
            <div style={{ display:"flex", gap:8 }}>
              {selectedIds.length>0 && <button onClick={exportSelected} style={btn(C.accent2,true,true)}>📥 Export ({selectedIds.length})</button>}
              <button onClick={()=>{ setShowAdd(!showAdd); setEditCourse(null); setForm(BLANK_COURSE); }} style={btn(C.accent, showAdd, true)}>+ Add New</button>
            </div>
          </div>
          {showAdd && <CourseForm C={C} inp={inp} btn={btn} initial={form} onSave={saveManual} onCancel={()=>{ setShowAdd(false); setEditCourse(null); }}/>}
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {courses.map(c=>(
              <div key={c.id} style={{ ...card({ padding:12, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap", opacity:c.available?1:0.55 }) }}>
                <input type="checkbox" checked={!!selected[c.id]} onChange={()=>toggleSelect(c.id)} style={{ width:16, height:16 }}/>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{c.course}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{c.university} · {c.country} · {c.level}</div>
                  <div style={{ fontSize:10, color:C.muted, marginTop:2 }}>slug: {c.slug||"—"} · আপডেট: {timeAgo(c.lastUpdated)} {c.updatedBy?`· ${c.updatedBy}`:""}</div>
                </div>
                <button onClick={()=>{ setEditCourse(c); setForm(c); setShowAdd(true); }} style={btn(C.yellow,false,true)}>✏️</button>
                <button onClick={()=>toggleAvailable(c)} style={btn(c.available?C.red:C.green,false,true)}>{c.available?"⛔ Off":"✅ On"}</button>
                <button onClick={()=>doArchive(c.id)} style={btn(C.muted,false,true)}>📦</button>
              </div>
            ))}
            {courses.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো course নেই।</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function CourseCard({ c, C, card, btn, canManage, showMeta, onToggle, onEdit, onApply, showApply, onAddToRanking }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ ...card({ padding:14, marginBottom:10, border:`1px solid ${c.featured?C.accent:C.border}`, opacity:c.available===false?0.5:1 }) }}>
      <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
        <div style={{ flex:1, minWidth:160 }}>
          <div style={{ fontSize:11, color:C.muted }}>🏛️ {c.university} · {c.country}{c.city?`, ${c.city}`:""}</div>
          <div style={{ fontWeight:800, fontSize:14, marginTop:2 }}>{c.course} {c.courseUrl && <a href={c.courseUrl} target="_blank" rel="noreferrer" style={{ fontSize:11, color:C.accent2 }}>🔗</a>}</div>
          <div style={{ display:"flex", gap:4, flexWrap:"wrap", marginTop:6 }}>
            {c.quickFilters?.map(q=><span key={q} style={{ background:`${C.accent2}18`, color:C.accent2, fontSize:9, borderRadius:4, padding:"1px 6px" }}>{q}</span>)}
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6, minWidth:160 }}>
          <div style={{ background:C.card2, borderRadius:6, padding:"5px 8px" }}><div style={{ fontSize:9, color:C.muted }}>Level</div><div style={{ fontSize:11, fontWeight:700 }}>{c.level}</div></div>
          <div style={{ background:C.card2, borderRadius:6, padding:"5px 8px" }}><div style={{ fontSize:9, color:C.muted }}>Duration</div><div style={{ fontSize:11, fontWeight:700 }}>{c.duration||"—"}</div></div>
          <div style={{ background:C.card2, borderRadius:6, padding:"5px 8px" }}><div style={{ fontSize:9, color:C.muted }}>Tuition</div><div style={{ fontSize:11, fontWeight:700 }}>{c.tuitionFee||"—"}</div></div>
          <div style={{ background:C.card2, borderRadius:6, padding:"5px 8px" }}><div style={{ fontSize:9, color:C.muted }}>Commission</div><div style={{ fontSize:11, fontWeight:700, color:C.accent }}>{c.commission||"—"}</div></div>
        </div>
      </div>
      <button onClick={()=>setOpen(!open)} style={{ ...btn(C.muted,false,true), width:"100%", marginTop:8 }}>{open?"▲ কম দেখুন":"▼ বিস্তারিত"}</button>
      {open && (
        <div style={{ marginTop:10, background:C.card2, borderRadius:8, padding:12, fontSize:11 }}>
          <div style={{ marginBottom:4 }}><b>English:</b> IELTS {c.englishTests?.ielts||"—"} · PTE {c.englishTests?.pte||"—"} · TOEFL {c.englishTests?.toefl||"—"}</div>
          {c.rankings?.qs && <div style={{ marginBottom:4 }}><b>QS Rank:</b> #{c.rankings.qs}</div>}
          {c.scholarshipAmount && <div style={{ marginBottom:4 }}><b>Scholarship:</b> {c.scholarshipAmount}</div>}
          {c.entryRequirements && <div style={{ marginBottom:4 }}><b>Entry:</b> {c.entryRequirements}</div>}
          {c.remarks && <div style={{ marginBottom: showMeta?4:0 }}><b>Remarks:</b> {c.remarks}</div>}
          {showMeta && <div style={{ color:C.muted, borderTop:`1px solid ${C.border}`, marginTop:6, paddingTop:6 }}>🕐 আপডেট: {timeAgo(c.lastUpdated)} {c.updatedBy?`· ${c.updatedBy}`:""} {c.slug && <span>· slug: {c.slug}</span>}</div>}
        </div>
      )}
      <div style={{ display:"flex", gap:6, marginTop:10, flexWrap:"wrap" }}>
        {showApply && <button onClick={onApply} style={btn(C.green,true,true)}>✅ Apply Now</button>}
        {onAddToRanking && <button onClick={onAddToRanking} style={btn("#0080FF",false,true)}>🎯 Ranking এ যোগ করুন</button>}
        {canManage && <>
          <button onClick={onEdit} style={btn(C.yellow,false,true)}>✏️ Edit</button>
          <button onClick={onToggle} style={btn(c.available?C.red:C.green,false,true)}>{c.available?"⛔ Off":"✅ On"}</button>
        </>}
      </div>
    </div>
  );
}

function CourseForm({ C, inp, btn, initial, onSave, onCancel }) {
  const { settings } = useAuth();
  const [f, setF] = useState(initial);
  const set = (k,v)=>setF(p=>({...p,[k]:v}));
  const setEt = (k,v)=>setF(p=>({...p,englishTests:{...p.englishTests,[k]:v}}));
  const toggleQF = (q)=>setF(p=>({...p, quickFilters:(p.quickFilters||[]).includes(q)?p.quickFilters.filter(x=>x!==q):[...(p.quickFilters||[]),q]}));

  return (
    <div style={{ background:C.card, border:`1px solid ${C.accent}`, borderRadius:12, padding:16, marginBottom:14 }}>
      <div style={{ fontWeight:700, marginBottom:12 }}>{initial?.university?"✏️ Edit":"+ নতুন"} Course</div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:10, marginBottom:10 }}>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>University *</div><input value={f.university} onChange={e=>set("university",e.target.value)} style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Country</div><select value={f.country} onChange={e=>set("country",e.target.value)} style={inp()}>{(settings?.countries||COUNTRIES).map(c=><option key={c}>{c}</option>)}</select></div>
        <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Course নাম *</div><input value={f.course} onChange={e=>set("course",e.target.value)} style={inp()}/></div>
        <div style={{ gridColumn:"1/-1" }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Slug (ঐচ্ছিক — খালি রাখলে auto তৈরি হবে)</div>
          <input value={f.slug||""} onChange={e=>set("slug",e.target.value)} placeholder="manchester-msc-data-science" style={inp()}/>
        </div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Level</div><select value={f.level} onChange={e=>set("level",e.target.value)} style={inp()}>{(settings?.courseLevels||LEVELS).map(l=><option key={l}>{l}</option>)}</select></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Duration</div><input value={f.duration} onChange={e=>set("duration",e.target.value)} placeholder="12 Months" style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>App Fee</div><input value={f.appFee} onChange={e=>set("appFee",e.target.value)} style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Tuition Fee</div><input value={f.tuitionFee} onChange={e=>set("tuitionFee",e.target.value)} style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Scholarship</div><input value={f.scholarshipAmount} onChange={e=>set("scholarshipAmount",e.target.value)} style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Commission</div><input value={f.commission} onChange={e=>set("commission",e.target.value)} style={inp()}/></div>
        <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Course URL</div><input value={f.courseUrl} onChange={e=>set("courseUrl",e.target.value)} style={inp()}/></div>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8, marginBottom:10 }}>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>IELTS</div><input value={f.englishTests?.ielts||""} onChange={e=>setEt("ielts",e.target.value)} style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>PTE</div><input value={f.englishTests?.pte||""} onChange={e=>setEt("pte",e.target.value)} style={inp()}/></div>
        <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>TOEFL</div><input value={f.englishTests?.toefl||""} onChange={e=>setEt("toefl",e.target.value)} style={inp()}/></div>
      </div>
      <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Entry Requirements</div><textarea value={f.entryRequirements} onChange={e=>set("entryRequirements",e.target.value)} rows={2} style={inp({ resize:"vertical" })}/></div>
      <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Remarks</div><textarea value={f.remarks} onChange={e=>set("remarks",e.target.value)} rows={2} style={inp({ resize:"vertical" })}/></div>
      <div style={{ marginBottom:12 }}>
        <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Quick Filters</div>
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>{(settings?.courseQuickFilters||QUICK_FILTERS).map(q=><button key={q} onClick={()=>toggleQF(q)} style={{ padding:"3px 9px", borderRadius:6, border:"none", cursor:"pointer", fontFamily:"inherit", fontSize:10, fontWeight:600, background:(f.quickFilters||[]).includes(q)?C.accent2:`${C.accent2}18`, color:(f.quickFilters||[]).includes(q)?"#fff":C.accent2 }}>{q}</button>)}</div>
      </div>
      <label style={{ display:"flex", gap:6, alignItems:"center", cursor:"pointer", fontSize:13, marginBottom:12 }}><input type="checkbox" checked={f.featured} onChange={e=>set("featured",e.target.checked)}/> ⭐ Featured</label>
      <div style={{ display:"flex", gap:8 }}><button onClick={()=>onSave(f)} style={btn(C.accent,true)}>✅ Save</button><button onClick={onCancel} style={btn(C.muted)}>বাতিল</button></div>
    </div>
  );
}

// ── দুই coordinate এর মধ্যে দূরত্ব (km) — nearest branch বের করতে ──
const distanceKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = (lat2-lat1) * Math.PI/180;
  const dLng = (lng2-lng1) * Math.PI/180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
};

function ApplyNowModal({ C, inp, btn, card, course, team, branches, profile, isStudent, onClose, showToast }) {
  const [name, setName] = useState(isStudent ? (profile?.name||"") : ""); const [phone, setPhone] = useState(profile?.phone||""); const [email, setEmail] = useState(isStudent ? (profile?.email||"") : "");
  const [counselorId, setCounselorId] = useState(""); const [saving, setSaving] = useState(false);
  const [branchId, setBranchId] = useState("");
  const [branchSource, setBranchSource] = useState(""); // utm | geo-suggested | manual
  const [geoStatus, setGeoStatus] = useState("checking"); // checking | done

  // ── Branch attribution: UTM (সবচেয়ে নির্ভরযোগ্য) → Geo-location (suggestion) → Manual ──
  useEffect(() => {
    if (!isStudent) { setGeoStatus("done"); return; }
    let utmBranch = null;
    try { if (sessionStorage.getItem("vos_branch_source_type")==="utm") utmBranch = sessionStorage.getItem("vos_branch_source_id"); } catch {}
    if (utmBranch && branches.some(b=>b.id===utmBranch)) {
      setBranchId(utmBranch); setBranchSource("utm"); setGeoStatus("done");
      return;
    }
    const branchesWithLoc = branches.filter(b=>b.lat!=null && b.lng!=null);
    if (branchesWithLoc.length && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          let nearest = null, minDist = Infinity;
          branchesWithLoc.forEach(b => { const d = distanceKm(latitude, longitude, b.lat, b.lng); if (d < minDist) { minDist = d; nearest = b; } });
          if (nearest) { setBranchId(nearest.id); setBranchSource("geo-suggested"); }
          setGeoStatus("done");
        },
        () => setGeoStatus("done"),
        { timeout: 6000 }
      );
    } else setGeoStatus("done");
  }, [isStudent, branches]);

  const submit = async () => {
    if (!name.trim() || !phone.trim()) { showToast("নাম ও ফোন দিন","err"); return; }
    if (isStudent && !branchId) { showToast("অনুগ্রহ করে Branch নির্বাচন করুন","err"); return; }
    setSaving(true);
    try {
      if (isStudent) {
        // 🏛️ AGGREGATOR ASSIGNMENT ENGINE — Application তৈরি করে তার উপর aggregator lock (Client এ শুধু cache)
        let assignedAggregatorId = null, assignedAggregatorName = null;
        try {
          const maps = await getWhere(COLLECTIONS.universityAggregators, "university", course.university);
          if (maps[0]) { assignedAggregatorId = maps[0].currentAggregatorId || null; assignedAggregatorName = maps[0].currentAggregatorName || null; }
        } catch {}
        const savedClient = await add(COLLECTIONS.clients, {
          name: name.trim(), phone: phone.trim(), email: email.trim() || profile?.email,
          country: course.country, course: course.course, university: course.university,
          counselorId: counselorId || null, branchId, branchSource: branchSource || "manual",
          appDocs: DEFAULT_APP_DOCS.map(d=>({ ...d, status:"pending" })),
          visaDocs: DEFAULT_VISA_DOCS.map(d=>({ ...d, status:"pending" })),
          applicationStage:0, visaStage:0, chat:[], notes:[], tasks:[],
          referredByPartnerId: profile?.referredByPartnerId || null,
          partnerConfirmed: profile?.referredByPartnerId ? false : null,
          assignedAggregatorId, assignedAggregatorName, aggregatorAssignedAt: assignedAggregatorId?nowISO():null,
          fromCourseFinder:true, createdBy: profile?.name || "Course Finder",
        });
        try {
          const savedApp = await add(COLLECTIONS.applications, {
            clientId: savedClient.id, clientName: name.trim(), university: course.university, country: course.country,
            applicationStage: 0, assignedAggregatorId, assignedAggregatorName,
          });
          await update(COLLECTIONS.clients, savedClient.id, { applicationId: savedApp.id });
          if (assignedAggregatorId) {
            await add(COLLECTIONS.universityAggregatorHistory, {
              applicationId: savedApp.id, university: course.university,
              previousAggregatorId: null, previousAggregatorName: null,
              newAggregatorId: assignedAggregatorId, newAggregatorName: assignedAggregatorName, changedBy: "System (Apply Now)",
            });
          }
        } catch {}
        showToast("🎉 Application শুরু হয়েছে — আপনার Dashboard এ দেখুন!");
      } else {
        await add(COLLECTIONS.leads, {
          name: name.trim(), phone: phone.trim(), email: email.trim(),
          country: course.country, course: course.course,
          source:"Course Finder", priority:"High", status:"New",
          counselorId: counselorId || null, branchId: "",
          notes:[{ text:`Applied for ${course.course} at ${course.university}. Tuition: ${course.tuitionFee||"—"}, Scholarship: ${course.scholarshipAmount||"—"}, Commission: ${course.commission||"—"}`, by:"System", at:nowISO() }],
          chat:[], tasks:[], createdBy: profile?.name || "Course Finder",
        });
        showToast("🎉 Application তৈরি হয়েছে — Counselor Dashboard এ দেখা যাবে!");
      }
      await logActivity(profile?.id, profile?.name, "Course Finder Apply Now", `${name} → ${course.course}`);
      onClose();
    } catch(e) { showToast("❌ সমস্যা হয়েছে","err"); }
    setSaving(false);
  };

  return (
    <div style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }} onClick={onClose}>
      <div style={{ ...card({ padding:20, width:"100%", maxWidth:400, border:`1px solid ${C.green}` }) }} onClick={e=>e.stopPropagation()}>
        <div style={{ fontWeight:800, fontSize:16, marginBottom:4 }}>✅ Apply Now</div>
        <div style={{ fontSize:12, color:C.muted, marginBottom:14 }}>{course.course} — {course.university}</div>
        <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>নাম *</div><input value={name} onChange={e=>setName(e.target.value)} style={inp()}/></div>
        <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ফোন *</div><input value={phone} onChange={e=>setPhone(e.target.value)} style={inp()}/></div>
        <div style={{ marginBottom:10 }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ইমেইল</div><input value={email} onChange={e=>setEmail(e.target.value)} style={inp()}/></div>
        {isStudent && (
          <div style={{ marginBottom:10 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>🏢 Branch * {geoStatus==="checking" && <span style={{ color:C.accent2 }}>(নিকটতম branch খোঁজা হচ্ছে...)</span>}</div>
            <select value={branchId} onChange={e=>{ setBranchId(e.target.value); setBranchSource("manual"); }} style={inp()}>
              <option value="">— নির্বাচন করুন —</option>
              {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            {branchSource==="utm" && <div style={{ fontSize:10, color:C.green, marginTop:3 }}>🎯 Campaign link অনুযায়ী স্বয়ংক্রিয় নির্বাচিত</div>}
            {branchSource==="geo-suggested" && <div style={{ fontSize:10, color:C.accent2, marginTop:3 }}>📍 আপনার অবস্থান অনুযায়ী নিকটতম — ভুল হলে বদলে নিন</div>}
          </div>
        )}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Counselor (ঐচ্ছিক)</div>
          <select value={counselorId} onChange={e=>setCounselorId(e.target.value)} style={inp()}>
            <option value="">— Unassigned —</option>
            {team.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={submit} disabled={saving} style={{ ...btn(C.green,true), opacity:saving?0.6:1 }}>{saving?"⏳...":"✅ Apply করুন"}</button>
          <button onClick={onClose} style={btn(C.muted)}>বাতিল</button>
        </div>
      </div>
    </div>
  );
}

function RankingClientPicker({ C, inp, btn, card, course, clients, onPick, onClose }) {
  const [query, setQuery] = useState("");
  const results = query.trim().length>0 ? clients.filter(c=>c.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0,8) : [];
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:9999, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
      <div onClick={e=>e.stopPropagation()} style={{ ...card({ padding:20, width:"100%", maxWidth:380 }), border:"1px solid #0080FF" }}>
        <div style={{ fontWeight:800, fontSize:15, marginBottom:4 }}>🎯 Ranking এ যোগ করুন</div>
        <div style={{ fontSize:12, color:C.muted, marginBottom:12 }}>{course.course} — {course.university}</div>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Client নাম লিখে খুঁজুন..." style={inp()}/>
        <div style={{ maxHeight:220, overflowY:"auto", marginTop:8 }}>
          {results.map(cl=>(
            <div key={cl.id} onClick={()=>onPick(cl)} style={{ padding:"9px 10px", cursor:"pointer", borderBottom:`1px solid ${C.border}`, fontSize:13 }}>{cl.name} <span style={{ color:C.muted, fontSize:11 }}>· {cl.phone}</span></div>
          ))}
          {query.trim().length>0 && results.length===0 && <div style={{ fontSize:12, color:C.muted, padding:8 }}>কোনো Client পাওয়া যায়নি।</div>}
        </div>
        <button onClick={onClose} style={{ ...btn(C.muted), marginTop:12, width:"100%" }}>বাতিল</button>
      </div>
    </div>
  );
}
