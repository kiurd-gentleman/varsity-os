// VarsityOS · Document Engine — Universal Document SSOT (Blueprint Phase 5)
import { getAll, getWhere, getOne, add, update, uploadFile, logActivity } from "./firestore-helpers";
import { COLLECTIONS } from "./datamodel";

async function findDoc(studentId, docKey) {
  const docs = await getWhere(COLLECTIONS.studentDocuments, "studentId", studentId);
  return docs.find(d => d.docKey === docKey && !d.archived) || null;
}

export async function uploadUniversalDocument(studentId, docKey, docLabel, file, uploadedBy) {
  const uploaded = await uploadFile(`studentDocuments/${studentId}/${docKey}`, file);
  const existing = await findDoc(studentId, docKey);

  if (existing) {
    await update(COLLECTIONS.studentDocuments, existing.id, {
      fileUrl: uploaded.url, fileName: uploaded.name, status: "pending",
      statusReason: null, uploadedBy, version: (existing.version || 1) + 1,
    });
    await logActivity(null, uploadedBy, "Universal Document আপডেট", `${docLabel} (v${(existing.version||1)+1})`);
    return { ...existing, fileUrl: uploaded.url, status: "pending" };
  }

  const created = await add(COLLECTIONS.studentDocuments, {
    studentId, docKey, docLabel, fileUrl: uploaded.url, fileName: uploaded.name,
    status: "pending", statusReason: null, statusOverrides: {}, uploadedBy, version: 1,
  });
  await logActivity(null, uploadedBy, "Universal Document আপলোড", docLabel);
  return created;
}

export async function getStudentDocuments(studentId) {
  const docs = await getWhere(COLLECTIONS.studentDocuments, "studentId", studentId);
  return docs.filter(d => !d.archived);
}

export async function approveUniversalDocument(docId, approvedBy) {
  await update(COLLECTIONS.studentDocuments, docId, { status: "approved", statusReason: null });
  await logActivity(null, approvedBy, "Universal Document Approve", docId);
}

export async function rejectUniversalDocument(docId, reason, rejectedBy) {
  await update(COLLECTIONS.studentDocuments, docId, { status: "rejected", statusReason: reason });
  await logActivity(null, rejectedBy, "Universal Document Reject", reason);
}

export async function setStatusOverride(docId, applicationId, overrideStatus, reason, setBy) {
  const doc_ = await getOne(COLLECTIONS.studentDocuments, docId);
  if (!doc_) throw new Error("Document পাওয়া যায়নি");
  const statusOverrides = { ...(doc_.statusOverrides || {}), [applicationId]: { status: overrideStatus, reason, setBy } };
  await update(COLLECTIONS.studentDocuments, docId, { statusOverrides });
  await logActivity(null, setBy, "Document Status Override", `${applicationId} — ${overrideStatus}`);
}

export async function removeStatusOverride(docId, applicationId, removedBy) {
  const doc_ = await getOne(COLLECTIONS.studentDocuments, docId);
  if (!doc_) return;
  const statusOverrides = { ...(doc_.statusOverrides || {}) };
  delete statusOverrides[applicationId];
  await update(COLLECTIONS.studentDocuments, docId, { statusOverrides });
  await logActivity(null, removedBy, "Document Override সরানো হয়েছে", applicationId);
}

export function resolveStatusForApplication(doc_, applicationId) {
  const override = doc_.statusOverrides?.[applicationId];
  if (override) return { status: override.status, reason: override.reason, isOverride: true };
  return { status: doc_.status, reason: doc_.statusReason, isOverride: false };
}

export async function getApplicationChecklist(studentId, applicationId, applicationDocSchema = [], courseDocSchema = [], perApplicationStatuses = []) {
  const studentDocs = await getStudentDocuments(studentId);
  const fullSchema = [...applicationDocSchema, ...courseDocSchema].sort((a, b) => (a.order || 9) - (b.order || 9));

  return fullSchema.map(schemaItem => {
    if (schemaItem.scope === "universal") {
      const ssotDoc = studentDocs.find(d => d.docKey === schemaItem.key);
      if (!ssotDoc) {
        return { ...schemaItem, status: "not_uploaded", reason: null, fileUrl: null, isUniversal: true, sourceDocId: null };
      }
      const resolved = resolveStatusForApplication(ssotDoc, applicationId);
      return { ...schemaItem, status: resolved.status, reason: resolved.reason, fileUrl: ssotDoc.fileUrl, isUniversal: true, sourceDocId: ssotDoc.id, isOverride: resolved.isOverride };
    }
    const saved = perApplicationStatuses.find(s => s.key === schemaItem.key);
    return { ...schemaItem, status: saved?.status || "pending", reason: saved?.reason || null, fileUrl: saved?.fileUrl || null, isUniversal: false, sourceDocId: null };
  });
}
