import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-auth.js";
import { collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-firestore.js";
import { ref, listAll, getDownloadURL, getMetadata } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-storage.js";
import { auth, db, storage } from "./firebaseConfig.js";

const authGate = document.getElementById("authGate");
const contentWrap = document.getElementById("contentWrap");

const btnRefresh = document.getElementById("btnRefresh");
const summaryText = document.getElementById("summaryText");

const btnLoadImages = document.getElementById("btnLoadImages");
const album = document.getElementById("album");
const albumScope = document.getElementById("albumScope");
const imageInfo = document.getElementById("imageInfo");

const statusMsg = document.getElementById("statusMsg");
const errorMsg = document.getElementById("errorMsg");

function setHidden(el, hidden) { el.classList.toggle("hidden", hidden); }
function setStatus(msg) { statusMsg.textContent = msg || ""; }
function setError(msg) { errorMsg.textContent = msg || ""; }

let currentUser = null;
let charts = {};

function destroyCharts() {
  for (const k of Object.keys(charts)) {
    try { charts[k].destroy(); } catch {}
  }
  charts = {};
}

function emptyCounts(keys) {
  const obj = {};
  keys.forEach((k) => (obj[k] = 0));
  return obj;
}
function inc(map, key, n = 1) {
  if (!key) return;
  map[key] = (map[key] || 0) + n;
}

function buildPieChart(canvasId, labels, data) {
  return new Chart(document.getElementById(canvasId), {
    type: "pie",
    data: { labels, datasets: [{ data }] },
    options: { responsive: true, plugins: { legend: { position: "bottom" } } },
  });
}
function buildBarChart(canvasId, labels, data) {
  return new Chart(document.getElementById(canvasId), {
    type: "bar",
    data: { labels, datasets: [{ data }] },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  });
}

async function loadSurveyAndRender() {
  setError("");
  setStatus("설문 데이터를 불러오는 중...");
  destroyCharts();

  const q = query(collection(db, "surveyResponses"), orderBy("createdAt", "desc"), limit(500));
  const snap = await getDocs(q);

  const counts = {
    q1: emptyCounts(["yes", "no"]),
    q2: emptyCounts(["0", "1-2", "3-5", "6-10", "11+"]),
    q3: emptyCounts(["puzzle", "story", "teamplay", "immersion", "thrill", "other"]),
    q4: emptyCounts(["easy", "medium", "hard"]),
    q5: emptyCounts(["theme", "puzzleQuality", "story", "difficulty", "time", "price", "location", "review"]),
  };

  let total = 0;
  snap.forEach((doc) => {
    const a = doc.data()?.answers || {};
    total += 1;
    inc(counts.q1, a.q1);
    inc(counts.q2, a.q2);
    inc(counts.q3, a.q3);
    inc(counts.q4, a.q4);
    (Array.isArray(a.q5) ? a.q5 : []).forEach((x) => inc(counts.q5, x));
  });

  summaryText.textContent = `불러온 응답 수: ${total} (최근 500개까지)`;

  const mapQ1 = { yes: "있다", no: "없다" };
  const mapQ3 = {
    puzzle: "퍼즐/문제 풀이",
    story: "스토리/연출",
    teamplay: "팀플레이/소통",
    immersion: "몰입감/공간 경험",
    thrill: "스릴/긴장감",
    other: "기타",
  };
  const mapQ4 = { easy: "쉬운 편", medium: "보통", hard: "어려운 편" };
  const mapQ5 = {
    theme: "테마/장르",
    puzzleQuality: "문제 퀄리티",
    story: "스토리/연출",
    difficulty: "난이도",
    time: "플레이 시간",
    price: "가격",
    location: "위치/접근성",
    review: "후기/평점",
  };

  charts.q1 = buildPieChart("chartQ1", Object.keys(counts.q1).map((k) => mapQ1[k]), Object.values(counts.q1));
  charts.q2 = buildBarChart("chartQ2", Object.keys(counts.q2), Object.values(counts.q2));
  charts.q3 = buildPieChart("chartQ3", Object.keys(counts.q3).map((k) => mapQ3[k]), Object.values(counts.q3));
  charts.q4 = buildPieChart("chartQ4", Object.keys(counts.q4).map((k) => mapQ4[k]), Object.values(counts.q4));
  charts.q5 = buildBarChart("chartQ5", Object.keys(counts.q5).map((k) => mapQ5[k]), Object.values(counts.q5));

  setStatus("");
}

function albumItemTemplate({ url, path, meta }) {
  const item = document.createElement("div");
  item.className = "albumItem";

  const img = document.createElement("img");
  img.src = url;
  img.alt = path;

  const cap = document.createElement("div");
  cap.className = "albumCap";

  const metaLine = document.createElement("div");
  metaLine.className = "muted";
  metaLine.textContent =
    `문항ID: ${meta?.customMetadata?.itemId || "-"} · ` +
    `학년: ${meta?.customMetadata?.grade || "-"} · ` +
    `영역: ${meta?.customMetadata?.domain || "-"}`;

  const p1 = document.createElement("div");
  p1.className = "mono";
  p1.textContent = path;

  const a = document.createElement("a");
  a.className = "mono";
  a.href = url;
  a.target = "_blank";
  a.rel = "noreferrer";
  a.textContent = url;

  cap.appendChild(metaLine);
  cap.appendChild(p1);
  cap.appendChild(a);

  item.appendChild(img);
  item.appendChild(cap);
  return item;
}

async function listImagesForPath(storagePath) {
  const rootRef = ref(storage, storagePath);
  const out = [];

  async function walk(r) {
    const res = await listAll(r);
    for (const itemRef of res.items) {
      const [url, meta] = await Promise.all([getDownloadURL(itemRef), getMetadata(itemRef)]);
      out.push({ url, path: itemRef.fullPath, meta });
    }
    for (const prefix of res.prefixes) await walk(prefix);
  }

  await walk(rootRef);
  return out;
}

async function loadAlbum() {
  setError("");
  setStatus("이미지를 불러오는 중...");
  album.innerHTML = "";

  if (!currentUser) return;

  const scope = albumScope.value;
  const path = scope === "all" ? "images" : `images/${currentUser.uid}`;

  const items = await listImagesForPath(path);
  imageInfo.textContent = `표시 중: ${scope === "all" ? "전체" : "내 업로드"} · ${items.length}장`;
  items.forEach((x) => album.appendChild(albumItemTemplate(x)));

  setStatus("");
}

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (!user) {
    setHidden(authGate, false);
    setHidden(contentWrap, true);
    return;
  }

  setHidden(authGate, true);
  setHidden(contentWrap, false);

  try {
    await loadSurveyAndRender();
    await loadAlbum();
  } catch (e) {
    setError(e?.message || "분석 데이터를 불러오는 중 오류가 발생했습니다.");
    setStatus("");
  }
});

btnRefresh.addEventListener("click", loadSurveyAndRender);
btnLoadImages.addEventListener("click", loadAlbum);
