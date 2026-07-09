// VarsityOS · Accounts (Wrapper) — সম্পূর্ণ
import { useState } from "react";
import { THEMES } from "../lib/theme";
import Payroll from "./Payroll";
import Commission from "./Commission";
import BranchFinance from "./BranchFinance";

export default function Accounts({ themeKey }) {
  const C = THEMES[themeKey];
  const [tab, setTab] = useState("payroll");

  return (
    <div>
      <div style={{ display:"flex", gap:4, marginBottom:16, borderBottom:`1px solid ${C.border}`, overflowX:"auto" }}>
        {[["payroll","💰 Payroll"],["commission","🤝 Commission"],["branch","🏢 Branch Finance"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{ padding:"9px 14px", borderRadius:"7px 7px 0 0", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:tab===k?C.card:"transparent", color:tab===k?C.accent:C.muted, borderBottom:tab===k?`2px solid ${C.accent}`:"2px solid transparent", whiteSpace:"nowrap" }}>{l}</button>
        ))}
      </div>
      {tab==="payroll" && <Payroll themeKey={themeKey} />}
      {tab==="commission" && <Commission themeKey={themeKey} />}
      {tab==="branch" && <BranchFinance themeKey={themeKey} />}
    </div>
  );
}
