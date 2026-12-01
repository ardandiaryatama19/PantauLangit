/* =====================================================================
 * firebase-config.js  —  PantauLangit
 * Penyimpanan terpisah per dokumen laporan (koleksi `laporan`) +
 * dokumen state metadata (`pantaulangit/state`) untuk menghindari
 * batas ukuran 1 MB Firestore saat banyak laporan berfoto.
 * ===================================================================== */

window.PANTAULANGIT_CONFIG = {
  useFirebase: true,
  collection: "pantaulangit",
  docId: "state",
  reportsCollection: "laporan",
  localKey: "pantaulangit:v2",
  firebase: {
    apiKey: "AIzaSyDsl8F-cvuh89zRIuDehypWTNdJE6C4TaY",
    authDomain: "pantaulangit-986f6.firebaseapp.com",
    projectId: "pantaulangit-986f6",
    storageBucket: "pantaulangit-986f6.firebasestorage.app",
    messagingSenderId: "968305971128",
    appId: "1:968305971128:web:dcee00079ddef9996b894d",
  },
};

/* ---------- Adapter 1: localStorage (cadangan lokal) ---------- */
class LocalStorageAdapter {
  constructor(key) {
    this.key = key;
    this.name = "localStorage";
  }
  async load() {
    try {
      return JSON.parse(localStorage.getItem(this.key));
    } catch {
      return null;
    }
  }
  async save(state) {
    try {
      localStorage.setItem(this.key, JSON.stringify(state));
    } catch (e) {
      console.warn("localStorage penuh", e);
    }
  }
  subscribe() {
    return () => {};
  }
}

/* ---------- Adapter 2: Firebase Firestore (1 dokumen per laporan) ---------- */
class FirestoreAdapter {
  constructor(cfg) {
    this.cfg = cfg;
    this.name = "Firestore";
    this.db = null;
    this.stateRef = null;
    this.reportsRef = null;
    this.knownIds = new Set();
  }

  async init() {
    const load = (src) =>
      new Promise((ok, err) => {
        const s = document.createElement("script");
        s.src = src;
        s.onload = ok;
        s.onerror = err;
        document.head.appendChild(s);
      });
    const v = "10.12.2";
    await load(
      `https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`,
    );
    await load(
      `https://www.gstatic.com/firebasejs/${v}/firebase-firestore-compat.js`,
    );
    if (!firebase.apps.length) firebase.initializeApp(this.cfg.firebase);

    this.db = firebase.firestore();
    this.stateRef = this.db.collection(this.cfg.collection).doc(this.cfg.docId);
    this.reportsRef = this.db.collection(this.cfg.reportsCollection);
  }

  // Menggabungkan koleksi `laporan` + dokumen `pantaulangit/state` menjadi format state app.js
  _assemble(stateSnap, reportsSnap) {
    const meta = stateSnap.exists ? stateSnap.data() : {};
    const queue = [];
    const verified = [];
    const done = [];
    const rejected = [];
    const history = [];

    reportsSnap.forEach((doc) => {
      const d = { id: doc.id, ...doc.data() };
      if (d.status === "queue") queue.push(d);
      else if (d.status === "verified") verified.push(d);
      else if (d.status === "done") done.push(d);
      else if (d.status === "rejected") rejected.push(d);

      if (d.historyAction && d.historyAt) {
        history.push({
          action: d.historyAction,
          report: d,
          at: d.historyAt,
          order: d.historyOrder || 0,
        });
      }
    });

    queue.sort((a, b) => (a.queueOrder || 0) - (b.queueOrder || 0));
    history.sort((a, b) => a.order - b.order);

    return {
      queue,
      verified,
      done,
      rejected,
      history: history.map(({ action, report, at }) => ({
        action,
        report,
        at,
      })),
      broadcast: meta.broadcast || "",
    };
  }

  async load() {
    const [stateSnap, reportsSnap] = await Promise.all([
      this.stateRef.get(),
      this.reportsRef.get(),
    ]);
    this.knownIds = new Set(reportsSnap.docs.map((d) => d.id));
    return this._assemble(stateSnap, reportsSnap);
  }

  // Menyimpan setiap laporan sebagai dokumen terpisah dengan batch write
  async save(state) {
    const batch = this.db.batch();
    const activeIds = new Set();

    batch.set(
      this.stateRef,
      {
        broadcast: state.broadcast || "",
        updatedAt: Date.now(),
      },
      { merge: true },
    );

    const histMap = new Map();
    (state.history || []).forEach((h, idx) => {
      if (h.report && h.report.id) {
        histMap.set(h.report.id, {
          historyAction: h.action,
          historyAt: h.at,
          historyOrder: idx + 1,
        });
      }
    });

    const upsert = (item, status, extra = {}) => {
      if (!item || !item.id) return;
      activeIds.add(item.id);
      const hInfo = histMap.get(item.id) || {
        historyAction: null,
        historyAt: null,
        historyOrder: 0,
      };
      const payload = {
        ...item,
        status,
        ...extra,
        ...hInfo,
        updatedAt: Date.now(),
      };
      batch.set(this.reportsRef.doc(item.id), payload);
    };

    (state.queue || []).forEach((r, idx) =>
      upsert(r, "queue", { queueOrder: idx + 1 }),
    );
    (state.verified || []).forEach((r) => upsert(r, "verified"));
    (state.done || []).forEach((r) => upsert(r, "done"));
    (state.rejected || []).forEach((r) => upsert(r, "rejected"));

    // Hapus dokumen di Firestore yang sudah dibersihkan dari state lokal
    for (const oldId of this.knownIds) {
      if (!activeIds.has(oldId)) {
        batch.delete(this.reportsRef.doc(oldId));
      }
    }

    await batch.commit();
    this.knownIds = activeIds;
  }

  subscribe(callback) {
    let latestState = null;
    let latestReports = null;

    const emit = () => {
      if (!latestState || !latestReports) return;
      this.knownIds = new Set(latestReports.docs.map((d) => d.id));
      callback(this._assemble(latestState, latestReports));
    };

    const unsub1 = this.stateRef.onSnapshot((snap) => {
      latestState = snap;
      emit();
    });
    const unsub2 = this.reportsRef.onSnapshot((snap) => {
      latestReports = snap;
      emit();
    });

    return () => {
      unsub1();
      unsub2();
    };
  }
}

/* ---------- Pabrik adapter: dipanggil oleh app.js ---------- */
window.createStorageAdapter = async function () {
  const cfg = window.PANTAULANGIT_CONFIG;
  if (cfg.useFirebase) {
    try {
      const fs = new FirestoreAdapter(cfg);
      await fs.init();
      return fs;
    } catch (e) {
      console.warn("Firebase gagal, kembali ke localStorage:", e);
    }
  }
  return new LocalStorageAdapter(cfg.localKey);
};
