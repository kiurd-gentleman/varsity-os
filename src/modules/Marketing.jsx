// VarsityOS · Marketing Module
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO, fmtDate } from "../lib/datamodel";

const COLORS = ["#0080FF","#9C5CFF","#00C896","#FF9800","#F44336","#E91E63","#1877F2","#25D366","#FF6600"];

const buildURL = (l) => {
  const p = new URLSearchParams();
  if (l.utm_source) p.set("utm_source", l.utm_source);
  if (l.utm_medium) p.set("utm_medium", l.utm_medium);
  if (l.utm_campaign) p.set("utm_campaign", l.utm_campaign);
  if (l.utm_content) p.set("utm_content", l.utm_content);
  if (l.branchId) p.set("branch", l.branchId); // এই campaign কোন branch এর — auto attribution এর জন্য
  return `${l.base_url}?${p}`;
};

export default function Marketing({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin, isBranchManager } = useAuth();

  const [loading, setLoading] = useState(true);
  const [banners, setBanners] = useState([]);
  const [links, setLinks] = useState([]);
  const [mTab, setMTab] = useState("banners");
  const [toast, setToast] = useState(null);
  const [copied, setCopied] = useState(null);

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const [showBF, setShowBF] = useState(false);
  const [showLF, setShowLF] = useState(false);
  const BF_BLANK = { title:"", body:"", cta_label:"", cta_url:"", color:"#0080FF", active:true, starts_at:"", ends_at:"" };
  const LF_BLANK = { label:"", base_url:"https://studentcouncil.com/", utm_source:"facebook", utm_medium:"paid_social", utm_campaign:"", utm_content:"", branchId:"" };
  const [bf, setBF] = useState(BF_BLANK);
  const [lf, setLF] = useState(LF_BLANK);
  const [branches, setBranches] = useState([]);

  const reload = async () => {
    const [bn, ln, br] = await Promise.all([ getAll(COLLECTIONS.banners), getAll(COLLECTIONS.utmLinks), getAll(COLLECTIONS.branches) ]);
    setBanners(bn.filter(b=>!b.archived));
    setLinks(ln.filter(l=>!l.archived));
    setBranches(br.filter(b=>!b.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const saveBanner = async () => {
    if (!bf.title.trim()) { showToast("Title দিন","err"); return; }
    await add(COLLECTIONS.banners, { ...bf, archived:false });
    await logActivity(profile?.id, profile?.name, "banner তৈরি", bf.title);
    setShowBF(false); setBF(BF_BLANK); await reload();
    showToast("✅ Banner যোগ হয়েছে");
  };
  const toggleBanner = async (b) => { await update(COLLECTIONS.banners, b.id, { active:!b.active }); await reload(); };
  const archiveBanner = async (id) => { await archive(COLLECTIONS.banners, id); await reload(); showToast("Archive হয়েছে"); };

  const saveLink = async () => {
    if (!lf.label.trim()||!lf.base_url.trim()) { showToast("Label ও URL দিন","err"); return; }
    await add(COLLECTIONS.utmLinks, { ...lf, click_count:0, archived:false });
    setShowLF(false); setLF(LF_BLANK); await reload();
    showToast("✅ Link তৈরি হয়েছে");
  };
  const addClick = async (l) => { await update(COLLECTIONS.utmLinks, l.id, { click_count:(l.click_count||0)+1 }); await reload(); };
  const archiveLink = async (id) => { await archive(COLLECTIONS.utmLinks, id); await reload(); };
  const copy = (url, id) => { navigator.clipboard?.writeText(url); setCopied(id); setTimeout(()=>setCopied(null),2000); };

  const now = new Date();
  const activeBanners = banners.filter(b => b.active && (!b.starts_at || new Date(b.starts_at)<=now) && (!b.ends_at || new Date(b.ends_at)>=now));

  const MT = (a,col=C.accent2) => ({ padding:"9px 14px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:a?C.card:"transparent", color:a?col:C.muted, borderBottom:a?`2px solid ${col}`:"2px solid transparent" });

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>📣 Marketing load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ borderBottom:`1px solid ${C.border}`, display:"flex", gap:4, marginBottom:16, overflowX:"auto" }}>
        <button style={MT(mTab==="banners")} onClick={()=>setMTab("banners")}>📣 Banners ({activeBanners.length} live)</button>
        <button style={MT(mTab==="links",C.purple)} onClick={()=>setMTab("links")}>🔗 UTM Links ({links.length})</button>
        <button style={MT(mTab==="preview",C.yellow)} onClick={()=>setMTab("preview")}>👁️ Preview</button>
      </div>

      {mTab==="banners" && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
            <div style={{ fontWeight:700, fontSize:14 }}>📣 Promo Banners</div>
            <button onClick={()=>setShowBF(!showBF)} style={btn(C.accent2, showBF)}>+ নতুন Banner</button>
          </div>

          {showBF && (
            <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.accent2}` }) }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:10 }}>
                <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Title *</div><input value={bf.title} onChange={e=>setBF(p=>({...p,title:e.target.value}))} placeholder="🎓 নতুন Intake শুরু!" style={inp()}/></div>
                <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Body</div><textarea value={bf.body} onChange={e=>setBF(p=>({...p,body:e.target.value}))} rows={2} style={inp({ resize:"vertical" })}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Button Label</div><input value={bf.cta_label} onChange={e=>setBF(p=>({...p,cta_label:e.target.value}))} placeholder="Book Now" style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Button URL</div><input value={bf.cta_url} onChange={e=>setBF(p=>({...p,cta_url:e.target.value}))} placeholder="https://..." style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>শুরু তারিখ</div><input type="date" value={bf.starts_at} onChange={e=>setBF(p=>({...p,starts_at:e.target.value}))} style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>শেষ তারিখ</div><input type="date" value={bf.ends_at} onChange={e=>setBF(p=>({...p,ends_at:e.target.value}))} style={inp()}/></div>
              </div>
              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:11, color:C.muted, marginBottom:6 }}>Color</div>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>{COLORS.map(col=><button key={col} onClick={()=>setBF(p=>({...p,color:col}))} style={{ width:26, height:26, borderRadius:"50%", background:col, border:bf.color===col?`3px solid ${C.text}`:"2px solid transparent", cursor:"pointer" }}/>)}</div>
              </div>
              <div style={{ background:`linear-gradient(135deg,${bf.color}cc,${bf.color}88)`, borderRadius:8, padding:"10px 14px", marginBottom:10, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
                <div style={{ flex:1 }}><div style={{ fontWeight:800, fontSize:13, color:"#fff" }}>{bf.title||"Preview"}</div><div style={{ fontSize:11, color:"#ffffffcc" }}>{bf.body}</div></div>
                {bf.cta_label && <div style={{ background:"#fff", color:bf.color, padding:"5px 12px", borderRadius:6, fontWeight:700, fontSize:11 }}>{bf.cta_label} →</div>}
              </div>
              <div style={{ display:"flex", gap:8 }}><button onClick={saveBanner} style={btn(C.accent,true)}>✅ Save</button><button onClick={()=>setShowBF(false)} style={btn(C.muted)}>বাতিল</button></div>
            </div>
          )}

          {banners.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো banner নেই। "+ নতুন Banner" চাপুন।</div>}
          {banners.map(b=>(
            <div key={b.id} style={{ border:`1px solid ${b.active?b.color:C.border}`, borderRadius:10, overflow:"hidden", marginBottom:8 }}>
              <div style={{ background:`linear-gradient(135deg,${b.color}22,${b.color}11)`, padding:"10px 14px", display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
                <div style={{ width:10, height:10, borderRadius:"50%", background:b.color, flexShrink:0 }}/>
                <div style={{ flex:1, minWidth:120 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{b.title}</div>
                  <div style={{ fontSize:11, color:C.muted }}>{b.body?.slice(0,40)}{b.starts_at&&` · ${fmtDate(b.starts_at)}→${fmtDate(b.ends_at)}`}</div>
                </div>
                <span style={{ fontSize:11, fontWeight:700, color:b.active?C.accent:C.muted, background:`${b.active?C.accent:C.muted}18`, borderRadius:6, padding:"3px 9px" }}>{b.active?"LIVE":"OFF"}</span>
                <button onClick={()=>toggleBanner(b)} style={btn(b.active?C.red:C.accent,false,true)}>{b.active?"বন্ধ":"চালু"}</button>
                <button onClick={()=>archiveBanner(b.id)} style={btn(C.muted,false,true)}>📦</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {mTab==="links" && (
        <div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:12 }}>
            <div style={{ fontWeight:700, fontSize:14 }}>🔗 UTM Campaign Links</div>
            <button onClick={()=>setShowLF(!showLF)} style={btn(C.purple, showLF)}>+ নতুন Link</button>
          </div>

          {showLF && (
            <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.purple}` }) }}>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:10 }}>
                <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Label *</div><input value={lf.label} onChange={e=>setLF(p=>({...p,label:e.target.value}))} placeholder="Facebook UK Lead Ad" style={inp()}/></div>
                <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Base URL *</div><input value={lf.base_url} onChange={e=>setLF(p=>({...p,base_url:e.target.value}))} style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>utm_source</div><select value={lf.utm_source} onChange={e=>setLF(p=>({...p,utm_source:e.target.value}))} style={inp()}>{["facebook","google","instagram","email","whatsapp","tiktok","youtube","organic"].map(s=><option key={s}>{s}</option>)}</select></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>utm_medium</div><select value={lf.utm_medium} onChange={e=>setLF(p=>({...p,utm_medium:e.target.value}))} style={inp()}>{["paid_social","cpc","email","referral","organic"].map(s=><option key={s}>{s}</option>)}</select></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>utm_campaign</div><input value={lf.utm_campaign} onChange={e=>setLF(p=>({...p,utm_campaign:e.target.value}))} placeholder="uk-sept-2026" style={inp()}/></div>
                <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>utm_content</div><input value={lf.utm_content} onChange={e=>setLF(p=>({...p,utm_content:e.target.value}))} placeholder="lead_form" style={inp()}/></div>
                <div style={{ gridColumn:"1/-1" }}>
                  <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>🏢 Branch (এই campaign কোন branch এর — auto attribution)</div>
                  <select value={lf.branchId} onChange={e=>setLF(p=>({...p,branchId:e.target.value}))} style={inp()}>
                    <option value="">— নির্বাচন করুন —</option>
                    {branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ background:C.card2, borderRadius:8, padding:"8px 12px", marginBottom:10, fontFamily:"monospace", fontSize:10, color:C.purple, wordBreak:"break-all" }}>{buildURL(lf)}</div>
              <div style={{ display:"flex", gap:8 }}><button onClick={saveLink} style={btn(C.accent,true)}>💾 Save</button><button onClick={()=>setShowLF(false)} style={btn(C.muted)}>বাতিল</button></div>
            </div>
          )}

          {links.length===0 && <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো link নেই।</div>}
          {links.map(l=>{ const full=buildURL(l); return (
            <div key={l.id} style={{ ...card({ padding:12, marginBottom:8 }) }}>
              <div style={{ display:"flex", justifyContent:"space-between", gap:10, flexWrap:"wrap" }}>
                <div style={{ flex:1, minWidth:160 }}>
                  <div style={{ fontWeight:700, fontSize:13 }}>{l.label}</div>
                  <div style={{ fontFamily:"monospace", fontSize:10, color:C.purple, marginTop:4, wordBreak:"break-all", background:`${C.purple}0a`, padding:"4px 8px", borderRadius:6 }}>{full}</div>
                  <div style={{ display:"flex", gap:10, marginTop:6, fontSize:11, flexWrap:"wrap" }}><span>📊 <b style={{ color:C.accent }}>{l.click_count||0}</b> clicks</span><span style={{ color:C.accent2 }}>{l.utm_source}</span><span>{l.utm_medium}</span>{l.branchId && <span style={{ color:C.yellow }}>🏢 {branches.find(b=>b.id===l.branchId)?.name||"—"}</span>}</div>
                </div>
                <div style={{ display:"flex", gap:6, flexShrink:0 }}>
                  <button onClick={()=>copy(full,l.id)} style={btn(C.purple,copied===l.id,true)}>{copied===l.id?"✅":"📋"}</button>
                  <button onClick={()=>addClick(l)} style={btn(C.muted,false,true)}>+1</button>
                  <button onClick={()=>archiveLink(l.id)} style={btn(C.muted,false,true)}>📦</button>
                </div>
              </div>
            </div>
          );})}
        </div>
      )}

      {mTab==="preview" && (
        <div>
          <div style={{ fontWeight:700, fontSize:14, marginBottom:12, color:C.yellow }}>👁️ Website এ যেভাবে দেখাবে</div>
          {activeBanners.length===0 ? (
            <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>কোনো active banner নেই।</div>
          ) : activeBanners.map(b=>(
            <div key={b.id} style={{ background:`linear-gradient(135deg,${b.color}dd,${b.color}99)`, borderRadius:10, padding:"12px 18px", marginBottom:10, display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
              <div style={{ flex:1 }}><span style={{ fontWeight:800, color:"#fff", fontSize:14 }}>{b.title}</span> <span style={{ color:"#ffffffcc", fontSize:12 }}>{b.body}</span></div>
              {b.cta_label && <div style={{ background:"#fff", color:b.color, padding:"6px 14px", borderRadius:8, fontWeight:700, fontSize:12 }}>{b.cta_label} →</div>}
            </div>
          ))}
          <div style={{ fontSize:11, color:C.muted, marginTop:8 }}>💡 এই banner গুলো ধাপ ২১ এ website বানালে সেখানেও দেখা যাবে।</div>
        </div>
      )}
    </div>
  );
}
