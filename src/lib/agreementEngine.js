// VarsityOS · Agreement Template Engine (Blueprint Phase 3 — Hard Rule ১: Template-Based)
import { jsPDF } from "jspdf";

export function fillTemplate(bodyText, data = {}) {
  if (!bodyText) return "";
  return bodyText.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return data[key] !== undefined && data[key] !== null ? String(data[key]) : match;
  });
}

export function extractPlaceholders(bodyText) {
  if (!bodyText) return [];
  const matches = [...bodyText.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]);
  return Array.from(new Set(matches));
}

export function generateAgreementPDF(title, filledText) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 50;
  const maxWidth = pageWidth - margin * 2;

  doc.setFontSize(16);
  doc.setFont(undefined, "bold");
  doc.text(title, margin, 60);

  doc.setFontSize(11);
  doc.setFont(undefined, "normal");
  const lines = doc.splitTextToSize(filledText || "", maxWidth);

  let y = 90;
  const lineHeight = 16;
  const pageHeight = doc.internal.pageSize.getHeight();
  lines.forEach(line => {
    if (y > pageHeight - margin) { doc.addPage(); y = margin; }
    doc.text(line, margin, y);
    y += lineHeight;
  });

  return doc.output("blob");
}

export function downloadAgreementPDF(title, filledText, fileName = "agreement.pdf") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 50;
  const maxWidth = pageWidth - margin * 2;

  doc.setFontSize(16);
  doc.setFont(undefined, "bold");
  doc.text(title, margin, 60);

  doc.setFontSize(11);
  doc.setFont(undefined, "normal");
  const lines = doc.splitTextToSize(filledText || "", maxWidth);

  let y = 90;
  const lineHeight = 16;
  const pageHeight = doc.internal.pageSize.getHeight();
  lines.forEach(line => {
    if (y > pageHeight - margin) { doc.addPage(); y = margin; }
    doc.text(line, margin, y);
    y += lineHeight;
  });

  doc.save(fileName);
}
