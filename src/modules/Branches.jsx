// VarsityOS · Branches Module
import { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { THEMES, mkInp, mkBtn, mkCard } from "../lib/theme";
import { getAll, add, update, archive, logActivity } from "../lib/firestore-helpers";
import { COLLECTIONS, nowISO } from "../lib/datamodel";

export default function Branches({ themeKey }) {
  const C = THEMES[themeKey];
  const inp = mkInp(C); const btn = mkBtn(C); const card = mkCard(C);
  const { profile, isAdmin } = useAuth();

  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState([]);
  const [team, setTeam] = useState([]);
  const [leads, setLeads] = useState([]);
  const [clients, setClients] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg,type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null),3000); };

  const BLANK = { name:"", city:"", address:"", phones:[""], emails:[""], officeStart:"10:00", officeEnd:"18:00", isHead:false, lat:"", lng:"" };
  const [form, setForm] = useState(BLANK);
  const setF = (k,v)=>setForm(p=>({...p,[k]:v}));

  const reload = async () => {
    const [br, pf, ld, cl] = await Promise.all([
      getAll(COLLECTIONS.branches), getAll(COLLECTIONS.profiles),
      getAll(COLLECTIONS.leads), getAll(COLLECTIONS.clients),
    ]);
    setBranches(br.filter(b=>!b.archived));
    setTeam(pf.filter(p=>p.role!=="student"));
    setLeads(ld.filter(l=>!l.archived));
    setClients(cl.filter(c=>!c.archived));
    setLoading(false);
  };
  useEffect(()=>{ reload(); }, []);

  const save = async () => {
    if (!form.name.trim()) { showToast("নাম দিন","err"); return; }
    const data = {
      ...form,
      phones: form.phones.filter(p=>p.trim()),
      emails: form.emails.filter(e=>e.trim()),
      lat: form.lat ? Number(form.lat) : null,
      lng: form.lng ? Number(form.lng) : null,
      archived: false,
    };
    if (editId) {
      await update(COLLECTIONS.branches, editId, data);
      showToast("✅ Branch আপডেট হয়েছে");
    } else {
      await add(COLLECTIONS.branches, data);
      await logActivity(profile?.id, profile?.name, "নতুন branch যোগ", form.name);
      showToast("✅ Branch যোগ হয়েছে");
    }
    setShowForm(false); setEditId(null); setForm(BLANK);
    await reload();
  };

  const startEdit = (b) => {
    setEditId(b.id);
    setForm({ name:b.name||"", city:b.city||"", address:b.address||"", phones:b.phones?.length?b.phones:[""], emails:b.emails?.length?b.emails:[""], officeStart:b.officeStart||"10:00", officeEnd:b.officeEnd||"18:00", isHead:b.isHead||false, lat:b.lat??"", lng:b.lng??"" });
    setShowForm(true);
  };

  const doArchive = async (id) => {
    await archive(COLLECTIONS.branches, id);
    showToast("Branch archive হয়েছে");
    await reload();
  };

  const addPhone = () => setF("phones", [...form.phones, ""]);
  const setPhone = (i,v) => setF("phones", form.phones.map((p,idx)=>idx===i?v:p));
  const rmPhone = (i) => setF("phones", form.phones.filter((_,idx)=>idx!==i));
  const addEmail = () => setF("emails", [...form.emails, ""]);
  const setEmail = (i,v) => setF("emails", form.emails.map((e,idx)=>idx===i?v:e));
  const rmEmail = (i) => setF("emails", form.emails.filter((_,idx)=>idx!==i));

  if (loading) return <div style={{ color:C.muted, textAlign:"center", padding:40 }}>🏢 Branches load হচ্ছে...</div>;

  return (
    <div>
      {toast && <div style={{ position:"fixed", top:70, right:16, zIndex:9999, background:toast.type==="err"?C.red:C.accent, color:"#fff", borderRadius:10, padding:"11px 18px", fontWeight:700, fontSize:13 }}>{toast.msg}</div>}

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14, flexWrap:"wrap", gap:8 }}>
        <div style={{ fontWeight:700, fontSize:15 }}>🏢 Branches ({branches.length})</div>
        {isAdmin && <button onClick={()=>{ setShowForm(!showForm); setEditId(null); setForm(BLANK); }} style={btn(C.yellow, showForm)}>+ নতুন Branch</button>}
      </div>

      {showForm && (
        <div style={{ ...card({ padding:16, marginBottom:14, border:`1px solid ${C.yellow}` }) }}>
          <div style={{ fontWeight:700, color:C.yellow, marginBottom:12 }}>{editId?"✏️ Branch Edit":"+ নতুন Branch"}</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:10, marginBottom:12 }}>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>Branch নাম *</div><input value={form.name} onChange={e=>setF("name",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>City</div><input value={form.city} onChange={e=>setF("city",e.target.value)} style={inp()}/></div>
            
            <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>ঠিকানা</div><input value={form.address} onChange={e=>setF("address",e.target.value)} style={inp()}/></div>
            <div style={{ gridColumn:"1/-1" }}>
              <div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>📍 Location (nearest-branch suggestion এর জন্য — ঐচ্ছিক)</div>
              <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
                <input type="number" step="any" placeholder="Latitude" value={form.lat} onChange={e=>setF("lat",e.target.value)} style={inp({ width:120 })}/>
                <input type="number" step="any" placeholder="Longitude" value={form.lng} onChange={e=>setF("lng",e.target.value)} style={inp({ width:120 })}/>
                <button type="button" onClick={()=>{
                  if (!navigator.geolocation) { showToast("এই device এ location সাপোর্ট নেই","err"); return; }
                  navigator.geolocation.getCurrentPosition(
                    (pos)=>{ setF("lat", pos.coords.latitude.toFixed(6)); setF("lng", pos.coords.longitude.toFixed(6)); showToast("✅ বর্তমান location বসানো হয়েছে"); },
                    ()=> showToast("Location permission দেওয়া হয়নি","err")
                  );
                }} style={btn(C.accent2,false,true)}>📍 এই মুহূর্তের Location বসান</button>
              </div>
            </div>

            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অফিস শুরু</div><input type="time" value={form.officeStart} onChange={e=>setF("officeStart",e.target.value)} style={inp()}/></div>
            <div><div style={{ fontSize:11, color:C.muted, marginBottom:3 }}>অফিস শেষ</div><input type="time" value={form.officeEnd} onChange={e=>setF("officeEnd",e.target.value)} style={inp()}/></div>
          </div>

          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>📞 ফোন নম্বর (একাধিক)</div>
            {form.phones.map((p,i)=>(
              <div key={i} style={{ display:"flex", gap:6, marginBottom:5 }}>
                <input value={p} onChange={e=>setPhone(i,e.target.value)} placeholder="01700000000" style={inp({ flex:1 })}/>
                {form.phones.length>1 && <button onClick={()=>rmPhone(i)} style={btn(C.red,false,true)}>✕</button>}
              </div>
            ))}
            <button onClick={addPhone} style={btn(C.accent2,false,true)}>+ আরেকটা ফোন</button>
          </div>

          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:5 }}>✉️ ইমেইল (একাধিক)</div>
            {form.emails.map((e,i)=>(
              <div key={i} style={{ display:"flex", gap:6, marginBottom:5 }}>
                <input value={e} onChange={ev=>setEmail(i,ev.target.value)} placeholder="branch@studentcouncil.com" style={inp({ flex:1 })}/>
                {form.emails.length>1 && <button onClick={()=>rmEmail(i)} style={btn(C.red,false,true)}>✕</button>}
              </div>
            ))}
            <button onClick={addEmail} style={btn(C.accent2,false,true)}>+ আরেকটা ইমেইল</button>
          </div>

          <label style={{ display:"flex", gap:8, alignItems:"center", cursor:"pointer", fontSize:13, marginBottom:12 }}>
            <input type="checkbox" checked={form.isHead} onChange={e=>setF("isHead",e.target.checked)}/> 👑 এটি Head Branch (revenue share পাবে)
          </label>

          <div style={{ display:"flex", gap:8 }}>
            <button onClick={save} style={btn(C.accent,true)}>✅ Save</button>
            <button onClick={()=>{ setShowForm(false); setEditId(null); }} style={btn(C.muted)}>বাতিল</button>
          </div>
        </div>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))", gap:12 }}>
        {branches.length===0 && (
          <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted, gridColumn:"1/-1" }) }}>
            কোনো branch নেই। "+ নতুন Branch" চাপুন।<br/>
            <span style={{ fontSize:11 }}>যেমন: Dhaka HQ, Chittagong, Cumilla, Rajshahi</span>
          </div>
        )}
        {branches.map(b=>(
          <div key={b.id} style={{ ...card({ padding:16, border:`1px solid ${b.isHead?C.purple+"66":C.yellow+"44"}` }) }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <div style={{ fontWeight:800, fontSize:15 }}>{b.name} {b.isHead && <span style={{ fontSize:10, color:C.purple }}>👑 HEAD</span>}</div>
                <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>{b.city}{b.address?` · ${b.address}`:""}</div>
              </div>
              {isAdmin && (
                <div style={{ display:"flex", gap:4 }}>
                  <button onClick={()=>startEdit(b)} style={btn(C.yellow,false,true)}>✏️</button>
                  <button onClick={()=>doArchive(b.id)} style={btn(C.muted,false,true)}>📦</button>
                </div>
              )}
            </div>

            {b.phones?.length>0 && <div style={{ fontSize:11, color:C.muted, marginTop:8 }}>📞 {b.phones.join(", ")}</div>}
            {b.emails?.length>0 && <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>✉️ {b.emails.join(", ")}</div>}
            {(b.officeStart||b.officeEnd) && <div style={{ fontSize:11, color:C.muted, marginTop:2 }}>🕐 {b.officeStart} - {b.officeEnd}</div>}

            <div style={{ display:"flex", justifyContent:"space-between", marginTop:12, paddingTop:10, borderTop:`1px solid ${C.border}` }}>
              <div style={{ textAlign:"center" }}><div style={{ fontSize:10, color:C.muted }}>Leads</div><div style={{ fontWeight:700, color:C.accent2 }}>{leads.filter(l=>l.branchId===b.id).length}</div></div>
              <div style={{ textAlign:"center" }}><div style={{ fontSize:10, color:C.muted }}>Clients</div><div style={{ fontWeight:700, color:C.green }}>{clients.filter(c=>c.branchId===b.id).length}</div></div>
              <div style={{ textAlign:"center" }}><div style={{ fontSize:10, color:C.muted }}>Team</div><div style={{ fontWeight:700, color:C.purple }}>{team.filter(t=>t.branch===b.id).length}</div></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
