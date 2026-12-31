// A sheet of cloth held by nails: position-based dynamics on a grid.
// Everything is in CSS pixels, centred on the sheet, y up, z out of the wall.

export type Nail = { i: number; x: number; y: number; held: boolean; free: number; from: [number, number, number] };
export type Cloth = ReturnType<typeof createCloth>;

const SLACK = 1.042; // the cloth is a little wider than the gap it hangs in, which is what makes it fold
const WALL = 7;

export function createCloth(w: number, h: number, nailCount: number) {
  const rows = 30, cols = Math.max(26, Math.min(66, Math.round((w / h) * rows * 0.85)));
  const nx = cols + 1, ny = rows + 1, n = nx * ny;
  const dx = (w * SLACK) / cols, dy = h / rows, diag = Math.hypot(dx, dy);
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), normal = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2), fold = new Float32Array(n);

  const nails: Nail[] = Array.from({ length: nailCount }, (_, k) => {
    const i = Math.round((k / (nailCount - 1)) * cols);
    return { i, x: (i / cols - 0.5) * w, y: h / 2, held: true, free: 0, from: [0, 0, 0] };
  });

  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, u = i / cols, v = j / rows;
    uv[k * 2] = u; uv[k * 2 + 1] = v;
    const wave = Math.sin(u * (nailCount - 1) * Math.PI) ** 2;
    p[k * 3] = (u - 0.5) * w;
    p[k * 3 + 1] = h / 2 - v * h;
    p[k * 3 + 2] = WALL + wave * h * 0.06 * (0.6 + v * 0.5);
  }
  q.set(p);

  // stretch and shear, top row first so the weight settles in a few passes; then stiffness against bending
  const links: number[] = [], rest: number[] = [], stiff: number[] = [];
  const link = (a: number, b: number, r: number, s: number) => { links.push(a * 3, b * 3); rest.push(r); stiff.push(s); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    if (i < cols) link(k, k + 1, dx, 1);
    if (j < rows) link(k, k + nx, dy, 1);
    if (i < cols && j < rows) { link(k, k + nx + 1, diag, 0.35); link(k + 1, k + nx, diag, 0.35); }
    if (i < cols - 1) link(k, k + 2, dx * 2, 0.16);
    if (j < rows - 1) link(k, k + nx * 2, dy * 2, 0.16);
  }
  const L = new Uint32Array(links), R = new Float32Array(rest), S = new Float32Array(stiff);

  // how far the cloth lets each point get from each nail
  const reaches = nails.map((nail) => Float32Array.from({ length: n }, (_, k) => Math.hypot(((k % nx) - nail.i) * dx, ((k / nx) | 0) * dy) * 1.015));

  let time = 0;
  const wind = { x: 0, y: 0, vx: 0, vy: 0 };
  const grab = { on: false, k: 0, x: 0, y: 0, z: 0 };

  function step(calm = false) {
    const dt = 1 / 60;
    time += dt;
    const g = -5.2 * h * dt * dt, reach = h * 0.42;
    const gust = calm ? 0 : (0.45 + 0.55 * Math.sin(time * 0.37) * Math.sin(time * 0.23 + 1)) * h * 0.95 * dt * dt;
    const blow = Math.hypot(wind.vx, wind.vy);
    for (let k = 0; k < n; k++) {
      const a = k * 3, u = uv[k * 2], v = uv[k * 2 + 1];
      let fx = 0, fy = 0, fz = 0;
      if (gust) {
        const s = Math.sin(u * 7 - time * 1.9 + v * 1.4) + 0.6 * Math.sin(u * 15 - time * 2.7 - v * 3.1);
        fz = gust * s * (0.25 + v); fx = gust * 0.28 * (0.5 + s * 0.5) * v;
      }
      const ex = p[a] - wind.x, ey = p[a + 1] - wind.y, d2 = (ex * ex + ey * ey) / (reach * reach);
      if (d2 < 4) {
        const f = Math.exp(-d2 * 2.2) * 0.0022;
        fx += wind.vx * f * 0.55; fy += wind.vy * f * 0.4;
        fz += blow * f * 0.8;
      }
      const damp = 0.984;
      const px = p[a], py = p[a + 1], pz = p[a + 2];
      let mx = (px - q[a]) * damp + fx, my = (py - q[a + 1]) * damp + g + fy, mz = (pz - q[a + 2]) * damp + fz - h * 0.25 * dt * dt;
      // air resistance: heavy cloth never whips, however hard it was pulled
      const speed = Math.sqrt(mx * mx + my * my + mz * mz), top = h * 0.02;
      if (speed > top) { const s = (top + (speed - top) * 0.25) / speed; mx *= s; my *= s; mz *= s; }
      p[a] = px + mx; p[a + 1] = py + my; p[a + 2] = pz + mz;
      q[a] = px; q[a + 1] = py; q[a + 2] = pz;
    }
    wind.vx *= 0.86; wind.vy *= 0.86;

    for (let pass = 0; pass < 7; pass++) {
      for (let c = 0; c < R.length; c++) {
        const a = L[c * 2], b = L[c * 2 + 1];
        const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
        const d = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        const m = ((d - R[c]) / d) * 0.5 * S[c];
        p[a] += x * m; p[a + 1] += y * m; p[a + 2] += z * m;
        p[b] -= x * m; p[b + 1] -= y * m; p[b + 2] -= z * m;
      }
      pin();
    }
    // no point may be further from a nail than the cloth between them allows, so it never looks like rubber
    nails.forEach((nail, m) => {
      if (!nail.held) return;
      const limit = reaches[m];
      for (let k = nx; k < n; k++) {
        const a = k * 3, x = p[a] - nail.x, y = p[a + 1] - nail.y, z = p[a + 2] - WALL, dd = x * x + y * y + z * z;
        if (dd <= limit[k] * limit[k] || (grab.on && k === grab.k)) continue;
        // moved without adding speed, or the cloth would spring back
        const d = Math.sqrt(dd), s = Math.max(limit[k] / d, 1 - (h * 0.03) / d) - 1;
        p[a] += x * s; p[a + 1] += y * s; p[a + 2] += z * s;
        q[a] += x * s; q[a + 1] += y * s; q[a + 2] += z * s;
      }
    });
    for (let k = 0; k < n; k++) {
      const a = k * 3;
      if (p[a + 2] < WALL) { // the wall stops the cloth and drags on it
        p[a + 2] = WALL;
        q[a] += (p[a] - q[a]) * 0.3; q[a + 1] += (p[a + 1] - q[a + 1]) * 0.3;
      }
    }

    // hung back up one nail at a time
    let turn = 0;
    for (const nail of nails) {
      if (nail.held) continue;
      if (nail.free < BACK_AT && turn++ > 0) { nail.free = Math.min(nail.free + dt, BACK_AT - 0.35); continue; }
      nail.free += dt;
      if (grab.on) nail.free = Math.min(nail.free, 0.2);
      if (nail.free >= BACK_AT + BACK_IN) nail.held = true;
    }
  }

  const BACK_AT = 0.9, BACK_IN = 0.7;
  function set(k: number, x: number, y: number, z: number) {
    const a = k * 3;
    p[a] = q[a] = x; p[a + 1] = q[a + 1] = y; p[a + 2] = q[a + 2] = z;
  }
  function pin() {
    for (const nail of nails) {
      if (nail.held) set(nail.i, nail.x, nail.y, WALL);
      else if (nail.free < BACK_AT) nail.from = [p[nail.i * 3], p[nail.i * 3 + 1], p[nail.i * 3 + 2]];
      else { // hung back up
        const t = Math.min(1, (nail.free - BACK_AT) / BACK_IN), e = t * t * (3 - 2 * t), f = nail.from;
        set(nail.i, f[0] + (nail.x - f[0]) * e, f[1] + (nail.y - f[1]) * e, f[2] + (WALL - f[2]) * e + Math.sin(t * Math.PI) * h * 0.06);
      }
    }
    if (grab.on) {
      const a = grab.k * 3;
      p[a] += (grab.x - p[a]) * 0.5; p[a + 1] += (grab.y - p[a + 1]) * 0.5; p[a + 2] += (grab.z - p[a + 2]) * 0.5;
    }
  }

  /** Pulled further than the cloth can give: the nearest nail lets go. */
  let lately = 0;
  function strain() {
    if (!grab.on || time - lately < 0.22) return;
    const a = grab.k * 3, miss = Math.hypot(grab.x - p[a], grab.y - p[a + 1]);
    if (miss < h * 0.16) return;
    const i = grab.k % nx;
    let best: Nail | null = null;
    for (const nail of nails) if (nail.held && (!best || Math.abs(nail.i - i) < Math.abs(best.i - i))) best = nail;
    // always leave two, so it can't fall off the page
    if (best && nails.filter((m) => m.held).length > 2) { best.held = false; best.free = 0; lately = time; }
  }

  function shape() {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, a = k * 3;
      const l = (i ? k - 1 : k) * 3, r = (i < cols ? k + 1 : k) * 3, t = (j ? k - nx : k) * 3, b = (j < rows ? k + nx : k) * 3;
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2];
      const bx = p[t] - p[b], by = p[t + 1] - p[b + 1], bz = p[t + 2] - p[b + 2];
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, d = Math.sqrt(x * x + y * y + z * z) || 1;
      normal[a] = x / d; normal[a + 1] = y / d; normal[a + 2] = z / d;
      // how far the cloth sits below its neighbours: valleys catch less light
      const w1 = Math.min(4, i, cols - i), h1 = Math.min(4, j, rows - j) * nx;
      const mean = (p[(k - w1) * 3 + 2] + p[(k + w1) * 3 + 2] + p[(k - h1) * 3 + 2] + p[(k + h1) * 3 + 2]) / 4;
      fold[k] = (mean - p[a + 2]) / h;
    }
  }

  const index = new Uint16Array(cols * rows * 6);
  for (let j = 0, o = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * nx + i;
    index.set([k, k + nx, k + 1, k + 1, k + nx, k + nx + 1], o); o += 6;
  }

  return { n, cols, p, normal, uv, fold, index, nails, wind, grab, step, strain, shape };
}
