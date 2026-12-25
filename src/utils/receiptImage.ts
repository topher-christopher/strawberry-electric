/**
 * Receipt pictures for sharing (v1.7). The "Be Kind, Rewind" receipts are
 * drawn straight onto a canvas (no screenshot library, works offline) and
 * handed to the share sheet as a PNG, so a text message gets the actual
 * receipt instead of a block of emoji text.
 *
 * Fonts are the app's own (VT323 + Bungee via @fontsource), so the picture
 * matches what's on screen. Emoji fall back to the system emoji font.
 */
import { artUrl, resolveArtPath } from '@/components/ArtSlot';
import { profileIconUri } from '@/components/fallbacks/profileIconArt';
import { artManifest } from '@/config/artManifest';
import type { ProfileIconId } from '@/config/profileIcons';
import { toast } from '@/components/ui/Toast';

export type ReceiptLine =
  /** `LEFT ........ RIGHT` */
  | { kind: 'pair'; left: string; right: string; size?: number; color?: string }
  /** A tape: channel number, title, small lines under it, score on the right. */
  | { kind: 'item'; lead?: string; title: string; subs?: string[]; mark?: string; right: string; dim?: boolean }
  | { kind: 'rule' }
  | { kind: 'text'; text: string; size?: number; color?: string; align?: 'left' | 'center' }
  | { kind: 'gap'; size?: number };

export interface ReceiptSpec {
  title: string;
  date: string;
  /** Whose receipt it is: their icon and name under the date. */
  who?: { name: string; icon: ProfileIconId };
  lines: ReceiptLine[];
  /** Small print under the barcode. */
  footer?: string;
}

const INK = '#2b2233';
const PAPER = '#fbf7ee';
const PINK = '#c2185b';
const CRT = '"VT323", ui-monospace, Menlo, monospace';
const DISPLAY = '"Bungee", Impact, system-ui, sans-serif';

const SCALE = 2;
const W = 420;
const PAPER_W = 344;
const PAD = 22;
const TOP = 34;

function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/** Letter-spaced text (canvas `letterSpacing` isn't everywhere yet). */
function spaced(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, spacing: number) {
  const chars = [...text];
  const width = chars.reduce((w, ch) => w + ctx.measureText(ch).width, 0) + spacing * (chars.length - 1);
  let x = cx - width / 2;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + spacing;
  }
}

/** Lays the receipt out; draws too when `draw` is set. Returns the paper's height. */
function paint(ctx: CanvasRenderingContext2D, spec: ReceiptSpec, x0: number, draw: boolean, badge: HTMLImageElement | null = null): number {
  const left = x0 + PAD;
  const right = x0 + PAPER_W - PAD;
  const inner = right - left;
  const mid = x0 + PAPER_W / 2;
  let y = TOP + 16;
  const font = (size: number, family = CRT) => {
    ctx.font = `${size}px ${family}`;
  };
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;

  // Header
  font(19, DISPLAY);
  y += 18;
  if (draw) {
    ctx.fillStyle = '#ff3d6e';
    ctx.textAlign = 'center';
    ctx.fillText('STRAWBERRY', mid, y);
  }
  font(15, DISPLAY);
  y += 20;
  if (draw) {
    ctx.fillStyle = '#2f5d8a';
    ctx.fillText('⚡ ELECTRIC ⚡', mid, y);
  }
  font(21);
  y += 24;
  if (draw) {
    ctx.fillStyle = INK;
    spaced(ctx, spec.title, mid, y, 4.5);
  }
  font(18);
  y += 19;
  if (draw) {
    ctx.globalAlpha = 0.7;
    ctx.textAlign = 'center';
    ctx.fillText(spec.date, mid, y);
    ctx.globalAlpha = 1;
  }

  if (spec.who) {
    const size = 46;
    y += 10;
    font(21, DISPLAY);
    const name = fit(ctx, spec.who.name.toUpperCase(), inner - size - 14);
    const w = size + 10 + ctx.measureText(name).width;
    const bx = mid - w / 2;
    if (draw) {
      if (badge) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(badge, bx, y, size, size);
        ctx.restore();
      }
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.fillText(name, bx + size + 10, y + size / 2 + 8);
    }
    y += size;
  }

  const rule = () => {
    y += 10;
    if (draw) {
      ctx.save();
      ctx.strokeStyle = 'rgba(43,34,51,0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.restore();
    }
    y += 10;
  };
  rule();

  for (const line of spec.lines) {
    if (line.kind === 'rule') {
      rule();
    } else if (line.kind === 'gap') {
      y += line.size ?? 6;
    } else if (line.kind === 'pair') {
      const size = line.size ?? 19;
      font(size);
      y += size * 0.95;
      if (draw) {
        ctx.fillStyle = line.color ?? INK;
        ctx.textAlign = 'right';
        ctx.fillText(line.right, right, y);
        const rw = ctx.measureText(line.right).width;
        ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, line.left, inner - rw - 10), left, y);
      }
      y += 3;
    } else if (line.kind === 'text') {
      const size = line.size ?? 17;
      font(size);
      y += size * 0.95;
      if (draw) {
        ctx.fillStyle = line.color ?? INK;
        ctx.textAlign = line.align === 'left' ? 'left' : 'center';
        ctx.fillText(fit(ctx, line.text, inner), line.align === 'left' ? left : mid, y);
      }
      y += 3;
    } else {
      // item
      const leadW = line.lead ? 30 : 0;
      font(20);
      const rw = ctx.measureText(line.right).width;
      y += 18;
      if (draw) {
        ctx.globalAlpha = line.dim ? 0.45 : 1;
        ctx.fillStyle = INK;
        if (line.lead) {
          font(17);
          ctx.textAlign = 'left';
          ctx.fillText(line.lead, left, y);
          font(20);
        }
        ctx.textAlign = 'right';
        ctx.fillText(line.right, right, y);
        ctx.textAlign = 'left';
        ctx.fillText(fit(ctx, line.title, inner - leadW - rw - 10), left + leadW, y);
      }
      for (const sub of line.subs ?? []) {
        font(15);
        y += 15;
        if (draw) {
          ctx.globalAlpha = (line.dim ? 0.45 : 1) * 0.72;
          ctx.textAlign = 'left';
          ctx.fillText(fit(ctx, sub, inner - leadW - rw - 10), left + leadW, y);
        }
      }
      if (line.mark) {
        font(15);
        y += 15;
        if (draw) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = PINK;
          ctx.textAlign = 'left';
          ctx.fillText(line.mark, left + leadW, y);
        }
      }
      if (draw) ctx.globalAlpha = 1;
      y += 8;
    }
  }

  // Barcode + sign-off
  y += 10;
  const barH = 34;
  if (draw) {
    ctx.fillStyle = INK;
    const bars = 46;
    const total = bars * 4;
    let bx = mid - total / 2;
    for (let i = 0; i < bars; i++) {
      const w = (i * 7) % 3 === 0 ? 3 : 1.4;
      const h = (i * 13) % 5 === 0 ? barH : barH * 0.8;
      ctx.fillRect(bx, y + (barH - h), w, h);
      bx += w + 2.2;
    }
  }
  y += barH + 18;
  font(16);
  if (draw) {
    ctx.globalAlpha = 0.7;
    spaced(ctx, 'BE KIND · REWIND', mid, y, 3);
    ctx.globalAlpha = 1;
  }
  if (spec.footer) {
    font(14);
    y += 17;
    if (draw) {
      ctx.globalAlpha = 0.55;
      ctx.textAlign = 'center';
      ctx.fillText(fit(ctx, spec.footer, inner), mid, y);
      ctx.globalAlpha = 1;
    }
  }
  return y + 22 - TOP;
}

