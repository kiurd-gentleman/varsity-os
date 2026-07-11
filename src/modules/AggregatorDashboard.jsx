// VarsityOS · Aggregator Dashboard (সাময়িক — Phase D তে পূর্ণ সংস্করণ আসবে)
import { THEMES, mkCard } from "../lib/theme";
import { useAuth } from "../contexts/AuthContext";

export default function AggregatorDashboard({ themeKey }) {
  const C = THEMES[themeKey];
  const card = mkCard(C);
  const { profile } = useAuth();

  return (
    <div>
      <div style={{ ...card({ padding:"16px 18px", marginBottom:16, background:`linear-gradient(135deg,#8B5CF611,${C.accent2}11)`, border:"1px solid #8B5CF633" }) }}>
        <div style={{ fontWeight:800, fontSize:18 }}>স্বাগতম, {profile?.name}! 🏛️</div>
        <div style={{ fontSize:12, color:C.muted, marginTop:2 }}>Aggregator Dashboard</div>
      </div>
      <div style={{ ...card({ padding:30, textAlign:"center", color:C.muted }) }}>
        <div style={{ fontSize:36, marginBottom:10 }}>🚧</div>
        <div style={{ fontWeight:700, marginBottom:6 }}>আপনার সম্পূর্ণ Dashboard শীঘ্রই আসছে</div>
        <div style={{ fontSize:12 }}>নিজের University/Country ভিত্তিক Client তথ্য, Team contact, এবং আরও অনেক কিছু এখানে যুক্ত হবে।</div>
      </div>
    </div>
  );
}
