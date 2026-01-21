import {
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.7.2/firebase-auth.js";

import { auth } from "./firebaseConfig.js";

const provider = new GoogleAuthProvider();

// DOM
const signedOutView = document.getElementById("signedOutView");
const signedInView = document.getElementById("signedInView");
const btnSignIn = document.getElementById("btnSignIn");
const btnSignOut = document.getElementById("btnSignOut");
const userName = document.getElementById("userName");
const userEmail = document.getElementById("userEmail");
const userAvatar = document.getElementById("userAvatar");
const authError = document.getElementById("authError");

function setHidden(el, hidden) {
  el.classList.toggle("hidden", hidden);
}

function renderSignedOut() {
  setHidden(signedOutView, false);
  setHidden(signedInView, true);
  authError.textContent = "";
}

function renderSignedIn(user) {
  setHidden(signedOutView, true);
  setHidden(signedInView, false);

  userName.textContent = user.displayName || "Unknown";
  userEmail.textContent = user.email || "-";

  const initial = (user.displayName || user.email || "?").trim().slice(0, 1).toUpperCase();
  userAvatar.textContent = initial;
}

onAuthStateChanged(auth, (user) => {
  if (user) renderSignedIn(user);
  else renderSignedOut();
});

btnSignIn.addEventListener("click", async () => {
  authError.textContent = "";
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    authError.textContent = e?.message || "로그인에 실패했습니다.";
  }
});

btnSignOut.addEventListener("click", async () => {
  authError.textContent = "";
  try {
    await signOut(auth);
  } catch (e) {
    authError.textContent = e?.message || "로그아웃에 실패했습니다.";
  }
});
