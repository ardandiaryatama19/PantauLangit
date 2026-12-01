/* =====================================================================
 * app.js — PantauLangit (Enhanced + Per-Document Firestore & Admin DB)
 * Fitur: Cuaca Real-time Open-Meteo, Routing Jalan Raya OSRM + Dijkstra,
 * Upload Foto Bukti (Warga & Petugas), GPS Lokasi Saya, Broadcast Admin,
 * dan Panel Manajemen Database Firestore.
 * ===================================================================== */
(() => {
  "use strict";

  const SBY_CENTER = [-7.265, 112.745];
  const WILAYAH = [
    {
      nama: "Surabaya Pusat",
      kec: [
        { nama: "Genteng", lat: -7.257, lng: 112.741 },
        { nama: "Tegalsari", lat: -7.275, lng: 112.733 },
        { nama: "Bubutan", lat: -7.25, lng: 112.73 },
      ],
    },
    {
      nama: "Surabaya Timur",
      kec: [
        { nama: "Gubeng", lat: -7.278, lng: 112.751 },
        { nama: "Rungkut", lat: -7.317, lng: 112.774 },
        { nama: "Sukolilo", lat: -7.29, lng: 112.79 },
      ],
    },
    {
      nama: "Surabaya Barat",
      kec: [
        { nama: "Sukomanunggal", lat: -7.27, lng: 112.7 },
        { nama: "Tandes", lat: -7.253, lng: 112.685 },
        { nama: "Lakarsantri", lat: -7.315, lng: 112.65 },
      ],
    },
    {
      nama: "Surabaya Utara",
      kec: [
        { nama: "Kenjeran", lat: -7.23, lng: 112.78 },
        { nama: "Semampir", lat: -7.225, lng: 112.75 },
        { nama: "Krembangan", lat: -7.23, lng: 112.727 },
      ],
    },
    {
      nama: "Surabaya Selatan",
      kec: [
        { nama: "Wonokromo", lat: -7.305, lng: 112.735 },
        { nama: "Wiyung", lat: -7.315, lng: 112.7 },
        { nama: "Gayungan", lat: -7.33, lng: 112.73 },
      ],
    },
  ];
  const ALL = [];
  WILAYAH.forEach((w) =>
    w.kec.forEach((k) => ALL.push({ ...k, wilayah: w.nama })),
  );
  const BY_NAME = Object.fromEntries(ALL.map((k) => [k.nama, k]));

  const EDGE_LIST = [
    ["Genteng", "Tegalsari"],
    ["Genteng", "Bubutan"],
    ["Genteng", "Gubeng"],
    ["Genteng", "Semampir"],
    ["Tegalsari", "Wonokromo"],
    ["Tegalsari", "Gubeng"],
    ["Tegalsari", "Sukomanunggal"],
    ["Bubutan", "Krembangan"],
    ["Bubutan", "Sukomanunggal"],
    ["Bubutan", "Semampir"],
    ["Gubeng", "Sukolilo"],
    ["Gubeng", "Wonokromo"],
    ["Gubeng", "Rungkut"],
    ["Gubeng", "Kenjeran"],
    ["Rungkut", "Sukolilo"],
    ["Rungkut", "Wonokromo"],
    ["Sukolilo", "Kenjeran"],
    ["Kenjeran", "Semampir"],
    ["Semampir", "Krembangan"],
    ["Krembangan", "Tandes"],
    ["Tandes", "Sukomanunggal"],
    ["Sukomanunggal", "Lakarsantri"],
    ["Sukomanunggal", "Wiyung"],
    ["Lakarsantri", "Wiyung"],
    ["Wiyung", "Gayungan"],
    ["Wonokromo", "Gayungan"],
    ["Wonokromo", "Wiyung"],
  ];

  const LEVELS = [
    { label: "Aman", color: "#0B5C5E", text: "#FFFFFF" },
    { label: "Waspada", color: "#EBBB5F", text: "#2b2208" },
    { label: "Siaga", color: "#D9772B", text: "#FFFFFF" },
    { label: "Bahaya", color: "#B3261E", text: "#FFFFFF" },
  ];
  const WARN_LEVEL = 2;
  const JENIS = [
    "Hujan lebat",
    "Angin kencang",
    "Pohon tumbang",
    "Banjir / genangan",
    "Kabel listrik putus",
    "Lainnya",
  ];
  const BOUNDS = {
    latMin: -7.42,
    latMax: -7.14,
    lngMin: 112.58,
    lngMax: 112.88,
  };

  const DS = {
    warnings: new LinkedList(),
    graph: null,
    reports: new Queue(),
    tree: null,
    history: new Stack(),
  };

  const S = {
    role: localStorage.getItem("pantaulangit:role") || "warga",
    weather: {},
    source: "-",
    updatedAt: null,
    lists: { verified: [], done: [], rejected: [] },
    broadcast: "",
    pick: null,
    form: { jenis: JENIS[0], ket: "", foto: "" },
    donePhotos: {},
    routeForm: { from: "Tandes", to: "Gubeng" },
    route: null,
    base: "Genteng",
    visit: [],
    tab: "ll",
    lastDijkstra: null,
    rekapOrder: [],
    logs: [],
    sub: { warga: "rute", admin: "antrean", petugas: "tugas" },
    drawerOpen: false,
    sheetState: "normal",
    lastDbSync: null,
  };

  let map,
    layers = {},
    storage;

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const fmt = (n, d = 1) => Number(n).toFixed(d);
  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const clock = (d) =>
    new Date(d).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

  function haversine(a, b) {
    const R = 6371,
      r = (x) => (x * Math.PI) / 180;
    const dLa = r(b.lat - a.lat),
      dLn = r(b.lng - a.lng);
    const h =
      Math.sin(dLa / 2) ** 2 +
      Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLn / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function nearestKec(p) {
    let best = null,
      bd = Infinity;
    for (const k of ALL) {
      const d = haversine(p, k);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  }
  function log(struct, op, detail = "") {
    S.logs.unshift({ t: new Date(), struct, op, detail });
    if (S.logs.length > 120) S.logs.pop();
  }
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
  }
  const icons = () => window.lucide && lucide.createIcons();

  /* ---------------------------------------------------------------------
   * KOMPRESI FOTO OTOMATIS
   * ------------------------------------------------------------------- */
  function compressImage(file, maxW = 520, quality = 0.65) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /* ---------------------------------------------------------------------
   * ROUTING JALAN RAYA ASLI VIA OSRM
   * ------------------------------------------------------------------- */
  async function fetchRoadGeometry(nodeNames) {
    if (!nodeNames || nodeNames.length < 2) return [];
    const coords = nodeNames
      .map((n) => `${BY_NAME[n].lng},${BY_NAME[n].lat}`)
      .join(";");
    try {
      const res = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`,
      );
      const data = await res.json();
      if (data.code === "Ok" && data.routes && data.routes[0]) {
        return {
          latlngs: data.routes[0].geometry.coordinates.map((c) => [c[1], c[0]]),
          realKm: data.routes[0].distance / 1000,
          durationMin: Math.round(data.routes[0].duration / 60),
        };
      }
    } catch (e) {
      console.warn("OSRM fallback ke garis simpul:", e);
    }
    return {
      latlngs: nodeNames.map((n) => [BY_NAME[n].lat, BY_NAME[n].lng]),
      realKm: null,
      durationMin: null,
    };
  }

  /* ---------------------------------------------------------------------
   * CUACA REAL-TIME OPEN-METEO
   * ------------------------------------------------------------------- */
  function level(w) {
    if (w.rain >= 7.6 || w.wind >= 50) return 3;
    if (w.rain >= 2.5 || w.wind >= 30) return 2;
    if (w.rain >= 0.1 || w.wind >= 20) return 1;
    return 0;
  }

  function penalty(name) {
    const w = S.weather[name];
    if (!w) return 0;
    const activeReports = S.lists.verified.filter((r) => r.kec === name).length;
    return w.rain * 3 + Math.max(0, w.wind - 25) * 0.15 + activeReports * 4;
  }
  const wKm = (e) => e.km;
  const wSafe = (e, a, b) => e.km + (penalty(a) + penalty(b)) / 2;

  async function loadWeather() {
    setStatus("loading");
    try {
      const lat = ALL.map((k) => k.lat).join(",");
      const lng = ALL.map((k) => k.lng).join(",");
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
        `&current=temperature_2m,precipitation,wind_speed_10m&timezone=Asia%2FBangkok`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      const arr = Array.isArray(json) ? json : [json];
      arr.forEach((r, i) => {
        S.weather[ALL[i].nama] = {
          temp: r.current.temperature_2m,
          rain: r.current.precipitation,
          wind: r.current.wind_speed_10m,
        };
      });
      S.source = "api";
      log("API", "fetch", `Open-Meteo Real-Time: ${arr.length} kecamatan`);
    } catch (err) {
      ALL.forEach((k, i) => {
        S.weather[k.nama] = {
          temp: 29 + (i % 4),
          rain: 0,
          wind: 9 + (i % 5) * 2,
        };
      });
      S.source = "fallback";
      toast("Open-Meteo tidak terjangkau — memakai data cadangan");
    }
    S.updatedAt = new Date();
    applyWeather();
  }

  function simulate() {
    const pool = [...ALL].sort(() => Math.random() - 0.5).slice(0, 5);
    pool.forEach((k, i) => {
      S.weather[k.nama] = {
        temp: 24 + Math.random() * 2,
        rain: i < 2 ? 9 + Math.random() * 10 : 3 + Math.random() * 3,
        wind: i % 2 ? 32 + Math.random() * 20 : 12 + Math.random() * 8,
      };
    });
    S.source = "sim";
    S.updatedAt = new Date();
    log("API", "simulasi", "5 kecamatan diberi cuaca ekstrem");
    toast("Simulasi aktif: 5 kecamatan mengalami cuaca ekstrem");
    applyWeather();
  }

  function applyWeather() {
    ALL.forEach((k) => {
      const w = S.weather[k.nama];
      w.level = level(w);
      DS.tree.find(k.nama).data = { ...w };
    });
    syncWarnings();
    runRekap(true);
    S.route = null;
    layers.route && layers.route.clearLayers();
    renderAll();
  }

  function syncWarnings() {
    ALL.forEach((k) => {
      const w = S.weather[k.nama];
      const node = DS.warnings.find(k.nama);
      const data = { ...w, wilayah: k.wilayah };
      if (w.level >= WARN_LEVEL) {
        if (!node) {
          DS.warnings.append(k.nama, data);
          log("LinkedList", "append", `${k.nama} (hujan ${fmt(w.rain)} mm)`);
        } else DS.warnings.update(k.nama, data);
      } else if (node) {
        DS.warnings.remove(k.nama);
        log("LinkedList", "remove", `${k.nama} kembali aman`);
      }
    });
  }

  function runRekap(silent) {
    S.rekapOrder = [];
    rekapPostOrder(DS.tree.root, S.rekapOrder);
    if (!silent)
      log("Rekursif", "post-order", S.rekapOrder.length + " node dikunjungi");
  }

  function buildTree() {
    const t = new NaryTree("Kota Surabaya");
    WILAYAH.forEach((w) => {
      t.add("Kota Surabaya", w.nama, "wilayah");
      w.kec.forEach((k) =>
        t.add(w.nama, k.nama, "kecamatan", { temp: 0, rain: 0, wind: 0 }),
      );
    });
    return t;
  }
  function buildGraph() {
    const g = new Graph();
    ALL.forEach((k) => g.addNode(k.nama, k));
    EDGE_LIST.forEach(([a, b]) => {
      g.addEdge(a, b, {
        km: +(haversine(BY_NAME[a], BY_NAME[b]) * 1.35).toFixed(2),
      });
    });
    return g;
  }
  function pathStats(path) {
    let km = 0,
      rain = 0,
      lv = 0;
    path.forEach((n, i) => {
      const w = S.weather[n];
      rain += w.rain;
      lv = Math.max(lv, w.level);
      if (i > 0) km += DS.graph.edge(path[i - 1], n).km;
    });
    return { km, rain, lv };
  }

  /* ---------------------------------------------------------------------
   * PETA LEAFLET
   * ------------------------------------------------------------------- */
  function initMap() {
    map = L.map("map", {
      zoomControl: false,
      center: SBY_CENTER,
      zoom: window.innerWidth <= 900 ? 11 : 12,
      minZoom: 10,
      maxBounds: [
        [-7.65, 112.4],
        [-6.95, 113.05],
      ],
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    layers.weather = L.layerGroup().addTo(map);
    layers.reports = L.layerGroup().addTo(map);
    layers.route = L.layerGroup().addTo(map);
    layers.pick = L.layerGroup().addTo(map);

    map.on("click", (e) => {
      if (S.role !== "warga") return;
      const { lat, lng } = e.latlng;
      if (
        lat < BOUNDS.latMin ||
        lat > BOUNDS.latMax ||
        lng < BOUNDS.lngMin ||
        lng > BOUNDS.lngMax
      ) {
        toast("Titik di luar wilayah Kota Surabaya");
        return;
      }
      S.pick = { lat, lng };
      drawPick();
      if (S.sub.warga !== "lapor") {
        S.sub.warga = "lapor";
        renderPanel();
        icons();
      }
      const a = $("#f-lat"),
        b = $("#f-lng"),
        c = $("#f-kec");
      if (a) a.value = lat.toFixed(6);
      if (b) b.value = lng.toFixed(6);
      if (c) c.textContent = nearestKec(S.pick).nama;
    });
  }

  function drawPick() {
    layers.pick.clearLayers();
    if (!S.pick) return;
    L.marker([S.pick.lat, S.pick.lng], {
      icon: L.divIcon({
        className: "rpt-wrap",
        html: '<div class="rpt pick">+</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      }),
    }).addTo(layers.pick);
  }

  function renderWeatherLayer() {
    layers.weather.clearLayers();
    ALL.forEach((k) => {
      const w = S.weather[k.nama];
      if (!w) return;
      const c = LEVELS[w.level].color;
      L.circle([k.lat, k.lng], {
        radius: 1700,
        color: c,
        weight: 1,
        fillColor: c,
        fillOpacity: w.level >= 2 ? 0.22 : 0.1,
        className: w.level >= 2 ? "pulse-circle" : "",
        interactive: false,
      }).addTo(layers.weather);
      const m = L.marker([k.lat, k.lng], {
        icon: L.divIcon({
          className: "pin-wrap",
          iconSize: [34, 34],
          iconAnchor: [17, 36],
          popupAnchor: [0, -34],
          html: `<div class="pin" style="--c:${c};--t:${LEVELS[w.level].text}"><span>${fmt(w.rain)}</span></div>`,
        }),
      }).addTo(layers.weather);
      m.bindPopup(`<b style="font-size:13px">${esc(k.nama)}</b><br><span style="color:var(--mut)">${esc(k.wilayah)}</span><br>
      Suhu: <b>${fmt(w.temp)}°C</b><br>Hujan: <b>${fmt(w.rain)} mm</b><br>Angin: <b>${fmt(w.wind, 0)} km/j</b><br>
      Status: <b style="color:${c}">${LEVELS[w.level].label}</b>`);
    });
  }

  function reportIcon(txt, color, textColor = "#FFFFFF") {
    return L.divIcon({
      className: "rpt-wrap",
      html: `<div class="rpt" style="--c:${color};--t:${textColor}">${txt}</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
  }
  const reportPopup = (
    r,
  ) => `<b>${esc(r.jenis)}</b> ${r.urgent ? '<span style="color:#B3261E">[DARURAT]</span>' : ""}<br>${esc(r.ket)}<br>
  ${r.foto ? `<img src="${r.foto}" style="width:180px;height:100px;object-fit:cover;border-radius:8px;margin:6px 0;display:block" />` : ""}
  <span style="color:var(--mut)">${esc(r.kec)} · ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}</span>`;

  async function renderReportLayer() {
    layers.reports.clearLayers();
    if (S.role === "warga") {
      S.lists.verified.forEach((r) => {
        L.marker([r.lat, r.lng], { icon: reportIcon("!", "#B3261E") })
          .bindPopup(reportPopup(r))
          .addTo(layers.reports);
      });
    } else if (S.role === "admin") {
      DS.reports.toArray().forEach((r, i) => {
        L.marker([r.lat, r.lng], { icon: reportIcon(i + 1, "#7A5E86") })
          .bindPopup(reportPopup(r))
          .addTo(layers.reports);
      });
    } else if (S.role === "petugas") {
      computeVisit();
      S.visit.forEach((v, i) => {
        L.marker([v.report.lat, v.report.lng], {
          icon: reportIcon(i + 1, v.report.urgent ? "#B3261E" : "#0B5C5E"),
        })
          .bindPopup(reportPopup(v.report))
          .addTo(layers.reports);
      });
      if (S.visit.length) {
        const nodeSeq = [S.base];
        S.visit.forEach((v) => v.path.slice(1).forEach((n) => nodeSeq.push(n)));
        const road = await fetchRoadGeometry(nodeSeq);
        L.polyline(road.latlngs, {
          color: "#0B5C5E",
          weight: 4,
          opacity: 0.9,
          dashArray: "8 8",
        }).addTo(layers.reports);
        L.marker([BY_NAME[S.base].lat, BY_NAME[S.base].lng], {
          icon: reportIcon("S", "#EBBB5F", "#2b2208"),
        }).addTo(layers.reports);
      }
    }
  }

  function computeVisit() {
    const rem = [...S.lists.verified];
    let cur = S.base;
    const out = [];
    while (rem.length) {
      const res = DS.graph.dijkstra(cur, wSafe);
      let bi = 0,
        bd = Infinity;
      rem.forEach((r, i) => {
        const d = res.dist.get(r.kec) - (r.urgent ? 10 : 0);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      });
      const r = rem.splice(bi, 1)[0];
      const path = DS.graph.pathTo(res, r.kec);
      out.push({
        report: r,
        path,
        from: cur,
        cost: res.dist.get(r.kec),
        km: pathStats(path).km,
      });
      S.lastDijkstra = {
        mode: "Petugas (jarak + cuaca)",
        src: cur,
        dst: r.kec,
        res,
        path,
        cost: res.dist.get(r.kec),
      };
      cur = r.kec;
    }
    S.visit = out;
  }

  /* ---------------------------------------------------------------------
   * WARGA: Cari Rute Aman Mengikuti Jalan Raya
   * ------------------------------------------------------------------- */
  async function findRoute() {
    const { from, to } = S.routeForm;
    if (from === to) {
      toast("Asal dan tujuan sama");
      return;
    }
    toast("Menghitung rute aman & jalur jalan raya…");

    const rs = DS.graph.dijkstra(from, wSafe);
    const rf = DS.graph.dijkstra(from, wKm);
    const safe = DS.graph.pathTo(rs, to),
      fast = DS.graph.pathTo(rf, to);
    const same = JSON.stringify(safe) === JSON.stringify(fast);

    const [safeRoad, fastRoad] = await Promise.all([
      fetchRoadGeometry(safe),
      same ? Promise.resolve(null) : fetchRoadGeometry(fast),
    ]);

    const sStat = pathStats(safe);
    const fStat = pathStats(fast);
    if (safeRoad.realKm) sStat.km = safeRoad.realKm;
    if (fastRoad && fastRoad.realKm) fStat.km = fastRoad.realKm;

    S.route = {
      from,
      to,
      safe,
      fast,
      same,
      sStat,
      fStat,
      etaMin: safeRoad.durationMin || Math.round(sStat.km * 2.5),
      cost: rs.dist.get(to),
      iter: rs.extracted,
      relaxed: rs.relaxed,
    };
    S.lastDijkstra = {
      mode: "Rute Aman (jarak + cuaca)",
      src: from,
      dst: to,
      res: rs,
      path: safe,
      cost: rs.dist.get(to),
    };
    log("Graph", "dijkstra+OSRM", `${from} → ${to}: ${safe.join(" → ")}`);

    layers.route.clearLayers();
    const ll = (n) => [BY_NAME[n].lat, BY_NAME[n].lng];
    if (!same && fastRoad) {
      L.polyline(fastRoad.latlngs, {
        color: "#7A5E86",
        weight: 4,
        dashArray: "6 8",
        opacity: 0.85,
      }).addTo(layers.route);
    }
    L.polyline(safeRoad.latlngs, {
      color: "#ffffff",
      weight: 9,
      opacity: 0.95,
    }).addTo(layers.route);
    L.polyline(safeRoad.latlngs, {
      color: "#0B5C5E",
      weight: 5,
      opacity: 1,
    }).addTo(layers.route);
    [from, to].forEach((n, i) =>
      L.marker(ll(n), { icon: reportIcon(i ? "B" : "A", "#7A5E86") }).addTo(
        layers.route,
      ),
    );

    const bounds = L.latLngBounds(safeRoad.latlngs);
    map.fitBounds(bounds, {
      paddingTopLeft: [window.innerWidth > 900 ? 430 : 20, 90],
      paddingBottomRight: [30, window.innerWidth > 900 ? 30 : 260],
    });
    renderPanel();
    renderDrawer();
    icons();
  }

  /* ---------------------------------------------------------------------
   * LAPORAN WARGA
   * ------------------------------------------------------------------- */
  function useMyGPS() {
    if (!navigator.geolocation) {
      toast("Browser tidak mendukung GPS");
      return;
    }
    toast("Mengambil lokasi GPS Anda…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        if (
          lat < BOUNDS.latMin ||
          lat > BOUNDS.latMax ||
          lng < BOUNDS.lngMin ||
          lng > BOUNDS.lngMax
        ) {
          toast(
            "Lokasi GPS Anda berada di luar Surabaya, silakan klik peta manual",
          );
          return;
        }
        S.pick = { lat, lng };
        drawPick();
        map.flyTo([lat, lng], 15);
        renderPanel();
        icons();
        toast("Koordinat GPS berhasil dikunci!");
      },
      () => toast("Gagal mengakses GPS. Pastikan izin lokasi aktif."),
    );
  }

  function submitReport() {
    if (!S.pick) {
      toast("Klik titik lokasi di peta atau gunakan GPS");
      return;
    }
    if (!S.form.ket.trim()) {
      toast("Isi keterangan laporan");
      return;
    }
    const r = {
      id: uid(),
      lat: +S.pick.lat.toFixed(6),
      lng: +S.pick.lng.toFixed(6),
      jenis: S.form.jenis,
      ket: S.form.ket.trim().slice(0, 240),
      foto: S.form.foto || "",
      urgent: false,
      waktu: new Date().toISOString(),
      kec: nearestKec(S.pick).nama,
    };
    DS.reports.enqueue(r);
    log(
      "Queue",
      "enqueue",
      `${r.jenis} @ ${r.kec} (foto=${r.foto ? "Ya" : "Tidak"})`,
    );
    S.pick = null;
    S.form.ket = "";
    S.form.foto = "";
    layers.pick.clearLayers();
    save();
    renderAll();
    toast("Laporan terkirim — masuk antrean verifikasi admin");
  }

  function decide(action, isUrgent = false) {
    const r = DS.reports.dequeue();
    if (!r) return;
    r.urgent = isUrgent;
    DS.history.push({ action, report: r, at: new Date().toISOString() });
    if (action === "verify") S.lists.verified.push(r);
    else S.lists.rejected.push(r);
    log("Queue", "dequeue", `${r.jenis} @ ${r.kec}`);
    log(
      "Stack",
      "push",
      `${action === "verify" ? "VERIFIKASI" : "TOLAK"} ${r.id}`,
    );
    save();
    renderAll();
    toast(
      action === "verify"
        ? "Laporan diverifikasi & diteruskan ke petugas"
        : "Laporan ditolak",
    );
  }

  function undo() {
    const rec = DS.history.pop();
    if (!rec) return;
    const id = rec.report.id;
    ["verified", "done", "rejected"].forEach((k) => {
      S.lists[k] = S.lists[k].filter((x) => x.id !== id);
    });
    DS.reports.restoreFront(rec.report);
    log("Stack", "pop", `Undo ${rec.action} ${id}`);
    save();
    renderAll();
    toast("Aksi terakhir dibatalkan");
  }

  function finishReport(id) {
    const r = S.lists.verified.find((x) => x.id === id);
    if (!r) return;
    r.doneFoto = S.donePhotos[id] || "";
    r.doneAt = new Date().toISOString();
    delete S.donePhotos[id];
    S.lists.verified = S.lists.verified.filter((x) => x.id !== id);
    S.lists.done.push(r);
    log("Petugas", "selesai", `${r.jenis} @ ${r.kec}`);
    save();
    renderAll();
    toast("Laporan ditandai selesai ditangani");
  }

  function seedSamples() {
    const samples = [
      ["Hujan lebat", "Genangan setinggi betis di depan pasar"],
      ["Pohon tumbang", "Pohon angsana tumbang menutup satu lajur jalan"],
      ["Angin kencang", "Baliho miring membahayakan pengendara motor"],
      [
        "Banjir / genangan",
        "Underpass tergenang ±30 cm, motor harap putar balik",
      ],
    ];
    for (let i = 0; i < 4; i++) {
      const k = ALL[Math.floor(Math.random() * ALL.length)];
      const p = {
        lat: k.lat + (Math.random() - 0.5) * 0.012,
        lng: k.lng + (Math.random() - 0.5) * 0.012,
      };
      DS.reports.enqueue({
        id: uid(),
        lat: +p.lat.toFixed(6),
        lng: +p.lng.toFixed(6),
        jenis: samples[i][0],
        ket: samples[i][1],
        foto: "",
        urgent: false,
        waktu: new Date().toISOString(),
        kec: nearestKec(p).nama,
      });
    }
    save();
    renderAll();
    toast("4 laporan contoh ditambahkan ke antrean");
  }

  /* ---------------------------------------------------------------------
   * PENYIMPANAN & OPERASI DATABASE
   * ------------------------------------------------------------------- */
  const snapshot = () => ({
    queue: DS.reports.toArray(),
    history: DS.history.toArray(),
    verified: S.lists.verified,
    done: S.lists.done,
    rejected: S.lists.rejected,
    broadcast: S.broadcast,
  });
  function hydrate(d) {
    if (!d) return;
    DS.reports = Queue.from(d.queue || []);
    DS.history = Stack.from(d.history || []);
    S.lists.verified = d.verified || [];
    S.lists.done = d.done || [];
    S.lists.rejected = d.rejected || [];
    S.broadcast = d.broadcast || "";
    S.lastDbSync = new Date();
  }
  async function save() {
    if (!storage) return;
    await storage.save(snapshot());
    S.lastDbSync = new Date();
    if (S.role === "admin" && S.sub.admin === "database") {
      renderPanel();
      icons();
    }
  }
  async function reloadDatabase() {
    if (!storage) return;
    toast("Menyinkronkan data dari cloud…");
    const d = await storage.load();
    hydrate(d);
    log("Database", "sync", `${storage.name} dimuat ulang`);
    renderAll();
    toast("Database berhasil disinkronkan!");
  }
  async function clearAllDatabase() {
    if (
      !confirm(
        "Hapus seluruh dokumen laporan di database (Antrean, Terverifikasi, Selesai, Ditolak)?",
      )
    )
      return;
    DS.reports = new Queue();
    DS.history = new Stack();
    S.lists = { verified: [], done: [], rejected: [] };
    S.broadcast = "";
    log("Database", "purge", "Seluruh dokumen laporan dibersihkan");
    await save();
    renderAll();
    toast("Seluruh dokumen laporan berhasil dihapus");
  }

  /* ---------------------------------------------------------------------
   * RENDER UI
   * ------------------------------------------------------------------- */
  function setStatus(kind) {
    const chip = $("#statusChip");
    const map_ = {
      loading: ["", "Memuat cuaca…"],
      api: ["live", "LIVE · Open-Meteo"],
      sim: ["sim", "MODE SIMULASI"],
      fallback: ["fb", "DATA CADANGAN"],
    };
    const [cls, txt] = map_[kind] || map_.loading;
    chip.className = "chip " + cls;
    chip.innerHTML = `<i class="dot"></i><span>${txt}</span>`;
  }

  function renderBroadcast() {
    const bar = $("#broadcastBar");
    if (S.broadcast) {
      bar.hidden = false;
      $("#broadcastText").textContent = "PERINGATAN DARURAT: " + S.broadcast;
    } else {
      bar.hidden = true;
    }
  }

  function renderWeatherCard() {
    const el = $("#wcard");
    const agg = DS.tree.root.agg;
    if (!S.updatedAt || !agg) {
      el.innerHTML = '<div class="muted">Memuat data cuaca…</div>';
      return;
    }
    const warns = DS.warnings.toArray();
    el.innerHTML = `
    <div class="head"><b>Cuaca Kota Surabaya</b><span class="tag">${clock(S.updatedAt)}</span></div>
    <div class="big"><b>${fmt(agg.avgTemp)}°C</b><span>rata-rata · hujan Σ ${fmt(agg.rain)} mm · angin ${fmt(agg.avgWind, 0)} km/j</span></div>
    <div class="legend">${LEVELS.map((l) => `<span><i style="background:${l.color}"></i>${l.label}</span>`).join("")}</div>
    <div class="head"><b>Peringatan Dini Aktif</b><span class="tag">${DS.warnings.size} kecamatan</span></div>
    <div class="warn-list">
      ${
        warns.length
          ? warns
              .map(
                (n) => `
        <div class="warn-item" style="--c:${LEVELS[n.data.level].color}" data-action="fly" data-lat="${BY_NAME[n.key].lat}" data-lng="${BY_NAME[n.key].lng}">
          <div><b>${esc(n.key)}</b><small>${fmt(n.data.rain)} mm · ${fmt(n.data.wind, 0)} km/j</small></div>
          <span class="lv">${LEVELS[n.data.level].label}</span>
        </div>`,
              )
              .join("")
          : '<div class="muted">Seluruh kecamatan dalam kondisi aman. ✅</div>'
      }
    </div>
    <div class="w-actions">
      <button class="btn ghost sm" style="flex:1" data-action="refresh"><i data-lucide="refresh-cw"></i>Segarkan</button>
      ${S.role === "admin" ? `<button class="btn ghost sm" style="flex:1" data-action="simulate"><i data-lucide="zap"></i>Simulasi Ekstrem</button>` : ""}
    </div>`;
  }

  const kecOptions = (sel) =>
    WILAYAH.map(
      (w) =>
        `<optgroup label="${w.nama}">${w.kec.map((k) => `<option ${k.nama === sel ? "selected" : ""}>${k.nama}</option>`).join("")}</optgroup>`,
    ).join("");

  function routeResultHTML() {
    const r = S.route;
    if (!r) return "";
    const line = (p) =>
      `<div class="route-line">${p.map((n, i) => `${i ? '<span class="ar">›</span>' : ""}<span class="n ${S.weather[n].level >= WARN_LEVEL ? "hot" : ""}">${esc(n)}</span>`).join("")}</div>`;
    return `<div class="card">
    <h3><i data-lucide="shield-check"></i>Hasil Rute Aman<span class="tag">~${r.etaMin} mnt</span></h3>
    ${line(r.safe)}
    <div class="cmp">
      <div class="safe"><b>● Rute Aman</b>${fmt(r.sStat.km)} km<br>Hujan Σ ${fmt(r.sStat.rain)} mm<br>Status: ${LEVELS[r.sStat.lv].label}</div>
      <div class="fast"><b>┄ Rute Terpendek</b>${fmt(r.fStat.km)} km<br>Hujan Σ ${fmt(r.fStat.rain)} mm<br>Status: ${LEVELS[r.fStat.lv].label}</div>
    </div>
    <div class="alert-note good">Jalur telah disesuaikan mengikuti jalan raya sebenarnya dan menghindari titik bahaya terverifikasi.</div>
  </div>`;
  }

  function renderWarga() {
    const q = DS.reports.size;
    const ver = S.lists.verified;
    return `
  <div class="sub" data-sub="rute">
    <div class="card">
      <h3><i data-lucide="route"></i>Cari Rute Aman</h3>
      <p class="hint">Menghindari titik hujan ekstrem &amp; kejadian bahaya terverifikasi.</p>
      <div class="row2">
        <div><label class="f">Asal</label><select class="sel" id="r-from">${kecOptions(S.routeForm.from)}</select></div>
        <div><label class="f">Tujuan</label><select class="sel" id="r-to">${kecOptions(S.routeForm.to)}</select></div>
      </div>
      <div class="btn-row" style="margin-top:10px">
        <button class="btn" data-action="route"><i data-lucide="navigation"></i>Cari Rute Aman</button>
        <button class="btn ghost" style="flex:0 0 auto;width:auto" data-action="clearRoute" title="Hapus rute"><i data-lucide="eraser"></i></button>
      </div>
    </div>
    ${routeResultHTML()}
  </div>

  <div class="sub" data-sub="lapor">
    <div class="card">
      <h3><i data-lucide="megaphone"></i>Lapor Cuaca Ekstrem</h3>
      <button class="btn ghost sm" style="width:100%;margin-bottom:8px" data-action="gps"><i data-lucide="crosshair"></i>Gunakan Lokasi GPS Saya</button>
      <div class="row2">
        <div><label class="f">Latitude</label><input class="in" id="f-lat" readonly placeholder="klik peta / GPS" value="${S.pick ? S.pick.lat.toFixed(6) : ""}"></div>
        <div><label class="f">Longitude</label><input class="in" id="f-lng" readonly placeholder="klik peta / GPS" value="${S.pick ? S.pick.lng.toFixed(6) : ""}"></div>
      </div>
      <p class="hint" style="margin:6px 0">Kecamatan terdekat: <b id="f-kec" style="color:var(--txt)">${S.pick ? nearestKec(S.pick).nama : "—"}</b></p>
      <div class="stack">
        <div><label class="f">Jenis kejadian</label><select class="sel" id="f-jenis">${JENIS.map((j) => `<option ${j === S.form.jenis ? "selected" : ""}>${j}</option>`).join("")}</select></div>
        <div>
          <label class="f">Foto Bukti Asli (Wajib/Disarankan)</label>
          <label class="file-box"><i data-lucide="camera"></i><span>${S.form.foto ? "Ganti Foto Bukti" : "Ambil / Unggah Foto Kejadian"}</span><input type="file" id="f-foto" accept="image/*" capture="environment" /></label>
          ${S.form.foto ? `<img src="${S.form.foto}" class="photo-preview" data-action="viewPhoto" data-src="${S.form.foto}" />` : ""}
        </div>
        <div><label class="f">Keterangan</label><textarea class="ta" id="f-ket" maxlength="240" placeholder="Contoh: banjir 30 cm depan stasiun…">${esc(S.form.ket)}</textarea></div>
        <button class="btn" data-action="submit"><i data-lucide="send"></i>Kirim Laporan ke Admin</button>
      </div>
    </div>
    <p class="muted" style="text-align:center">Antrean saat ini: <b style="color:var(--txt)">${q}</b> menunggu verifikasi.</p>
  </div>

  <div class="sub" data-sub="pantau">
    <div class="card">
      <h3><i data-lucide="alert-triangle"></i>Kejadian Terverifikasi<span class="tag">${ver.length} Aktif</span></h3>
      ${
        ver.length
          ? ver
              .map(
                (r) => `
        <div class="rcard" style="margin-bottom:8px">
          <div class="top"><b>${esc(r.jenis)}</b>${r.urgent ? '<span class="badge" style="background:#B3261E;margin-left:auto">DARURAT</span>' : `<span class="tag" style="margin-left:auto">${esc(r.kec)}</span>`}</div>
          <p>${esc(r.ket)}</p>
          ${r.foto ? `<img src="${r.foto}" class="photo-preview" data-action="viewPhoto" data-src="${r.foto}" />` : ""}
          <div class="btn-row" style="margin-top:8px">
            <button class="btn ghost sm" style="width:100%" data-action="fly" data-lat="${r.lat}" data-lng="${r.lng}"><i data-lucide="map-pin"></i>Lihat di Peta</button>
          </div>
        </div>`,
              )
              .join("")
          : '<div class="muted">Belum ada laporan bahaya aktif dari warga.</div>'
      }
    </div>
  </div>`;
  }

  function treeHTML(n) {
    let meta = "";
    if (n.type === "kecamatan")
      meta = `${fmt(n.data.temp)}°C · ${fmt(n.data.rain)} mm · ${fmt(n.data.wind, 0)} km/j`;
    else if (n.agg)
      meta = `μ ${fmt(n.agg.avgTemp)}°C · Σ ${fmt(n.agg.rain)} mm`;
    const ord = S.rekapOrder.indexOf(n.name) + 1;
    const lv =
      n.type === "kecamatan" && n.data
        ? `<i style="width:8px;height:8px;border-radius:50%;background:${LEVELS[n.data.level || 0].color}"></i>`
        : "";
    return `<li><span class="tn ${n.type}">${lv}<b>${esc(n.name)}</b><small>${meta}</small>${ord ? `<span class="ord">#${ord}</span>` : ""}</span>
    ${n.children.length ? `<ul class="tree">${n.children.map(treeHTML).join("")}</ul>` : ""}</li>`;
  }

  function renderAdmin() {
    const a = DS.tree.root.agg;
    const arr = DS.reports.toArray();
    const front = arr[0];
    const hist = DS.history.toArray().reverse();
    const rep = (r) =>
      `<div class="meta">${esc(r.kec)} · ${r.lat.toFixed(5)}, ${r.lng.toFixed(5)} · ${clock(r.waktu)}</div>`;

    const allDocs = [
      ...arr.map((r) => ({ ...r, _status: "Antrean", _col: "#7A5E86" })),
      ...S.lists.verified.map((r) => ({
        ...r,
        _status: "Terverifikasi",
        _col: "#0B5C5E",
      })),
      ...S.lists.done.map((r) => ({
        ...r,
        _status: "Selesai",
        _col: "#2e7d32",
      })),
      ...S.lists.rejected.map((r) => ({
        ...r,
        _status: "Ditolak",
        _col: "#B3261E",
      })),
    ].sort((x, y) => (y.waktu || "").localeCompare(x.waktu || ""));

    const adapterName = storage ? storage.name : "Memuat...";
    const isCloud = adapterName === "Firestore";

    return `
  <div class="sub" data-sub="antrean">
    <div class="card">
      <h3><i data-lucide="list-ordered"></i>Antrean Verifikasi<span class="tag">${arr.length} laporan</span></h3>
      ${
        front
          ? `
        <div class="rcard front">
          <div class="top"><span class="num">1</span><b>${esc(front.jenis)}</b><span class="tag" style="margin-left:auto">Berikutnya</span></div>
          <p>${esc(front.ket)}</p>${rep(front)}
          ${front.foto ? `<img src="${front.foto}" class="photo-preview" data-action="viewPhoto" data-src="${front.foto}" />` : '<div class="muted" style="font-size:11px;margin-top:4px">(Tanpa lampiran foto)</div>'}
          <div class="btn-row" style="margin-top:10px">
            <button class="btn ok sm" data-action="verify"><i data-lucide="check"></i>Verifikasi</button>
            <button class="btn bad sm" data-action="verifyUrgent" title="Tandai darurat"><i data-lucide="siren"></i>Darurat</button>
            <button class="btn ghost sm" data-action="reject"><i data-lucide="x"></i>Tolak</button>
          </div>
        </div>
        ${arr
          .slice(1)
          .map(
            (r, i) =>
              `<div class="mini"><span class="num" style="width:22px;height:22px">${i + 2}</span><span class="grow">${esc(r.jenis)} — ${esc(r.kec)}</span><button data-action="fly" data-lat="${r.lat}" data-lng="${r.lng}">Peta</button></div>`,
          )
          .join("")}`
          : '<div class="muted">Antrean kosong. Laporan warga akan muncul di sini sesuai urutan masuk.</div>'
      }
      <button class="btn ghost sm" style="margin-top:10px;width:100%" data-action="seed"><i data-lucide="flask-conical"></i>Tambah 4 laporan contoh (demo)</button>
    </div>

    <div class="card">
      <h3><i data-lucide="radio"></i>Siaran Peringatan Darurat<span class="tag">Broadcast</span></h3>
      <div class="stack">
        <input class="in" id="b-msg" placeholder="Contoh: Hindari Jl. Ahmad Yani banjir 40cm" value="${esc(S.broadcast)}" />
        <div class="btn-row">
          <button class="btn bad sm" data-action="setBroadcast"><i data-lucide="megaphone"></i>Siarkan ke Warga</button>
          ${S.broadcast ? `<button class="btn ghost sm" data-action="clearBroadcast">Matikan</button>` : ""}
        </div>
      </div>
    </div>
  </div>

  <div class="sub" data-sub="rekap">
    <div class="card">
      <h3><i data-lucide="network"></i>Rekap Cuaca Kota<span class="tag">Ringkasan</span></h3>
      <div class="kpi-grid">
        <div class="kpi"><small>Rata-rata suhu</small><b>${fmt(a.avgTemp)}<i>°C</i></b></div>
        <div class="kpi"><small>Total hujan</small><b>${fmt(a.rain)}<i>mm</i></b></div>
        <div class="kpi"><small>Rata-rata angin</small><b>${fmt(a.avgWind, 0)}<i>km/j</i></b></div>
        <div class="kpi"><small>Peringatan aktif</small><b>${DS.warnings.size}<i>kec.</i></b></div>
      </div>
      <table class="tbl"><thead><tr><th>Wilayah</th><th class="r">Suhu μ</th><th class="r">Hujan Σ</th></tr></thead><tbody>
        ${DS.tree.root.children.map((w) => `<tr><td>${esc(w.name)}</td><td class="r">${fmt(w.agg.avgTemp)}°</td><td class="r">${fmt(w.agg.rain)} mm</td></tr>`).join("")}
      </tbody></table>
      <button class="btn" style="margin:10px 0" data-action="rekap"><i data-lucide="calculator"></i>Hitung Ulang Rekap</button>
      <ul class="tree root">${treeHTML(DS.tree.root)}</ul>
    </div>
  </div>

  <div class="sub" data-sub="riwayat">
    <div class="card">
      <h3><i data-lucide="history"></i>Riwayat Aksi<span class="tag">${hist.length} aksi</span></h3>
      <button class="btn ghost" style="margin-bottom:10px" data-action="undo" ${hist.length ? "" : "disabled"}><i data-lucide="undo-2"></i>Undo Aksi Terakhir</button>
      ${
        hist.length
          ? hist
              .slice(0, 8)
              .map(
                (h, i) => `<div class="mini">
          <span class="badge" style="background:${h.action === "verify" ? "#0B5C5E" : "#B3261E"}">${h.action === "verify" ? "VERIFIKASI" : "TOLAK"}</span>
          <span class="grow">${esc(h.report.jenis)} — ${esc(h.report.kec)}</span>${i === 0 ? '<span class="tag">Terbaru</span>' : ""}</div>`,
              )
              .join("")
          : '<div class="muted">Belum ada aksi verifikasi.</div>'
      }
    </div>
  </div>

  <div class="sub" data-sub="database">
    <div class="card">
      <h3><i data-lucide="hard-drive"></i>Status Cloud Database<span class="tag" style="background:${isCloud ? "rgba(11,92,94,0.16);color:#0B5C5E" : "rgba(235,187,95,0.35);color:#5a4108"}">${esc(adapterName)}</span></h3>
      <p class="hint">Setiap laporan disimpan sebagai <b>1 dokumen terpisah</b> di koleksi <code>laporan</code> (maks. 1 MB per dokumen) untuk mencegah batas ukuran penuh.</p>
      <div class="kpi-grid">
        <div class="kpi"><small>Total Dokumen</small><b>${allDocs.length}<i>dok</i></b></div>
        <div class="kpi"><small>Antrean (Queue)</small><b>${arr.length}</b></div>
        <div class="kpi"><small>Terverifikasi</small><b>${S.lists.verified.length}</b></div>
        <div class="kpi"><small>Selesai / Ditolak</small><b>${S.lists.done.length}<i> / ${S.lists.rejected.length}</i></b></div>
      </div>
      <div class="muted" style="font-size:11.5px;margin-bottom:10px">Sinkronisasi terakhir: <b>${S.lastDbSync ? clock(S.lastDbSync) : "—"}</b></div>
      <div class="btn-row">
        <button class="btn ghost sm" data-action="dbReload"><i data-lucide="refresh-cw"></i>Muat Ulang</button>
        <button class="btn bad sm" data-action="dbClear" ${allDocs.length ? "" : "disabled"}><i data-lucide="trash-2"></i>Bersihkan Data</button>
      </div>
    </div>

    <div class="card">
      <h3><i data-lucide="table"></i>Koleksi Dokumen Laporan<span class="tag">${allDocs.length}</span></h3>
      ${
        allDocs.length
          ? allDocs
              .map(
                (d) => `
          <div class="rcard" style="margin-bottom:8px;padding:10px">
            <div class="top">
              <span class="badge" style="background:${d._col}">${d._status}</span>
              <b>${esc(d.jenis)}</b>
              <span class="tag" style="margin-left:auto">${esc(d.id)}</span>
            </div>
            <p style="margin:4px 0;font-size:12.5px">${esc(d.ket)}</p>
            <div class="meta" style="display:flex;align-items:center;justify-content:space-between">
              <span>${esc(d.kec)} · Foto: ${d.foto ? "Ada" : "Tidak"}</span>
              <button style="border:0;background:transparent;color:var(--teal);font-weight:800;font-size:11.5px" data-action="fly" data-lat="${d.lat}" data-lng="${d.lng}">Peta ›</button>
            </div>
          </div>`,
              )
              .join("")
          : '<div class="muted">Belum ada dokumen laporan di database.</div>'
      }
    </div>
  </div>`;
  }

  function renderPetugas() {
    computeVisit();
    const v = S.visit;
    const totalKm = v.reduce((s, x) => s + x.km, 0);
    return `
  <div class="sub" data-sub="tugas">
    <div class="card">
      <h3><i data-lucide="flag"></i>Rute Kunjungan Terdekat</h3>
      <label class="f">Pos awal petugas</label>
      <select class="sel" id="p-base">${kecOptions(S.base)}</select>
      <div class="kpi-grid" style="margin:10px 0 0">
        <div class="kpi"><small>Tugas aktif</small><b>${S.lists.verified.length}</b></div>
        <div class="kpi"><small>Estimasi jarak</small><b>${fmt(totalKm)}<i>km</i></b></div>
      </div>
    </div>
    <div class="card">
      <h3><i data-lucide="clipboard-list"></i>Daftar Tugas Lapangan<span class="tag">${v.length}</span></h3>
      ${
        v.length
          ? v
              .map(
                (x, i) => `
        <div class="rcard ${i === 0 ? "front" : ""}" style="margin-bottom:10px">
          <div class="top">
            <span class="num">${i + 1}</span>
            <b>${esc(x.report.jenis)}</b>
            ${x.report.urgent ? '<span class="badge" style="background:#B3261E;margin-left:auto">DARURAT</span>' : `<span class="tag" style="margin-left:auto">${esc(x.report.kec)}</span>`}
          </div>
          <p>${esc(x.report.ket)}</p>
          ${x.report.foto ? `<img src="${x.report.foto}" class="photo-preview" data-action="viewPhoto" data-src="${x.report.foto}" />` : ""}
          <div style="margin:8px 0">
            <label class="file-box"><i data-lucide="camera"></i><span>${S.donePhotos[x.report.id] ? "Foto Penanganan Siap" : "Foto Bukti Penanganan"}</span><input type="file" data-done-id="${x.report.id}" accept="image/*" capture="environment" /></label>
          </div>
          <div class="btn-row">
            <a class="btn ghost sm" style="text-decoration:none;flex:1" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${x.report.lat},${x.report.lng}"><i data-lucide="map"></i>Google Maps</a>
            <button class="btn ok sm" style="flex:0 0 auto" data-action="finish" data-id="${x.report.id}"><i data-lucide="check-check"></i>Selesai</button>
          </div>
        </div>`,
              )
              .join("")
          : '<div class="muted">Belum ada tugas. Menunggu verifikasi dari Admin.</div>'
      }
    </div>
  </div>

  <div class="sub" data-sub="selesai">
    <div class="card">
      <h3><i data-lucide="check-circle"></i>Arsip Penanganan Selesai<span class="tag">${S.lists.done.length}</span></h3>
      ${
        S.lists.done.length
          ? S.lists.done
              .slice()
              .reverse()
              .map(
                (r) => `
        <div class="rcard" style="margin-bottom:8px">
          <div class="top"><b>${esc(r.jenis)}</b><span class="tag" style="margin-left:auto">${esc(r.kec)}</span></div>
          <p>${esc(r.ket)}</p>
          ${r.doneFoto ? `<img src="${r.doneFoto}" class="photo-preview" data-action="viewPhoto" data-src="${r.doneFoto}" />` : ""}
        </div>`,
              )
              .join("")
          : '<div class="muted">Belum ada laporan yang selesai ditangani.</div>'
      }
    </div>
  </div>`;
  }

  const SUBS = {
    warga: [
      ["rute", "Rute Aman", "route"],
      ["lapor", "Lapor", "megaphone"],
      ["pantau", "Kejadian", "alert-triangle"],
    ],
    admin: [
      ["antrean", "Antrean", "list-ordered"],
      ["rekap", "Rekap", "network"],
      ["riwayat", "Riwayat", "history"],
      ["database", "Database", "hard-drive"],
    ],
    petugas: [
      ["tugas", "Tugas Aktif", "clipboard-list"],
      ["selesai", "Selesai", "check-circle"],
    ],
  };

  const GUIDE = {
    warga: [
      "Pilih asal & tujuan untuk rute mengikuti jalan raya.",
      "Gunakan GPS atau klik peta + foto bukti untuk melapor.",
      "Pantau titik bahaya terverifikasi di tab Kejadian.",
    ],
    admin: [
      "Periksa foto laporan warga lalu klik Verifikasi / Darurat.",
      "Siarkan peringatan darurat jika kondisi membahayakan.",
      "Pantau dokumen cloud Firestore di tab Database.",
    ],
    petugas: [
      "Datangi lokasi sesuai urutan prioritas.",
      "Unggah foto bukti penanganan sebelum klik Selesai.",
    ],
  };

  const ROLE_META = {
    warga: {
      title: "Dashboard Warga",
      sub: "Rute jalan raya teraman, pantau kejadian aktif, dan lapor dengan foto asli.",
    },
    admin: {
      title: "Dashboard Admin",
      sub: "Verifikasi laporan warga, pantau database cloud, dan siarkan peringatan.",
    },
    petugas: {
      title: "Dashboard Petugas",
      sub: "Tangani laporan terverifikasi dan dokumentasikan hasil lapangan.",
    },
  };

  function renderPanel() {
    const m = ROLE_META[S.role];
    $("#panelTitle").textContent = m.title;
    $("#panelSub").textContent = m.sub;
    const body = $("#panelBody");
    if (!DS.tree.root.agg) return;
    const scroll = body.scrollTop;
    const panelScroll = $("#panel").scrollTop;
    $("#panelSteps").innerHTML = GUIDE[S.role]
      .map((s) => `<li>${s}</li>`)
      .join("");
    const totalDocs =
      DS.reports.size +
      S.lists.verified.length +
      S.lists.done.length +
      S.lists.rejected.length;

    const tabs = SUBS[S.role]
      .map(([id, label, ic]) => {
        let badge = "";
        if (id === "antrean" && DS.reports.size)
          badge = `<em>${DS.reports.size}</em>`;
        if (id === "database" && totalDocs) badge = `<em>${totalDocs}</em>`;
        if (id === "pantau" && S.lists.verified.length)
          badge = `<em>${S.lists.verified.length}</em>`;
        if (id === "tugas" && S.lists.verified.length)
          badge = `<em>${S.lists.verified.length}</em>`;
        return `<button data-action="sub" data-sub="${id}" class="${S.sub[S.role] === id ? "on" : ""}"><i data-lucide="${ic}"></i>${label}${badge}</button>`;
      })
      .join("");
    $("#panelTabs").innerHTML = tabs;
    $("#panelTabs").style.display = tabs ? "flex" : "none";
    body.innerHTML =
      S.role === "warga"
        ? renderWarga()
        : S.role === "admin"
          ? renderAdmin()
          : renderPetugas();
    body.querySelectorAll(".sub").forEach((s) => {
      s.hidden = s.dataset.sub !== S.sub[S.role];
    });
    body.scrollTop = scroll;
    $("#panel").scrollTop = panelScroll;
    document
      .querySelectorAll("#roleSwitch button")
      .forEach((b) => b.classList.toggle("on", b.dataset.role === S.role));
  }

  /* ---------------------------------------------------------------------
   * LAB STRUKTUR DATA
   * ------------------------------------------------------------------- */
  const TABS = [
    ["ll", "Linked List", () => DS.warnings.size],
    ["queue", "Queue", () => DS.reports.size],
    ["stack", "Stack", () => DS.history.size],
    ["graph", "Graph", () => DS.graph.edgeCount],
    ["tree", "Tree", () => ALL.length],
    ["log", "Log", () => S.logs.length],
  ];
  function viewLL() {
    const arr = DS.warnings.toArray();
    return `<div class="ds-meta"><b>Singly Linked List</b> · size=${DS.warnings.size}</div>
    <div class="chain"><span class="cap">HEAD</span>${arr
      .map(
        (n) => `<span class="arrow">→</span>
      <div class="nodebox" style="--c:${LEVELS[n.data.level].color}"><b>${esc(n.key)}</b><small>${fmt(n.data.rain)}mm</small></div>`,
      )
      .join("")}
      <span class="arrow">→</span><span class="cap">NULL</span></div>`;
  }
  function viewQueue() {
    const arr = DS.reports.toArray();
    return `<div class="ds-meta"><b>Queue FIFO</b> · size=${arr.length}</div>
    <div class="chain"><span class="cap">FRONT</span>${arr.map((r, i) => `<div class="nodebox" style="--c:#7A5E86"><b>#${i + 1} ${esc(r.jenis)}</b><small>${esc(r.kec)}</small></div>`).join('<span class="arrow">←</span>') || '<span class="muted">(kosong)</span>'}<span class="cap">REAR</span></div>`;
  }
  function viewStack() {
    const arr = DS.history.toArray().reverse();
    return `<div class="ds-meta"><b>Stack LIFO</b> · size=${arr.length}</div>
    <div class="vstack"><span class="cap">TOP ↓</span>${arr.map((h, i) => `<div class="nodebox ${i === 0 ? "top" : ""}"><b>${h.action === "verify" ? "VERIFIKASI" : "TOLAK"} · ${esc(h.report.jenis)}</b><small>${esc(h.report.kec)}</small></div>`).join("") || '<span class="muted">(kosong)</span>'}<span class="cap">BOTTOM</span></div>`;
  }
  function viewGraph() {
    const d = S.lastDijkstra;
    const adj = [...DS.graph.adj.entries()]
      .map(
        ([k, es]) =>
          `<b>${esc(k)}</b>: ${es.map((e) => `${esc(e.to)}(${e.km})`).join(", ")}`,
      )
      .join("<br>");
    return `<div class="ds-meta"><b>Weighted Graph</b> · ${DS.graph.nodes.size} node · ${DS.graph.edgeCount} sisi</div>
    ${d ? `<div class="ds-meta"><b>Dijkstra:</b> ${esc(d.src)} → ${esc(d.dst)} (bobot ${fmt(d.cost)})</div>` : ""}
    <div class="adj">${adj}</div>`;
  }
  function viewTree() {
    return `<div class="ds-meta"><b>N-ary Tree</b> + <b>Rekursif Post-Order</b></div><ul class="tree root">${treeHTML(DS.tree.root)}</ul>`;
  }
  function viewLog() {
    return (
      S.logs
        .slice(0, 60)
        .map(
          (l) =>
            `<div class="logline"><time>${clock(l.t)}</time><span class="s">${l.struct}</span><span class="o">${l.op}</span><span>${esc(l.detail)}</span></div>`,
        )
        .join("") || '<div class="muted">Belum ada operasi.</div>'
    );
  }
  const VIEWS = {
    ll: viewLL,
    queue: viewQueue,
    stack: viewStack,
    graph: viewGraph,
    tree: viewTree,
    log: viewLog,
  };

  function renderDrawer() {
    const allowed = S.role === "admin";
    const open = S.drawerOpen && allowed;
    $("#dsBtn").hidden = !allowed;
    $("#dsBtn").classList.toggle("on", open);
    $("#drawer").classList.toggle("open", open);
    if (!open) return;
    $("#dsTabs").innerHTML = TABS.map(
      ([id, label, cnt]) =>
        `<button data-action="tab" data-tab="${id}" class="${S.tab === id ? "on" : ""}">${label}<em>${cnt()}</em></button>`,
    ).join("");
    $("#dsBody").innerHTML = VIEWS[S.tab]();
  }

  function renderAll() {
    renderBroadcast();
    renderWeatherCard();
    renderWeatherLayer();
    renderPanel();
    renderReportLayer();
    renderDrawer();
    setStatus(S.source);
    icons();
  }

  /* ---------------------------------------------------------------------
   * EVENT HANDLING
   * ------------------------------------------------------------------- */
  const ACTIONS = {
    role(el) {
      S.role = el.dataset.role;
      if (S.role !== "admin") S.drawerOpen = false;
      localStorage.setItem("pantaulangit:role", S.role);
      layers.route.clearLayers();
      layers.pick.clearLayers();
      S.pick = null;
      S.route = null;
      renderAll();
    },
    sub(el) {
      S.sub[S.role] = el.dataset.sub;
      renderPanel();
      icons();
    },
    sheet() {
      const p = $("#panel");
      if (S.sheetState === "normal") {
        p.classList.add("tall");
        p.classList.remove("min");
        S.sheetState = "tall";
      } else if (S.sheetState === "tall") {
        p.classList.remove("tall");
        p.classList.add("min");
        S.sheetState = "min";
      } else {
        p.classList.remove("min");
        S.sheetState = "normal";
      }
    },
    help: () => {
      $("#welcome").classList.add("open");
      icons();
    },
    closeWelcome() {
      $("#welcome").classList.remove("open");
      localStorage.setItem("pantaulangit:welcomed", "1");
    },
    refresh: () => loadWeather(),
    simulate: () => simulate(),
    route: () => findRoute(),
    clearRoute() {
      S.route = null;
      layers.route.clearLayers();
      renderPanel();
      icons();
    },
    gps: () => useMyGPS(),
    submit: () => submitReport(),
    verify: () => decide("verify", false),
    verifyUrgent: () => decide("verify", true),
    reject: () => decide("reject", false),
    undo: () => undo(),
    seed: () => seedSamples(),
    finish: (el) => finishReport(el.dataset.id),
    dbReload: () => reloadDatabase(),
    dbClear: () => clearAllDatabase(),
    rekap() {
      runRekap(false);
      renderAll();
      toast("Rekap cuaca dihitung ulang");
    },
    fly(el) {
      map.flyTo([+el.dataset.lat, +el.dataset.lng], 15, { duration: 0.8 });
    },
    tab(el) {
      S.tab = el.dataset.tab;
      renderDrawer();
    },
    drawer() {
      if (S.role !== "admin") return;
      S.drawerOpen = !S.drawerOpen;
      renderDrawer();
      icons();
    },
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
    recenter: () => map.flyTo(SBY_CENTER, window.innerWidth <= 900 ? 11 : 12),
    setBroadcast() {
      S.broadcast = ($("#b-msg").value || "").trim();
      save();
      renderAll();
      toast(
        S.broadcast
          ? "Peringatan darurat disiarkan ke seluruh warga!"
          : "Pesan kosong",
      );
    },
    clearBroadcast() {
      S.broadcast = "";
      save();
      renderAll();
      toast("Siaran darurat dimatikan");
    },
    viewPhoto(el) {
      $("#photoModalImg").src = el.dataset.src;
      $("#photoModal").classList.add("open");
      icons();
    },
    closePhoto: () => $("#photoModal").classList.remove("open"),
  };

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (el && ACTIONS[el.dataset.action]) ACTIONS[el.dataset.action](el);
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "f-ket") S.form.ket = e.target.value;
  });
  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (t.id === "f-jenis") S.form.jenis = t.value;
    if (t.id === "r-from") S.routeForm.from = t.value;
    if (t.id === "r-to") S.routeForm.to = t.value;
    if (t.id === "p-base") {
      S.base = t.value;
      renderPanel();
      renderReportLayer();
      renderDrawer();
      icons();
    }
    if (t.id === "f-foto" && t.files && t.files[0]) {
      toast("Memproses & mengompres foto…");
      S.form.foto = await compressImage(t.files[0]);
      renderPanel();
      icons();
    }
    if (t.dataset.doneId && t.files && t.files[0]) {
      toast("Memproses foto penanganan…");
      S.donePhotos[t.dataset.doneId] = await compressImage(t.files[0]);
      renderPanel();
      icons();
    }
  });

  async function init() {
    DS.tree = buildTree();
    DS.graph = buildGraph();
    initMap();

    storage = await createStorageAdapter();
    hydrate(await storage.load());
    storage.subscribe((remote) => {
      if (JSON.stringify(remote) === JSON.stringify(snapshot())) return;
      hydrate(remote);
      renderAll();
    });

    icons();
    if (!localStorage.getItem("pantaulangit:welcomed"))
      $("#welcome").classList.add("open");
    await loadWeather();
    setInterval(
      () => {
        if (S.source !== "sim") loadWeather();
      },
      10 * 60 * 1000,
    );
  }
  init();
})();
