// VarsityOS · Main App (Router + Layout)
import { useState } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { THEMES } from "./lib/theme";
import LoginPage from "./auth/LoginPage";
import AppLayout from "./layout/AppLayout";
import Dashboard from "./modules/Dashboard";
import StudentDashboard from "./modules/StudentDashboard";
import PartnerDashboard from "./modules/PartnerDashboard";
import AggregatorDashboard from "./modules/AggregatorDashboard";
import Leads from "./modules/Leads";
import Tasks from "./modules/Tasks";
import Clients from "./modules/Clients";
import Team from "./modules/Team";
import Branches from "./modules/Branches";
import Scholarships from "./modules/Scholarships";
import Marketing from "./modules/Marketing";
import CourseFinder from "./modules/CourseFinder";
import Appointments from "./modules/Appointments";
// Payments.jsx এখন ব্যবহার হয় না — এর সব logic Finance এ merge হয়েছে (financeCore.js +
// FinanceDashboard.jsx + FinanceTimeline.jsx)। ফাইল মুছে ফেলা হয়নি (no-delete policy)।
import Accounts from "./modules/Accounts";
import FinanceDashboard from "./modules/FinanceDashboard";
import Chat from "./modules/Chat";
import Settings from "./modules/Settings";
import Aggregators from "./modules/Aggregators";
import Agreements from "./modules/Agreements";

if (typeof window !== "undefined") {
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    const branch = params.get("branch");
    if (ref && !sessionStorage.getItem("vos_ref_partner")) sessionStorage.setItem("vos_ref_partner", ref);
    if (branch && !sessionStorage.getItem("vos_branch_source_id")) {
      sessionStorage.setItem("vos_branch_source_id", branch);
      sessionStorage.setItem("vos_branch_source_type", "utm");
    }
  } catch {}
}

function ModulePlaceholder({ name, icon, step, themeKey }) {
  const C = THEMES[themeKey];
  return (
    <div style={{ textAlign:"center", padding:"50px 20px", color:C.text }}>
      <div style={{ fontSize:44, marginBottom:14 }}>{icon}</div>
      <div style={{ fontWeight:800, fontSize:20, marginBottom:8 }}>{name}</div>
      <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:12, padding:20, maxWidth:420, margin:"0 auto" }}>
        <div style={{ fontSize:13, color:C.muted, lineHeight:1.7 }}>
          এই module <b style={{ color:C.accent }}>ধাপ {step}</b> এ তৈরি হবে।<br/>
          এখন আমরা ধাপে ধাপে এগোচ্ছি — শীঘ্রই এটা সম্পূর্ণ কাজ করবে।
        </div>
      </div>
    </div>
  );
}

const MODULE_INFO = {
  blog: { name:"Blog", icon:"📝", step:19 },
};

function Dashboards({ themeKey, setThemeKey }) {
  const [active, setActive] = useState("dashboard");
  const { isStudent, isPartner, isAggregator } = useAuth();

  return (
    <AppLayout themeKey={themeKey} setThemeKey={setThemeKey} active={active} setActive={setActive}>
      {active==="dashboard" && (
        isStudent ? <StudentDashboard themeKey={themeKey} setActive={setActive} />
        : isPartner ? <PartnerDashboard themeKey={themeKey} />
        : isAggregator ? <AggregatorDashboard themeKey={themeKey} />
        : <Dashboard themeKey={themeKey} />
      )}
      {active==="leads" && <Leads themeKey={themeKey} />}
      {active==="clients" && <Clients themeKey={themeKey} />}
      {active==="tasks" && <Tasks themeKey={themeKey} />}
      {active==="team" && <Team themeKey={themeKey} />}
      {active==="branches" && <Branches themeKey={themeKey} />}
      {active==="scholarships" && <Scholarships themeKey={themeKey} />}
      {active==="marketing" && <Marketing themeKey={themeKey} />}
      {active==="coursefinder" && <CourseFinder themeKey={themeKey} />}
      {active==="appointments" && <Appointments themeKey={themeKey} />}
      {active==="accounts" && <Accounts themeKey={themeKey} />}
      {active==="finance" && <FinanceDashboard themeKey={themeKey} />}
      {active==="chat" && <Chat themeKey={themeKey} />}
      {active==="settings" && <Settings themeKey={themeKey} />}
      {active==="aggregators" && <Aggregators themeKey={themeKey} />}
      {active==="agreements" && <Agreements themeKey={themeKey} />}
      {MODULE_INFO[active] && <ModulePlaceholder {...MODULE_INFO[active]} themeKey={themeKey} />}
    </AppLayout>
  );
}

function Router({ themeKey, setThemeKey }) {
  const { user, profile, loading } = useAuth();
  const C = THEMES[themeKey];

  if (loading) return (
    <div style={{ background:C.bg, minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", color:C.text, fontFamily:"Inter,sans-serif" }}>
      <div style={{ textAlign:"center" }}><div style={{ fontSize:44 }}>🎓</div><div style={{ marginTop:12, fontSize:16 }}>VarsityOS loading...</div></div>
    </div>
  );

  if (!user || !profile) return <LoginPage themeKey={themeKey} setThemeKey={setThemeKey} />;

  return <Dashboards themeKey={themeKey} setThemeKey={setThemeKey} />;
}

export default function App() {
  const [themeKey, setThemeKey] = useState("midnight");
  return (
    <AuthProvider>
      <Router themeKey={themeKey} setThemeKey={setThemeKey} />
    </AuthProvider>
  );
}
