/* =====================================================================
 * data-structures.js  —  PantauLangit
 * Implementasi murni JavaScript untuk 7 struktur data wajib:
 *   1. Singly Linked List  -> LinkedList   (Peringatan Dini Cuaca Aktif)
 *   2. Weighted Graph + Dijkstra -> Graph  (Rute Aman & rute kunjungan petugas)
 *   3. Queue (FIFO)        -> Queue        (Antrean laporan warga)
 *   4. N-ary Tree          -> NaryTree     (Kota -> Wilayah -> Kecamatan)
 *   5. Rekursif            -> rekapPostOrder() (post-order traversal pada Tree)
 *   6. Stack (LIFO)        -> Stack        (Riwayat verifikasi + Undo)
 *  (+ MinHeap sebagai priority queue pembantu Dijkstra)
 * Tidak ada dependensi eksternal.
 * ===================================================================== */

/* ---------------------------------------------------------------------
 * 1. SINGLY LINKED LIST
 * Tiap node menyimpan `key` (nama kecamatan), `data`, dan pointer `next`.
 * ------------------------------------------------------------------- */
class ListNode {
  constructor(key, data) {
    this.key = key;
    this.data = data;
    this.next = null;
  }
}

class LinkedList {
  constructor() {
    this.head = null; // node pertama
    this.size = 0;
  }

  // append: tambah node di ekor list. O(n) karena harus berjalan ke ekor.
  append(key, data) {
    const node = new ListNode(key, data);
    if (!this.head) {
      this.head = node;
    } else {
      let cur = this.head;
      while (cur.next) cur = cur.next; // telusuri sampai node terakhir
      cur.next = node;
    }
    this.size++;
    return node;
  }

  // find: cari node berdasarkan key. O(n).
  find(key) {
    let cur = this.head;
    while (cur) {
      if (cur.key === key) return cur;
      cur = cur.next;
    }
    return null;
  }

  // update: perbarui data node yang sudah ada (tanpa mengubah posisi).
  update(key, data) {
    const node = this.find(key);
    if (!node) return false;
    node.data = data;
    return true;
  }

  // remove: hapus node berdasarkan key dengan memutus & menyambung pointer. O(n).
  remove(key) {
    if (!this.head) return false;
    if (this.head.key === key) {          // kasus: node yang dihapus adalah head
      this.head = this.head.next;
      this.size--;
      return true;
    }
    let prev = this.head;
    while (prev.next && prev.next.key !== key) prev = prev.next;
    if (!prev.next) return false;         // tidak ditemukan
    prev.next = prev.next.next;           // lompati node target
    this.size--;
    return true;
  }

  // toArray: traversal head -> null, mengembalikan array node (untuk visualisasi).
  toArray() {
    const out = [];
    let cur = this.head;
    while (cur) { out.push(cur); cur = cur.next; }
    return out;
  }
}

/* ---------------------------------------------------------------------
 * 3. QUEUE (FIFO) — berbasis linked node agar enqueue & dequeue O(1)
 * ------------------------------------------------------------------- */
class QueueNode {
  constructor(value) { this.value = value; this.next = null; }
}

class Queue {
  constructor() {
    this.front = null; // elemen paling depan (keluar duluan)
    this.rear = null;  // elemen paling belakang (masuk terakhir)
    this.size = 0;
  }

  // enqueue: masukkan di belakang antrean. O(1).
  enqueue(value) {
    const node = new QueueNode(value);
    if (this.rear) this.rear.next = node; else this.front = node;
    this.rear = node;
    this.size++;
  }

  // dequeue: ambil & keluarkan elemen terdepan (FIFO). O(1).
  dequeue() {
    if (!this.front) return null;
    const value = this.front.value;
    this.front = this.front.next;
    if (!this.front) this.rear = null;
    this.size--;
    return value;
  }

  // restoreFront: mengembalikan elemen ke posisi terdepan.
  // Dipakai oleh Undo agar laporan yang dibatalkan kembali ke urutan semula.
  restoreFront(value) {
    const node = new QueueNode(value);
    node.next = this.front;
    this.front = node;
    if (!this.rear) this.rear = node;
    this.size++;
  }

