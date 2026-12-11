#!/usr/bin/env node
/**
 * Tổng hợp /results thành tài liệu công khai /public/stats.
 *
 * Chạy bằng Firebase Admin SDK (server-side, không phải client):
 *   npm install firebase-admin
 *   export GOOGLE_APPLICATION_CREDENTIALS=/duong/dan/service-account.json
 *   export GCLOUD_PROJECT=your-quiz-project-id
 *   node scripts/rebuild_stats.mjs
 *
 * Script chỉ ghi một document tổng hợp. Không publish tên của người
 * không đồng ý, không publish email/SĐT/IP (không hề thu thập).
 */
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.GCLOUD_PROJECT || process.argv[2];
if (!projectId) {
  console.error("Thiếu project id. Đặt GCLOUD_PROJECT hoặc truyền tham số đầu tiên.");
  process.exit(1);
}

initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore();

const MODES = {
  mini: { total: 20 },
  full: { total: 135 }
};

function percentileBin(score, total) {
  const value = total > 0 ? (score / total) * 100 : 0;
  return Math.max(0, Math.min(9, Math.floor(value / 10)));
}

function aggregate(rows, mode) {
  const total = MODES[mode].total;
  const valid = rows.filter(
    (row) => row && row.mode === mode && Number.isFinite(row.score) && Number(row.total) > 0
  );
  const n = valid.length;
  const avg = n ? valid.reduce((sum, row) => sum + Number(row.score), 0) / n : 0;
  const avgPct = n
    ? valid.reduce((sum, row) => sum + (Number(row.score) / Number(row.total)) * 100, 0) / n
    : 0;
  const dist = Array(10).fill(0);
  for (const row of valid) dist[percentileBin(Number(row.score), Number(row.total))] += 1;

  const bestByName = new Map();
  for (const row of valid) {
    if (row.consent !== true || typeof row.name !== "string" || !row.name.trim()) continue;
    const key = `${row.name.trim().toLowerCase()}|${String(row.hospital || "").trim().toLowerCase()}`;
    const candidate = {
      name: row.name.trim().slice(0, 40),
      hospital: String(row.hospital || "").trim().slice(0, 60),
      score: Number(row.score),
      total: Number(row.total),
      durationSec: Math.max(0, Math.round(Number(row.durationSec) || 0)),
      at: row.at || ""
    };
    const old = bestByName.get(key);
    if (
      !old ||
      candidate.score > old.score ||
      (candidate.score === old.score && candidate.durationSec < old.durationSec)
    ) {
      bestByName.set(key, candidate);
    }
  }

  const leaderboard = [...bestByName.values()]
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.durationSec - b.durationSec ||
        String(a.at).localeCompare(String(b.at))
    )
    .slice(0, 10);

  return {
    n,
    avg: Math.round(avg * 100) / 100,
    avgPct: Math.round(avgPct * 10) / 10,
    dist,
    top: leaderboard[0] || null,
    leaderboard
  };
}

async function readAllResults() {
  const rows = [];
  let last = null;
  for (;;) {
    let query = db.collection("results").orderBy("at").limit(500);
    if (last) query = query.startAfter(last);
    const snap = await query.get();
    if (snap.empty) break;
    snap.forEach((doc) => rows.push({ id: doc.id, ...doc.data() }));
    last = snap.docs[snap.docs.length - 1];
    if (snap.size < 500) break;
  }
  return rows;
}

const rows = await readAllResults();
const payload = {
  updatedAt: new Date().toISOString(),
  mini: aggregate(rows, "mini"),
  full: aggregate(rows, "full")
};

await db.doc("public/stats").set(payload);

console.log(`Đã cập nhật public/stats từ ${rows.length} bản ghi.`);
console.log(`mini: n=${payload.mini.n}, avg=${payload.mini.avg}/${MODES.mini.total}, leaderboard=${payload.mini.leaderboard.length}`);
console.log(`full: n=${payload.full.n}, avg=${payload.full.avg}/${MODES.full.total}, leaderboard=${payload.full.leaderboard.length}`);
