// VarsityOS · Firestore Helpers
// Database এর সাথে কথা বলার সহজ function গুলো।
// সব module এই function গুলো ব্যবহার করবে — একই নিয়মে data save/load হবে।
// ═══════════════════════════════════════════════════════════════
import { db, storage } from "./firebase";
import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc,
  deleteDoc, query, where, orderBy, onSnapshot, serverTimestamp, limit,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { COLLECTIONS, DEFAULT_SETTINGS, nowISO } from "./datamodel";

// ── READ: সব document একটা collection থেকে ─────────────────────
export async function getAll(collName) {
  try {
    const snap = await getDocs(collection(db, collName));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { console.error(`getAll(${collName})`, e); return []; }
}

// ── READ: শর্ত অনুযায়ী (যেমন: এই branch এর সব lead) ───────────
export async function getWhere(collName, field, value) {
  try {
    const q = query(collection(db, collName), where(field, "==", value));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { console.error(`getWhere(${collName})`, e); return []; }
}

// ── READ: একটা নির্দিষ্ট document ──────────────────────────────
export async function getOne(collName, id) {
  try {
    const snap = await getDoc(doc(db, collName, id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (e) { console.error(`getOne(${collName})`, e); return null; }
}

// ── CREATE: নতুন document যোগ (auto ID) ────────────────────────
export async function add(collName, data) {
  try {
    const ref = await addDoc(collection(db, collName), {
      ...data, createdAt: nowISO(), updatedAt: nowISO(),
    });
    return { id: ref.id, ...data };
  } catch (e) { console.error(`add(${collName})`, e); throw e; }
}

// ── CREATE/SET: নির্দিষ্ট ID দিয়ে document ─────────────────────
export async function set(collName, id, data) {
  try {
    await setDoc(doc(db, collName, id), { ...data, updatedAt: nowISO() }, { merge: true });
    return { id, ...data };
  } catch (e) { console.error(`set(${collName})`, e); throw e; }
}

// ── UPDATE: বিদ্যমান document বদলানো ───────────────────────────
export async function update(collName, id, fields) {
  try {
    await updateDoc(doc(db, collName, id), { ...fields, updatedAt: nowISO() });
    return true;
  } catch (e) { console.error(`update(${collName})`, e); throw e; }
}

// ── ARCHIVE: মুছি না — শুধু archived:true (কিছুই হারায় না) ─────
export async function archive(collName, id) {
  return update(collName, id, { archived: true, archivedAt: nowISO() });
}

// ── LIVE: real-time listen (chat, notification এর জন্য) ────────
export function listen(collName, callback, opts = {}) {
  try {
    let q = collection(db, collName);
    if (opts.field && opts.value !== undefined) q = query(q, where(opts.field, "==", opts.value));
    if (opts.orderField) q = query(q, orderBy(opts.orderField, opts.orderDir || "desc"));
    if (opts.max) q = query(q, limit(opts.max));
    return onSnapshot(q, (snap) => {
      callback(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.error(`listen(${collName})`, err));
  } catch (e) { console.error(`listen(${collName})`, e); return () => {}; }
}

// ── FILE UPLOAD: document/ছবি upload → link ফেরত ───────────────
export async function uploadFile(path, file) {
  try {
    const fileRef = ref(storage, `${path}/${Date.now()}-${file.name}`);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    return { url, name: file.name, size: file.size, path: fileRef.fullPath };
  } catch (e) { console.error("uploadFile", e); throw e; }
}

export async function deleteFile(fullPath) {
  try { await deleteObject(ref(storage, fullPath)); return true; }
  catch (e) { console.error("deleteFile", e); return false; }
}

// ── SETTINGS: Central Settings load (না থাকলে default তৈরি) ────
export async function loadSettings() {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.settings, "central"));
    if (snap.exists()) return { ...DEFAULT_SETTINGS, ...snap.data() };
    await setDoc(doc(db, COLLECTIONS.settings, "central"), { ...DEFAULT_SETTINGS, updatedAt: nowISO() });
    return DEFAULT_SETTINGS;
  } catch (e) { console.error("loadSettings", e); return DEFAULT_SETTINGS; }
}

export async function saveSettings(settings) {
  try {
    await setDoc(doc(db, COLLECTIONS.settings, "central"), { ...settings, updatedAt: nowISO() }, { merge: true });
    return true;
  } catch (e) { console.error("saveSettings", e); throw e; }
}

// ── ACTIVITY LOG: কে কী করল (Dashboard report এর জন্য) ─────────
export async function logActivity(userId, userName, action, detail = "") {
  try {
    await addDoc(collection(db, COLLECTIONS.activityLog), {
      userId, userName, action, detail, at: nowISO(),
    });
  } catch (e) { /* log fail করলে system থামবে না */ }
}
