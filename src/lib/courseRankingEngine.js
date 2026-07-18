// VarsityOS · Course Ranking Engine (Blueprint Phase 6)
import { getAll, getWhere, getOne, setOne, add, update, logActivity } from "./firestore-helpers";
import { COLLECTIONS, nowISO } from "./datamodel";
import { dispatchNotification } from "./notifications";
import { makeDocWithFont } from "./pdfFontHelper";

const SEVENTY_TWO_HOURS_MS = 72 * 60 * 60 * 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

export async function getOrCreateRanking(studentId, studentName) {
  const existing = await getOne(COLLECTIONS.courseRankings, studentId);
  if (existing) return existing;
  const ranking = {
    id: studentId, studentId, studentName, rankedCourses: [],
    locked: false, lockedBy: null, lockedAt: null,
    rankingStartedAt: null, confirmedAt: null,
    notified72h: false, notified24h: false,
  };
  return ranking;
}

async function saveRanking(ranking) {
  await setOne(COLLECTIONS.courseRankings, ranking.studentId, ranking);
  return ranking;
}

export async function addCourseToRanking(studentId, studentName, course, addedBy) {
  const ranking = await getOrCreateRanking(studentId, studentName);
  if (ranking.locked) throw new Error("Ranking Lock করা আছে — যোগ করা যাবে না");
  if (ranking.rankedCourses.some(c => c.courseId === course.id)) return ranking;

  const newEntry = { courseId: course.id, courseName: course.name || course.title, university: course.university, country: course.country };
  ranking.rankedCourses = [...ranking.rankedCourses, newEntry];
  if (!ranking.rankingStartedAt) ranking.rankingStartedAt = nowISO();

  await saveRanking(ranking);
  await logActivity(null, addedBy, "Course Ranking এ যোগ হয়েছে", `${newEntry.courseName} — ${newEntry.university}`);
  return ranking;
}

export async function removeCourseFromRanking(studentId, courseId, removedBy) {
  const ranking = await getOrCreateRanking(studentId);
  if (ranking.locked) throw new Error("Ranking Lock করা আছে — সরানো যাবে না");
  ranking.rankedCourses = ranking.rankedCourses.filter(c => c.courseId !== courseId);
  await saveRanking(ranking);
  await logActivity(null, removedBy, "Course Ranking থেকে সরানো হয়েছে", courseId);
  return ranking;
}

export async function reorderRanking(studentId, newOrderedCourseIds, changedBy) {
  const ranking = await getOrCreateRanking(studentId);
  if (ranking.locked) throw new Error("Ranking Lock করা আছে — ক্রম বদলানো যাবে না");
  const reordered = newOrderedCourseIds.map(id => ranking.rankedCourses.find(c => c.courseId === id)).filter(Boolean);
  ranking.rankedCourses = reordered;
  await saveRanking(ranking);
  await logActivity(null, changedBy, "Course Ranking ক্রম পরিবর্তন", ranking.rankedCourses.map(c=>c.courseName).join(" → "));
  return ranking;
}

export async function lockRanking(studentId, lockedBy) {
  const ranking = await getOrCreateRanking(studentId);
  ranking.locked = true; ranking.lockedBy = lockedBy; ranking.lockedAt = nowISO();
  await saveRanking(ranking);
  await logActivity(null, lockedBy, "Course Ranking Lock করা হয়েছে", studentId);
  return ranking;
}

export async function unlockRanking(studentId, unlockedBy) {
  const ranking = await getOrCreateRanking(studentId);
  ranking.locked = false; ranking.lockedBy = null; ranking.lockedAt = null;
  await saveRanking(ranking);
  await logActivity(null, unlockedBy, "Course Ranking Unlock করা হয়েছে", studentId);
  return ranking;
}

