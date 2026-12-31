// What is printed and sewn on the cloth. Sizes are in CSS pixels of the sheet.
export const COLORS = { cloth: "#f3f1ea", ink: "#141413", label: "#d4f25a" };

export function drawPrint(o: { w: number; h: number; scale: number; name: string; role: string; place: string; font: string; nails: number[] }) {
  const { w, h, scale, font } = o, c = document.createElement("canvas");
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const g = c.getContext("2d")!;
  g.scale(c.width / w, c.height / h);
  g.fillStyle = COLORS.cloth; g.fillRect(0, 0, w, h);

  // the hem: a double fold with a line of stitches
  const hem = Math.max(9, h * 0.034);
  g.strokeStyle = "#00000012"; g.lineWidth = 1; g.strokeRect(hem, hem, w - hem * 2, h - hem * 2);
  g.fillStyle = "#00000008"; g.fillRect(0, 0, w, hem); g.fillRect(0, h - hem, w, hem); g.fillRect(0, 0, hem, h); g.fillRect(w - hem, 0, hem, h);
  g.strokeStyle = "#8d897c"; g.setLineDash([4, 2.6]); g.strokeRect(hem - 3, hem - 3, w - hem * 2 + 6, h - hem * 2 + 6); g.setLineDash([]);

  const [first, last] = o.name.split(" "), pad = Math.max(hem * 1.7, w * 0.028);
  g.textBaseline = "alphabetic"; g.fillStyle = COLORS.ink;
  const type = (size: number, weight = 560, spacing = -0.045) => { g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${size * spacing}px`; };
  type(100);
  const long1 = g.measureText(first).width / 100, long2 = g.measureText(last).width / 100, widest = Math.max(long1, long2);

  // The name is set as large as the cloth allows, in whichever arrangement makes it larger:
  // stepped, with the label tucked in beside the last name, or stacked under the label.
  const CAP = 0.72, LEAD = 0.93, tag = Math.max(42, Math.min(66, w * 0.052)), sag = h * 0.03;
  const stepped = Math.min((h - pad * 2 - sag) / (CAP + LEAD), (w - pad * 2 - tag * 3.4) / long2);
  const stacked = Math.min((w - pad * 2) / widest, (h - pad * 2 - sag - tag) / (CAP + LEAD + 0.24));
  const wide = stepped >= stacked, size = wide ? stepped : stacked;
  const block = size * (CAP + LEAD) + (wide ? 0 : tag + size * 0.24), from = (h - block + sag) / 2;
  const low = from + block, top = low - size * LEAD;
  type(size);
  g.fillText(first, pad - size * 0.05, top);
  g.fillText(last, wide ? w - pad - long2 * size - size * 0.02 : pad - size * 0.05, low);

  // the sewn label
  const lh = tag, fs = lh * 0.29;
  type(fs, 560, -0.01);
  const lw = Math.max(g.measureText(o.role).width, g.measureText(o.place).width) + lh * 0.72;
  const lx = pad, ly = wide ? low - lh : from;
  g.save(); g.shadowColor = "#0005"; g.shadowBlur = 4 * scale; g.shadowOffsetY = 1.5 * scale; g.shadowOffsetX = scale;
  g.fillStyle = COLORS.label; g.fillRect(lx, ly, lw, lh); g.restore();
  g.strokeStyle = "#5f7016"; g.lineWidth = 1.1; g.setLineDash([3.4, 2.4]); g.strokeRect(lx + 3.5, ly + 3.5, lw - 7, lh - 7); g.setLineDash([]);
  g.fillStyle = COLORS.ink; g.fillText(o.role, lx + lh * 0.34, ly + lh * 0.46); g.fillText(o.place, lx + lh * 0.34, ly + lh * 0.78);

  // brass eyelets
  for (const u of o.nails) {
    const r = 9, x = Math.min(w - r - 2, Math.max(r + 2, u * w)), y = r + 2;
    const m = g.createLinearGradient(x - r, y - r, x + r, y + r);
    m.addColorStop(0, "#f4e6b8"); m.addColorStop(0.5, "#b89a55"); m.addColorStop(1, "#6d5628");
    g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = "#3b3324"; g.beginPath(); g.arc(x, y, r * 0.5, 0, 7); g.fill();
  }
  return c;
}
