// navigation.js — grid navigasi ringan + A* untuk bot.
// Grid dibuat dari collider map (tanpa navmesh bakery), cukup untuk arena 56×56 m.

export class NavGrid {
  constructor(bounds, colliders, { cell = 1, radius = 0.46 } = {}) {
    this.cell = cell;
    this.radius = radius;
    const pad = 0.75;
    this.minX = bounds.minX + pad;
    this.minZ = bounds.minZ + pad;
    this.maxX = bounds.maxX - pad;
    this.maxZ = bounds.maxZ - pad;
    this.cols = Math.max(1, Math.ceil((this.maxX - this.minX) / cell));
    this.rows = Math.max(1, Math.ceil((this.maxZ - this.minZ) / cell));
    this.maxX = this.minX + this.cols * cell;
    this.maxZ = this.minZ + this.rows * cell;
    this.blocked = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = this.cellX(c), z = this.cellZ(r);
        let block = false;
        for (const col of colliders) {
          if (col.maxY < 0.6) continue;
          const dx = x - Math.max(col.minX, Math.min(x, col.maxX));
          const dz = z - Math.max(col.minZ, Math.min(z, col.maxZ));
          if (dx * dx + dz * dz < radius * radius) { block = true; break; }
        }
        this.blocked[r * this.cols + c] = block ? 1 : 0;
      }
    }
    // buffer untuk A*
    this._g = new Float32Array(this.cols * this.rows);
    this._f = new Float32Array(this.cols * this.rows);
    this._from = new Int32Array(this.cols * this.rows);
    this._stamp = new Uint32Array(this.cols * this.rows);
    this._closed = new Uint32Array(this.cols * this.rows);
    this._tick = 0;
  }

  cellX(c) { return this.minX + (c + 0.5) * this.cell; }
  cellZ(r) { return this.minZ + (r + 0.5) * this.cell; }

  colOf(x) { return Math.max(0, Math.min(this.cols - 1, Math.floor((x - this.minX) / this.cell))); }
  rowOf(z) { return Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.minZ) / this.cell))); }

  isFree(c, r) { return c >= 0 && r >= 0 && c < this.cols && r < this.rows && !this.blocked[r * this.cols + c]; }
  isFreeAt(x, z) { return this.isFree(this.colOf(x), this.rowOf(z)); }

  nearestFree(c, r, maxR = 8) {
    c = Math.max(0, Math.min(this.cols - 1, c)); r = Math.max(0, Math.min(this.rows - 1, r));
    if (this.isFree(c, r)) return { c, r };
    for (let rad = 1; rad <= maxR; rad++) {
      for (let dc = -rad; dc <= rad; dc++) {
        for (let dr = -rad; dr <= rad; dr++) {
          if (Math.abs(dc) !== rad && Math.abs(dr) !== rad) continue;
          if (this.isFree(c + dc, r + dr)) return { c: c + dc, r: r + dr };
        }
      }
    }
    return null;
  }

  lineFree(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.ceil(d / 0.32));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!this.isFreeAt(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
    }
    return true;
  }

  smooth(worldPath) {
    if (worldPath.length <= 2) return worldPath;
    const out = [worldPath[0]];
    let i = 0;
    while (i < worldPath.length - 1) {
      let next = i + 1;
      for (let j = worldPath.length - 1; j > i + 1; j--) {
        if (this.lineFree(worldPath[i].x, worldPath[i].z, worldPath[j].x, worldPath[j].z)) { next = j; break; }
      }
      out.push(worldPath[next]);
      i = next;
    }
    return out;
  }

  findPath(from, to) {
    const sc = this.colOf(from.x), sr = this.rowOf(from.z);
    let tc = this.colOf(to.x), tr = this.rowOf(to.z);
    const s = this.nearestFree(sc, sr);
    const t = this.nearestFree(tc, tr);
    if (!s || !t) return [];
    const start = s.r * this.cols + s.c, goal = t.r * this.cols + t.c;
    if (start === goal) return [{ x: to.x, z: to.z }];
    const tick = ++this._tick;
    const total = this.cols * this.rows;
    const g = this._g, f = this._f, parent = this._from, stamp = this._stamp, closed = this._closed;
    const heap = [];
    const push = (node, fv) => {
      heap.push([fv, node]);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = i * 2 + 1, r = l + 1; let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top[1];
    };
    const h = (node) => {
      const c = node % this.cols, r = (node / this.cols) | 0;
      const dc = Math.abs(c - t.c), dr = Math.abs(r - t.r);
      return Math.max(dc, dr) + 0.4142 * Math.min(dc, dr);
    };
    stamp[start] = tick; g[start] = 0; f[start] = h(start); parent[start] = -1;
    push(start, f[start]);
    let bestNode = start, bestH = f[start];
    let expanded = 0;
    while (heap.length && expanded < total * 2) {
      const node = pop();
      if (closed[node] === tick) continue;
      closed[node] = tick; expanded++;
      if (node === goal) { bestNode = goal; break; }
      const c = node % this.cols, r = (node / this.cols) | 0;
      const hv = h(node);
      if (hv < bestH) { bestH = hv; bestNode = node; }
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dc && !dr) continue;
          const nc = c + dc, nr = r + dr;
          if (!this.isFree(nc, nr)) continue;
          if (dc && dr && (!this.isFree(c + dc, r) || !this.isFree(c, r + dr))) continue;
          const nn = nr * this.cols + nc;
          if (closed[nn] === tick) continue;
          const stepCost = dc && dr ? 1.4142 : 1;
          const ng = g[node] + stepCost;
          if (stamp[nn] !== tick || ng < g[nn]) {
            stamp[nn] = tick; g[nn] = ng; f[nn] = ng + h(nn); parent[nn] = node;
            push(nn, f[nn]);
          }
        }
      }
    }
    // rekonstruksi; jika goal tidak tercapai, tetap bergerak ke node terdekat yang paling dekat goal
    const cells = [];
    let cur = bestNode;
    let guard = 0;
    while (cur !== -1 && guard++ < total + 4) {
      const c = cur % this.cols, r = (cur / this.cols) | 0;
      cells.push({ x: this.cellX(c), z: this.cellZ(r) });
      if (cur === start) break;
      cur = parent[cur];
    }
    cells.reverse();
    if (bestNode === goal) {
      cells[cells.length - 1] = { x: to.x, z: to.z };
    } else if (cells.length) {
      // jalur buntu: jangan berhenti di dinding, cari titik bebas dekat tujuan
      const c = bestNode % this.cols, r = (bestNode / this.cols) | 0;
      cells.push({ x: this.cellX(c), z: this.cellZ(r) });
    }
    return this.smooth(cells);
  }

  randomFreeCell(rng = Math.random) {
    for (let i = 0; i < 120; i++) {
      const c = Math.floor(rng() * this.cols), r = Math.floor(rng() * this.rows);
      if (this.isFree(c, r)) return { x: this.cellX(c), z: this.cellZ(r) };
    }
    return { x: 0, z: 0 };
  }
}
