// VarsityOS · Finance Core — Unified Financial Engine (Blueprint Phase 4)
import { getAll, getWhere, getOne, add, update, logActivity } from "./firestore-helpers";
import { COLLECTIONS } from "./datamodel";

export async function createFinancialItem({ studentId, applicationId, workflow, feeType, feeLabel, amount, currency, dueDate, createdBy }) {
  const item = await add(COLLECTIONS.financialItems, {
    studentId, applicationId: applicationId || null, workflow, feeType, feeLabel,
    amount: Number(amount), currency, dueDate: dueDate || null,
    status: "pending", totalPaid: 0, createdBy,
  });
  await addLedgerEntry(item.id, studentId, "charge", Number(amount), currency, `${feeLabel} তৈরি হয়েছে`, createdBy);
  await logActivity(null, createdBy, "Finance item তৈরি", `${feeLabel} — ${currency} ${amount}`);
  return item;
}

export async function generateInvoice(itemId, createdBy) {
  const item = await getOne(COLLECTIONS.financialItems, itemId);
  if (!item) throw new Error("Financial item পাওয়া যায়নি");
  const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;
  const invoice = await add(COLLECTIONS.invoices, {
    financialItemId: itemId, invoiceNumber, amount: item.amount, currency: item.currency,
    studentId: item.studentId, feeLabel: item.feeLabel, status: "issued", issuedBy: createdBy,
  });
  await update(COLLECTIONS.financialItems, itemId, { status: "invoiced", invoiceId: invoice.id, invoiceNumber });
  await logActivity(null, createdBy, "Invoice তৈরি", `${invoiceNumber} — ${item.feeLabel}`);
  return invoice;
}

export async function recordPayment(itemId, { amount, method, reference, paidBy, note }) {
  const item = await getOne(COLLECTIONS.financialItems, itemId);
  if (!item) throw new Error("Financial item পাওয়া যায়নি");
  const payment = await add(COLLECTIONS.payments, {
    financialItemId: itemId, studentId: item.studentId, amount: Number(amount), currency: item.currency,
    method, reference: reference || "", note: note || "", recordedBy: paidBy,
  });
  const existingPayments = await getWhere(COLLECTIONS.payments, "financialItemId", itemId);
  const totalPaid = existingPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const newStatus = totalPaid >= item.amount ? "paid" : "partially_paid";
  await update(COLLECTIONS.financialItems, itemId, { status: newStatus, totalPaid });
  await addLedgerEntry(itemId, item.studentId, "payment", Number(amount), item.currency, `Payment — ${method}`, paidBy);
  await logActivity(null, paidBy, "Payment রেকর্ড হয়েছে", `${item.feeLabel} — ${item.currency} ${amount}`);
  return payment;
}

export async function issueAdjustment(itemId, { amount, reason, type = "refund", createdBy }) {
  const item = await getOne(COLLECTIONS.financialItems, itemId);
  if (!item) throw new Error("Financial item পাওয়া যায়নি");
  await addLedgerEntry(itemId, item.studentId, type, -Math.abs(Number(amount)), item.currency, reason, createdBy);
  await logActivity(null, createdBy, `Finance ${type}`, `${item.feeLabel} — ${item.currency} ${amount} — ${reason}`);
}

async function addLedgerEntry(financialItemId, studentId, type, amount, currency, note, createdBy) {
  return add(COLLECTIONS.financialLedger, { financialItemId, studentId, type, amount, currency, note, createdBy });
}

export async function getLedgerForItem(itemId) {
  const entries = await getWhere(COLLECTIONS.financialLedger, "financialItemId", itemId);
  return entries.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

export async function getStudentFinancialTimeline(studentId) {
  const [items, payments, ledger] = await Promise.all([
    getWhere(COLLECTIONS.financialItems, "studentId", studentId),
    getWhere(COLLECTIONS.payments, "studentId", studentId),
    getWhere(COLLECTIONS.financialLedger, "studentId", studentId),
  ]);
  return {
    items: items.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    payments,
    ledger: ledger.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
  };
}

export async function getApplicationFinance(applicationId) {
  const items = await getWhere(COLLECTIONS.financialItems, "applicationId", applicationId);
  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function getAllFinancialItems() {
  return getAll(COLLECTIONS.financialItems);
}
