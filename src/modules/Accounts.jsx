// VarsityOS · Accounts (Wrapper)
import { useState } from "react";
import { THEMES, mkBtn } from "../lib/theme";
import Payroll from "./Payroll";

function ComingSoon({ name, step, themeKey }) {
  const C = THEMES[themeKey];
  return (
    <div style={{ textAlign:"center", padding:"40px 20px", color:C.text }}>
      <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:20, maxWidth:400, margin:"0 auto" }}>
        <div style={{ fontSize:13, color:C.muted, lineHeight:1.7 }}>
          <b style={{ color:C.accent }}>{name}</b> ধাপ <b style={{ color:C.accent }}>{step}</b> এ তৈরি হবে।
        </div>
      </div>
    </div>
  );
}

export default function Accounts({ themeKey }) {
  const C = THEMES[themeKey];
  const btn = mkBtn(C);
  const [tab, setTab] = useState("payroll");

  return (
    <div>
      <div style={{ display:"flex", gap:4, marginBottom:16, borderBottom:`1px solid ${C.border}`, overflowX:"auto" }}>
        {[["payroll","💰 Payroll"],["commission","🤝 Commission"],["branch","🏢 Branch Finance"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{ padding:"9px 14px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:tab===k?C.card:"transparent", color:tab===k?C.accent:C.muted, borderBottom:tab===k?`2px solid ${C.accent}`:"2px solid transparent", whiteSpace:"nowrap" }}>{l}</button>
        ))}
      </div>
      {tab==="payroll" && <Payroll themeKey={themeKey} />}
      {tab==="commission" && <ComingSoon name="Commission" step={14} themeKey={themeKey}/>}
      {tab==="branch" && <ComingSoon name="Branch Finance" step={15} themeKey={themeKey}/>}
    </div>
  );
}
