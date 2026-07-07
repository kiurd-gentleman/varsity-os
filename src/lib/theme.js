// VarsityOS · Theme & Shared UI Styles
export const THEMES = {
  midnight: { name:"Midnight", bg:"#070D1A", card:"#0F1923", card2:"#121E2E", border:"#1A2D4A", text:"#E8EAF0", muted:"#5A7090", accent:"#00C896", accent2:"#0080FF", red:"#F44336", yellow:"#FFC107", purple:"#9C5CFF", orange:"#FF9800", green:"#4CAF50" },
  emerald:  { name:"Emerald",  bg:"#08130F", card:"#0F1F18", card2:"#142818", border:"#1A3A2C", text:"#E6F4EC", muted:"#5C8870", accent:"#2EE6A6", accent2:"#22C0E8", red:"#FF5C5C", yellow:"#FFD24A", purple:"#A78BFA", orange:"#FFB74D", green:"#34D399" },
  royal:    { name:"Royal",    bg:"#0E0A1A", card:"#181128", card2:"#1E1530", border:"#2E2150", text:"#ECE7F8", muted:"#8675AC", accent:"#B084FF", accent2:"#FF7AC6", red:"#FF6B6B", yellow:"#FFD93D", purple:"#B084FF", orange:"#FFB347", green:"#4ADE80" },
  light:    { name:"Light",    bg:"#F0F4FF", card:"#FFFFFF", card2:"#F8FAFF", border:"#DDE5F0", text:"#1A2233", muted:"#6B7C99", accent:"#0E9F6E", accent2:"#2563EB", red:"#DC2626", yellow:"#D97706", purple:"#7C3AED", orange:"#EA580C", green:"#16A34A" },
};

export const mkInp = (C) => (ex={}) => ({
  background: C.card2, border: `1px solid ${C.border}`, borderRadius: 7,
  color: C.text, padding: "8px 12px", fontSize: 13, fontFamily: "inherit",
  outline: "none", width: "100%", boxSizing: "border-box", ...ex,
});

export const mkBtn = (C) => (color, active=false, sm=false) => ({
  padding: sm ? "5px 12px" : "9px 18px", borderRadius: 8, border: "none",
  cursor: "pointer", background: active ? color : `${color}20`,
  color: active ? "#fff" : color, fontWeight: 700, fontSize: sm ? 11 : 13,
  fontFamily: "inherit", transition: "all 0.15s", whiteSpace: "nowrap",
});

export const mkCard = (C) => (ex={}) => ({
  background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, ...ex,
});

export const mkTab = (C) => (active, color) => ({
  padding: "9px 16px", borderRadius: "7px 7px 0 0", border: "none",
  cursor: "pointer", fontFamily: "inherit", fontWeight: 700, fontSize: 12,
  background: active ? C.card : "transparent", color: active ? (color||C.accent) : C.muted,
  borderBottom: active ? `2px solid ${color||C.accent}` : "2px solid transparent",
  whiteSpace: "nowrap",
});
