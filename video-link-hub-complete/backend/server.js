import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import admin from "firebase-admin";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: "*" }));
app.use(express.json());

if (!admin.apps.length) {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  } else {
    admin.initializeApp();
  }
}

const db = admin.firestore();

function normalizeDriveLink(url = "") {
  const trimmed = String(url).trim();
  const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match && trimmed.includes("drive.google.com")) {
    return `https://drive.google.com/uc?export=view&id=${match[1]}`;
  }
  return trimmed;
}

async function verifyAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: "Missing Bearer token" });
    }

    const decoded = await admin.auth().verifyIdToken(token);
    const userSnap = await db.collection("users").doc(decoded.uid).get();
    const role = userSnap.exists ? userSnap.data().role : "user";

    if (role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }

    req.user = { uid: decoded.uid, email: decoded.email, role };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token", details: err.message });
  }
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "video-link-hub-render-backend" });
});

app.get("/api/videos", async (req, res) => {
  try {
    const snap = await db.collection("videos").orderBy("createdAt", "desc").get();
    const videos = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json({ videos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/metadata", verifyAdmin, async (req, res) => {
  const { url } = req.body || {};
  if (!url) {
    return res.status(400).json({ error: "url is required" });
  }

  try {
    const response = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`);
    const data = await response.json();
    if (data && data.title) {
      return res.json({
        title: data.title,
        thumbnail: normalizeDriveLink(data.thumbnail_url || "")
      });
    }
  } catch (err) {}

  try {
    const parsed = new URL(url);
    return res.json({
      title: `${parsed.hostname}${parsed.pathname}`.slice(0, 80),
      thumbnail: ""
    });
  } catch {
    return res.json({ title: String(url).slice(0, 80), thumbnail: "" });
  }
});

app.post("/api/videos", verifyAdmin, async (req, res) => {
  const { url, title, thumbnail, category } = req.body || {};
  if (!url || !title) {
    return res.status(400).json({ error: "url and title are required" });
  }

  try {
    const docRef = await db.collection("videos").add({
      url: String(url).trim(),
      title: String(title).trim(),
      thumbnail: normalizeDriveLink(thumbnail || ""),
      category: category || "general",
      createdBy: req.user.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.status(201).json({ id: docRef.id, message: "Video link saved" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/videos/:id", verifyAdmin, async (req, res) => {
  try {
    await db.collection("videos").doc(req.params.id).delete();
    res.json({ message: "Video link deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Render backend running on port ${PORT}`);
});
