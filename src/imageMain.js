import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-auth.js";
import { ref, uploadBytesResumable, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-storage.js";
import { auth, storage } from "./firebaseConfig.js";

const authGate = document.getElementById("authGate");
const formWrap = document.getElementById("formWrap");

const uploadForm = document.getElementById("uploadForm");
const btnUpload = document.getElementById("btnUpload");

const itemId = document.getElementById("itemId");
const grade = document.getElementById("grade");
const domain = document.getElementById("domain");
const imageFile = document.getElementById("imageFile");

const previewImg = document.getElementById("previewImg");
const previewPlaceholder = document.getElementById("previewPlaceholder");

const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");

const statusMsg = document.getElementById("statusMsg");
const errorMsg = document.getElementById("errorMsg");

const resultBox = document.getElementById("resultBox");
const storagePathEl = document.getElementById("storagePath");
const downloadUrlEl = document.getElementById("downloadUrl");

function setHidden(el, hidden) { el.classList.toggle("hidden", hidden); }
function setStatus(msg) { statusMsg.textContent = msg || ""; }
function setError(msg) { errorMsg.textContent = msg || ""; }
function setUploading(isUploading) {
  btnUpload.disabled = isUploading;
  btnUpload.textContent = isUploading ? "업로드 중..." : "업로드";
}
function resetProgress() {
  progressBar.style.width = "0%";
  progressText.textContent = "0%";
}
function sanitizeSegment(s) {
  return String(s).trim().replace(/[^\w\-]+/g, "_");
}
function guessExt(file) {
  const name = file?.name || "";
  const dot = name.lastIndexOf(".");
  if (dot >= 0) return name.slice(dot + 1).toLowerCase();
  const type = file?.type || "";
  if (type.includes("png")) return "png";
  if (type.includes("jpeg")) return "jpg";
  if (type.includes("webp")) return "webp";
  return "bin";
}

let currentUser = null;

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (!user) {
    setHidden(authGate, false);
    setHidden(formWrap, true);
  } else {
    setHidden(authGate, true);
    setHidden(formWrap, false);
  }
});

imageFile.addEventListener("change", () => {
  setError(""); setStatus("");
  setHidden(resultBox, true);
  resetProgress();

  const file = imageFile.files?.[0];
  if (!file) {
    previewImg.removeAttribute("src");
    previewImg.style.display = "none";
    previewPlaceholder.style.display = "grid";
    return;
  }
  const url = URL.createObjectURL(file);
  previewImg.src = url;
  previewImg.style.display = "block";
  previewPlaceholder.style.display = "none";
});

uploadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  setError(""); setStatus("");
  setHidden(resultBox, true);
  resetProgress();

  if (!currentUser) return setError("로그인이 필요합니다.");

  const file = imageFile.files?.[0];
  if (!file) return setError("이미지 파일을 선택해주세요.");
  if (file.size > 5 * 1024 * 1024) return setError("파일이 너무 큽니다. 5MB 이하로 업로드해주세요.");

  const meta = {
    itemId: sanitizeSegment(itemId.value),
    grade: sanitizeSegment(grade.value),
    domain: sanitizeSegment(domain.value),
  };
  if (!meta.itemId || !meta.grade || !meta.domain) return setError("문항 ID/학년/영역을 모두 입력해주세요.");

  const ext = guessExt(file);
  const ts = Date.now();
  const storagePath = `images/${currentUser.uid}/${meta.grade}/${meta.domain}/${meta.itemId}_${ts}.${ext}`;

  try {
    setUploading(true);
    const storageRef = ref(storage, storagePath);

    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || undefined,
      customMetadata: {
        itemId: meta.itemId,
        grade: meta.grade,
        domain: meta.domain,
        originalName: file.name || "",
        uploaderUid: currentUser.uid,
      },
    });

    await new Promise((resolve, reject) => {
      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const pct = snapshot.totalBytes
            ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
            : 0;
          progressBar.style.width = `${pct}%`;
          progressText.textContent = `${pct}%`;
        },
        reject,
        resolve
      );
    });

    const url = await getDownloadURL(uploadTask.snapshot.ref);

    setStatus("업로드 완료!");
    storagePathEl.textContent = storagePath;
    downloadUrlEl.href = url;
    downloadUrlEl.textContent = url;
    setHidden(resultBox, false);
  } catch (err) {
    setError(err?.message || "업로드 중 오류가 발생했습니다.");
  } finally {
    setUploading(false);
  }
});

uploadForm.addEventListener("reset", () => {
  setError(""); setStatus("");
  setHidden(resultBox, true);
  resetProgress();

  previewImg.removeAttribute("src");
  previewImg.style.display = "none";
  previewPlaceholder.style.display = "grid";
});