export async function confirmRanking(studentId, studentName, confirmedBy) {
  const ranking = await getOrCreateRanking(studentId, studentName);
  if (ranking.rankedCourses.length === 0) throw new Error("Ranking এ কোনো course নেই");

  const allMaps = await getAll(COLLECTIONS.universityAggregators);
  const existingApps = await getWhere(COLLECTIONS.applications, "clientId", studentId);

  for (const course of ranking.rankedCourses) {
    let appDoc = existingApps.find(a => a.university === course.university);
    if (!appDoc) {
      const mapDoc = allMaps.find(m => (m.university || "").trim().toLowerCase() === (course.university || "").trim().toLowerCase());
      const saved = await add(COLLECTIONS.applications, {
        clientId: studentId, clientName: studentName, university: course.university, country: course.country,
        applicationStage: 0, assignedAggregatorId: mapDoc?.currentAggregatorId || null, assignedAggregatorName: mapDoc?.currentAggregatorName || null,
      });
      if (mapDoc?.currentAggregatorId) {
        await add(COLLECTIONS.universityAggregatorHistory, {
          applicationId: saved.id, university: course.university,
          previousAggregatorId: null, previousAggregatorName: null,
          newAggregatorId: mapDoc.currentAggregatorId, newAggregatorName: mapDoc.currentAggregatorName, changedBy: confirmedBy,
        });
      }
    }
  }

  ranking.confirmedAt = nowISO();
  await saveRanking(ranking);
  await logActivity(null, confirmedBy, "Course Ranking Confirm — Application লাইভ", `${ranking.rankedCourses.length}টি University`);
  return ranking;
}

export async function getOverdueRankings() {
  const all = await getAll(COLLECTIONS.courseRankings);
  const now = Date.now();
  return all.filter(r => !r.locked && r.rankingStartedAt && (now - new Date(r.rankingStartedAt).getTime()) > SEVENTY_TWO_HOURS_MS);
}

export async function getOverdueLiveApplications() {
  const all = await getAll(COLLECTIONS.courseRankings);
  const now = Date.now();
  return all.filter(r => r.confirmedAt && (now - new Date(r.confirmedAt).getTime()) > TWENTY_FOUR_HOURS_MS);
}

export async function notifyOverdueRanking(ranking, recipientUserId) {
  if (ranking.notified72h) return;
  await dispatchNotification("ranking_72h_overdue", [recipientUserId], {
    title: "Course Ranking Lock বাকি", message: `${ranking.studentName} এর ranking ৭২ ঘণ্টা পার হয়েছে, এখনো lock হয়নি।`,
  });
  await update(COLLECTIONS.courseRankings, ranking.studentId, { notified72h: true });
}

export async function notifyOverdueLiveApplication(ranking, recipientUserId) {
  if (ranking.notified24h) return;
  await dispatchNotification("application_24h_overdue", [recipientUserId], {
    title: "Application Procedure যাচাই দরকার", message: `${ranking.studentName} confirm করেছে ২৪ ঘণ্টা আগে — procedure/ডকুমেন্ট যাচাই করুন।`,
  });
  await update(COLLECTIONS.courseRankings, ranking.studentId, { notified24h: true });
}

export async function downloadRankingPDF(ranking) {
  const doc = await makeDocWithFont();
  doc.setFontSize(16);
  doc.text(`Course Priority Ranking — ${ranking.studentName}`, 50, 60);
  doc.setFontSize(11);
  let y = 100;
  ranking.rankedCourses.forEach((c, i) => {
    doc.text(`${i + 1}. ${c.courseName} — ${c.university} (${c.country})`, 50, y);
    y += 22;
  });
  doc.save(`${ranking.studentName.replace(/\s+/g, "_")}_ranking.pdf`);
}

export async function downloadRankingExcel(ranking) {
  const XLSX = await import("xlsx");
  const rows = ranking.rankedCourses.map((c, i) => ({ Priority: i + 1, Course: c.courseName, University: c.university, Country: c.country }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ranking");
  XLSX.writeFile(wb, `${ranking.studentName.replace(/\s+/g, "_")}_ranking.xlsx`);
}

export async function getRankingHistory(studentId) {
  const all = await getAll(COLLECTIONS.activityLog);
  return all
    .filter(l => l.action?.includes("Course Ranking"))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 50);
}
