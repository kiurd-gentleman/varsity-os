// VarsityOS · Version Control Util (Blueprint Phase 2 — Shared Service)
import { add, getWhere } from "./firestore-helpers";
import { COLLECTIONS } from "./datamodel";

export async function saveVersion(targetCollection, targetId, data, changedBy, reason = "") {
  const existing = await getWhere(COLLECTIONS.documentVersions, "targetId", targetId);
  const versionNumber = existing.length + 1;
  await add(COLLECTIONS.documentVersions, {
    targetCollection, targetId, versionNumber, data, changedBy, reason,
  });
  return versionNumber;
}

export async function getVersionHistory(targetId) {
  const versions = await getWhere(COLLECTIONS.documentVersions, "targetId", targetId);
  return versions.sort((a, b) => b.versionNumber - a.versionNumber);
}

export async function getLatestVersion(targetId) {
  const history = await getVersionHistory(targetId);
  return history[0] || null;
}
