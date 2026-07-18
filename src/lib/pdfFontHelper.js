// VarsityOS · PDF Font Helper — Shared Bengali+Latin Unicode font loader
import { jsPDF } from "jspdf";

let cachedFontBase64 = null;

function arrayBufferToBase64(buffer) {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function loadBengaliFont() {
  if (cachedFontBase64) return cachedFontBase64;
  const res = await fetch("/fonts/NotoSansBengali.ttf");
  const buffer = await res.arrayBuffer();
  cachedFontBase64 = arrayBufferToBase64(buffer);
  return cachedFontBase64;
}

export async function makeDocWithFont(options = { unit: "pt", format: "a4" }) {
  const doc = new jsPDF(options);
  const fontBase64 = await loadBengaliFont();
  doc.addFileToVFS("NotoSansBengali.ttf", fontBase64);
  doc.addFont("NotoSansBengali.ttf", "NotoSansBengali", "normal");
  doc.setFont("NotoSansBengali");
  return doc;
}

export function ensureFont(doc) {
  doc.setFont("NotoSansBengali");
}
