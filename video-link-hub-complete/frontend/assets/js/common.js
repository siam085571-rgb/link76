// frontend/assets/js/common.js
import { auth, db, BACKEND_API_URL } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function normalizeMediaUrl(url) {
  if (!url) return "";
  const trimmed = String(url).trim();
  const driveMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch && trimmed.includes("drive.google.com")) {
    return `https://drive.google.com/uc?export=view&id=${driveMatch[1]}`;
  }
  return trimmed;
}

export function makeFallbackThumb(label = "Video Link") {
  const safe = encodeURIComponent(String(label).slice(0, 26));
  return `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='480' height='270'><rect width='100%25' height='100%25' fill='%230b1220'/><text x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-size='20' font-family='sans-serif'>${safe}</text></svg>`;
}

export function isBackendConfigured() {
  return BACKEND_API_URL && !BACKEND_API_URL.includes("your-service.onrender.com");
}

export async function getAuthToken() {
  if (!auth.currentUser) return null;
  return await auth.currentUser.getIdToken();
}

export async function apiRequest(path, options = {}) {
  const token = await getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${BACKEND_API_URL}${path}`, {
    ...options,
    headers
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function fetchVideoMetaFallback(url) {
  try {
    const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
    const data = await res.json();
    if (data && data.title) {
      return {
        title: data.title,
        thumbnail: normalizeMediaUrl(data.thumbnail_url || "")
      };
    }
  } catch (e) {}
  try {
    const u = new URL(url);
    return { title: `${u.hostname}${u.pathname}`.slice(0, 80), thumbnail: "" };
  } catch {
    return { title: String(url).slice(0, 80), thumbnail: "" };
  }
}

export function watchAuthAndRole(callback) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback({ user: null, role: "guest", profile: null });
      return;
    }
    let role = "user";
    let profile = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.email.split("@")[0],
      photoURL: user.photoURL || "",
      bio: ""
    };
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      if (snap.exists()) {
        const data = snap.data();
        role = data.role || "user";
        profile = { ...profile, ...data };
      }
    } catch (e) {
      console.warn("Profile read fallback:", e);
    }
    callback({ user, role, profile });
  });
}

export async function logoutUser(redirectTo = "../login/index.html") {
  await signOut(auth);
  window.location.href = redirectTo;
}

export function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}
