# ⛈️ PantauLangit — Pemantau Cuaca Ekstrem & Rute Aman Surabaya

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-0B5C5E?style=for-the-badge&logo=github)](https://ardandiaryatama19.github.io/PantauLangit/)
[![Database](https://img.shields.io/badge/Database-Firebase_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Weather API](https://img.shields.io/badge/Weather-Open--Meteo_Live-2B7A78?style=for-the-badge)](https://open-meteo.com/)
[![Routing](https://img.shields.io/badge/Routing-OSRM_+_Dijkstra-7A5E86?style=for-the-badge)](http://project-osrm.org/)

**PantauLangit** adalah aplikasi web interaktif berbasis peta untuk pemantauan cuaca ekstrem *real-time* dan penentuan rute perjalanan teraman di Kota Surabaya (mendukung **SDG 11: Kota dan Permukiman Berkelanjutan** & **SDG 13: Penanganan Perubahan Iklim**).

Aplikasi ini dikembangkan sebagai proyek implementasi **Struktur Data & Algoritma** murni dalam JavaScript (*from scratch* tanpa pustaka struktur data eksternal) yang dipadukan dengan sinkronisasi *cloud database* multi-pengguna.

---

## 📋 Latar Belakang Proyek

### 1. Masalah (*Problem*)
- Cuaca ekstrem di wilayah perkotaan seperti Surabaya (hujan lebat, angin kencang, banjir genangan, hingga pohon tumbang) sering terjadi secara tiba-tiba dan berdampak langsung pada keselamatan pengguna jalan.
- Aplikasi navigasi konvensional umumnya hanya berfokus pada jarak terpendek atau kepadatan lalu lintas normal, tanpa memperhitungkan kondisi bahaya cuaca maupun laporan kejadian darurat di lapangan secara *real-time*.
- Proses pelaporan kendala lapangan oleh warga sering kali lambat ditindaklanjuti karena tidak adanya sistem antrean verifikasi yang terstruktur dan koordinasi rute penanganan bagi petugas lapangan.

### 2. Tujuan (*Objective*)
- Membangun sistem informasi geografis (SIG) berbasis web yang mampu memantau kondisi cuaca tiap kecamatan di Kota Surabaya secara *real-time*.
- Menyediakan fitur rekomendasi jalur perjalanan yang mempertimbangkan faktor keselamatan (menghindari zona cuaca ekstrem dan titik laporan bahaya aktif).
- Mengimplementasikan konsep fundamental **Struktur Data & Algoritma** (Stack, Queue, Singly Linked List, Rekursif, Tree, dan Weighted Graph) ke dalam studi kasus nyata yang fungsional dan terintegrasi dengan *cloud database*.

### 3. Solusi (*Solution*)
- **PantauLangit** hadir sebagai platform kolaboratif tiga peran (**Warga**, **Admin**, dan **Petugas Lapangan**):
  - **Warga** dapat memantau peta cuaca langsung, mencari rute aman alternatif, serta mengirimkan laporan bahaya dilengkapi GPS dan foto bukti.
  - **Admin** memverifikasi laporan warga secara adil berdasarkan urutan masuk, mengelola rekap data cuaca hierarkis tingkat kota, dan menyiarkan peringatan darurat.
  - **Petugas Lapangan** mendapatkan urutan rute tercepat menuju lokasi kejadian yang telah diverifikasi untuk segera melakukan penanganan.

---

## 🚀 Cara Menjalankan Aplikasi

Aplikasi **PantauLangit** sudah di-*deploy* secara daring (*online*) melalui GitHub Pages sehingga dapat langsung diakses dan digunakan tanpa perlu instalasi server tambahan.

### 1. Akses Aplikasi Melalui Tautan *Deploy*
1. Buka peramban (*browser*) modern (Chrome, Edge, Firefox, atau Safari) di laptop maupun ponsel.
2. Kunjungi tautan resmi aplikasi: **[https://ardandiaryatama19.github.io/PantauLangit/](https://ardandiaryatama19.github.io/PantauLangit/)**.
3. Tunggu beberapa saat hingga peta interaktif, data cuaca *real-time* (Open-Meteo), jaringan rute (OSRM), dan koneksi *cloud database* (Firebase Firestore) selesai dimuat.

### 2. Urutan Menjalankan & Menguji Alur Aplikasi
Agar seluruh fitur dan penerapan struktur data dapat terlihat alurnya secara runtut, ikuti urutan penggunaan berikut:
1. **Pilih Peran Warga — Pantau Peta & Cari Rute:**
   - Buka peran **Warga** untuk melihat kondisi cuaca terkini per kecamatan di Surabaya serta titik bahaya aktif di peta.
   - Uji fitur pencarian rute untuk membandingkan **Rute Aman Warga** (menghindari zona berisiko) dengan **Rute Tercepat Warga** (berpotensi melewati zona rawan).
2. **Kirim Laporan Kejadian (Warga → Queue):**
   - Buat laporan kejadian lapangan (misalnya banjir, pohon tumbang, angin kencang, atau kabel putus) dengan lokasi GPS dan foto bukti.
   - Laporan yang masuk akan otomatis ditempatkan ke dalam **antrean verifikasi (Queue / FIFO)** untuk diproses Admin.
3. **Verifikasi Laporan & Kelola Data (Admin → Queue, Stack, Tree, Rekursif, Linked List):**
   - Beralih ke peran **Admin** untuk memeriksa antrean laporan sesuai urutan masuk, lalu tandai sebagai **Darurat** atau tolak laporan.
   - Uji fitur **Undo** untuk melihat cara kerja **Stack (LIFO)** dalam membatalkan keputusan terakhir dan mengembalikan laporan ke antrean.
   - Buka menu **Rekap Admin** untuk melihat penggabungan data suhu, curah hujan, dan kecepatan angin secara hierarkis (**Tree** dan **Rekursif** dari Kecamatan → Wilayah → Kota Surabaya) berbasis data Open-Meteo.
   - Jalankan simulasi cuaca ekstrem untuk melihat daftar kecamatan terurut berdasarkan curah hujan dari terkecil hingga tertinggi melalui **Singly Linked List**, serta cek status data pada **Manajemen Cloud Database**.
4. **Penanganan di Lapangan (Petugas Lapangan → Graph):**
   - Beralih ke peran **Petugas Lapangan** untuk melihat urutan lokasi penanganan dari pos/kantor petugas menuju zona rawan yang telah diverifikasi Admin (dengan prioritas darurat), lengkap dengan navigasi dan unggah bukti penanganan.

---

## ✨ Fitur Utama Berdasarkan Peran

### 1. 👥 Warga
- **Pencarian Rute Aman (*Safe Routing*):** Membandingkan jalur terpendek dengan jalur teraman mengikuti geometri jalan raya asli (OSRM), sekaligus menghindari kecamatan yang sedang mengalami cuaca ekstrem atau titik laporan bahaya aktif.
- **Pelaporan Warga dengan GPS & Foto Bukti:** Melaporkan kejadian lapangan (banjir, pohon tumbang, angin kencang, kabel putus) dengan penguncian koordinat GPS otomatis/manual serta kompresi foto bukti di sisi klien.
- **Pantau Kejadian Aktif & Siaran Darurat:** Melihat titik bahaya yang telah diverifikasi Admin beserta *banner* peringatan darurat *real-time*.

### 2. 🛡️ Admin
- **Verifikasi Antrean Laporan (FIFO):** Memeriksa laporan warga sesuai urutan masuk, menandai laporan berstatus **Darurat**, atau menolak laporan tidak valid.
- **Pembatalan Aksi (*Undo* via LIFO Stack):** Membatalkan keputusan verifikasi/penolakan terakhir dan mengembalikan laporan ke antrean terdepan.
- **Rekap Cuaca Kota (N-ary Tree & Rekursif):** Agregasi data suhu, curah hujan, dan kecepatan angin dari tingkat Kecamatan → Wilayah Surabaya → Kota Surabaya secara *post-order*.
- **Manajemen Cloud Database:** Tab khusus untuk memantau status koneksi Firestore, jumlah dokumen per status, sinkronisasi ulang, dan pembersihan data uji coba.
- **Lab Visualisasi Struktur Data:** Panel inspeksi langsung untuk melihat isi Linked List, Queue, Stack, Weighted Graph, Tree, dan Log operasi.

### 3. 👷 Petugas Lapangan
- **Urutan Kunjungan Terdekat:** Menghitung rute penanganan paling efisien dari pos awal petugas menggunakan algoritma Dijkstra dengan prioritas tinggi pada laporan berstatus **Darurat**.
- **Navigasi & Dokumentasi Penanganan:** Terhubung langsung ke Google Maps dan dilengkapi unggah foto bukti penyelesaian tugas.

---

## 🧠 Implementasi Struktur Data & Algoritma (`data-structures.js`)

Seluruh struktur data pada aplikasi ini diimplementasikan secara mandiri (*from scratch*) menggunakan JavaScript murni:

| Struktur Data / Algoritma | Penerapan dalam Aplikasi | Kompleksitas |
| :--- | :--- | :---: |
| **Stack (LIFO)** | Mencatat **Riwayat Verifikasi Laporan Warga oleh Admin** untuk mendukung fitur **Undo** aksi terakhir. | `O(1)` |
| **Queue (FIFO)** | Mengelola **Antrean Laporan Warga untuk Diverifikasi Admin** menggunakan *linked node* (`front` & `rear`). | `O(1)` |
| **Singly Linked List** | Menyimpan daftar kecamatan berstatus **Cuaca Ekstrem** dan mengurutkan curah hujan dari **terkecil hingga tertinggi**. | `O(n)` |
| **Rekursif** | Mengumpulkan dan menggabungkan data **suhu, curah hujan, serta kecepatan angin** secara hierarkis (Kecamatan → Wilayah → Kota Surabaya) dari API Open-Meteo. | `O(n)` |
| **Tree (N-ary Tree)** | Memodelkan struktur hierarki administratif `Kota Surabaya → 5 Wilayah → 15 Kecamatan`. | `O(n)` |
| **Weighted Graph + Dijkstra** | Memodelkan 15 kecamatan dan 27 ruas jalur penghubung untuk menghitung **Rute Aman Warga**, **Rute Tercepat Warga**, dan **Rute Kantor Petugas ke Zona Rawan**. | `O((V + E) log V)` |

### 1. Stack (LIFO — *Last In, First Out*)
- **Penerapan:** Menyimpan **riwayat verifikasi laporan warga oleh Admin** (baik keputusan menyetujui sebagai darurat maupun menolak laporan).
- **Fungsi Utama:** Mendukung fitur **Undo (Batalkan Aksi Terakhir)**. Setiap kali Admin memverifikasi atau menolak laporan, aksi tersebut di-*push* ke puncak Stack (`O(1)`). Jika terjadi kesalahan keputusan, Admin dapat menekan tombol *Undo* untuk melakukan *pop* data teratas dan mengembalikan laporan tersebut ke posisi terdepan antrean.

> 📸 **Dokumentasi Penerapan Stack:**
> *(Tempelkan screenshot panel Riwayat Keputusan Admin / Lab Struktur Data Stack di bawah ini)*
> <img width="1917" height="966" alt="Screenshot 2026-12-07 235217" src="https://github.com/user-attachments/assets/166d9180-97eb-45ee-9405-733328f344b1" />


---

### 2. Queue (FIFO — *First In, First Out*)
- **Penerapan:** Mengelola **antrean laporan warga untuk diverifikasi oleh Admin** menggunakan struktur *linked node* dengan penunjuk `front` dan `rear`.
- **Fungsi Utama:** Menjamin keadilan dan ketertiban pemrosesan data (`O(1)` untuk *enqueue* dan *dequeue*). Laporan yang lebih dulu dikirim oleh warga akan masuk ke antrean paling depan untuk diperiksa Admin terlebih dahulu sebelum laporan yang baru masuk belakangan.

> 📸 **Dokumentasi Penerapan Queue:**
> *(Tempelkan screenshot panel Antrean Verifikasi Laporan Warga pada menu Admin di bawah ini)*
> <img width="1917" height="966" alt="Screenshot 2026-12-07 235028" src="https://github.com/user-attachments/assets/c53e3f78-21b2-4a45-9ce5-cce7f466270e" />


---

### 3. Singly Linked List
- **Penerapan:** Menyimpan dan mengelola daftar kecamatan yang terdampak saat disimulasikan atau terdeteksi terjadi **cuaca ekstrem**.
- **Fungsi Utama:** Ketika disimulasikan terjadi cuaca ekstrem pada beberapa kecamatan, setiap simpul (*node*) kecamatan akan disisipkan ke dalam *Singly Linked List* secara terurut (**mengurutkan intensitas curah hujan dari nilai terkecil hingga tertinggi**) melalui penelusuran pointer `next`.

> 📸 **Dokumentasi Penerapan Singly Linked List:**
> *(Tempelkan screenshot simulasi cuaca ekstrem dan urutan curah hujan pada Singly Linked List di bawah ini)*
> <img width="1917" height="972" alt="Screenshot 2026-12-07 234921" src="https://github.com/user-attachments/assets/80244281-c24e-4e40-ba87-de3b70d9d520" />


---

### 4. Rekursif (*Recursive Aggregation*)
- **Penerapan:** Proses pengumpulan dan penggabungan data meteorologi yang meliputi **suhu (°C), curah hujan (mm), dan kecepatan angin (km/j)** pada menu **Rekap Admin**.
- **Fungsi Utama:** Mengambil data cuaca *real-time* melalui API publik **[Open-Meteo](https://open-meteo.com/)**, lalu fungsi rekursif menelusuri struktur wilayah secara hierarkis dari tingkat dasar (**Kecamatan**), menggabungkan serta menghitung rata-rata/akumulasinya ke tingkat **Wilayah Surabaya**, hingga menghasilkan rekapitulasi akhir tingkat **Kota Surabaya**.

> 📸 **Dokumentasi Penerapan Rekursif:**
> *(Tempelkan screenshot hasil Rekap Cuaca Kota pada menu Admin di bawah ini)*
> <img width="1917" height="965" alt="Screenshot 2026-12-07 235933" src="https://github.com/user-attachments/assets/61dec6a1-e869-42c5-abc6-04edbef1b1d3" />


---

### 5. Tree (*N-ary Tree Hierarchy*)
- **Penerapan:** Memodelkan struktur administratif wilayah **Kota Surabaya** dalam bentuk hierarki pohon (*N-ary Tree*) tiga tingkat: **Kota Surabaya (Root) → 5 Wilayah Bagian (Internal Nodes) → 15 Kecamatan (Leaf Nodes)**.
- **Fungsi Utama:** Menjadi kerangka struktural bagi penelusuran *Post-Order Traversal* dalam mengelompokkan data cuaca dari masing-masing kecamatan ke induk wilayahnya masing-masing secara terorganisir.

> 📸 **Dokumentasi Penerapan Tree:**
> *(Tempelkan screenshot visualisasi hierarki Tree Kota → Wilayah → Kecamatan di bawah ini)*
> <img width="1917" height="972" alt="Screenshot 2026-12-07 235518" src="https://github.com/user-attachments/assets/8bcd1ce4-632e-462b-9d0f-cf43726766e1" />


---

### 6. Weighted Graph & Algoritma Dijkstra (+ OSRM)
- **Penerapan:** Memodelkan **15 kecamatan di Surabaya** sebagai *vertex* (simpul) dan **27 ruas jalur penghubung** sebagai *edge* (sisi) berbobot, yang dipadukan dengan algoritma **Dijkstra** (berbantu **Min-Heap**) serta geometri jalan raya asli dari **OSRM**. Terdapat **3 contoh penerapan rute** pada aplikasi:
  1. **Rute Aman Warga:** Menghitung jalur dengan bobot risiko terendah untuk **menghindari daerah/zona yang berisiko** (kecamatan dengan cuaca ekstrem atau titik laporan bahaya aktif), meskipun jarak tempuhnya sedikit lebih jauh.
  2. **Rute Tercepat Warga (Berisiko):** Menghitung jalur berdasarkan jarak tempuh terpendek/tercepat secara geografis, **akan tetapi berisiko melewati zona rawan** cuaca ekstrem atau titik bahaya.
  3. **Rute Kantor Petugas ke Zona Rawan:** Menghitung jalur tercepat dari **kantor/pos awal petugas menuju titik zona rawan** yang laporannya sudah diverifikasi Admin (dengan prioritas tertinggi pada status *Darurat*) untuk segera mengatasi masalah di lapangan.

> 📸 **Dokumentasi Penerapan Graph (3 Contoh Rute):**
> - **Contoh 1 — Rute Aman Warga (Menghindari Zona Berisiko):**
>   <img width="1917" height="971" alt="Screenshot 2026-12-08 001549" src="https://github.com/user-attachments/assets/953c4798-c847-4cea-99b4-c9ffa6fefed9" />

> - **Contoh 2 — Rute Tercepat Warga (Berisiko Melewati Zona Rawan):**
>   <img width="1917" height="972" alt="Screenshot 2026-12-08 001751" src="https://github.com/user-attachments/assets/480ed9ea-5f02-49dc-9858-ca66de644dba" />

> - **Contoh 3 — Rute Kantor Petugas Menuju Zona Rawan:**
>   <img width="1917" height="971" alt="Screenshot 2026-12-08 001935" src="https://github.com/user-attachments/assets/142c1538-5d93-45b5-8372-7b2d356420d0" />


---

## ☁️ Arsitektur & Penerapan Cloud Database (`firebase-config.js`)

Untuk mendukung sinkronisasi data lintas perangkat dan multi-pengguna secara *real-time* (sehingga laporan yang dikirim oleh Warga langsung muncul di antrean Admin dan peta Petugas), aplikasi ini mengimplementasikan **Firebase Cloud Firestore** dengan arsitektur sebagai berikut:

- **Penyimpanan Per-Dokumen (`laporan/{id}`):** Setiap laporan bahaya dari warga disimpan sebagai dokumen terpisah di dalam koleksi `laporan`. Pendekatan ini mencegah batas maksimal ukuran 1 MB per dokumen Firestore saat banyak pengguna mengunggah foto bukti kejadian secara bersamaan.
- **Sinkronisasi Status & Siaran Darurat (`pantaulangit/state`):** Menggunakan *listener* `onSnapshot` untuk menyiarkan peringatan darurat dari Admin ke seluruh layar pengguna secara instan tanpa perlu memuat ulang halaman (*refresh*).
- **Manajemen Database Terintegrasi:** Dilengkapi panel kontrol database pada dashboard Admin untuk memantau status koneksi Firestore, melihat statistik jumlah dokumen berdasarkan status (`Menunggu`, `Terverifikasi`, `Darurat`, `Selesai`, `Ditolak`), melakukan sinkronisasi manual, serta membersihkan data uji coba.
- **Mekanisme *Fallback* Otomatis (`localStorage`):** Apabila perangkat pengguna sedang luring (*offline*) atau akses Firebase tidak tersedia, sistem secara otomatis mengalihkan penyimpanan ke `localStorage` peramban agar aplikasi tetap berjalan normal tanpa gangguan.

> 📸 **Dokumentasi Penerapan Cloud Database:**
> *(Tempelkan screenshot tab Manajemen Cloud Database pada menu Admin / Firebase Console di bawah ini)*
> <img width="1919" height="970" alt="Screenshot 2026-12-08 132246" src="https://github.com/user-attachments/assets/4120d9d6-fcba-49f6-af9b-b36d65a919cc" />


---

## 📂 Struktur Direktori

```text
PantauLangit/
├── index.html            # Antarmuka utama, modal pratinjau foto, dan struktur layout
├── style.css             # Desain responsif (Desktop & Mobile Bottom Sheet) palet Neutral + Earth
├── app.js                # Logika peta Leaflet, integrasi Open-Meteo, OSRM, dan manajemen peran
├── data-structures.js    # Implementasi murni Linked List, Queue, Stack, MinHeap, Graph, Tree, Rekursif
├── firebase-config.js    # Adapter penyimpanan Firebase Firestore (per-dokumen) & localStorage
├── docs/                 # Folder penyimpanan screenshot dokumentasi README
└── README.md             # Dokumentasi proyek