  peek() { return this.front ? this.front.value : null; }
  isEmpty() { return this.size === 0; }

  // toArray: urutan FRONT -> REAR.
  toArray() {
    const out = [];
    let cur = this.front;
    while (cur) { out.push(cur.value); cur = cur.next; }
    return out;
  }

  static from(arr) {
    const q = new Queue();
    arr.forEach(v => q.enqueue(v));
    return q;
  }
}

/* ---------------------------------------------------------------------
 * 6. STACK (LIFO)
 * ------------------------------------------------------------------- */
class Stack {
  constructor() { this.items = []; }

  // push: taruh di puncak stack. O(1).
  push(value) { this.items.push(value); }

  // pop: ambil & hapus elemen puncak (yang terakhir masuk). O(1).
  pop() { return this.items.length ? this.items.pop() : null; }

  peek() { return this.items.length ? this.items[this.items.length - 1] : null; }
  isEmpty() { return this.items.length === 0; }
  get size() { return this.items.length; }

  // toArray: urutan dari dasar -> puncak.
  toArray() { return [...this.items]; }

  static from(arr) {
    const s = new Stack();
    arr.forEach(v => s.push(v));
    return s;
  }
}

/* ---------------------------------------------------------------------
 * MIN-HEAP (priority queue) — pembantu Dijkstra agar extract-min O(log n)
 * ------------------------------------------------------------------- */
class MinHeap {
  constructor() { this.h = []; }
  isEmpty() { return this.h.length === 0; }

  push(key, pri) {
    this.h.push({ key, pri });
    let i = this.h.length - 1;
    while (i > 0) {                          // sift-up
      const p = (i - 1) >> 1;
      if (this.h[p].pri <= this.h[i].pri) break;
      [this.h[p], this.h[i]] = [this.h[i], this.h[p]];
      i = p;
    }
  }

  pop() {
    const top = this.h[0];
    const last = this.h.pop();
    if (this.h.length) {
      this.h[0] = last;
      let i = 0;
      for (;;) {                             // sift-down
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < this.h.length && this.h[l].pri < this.h[m].pri) m = l;
        if (r < this.h.length && this.h[r].pri < this.h[m].pri) m = r;
        if (m === i) break;
        [this.h[m], this.h[i]] = [this.h[i], this.h[m]];
        i = m;
      }
    }
    return top;
  }
}

/* ---------------------------------------------------------------------
 * 2. WEIGHTED GRAPH (undirected, adjacency list) + DIJKSTRA
 * Edge menyimpan atribut mentah (mis. `km`). Bobot akhir dihitung oleh
 * `weightFn(edge, from, to)` sehingga satu graph bisa dipakai untuk
 * "rute tercepat (jarak saja)" maupun "rute aman (jarak + penalti cuaca)".
 * ------------------------------------------------------------------- */
class Graph {
  constructor() {
    this.nodes = new Map();  // id -> metadata
    this.adj = new Map();    // id -> [{to, ...attrs}]
    this.edgeCount = 0;
  }

  addNode(id, meta = {}) {
    this.nodes.set(id, meta);
    if (!this.adj.has(id)) this.adj.set(id, []);
  }

  // addEdge: sisi dua arah (jalan bisa dilalui bolak-balik).
  addEdge(a, b, attrs = {}) {
    this.adj.get(a).push({ to: b, ...attrs });
    this.adj.get(b).push({ to: a, ...attrs });
    this.edgeCount++;
  }

  edge(a, b) { return this.adj.get(a).find(e => e.to === b) || null; }

