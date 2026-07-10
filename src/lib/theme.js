// VarsityOS · Theme & Shared UI Styles (Updated)
export const THEMES = {
  // আগের মতোই থাকবে, শুধু প্রয়োজনে কার্ডের শেডো যোগ করব
};

// নতুন: কার্ডে একটু হালকা ছায়া যোগ করার জন্য
export const mkCard = (C) => (ex={}) => ({
  background: C.card, 
  border: `1px solid ${C.border}`, 
  borderRadius: 16, // আগের 12 থেকে 16 করে দিয়েছি, এটি আরও আধুনিক দেখাবে
  boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)", // হালকা ছায়া
  ...ex,
});

// নতুন: বাটনে হোভার ইফেক্ট যোগ করার জন্য
export const mkBtn = (C) => (color, active=false, sm=false) => ({
  padding: sm ? "6px 14px" : "10px 20px", 
  borderRadius: 10, 
  border: "none",
  cursor: "pointer", 
  background: active ? color : `${color}15`,
  color: active ? "#fff" : color, 
  fontWeight: 600, 
  fontSize: sm ? 12 : 14,
  fontFamily: "inherit", 
  transition: "all 0.2s ease-in-out", 
  whiteSpace: "nowrap",
  ":hover": { opacity: 0.9, transform: "translateY(-1px)" } // হোভার করলে হালকা উপরে উঠবে
});
