# ⛈️ PantauLangit — Pemantau Cuaca Ekstrem & Rute Aman Surabaya

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0B5C5E?style=for-the-badge&logo=github)](https://ardandiaryatama19.github.io/PantauLangit/)
[![Database](https://img.shields.io/badge/Database-Firebase_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Weather API](https://img.shields.io/badge/Weather-Open--Meteo_Live-2B7A78?style=for-the-badge)](https://open-meteo.com/)
[![Routing](https://img.shields.io/badge/Routing-OSRM_+_Dijkstra-7A5E86?style=for-the-badge)](http://project-osrm.org/)

**PantauLangit** adalah aplikasi web interaktif berbasis peta untuk pemantauan cuaca ekstrem *real-time* dan penentuan rute perjalanan teraman di Kota Surabaya (mendukung **SDG 11: Kota dan Permukiman Berkelanjutan** & **SDG 13: Penanganan Perubahan Iklim**).

Aplikasi ini dikembangkan sebagai proyek implementasi **Struktur Data & Algoritma** murni dalam JavaScript yang dipadukan dengan sinkronisasi *cloud database* multi-pengguna.

---

## ✨ Fitur Utama Berdasarkan Peran

### 1. 👥 Warga
* **Pencarian Rute Aman (*Safe Routing*):** Membandingkan jalur terpendek dengan jalur teraman mengikuti geometri jalan raya asli (OSRM), sekaligus menghindari kecamatan yang sedang mengalami cuaca ekstrem atau titik laporan bahaya aktif.
* **Pelaporan Warga dengan GPS & Foto Bukti:** Melaporkan kejadian lapangan (banjir, pohon tumbang, angin kencang, kabel putus) dengan penguncian koordinat GPS otomatis/manual serta kompresi foto bukti di sisi klien.
* **Pantau Kejadian Aktif & Siaran Darurat:** Melihat titik bahaya yang telah diverifikasi Admin beserta *banner* peringatan darurat *real-time*.

### 2. 🛡️ Admin
* **Verifikasi Antrean Laporan (FIFO):** Memeriksa laporan warga sesuai urutan masuk, menandai laporan berstatus **Darurat**, atau menolak laporan tidak valid.
* **Pembatalan Aksi (*Undo* via LIFO Stack):** Membatalkan keputusan verifikasi/penolakan terakhir dan mengembalikan laporan ke antrean terdepan.
* **Rekap Cuaca Kota (N-ary Tree & Rekursif):** Agregasi data suhu, curah hujan, dan kecepatan angin dari tingkat Kecamatan → Wilayah Surabaya → Kota Surabaya secara *post-order*.
* **Manajemen Cloud Database:** Tab khusus untuk memantau status koneksi Firestore, jumlah dokumen per status, sinkronisasi ulang, dan pembersihan data uji coba.
* **Lab Visualisasi Struktur Data:** Panel inspeksi langsung untuk melihat isi Linked List, Queue, Stack, Weighted Graph, Tree, dan Log operasi.

### 3. 👷 Petugas Lapangan
* **Urutan Kunjungan Terdekat:** Menghitung rute penanganan paling efisien dari pos awal petugas menggunakan algoritma Dijkstra dengan prioritas tinggi pada laporan berstatus **Darurat**.
* **Navigasi & Dokumentasi Penanganan:** Terhubung langsung ke Google Maps dan dilengkapi unggah foto bukti penyelesaian tugas.

---

## 🧠 Implementasi Struktur Data & Algoritma (`data-structures.js`)

Seluruh struktur data diimplementasikan secara mandiri (*from scratch*) tanpa pustaka eksternal:

| Struktur Data / Algoritma | Penerapan dalam Aplikasi | Kompleksitas |
| :--- | :--- | :---: |
| **Singly Linked List** | Menyimpan daftar kecamatan berstatus **Peringatan Dini Aktif** (Siaga/Bahaya) secara dinamis. | `O(n)` |
| **Queue (FIFO)** | Mengelola **Antrean Laporan Warga** menggunakan *linked node* (`front` & `rear`) agar laporan diproses adil sesuai urutan masuk. | `O(1)` |
| **Stack (LIFO)** | Mencatat **Riwayat Keputusan Admin** untuk mendukung fitur **Undo** aksi terakhir. | `O(1)` |
| **Weighted Graph + Dijkstra** | Memodelkan 15 kecamatan Surabaya dan 27 ruas penghubung untuk menghitung rute terpendek maupun rute teraman berbobot cuaca & laporan bahaya (dibantu **Min-Heap**). | `O((V + E) log V)` |
| **N-ary Tree + Rekursif** | Membentuk hierarki `Kota Surabaya → 5 Wilayah → 15 Kecamatan` dan menghitung rekap cuaca dari bawah ke atas menggunakan **Post-Order Traversal**. | `O(n)` |

---

## ☁️ Arsitektur Penyimpanan Cloud

* **Per-Document Storage (`laporan/{id}`):** Setiap laporan disimpan sebagai dokumen terpisah di koleksi `laporan` untuk menghindari batas ukuran maksimal 1 MB per dokumen Firestore saat banyak foto diunggah.
* **State & Broadcast (`pantaulangit/state`):** Menyimpan status siaran darurat lintas pengguna secara *real-time* melalui `onSnapshot`.
* **Fallback Otomatis:** Jika koneksi Firebase tidak tersedia, aplikasi otomatis beralih menggunakan `localStorage` browser.

---

## 📂 Struktur Direktori

```text
PantauLangit/
├── index.html            # Antarmuka utama, modal pratinjau foto, dan struktur layout
├── style.css             # Desain responsif (Desktop & Mobile Bottom Sheet) palet Neutral + Earth
├── app.js                # Logika peta Leaflet, integrasi Open-Meteo, OSRM, dan manajemen peran
├── data-structures.js    # Implementasi murni Linked List, Queue, Stack, MinHeap, Graph, Tree, Rekursif
├── firebase-config.js    # Adapter penyimpanan Firebase Firestore (per-dokumen) & localStorage
└── README.md             # Dokumentasi proyek
