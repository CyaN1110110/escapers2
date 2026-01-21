import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-auth.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.2/firebase-firestore.js";
import { auth, db } from "./firebaseConfig.js";

const authGate = document.getElementById("authGate");
const formWrap = document.getElementById("formWrap");
const surveyForm = document.getElementById("surveyForm");
const btnSubmit = document.getElementById("btnSubmit");

const statusMsg = document.getElementById("statusMsg");
const errorMsg = document.getElementById("errorMsg");

const q1 = document.getElementById("q1");
const q2 = document.getElementById("q2");
const q3 = document.getElementById("q3");

function setHidden(el, hidden) { el.classList.toggle("hidden", hidden); }
function setStatus(msg) { statusMsg.textContent = msg || ""; }
function setError(msg) { errorMsg.textContent = msg || ""; }

function getRadioValue(name) {
  return document.querySelector(`input[name="${name}"]:checked`)?.value ?? null;
}
function getCheckedValues(name) {
  return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map((x) => x.value);
}
function setSubmitting(isSubmitting) {
  btnSubmit.disabled = isSubmitting;
  btnSubmit.textContent = isSubmitting ? "저장 중..." : "제출하고 저장";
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

surveyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  setStatus("");
  setError("");

  if (!currentUser) return setError("로그인이 필요합니다.");

  const q4 = getRadioValue("q4");
  const q5 = getCheckedValues("q5");
  if (!q4) return setError("4번 문항을 선택해주세요.");
  if (!q5.length) return setError("5번 문항은 최소 1개 이상 선택해주세요.");

  const payload = {
    uid: currentUser.uid,
    userEmail: currentUser.email || null,
    userName: currentUser.displayName || null,
    createdAt: serverTimestamp(),
    surveyVersion: 1,
    answers: { q1: q1.value, q2: q2.value, q3: q3.value, q4, q5 },
  };

  try {
    setSubmitting(true);
    await addDoc(collection(db, "surveyResponses"), payload);
    setStatus("저장 완료!");
    surveyForm.reset();
  } catch (err) {
    setError(err?.message || "저장 중 오류가 발생했습니다.");
  } finally {
    setSubmitting(false);
  }
});