  // dijkstra: jarak terpendek dari `src` ke semua node. O((V+E) log V).
  dijkstra(src, weightFn) {
    const dist = new Map(), prev = new Map(), done = new Set();
    let extracted = 0, relaxed = 0;
    for (const id of this.nodes.keys()) dist.set(id, Infinity);
    dist.set(src, 0);

    const pq = new MinHeap();
    pq.push(src, 0);

    while (!pq.isEmpty()) {
      const { key: u } = pq.pop();            // extract-min: node dengan jarak terkecil
      if (done.has(u)) continue;              // lewati entri usang
      done.add(u);
      extracted++;

      for (const e of this.adj.get(u)) {      // relaksasi semua tetangga
        if (done.has(e.to)) continue;
        const nd = dist.get(u) + weightFn(e, u, e.to);
        if (nd < dist.get(e.to)) {            // ditemukan jalur lebih murah
          dist.set(e.to, nd);
          prev.set(e.to, u);                  // catat node pendahulu (untuk rekonstruksi)
          pq.push(e.to, nd);
          relaxed++;
        }
      }
    }
    return { src, dist, prev, extracted, relaxed };
  }

  // pathTo: rekonstruksi rute src -> dst dengan menelusuri `prev` mundur.
  pathTo(res, dst) {
    if (res.dist.get(dst) === Infinity) return [];
    const path = [];
    let cur = dst;
    while (cur !== undefined) { path.unshift(cur); cur = res.prev.get(cur); }
    return path;
  }
}

/* ---------------------------------------------------------------------
 * 4. N-ARY TREE  (Kota -> Wilayah -> Kecamatan)
 * ------------------------------------------------------------------- */
class TreeNode {
  constructor(name, type, data = null) {
    this.name = name;
    this.type = type;      // 'kota' | 'wilayah' | 'kecamatan'
    this.data = data;      // hanya daun (kecamatan) yang menyimpan data cuaca
    this.children = [];    // jumlah anak bebas (N-ary)
    this.agg = null;       // hasil agregasi rekursif
  }
  addChild(node) { this.children.push(node); return node; }
}

class NaryTree {
  constructor(rootName) { this.root = new TreeNode(rootName, 'kota'); }

  // find: pencarian DFS rekursif berdasarkan nama node.
  find(name, node = this.root) {
    if (node.name === name) return node;
    for (const c of node.children) {
      const f = this.find(name, c);
      if (f) return f;
    }
    return null;
  }

  add(parentName, name, type, data = null) {
    const parent = this.find(parentName);
    return parent ? parent.addChild(new TreeNode(name, type, data)) : null;
  }
}

/* ---------------------------------------------------------------------
 * 5. REKURSIF — POST-ORDER TRAVERSAL
 * Urutan: anak-anak dikunjungi lebih dulu, baru node induk (bawah -> atas).
 *   - Base case   : daun (kecamatan) -> agregat dari datanya sendiri.
 *   - Recursive   : node dalam -> gabungkan agregat semua anak.
 * Hasil: node.agg = {sumTemp, sumWind, rain, count, avgTemp, avgWind}
 * `visitLog` mencatat urutan kunjungan (untuk ditampilkan ke dosen).
 * ------------------------------------------------------------------- */
function rekapPostOrder(node, visitLog = []) {
  let agg;
  if (node.children.length === 0) {
    // BASE CASE: daun
    const d = node.data || { temp: 0, rain: 0, wind: 0 };
    agg = { sumTemp: d.temp, sumWind: d.wind, rain: d.rain, count: 1 };
  } else {
    // RECURSIVE CASE: selesaikan semua anak dulu
    agg = { sumTemp: 0, sumWind: 0, rain: 0, count: 0 };
    for (const child of node.children) {
      const c = rekapPostOrder(child, visitLog); // panggilan rekursif
      agg.sumTemp += c.sumTemp;
      agg.sumWind += c.sumWind;
      agg.rain += c.rain;
      agg.count += c.count;
    }
  }
  agg.avgTemp = agg.count ? agg.sumTemp / agg.count : 0;
  agg.avgWind = agg.count ? agg.sumWind / agg.count : 0;
  node.agg = agg;
  visitLog.push(node.name); // node induk dicatat SETELAH anak-anaknya (post-order)
  return agg;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LinkedList, Queue, Stack, MinHeap, Graph, TreeNode, NaryTree, rekapPostOrder };
}