/** A zig-zag torn edge along y (pointing up when `dir` is -1). */
function tornEdge(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, dir: 1 | -1) {
  const step = 8;
  for (let x = x0; x <= x1; x += step) ctx.lineTo(x + step / 2, y + dir * 5);
  ctx.lineTo(x1, y);
}

/** The profile icon as something a canvas can draw (custom art if there is any, else the built-in one). */
async function loadBadge(id: ProfileIconId): Promise<HTMLImageElement | null> {
  const art = artManifest.room.icons[id];
  const load = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  return (resolveArtPath(art) && (await load(artUrl(art)))) || load(profileIconUri(id));
}

/** Draws the receipt onto a new canvas (2× for crisp phone screens). */
export async function renderReceipt(spec: ReceiptSpec): Promise<HTMLCanvasElement> {
  try {
    await Promise.all([document.fonts.load(`20px ${CRT}`), document.fonts.load(`18px ${DISPLAY}`)]);
  } catch {
    /* fall back to the system fonts */
  }
  const badge = spec.who ? await loadBadge(spec.who.icon) : null;
  const canvas = document.createElement('canvas');
  const scratch = canvas.getContext('2d')!;
  const x0 = (W - PAPER_W) / 2;
  const paperH = paint(scratch, spec, x0, false);
  const H = TOP + paperH + 56;
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);

  // Late-night backdrop: plum glow + faint CRT scanlines.
  const bg = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H * 0.4, H * 0.8);
  bg.addColorStop(0, '#3a2148');
  bg.addColorStop(1, '#120c18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

  // Paper with torn edges and a soft shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(x0, TOP);
  tornEdge(ctx, x0, x0 + PAPER_W, TOP, -1);
  ctx.lineTo(x0 + PAPER_W, TOP + paperH);
  ctx.lineTo(x0, TOP + paperH);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Bottom torn edge (cut back into the paper so the shadow stays outside).
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.moveTo(x0, TOP + paperH - 1);
  tornEdge(ctx, x0, x0 + PAPER_W, TOP + paperH - 1, 1);
  ctx.lineTo(x0 + PAPER_W, TOP + paperH - 1);
  ctx.closePath();
  ctx.fill();

  paint(ctx, spec, x0, true, badge);

  // Sign-off on the backdrop.
  ctx.font = `13px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 210, 230, 0.55)';
  ctx.fillText('🍓 STRAWBERRY ELECTRIC · COUCH ARCADE', W / 2, H - 20);
  return canvas;
}

export async function receiptFile(spec: ReceiptSpec, filename: string): Promise<File | null> {
  const canvas = await renderReceipt(spec);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  return blob ? new File([blob], filename, { type: 'image/png' }) : null;
}

/**
 * Share a receipt picture: the system share sheet with the PNG where it can
 * take files (iPhone / iPad over HTTPS), otherwise the picture is saved, and
 * as a last resort the text goes out instead.
 */
export async function shareReceiptFile(file: File | null, fallbackText: string): Promise<void> {
  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    if (file) {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast('Saved the receipt picture', { icon: 'share' });
      return;
    }
    if (navigator.share) {
      await navigator.share({ text: fallbackText });
      return;
    }
    throw new Error('no share');
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') return; // closed the share sheet
    toast('Sharing needs the HTTPS app: screenshot the receipt instead', { tone: 'warn' });
  }
}
