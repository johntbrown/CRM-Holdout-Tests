import { CAPTION_CUES, TOTAL_DURATION_SEC, VIDEO_CHAPTERS } from '../data/explainerScript';

export interface RenderOptions {
  showBurnedCaptions?: boolean;
  backdropImage?: HTMLImageElement | null;
}

// Color tokens extracted directly from John Brown's 5 blog post infographics
const C = {
  bgDeep: '#15212D',
  bgMid: '#1C2B39',
  panel: '#243544',
  panelDark: '#1E2D3B',
  panelBorder: 'rgba(138, 174, 198, 0.32)',
  panelBorderBright: 'rgba(138, 174, 198, 0.55)',
  teal: '#55B8A8',
  tealSolid: '#38988E',
  tealGlow: 'rgba(85, 184, 168, 0.35)',
  coral: '#E3785B',
  coralDark: '#C95E45',
  coralGlow: 'rgba(227, 120, 91, 0.35)',
  amber: '#E6B35A',
  amberGlow: 'rgba(230, 179, 90, 0.3)',
  textPrimary: '#F1F5F8',
  textSecondary: '#B2C5D4',
  textMuted: '#7F97AA',
  // Image 3 Light-Slate Calculator Spotlight tokens
  calcBg: '#F2F5F7',
  calcCard: '#FFFFFF',
  calcHeader: '#254257',
  calcBorder: '#D5DFE6',
  calcText: '#1A2B38',
  calcMuted: '#5B7082',
};

const FONT_DISPLAY = '"Plus Jakarta Sans", system-ui, sans-serif';
const FONT_BODY = '"DM Sans", system-ui, sans-serif';
const FONT_MONO = '"IBM Plex Mono", ui-monospace, monospace';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r = 14,
  fill = C.panel,
  stroke = C.panelBorder,
  lineWidth = 1.5
) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left'
): number {
  ctx.textAlign = align;
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function drawCheckBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  progress: number,
  fill = C.teal
) {
  const s = easeOutBack(progress);
  if (s <= 0.01) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-radius * 0.42, 0.02 * radius);
  ctx.lineTo(-radius * 0.1, radius * 0.36);
  ctx.lineTo(radius * 0.46, -radius * 0.32);
  ctx.strokeStyle = '#13222E';
  ctx.lineWidth = Math.max(2.2, radius * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawWarningTriangle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.56);
  ctx.lineTo(size * 0.55, size * 0.44);
  ctx.lineTo(-size * 0.55, size * 0.44);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  ctx.fillStyle = '#182430';
  ctx.fillRect(-size * 0.07, -size * 0.22, size * 0.14, size * 0.36);
  ctx.beginPath();
  ctx.arc(0, size * 0.27, size * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  backdropImage?: HTMLImageElement | null
) {
  // Base deep navy gradient
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#131E29');
  bgGrad.addColorStop(0.5, '#192734');
  bgGrad.addColorStop(1, '#14202B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  if (backdropImage && backdropImage.complete && backdropImage.naturalWidth > 0) {
    ctx.save();
    ctx.globalAlpha = 0.52;
    ctx.drawImage(backdropImage, 0, 0, w, h);
    ctx.restore();
  }

  // Subtle atmospheric teal & coral radial glows matching the blog images
  const tealGlow = ctx.createRadialGradient(w * 0.84, h * 0.18, 20, w * 0.84, h * 0.18, 420);
  tealGlow.addColorStop(0, 'rgba(85, 184, 168, 0.14)');
  tealGlow.addColorStop(1, 'rgba(85, 184, 168, 0)');
  ctx.fillStyle = tealGlow;
  ctx.fillRect(0, 0, w, h);

  const coralGlow = ctx.createRadialGradient(w * 0.16, h * 0.85, 20, w * 0.16, h * 0.85, 360);
  coralGlow.addColorStop(0, 'rgba(227, 120, 91, 0.09)');
  coralGlow.addColorStop(1, 'rgba(227, 120, 91, 0)');
  ctx.fillStyle = coralGlow;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural blueprint grid with gentle slow drift
  const gridStep = 48;
  const driftX = (timeSec * 4) % gridStep;
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 182, 206, 0.055)';
  ctx.lineWidth = 1;
  for (let x = -gridStep + driftX; x < w + gridStep; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawChapterHeader(
  ctx: CanvasRenderingContext2D,
  chapterNum: number,
  kicker: string,
  title: string,
  subtitle: string,
  localT: number,
  accentTitlePrefix?: string
) {
  const fade = easeOutCubic(localT / 0.7);
  const slideY = (1 - fade) * 14;
  ctx.save();
  ctx.globalAlpha = fade;

  // Quiet top-left chapter locator
  ctx.font = `600 12px ${FONT_MONO}`;
  ctx.fillStyle = C.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText(`0${chapterNum} · ${kicker.toUpperCase()}`, 44, 38);

  // Centered display title
  ctx.textAlign = 'center';
  if (accentTitlePrefix) {
    ctx.font = `800 38px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.coral;
    ctx.fillText(accentTitlePrefix, 640, 84 + slideY);
    ctx.fillStyle = C.textPrimary;
    ctx.fillText(title, 640, 128 + slideY);
    ctx.font = `500 18px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    ctx.fillText(subtitle, 640, 158 + slideY);
  } else {
    ctx.font = `800 40px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.textPrimary;
    ctx.fillText(title, 640, 96 + slideY);
    ctx.font = `500 19px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    ctx.fillText(subtitle, 640, 130 + slideY);
  }
  ctx.restore();
}

// ============================================================================
// SCENE 0 (0 - 18s): HOOK & CLIPBOARD HERO (Inspired by Blog Image 1)
// ============================================================================
function renderScene0(ctx: CanvasRenderingContext2D, localT: number, globalT: number) {
  const titleIn = easeOutCubic(localT / 0.8);

  // Kicker with subtle side hairlines (zero pill!)
  ctx.save();
  ctx.globalAlpha = titleIn;
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillStyle = C.teal;
  ctx.textAlign = 'center';
  ctx.fillText('LIFECYCLE MARKETING & EXPERIMENTATION', 640, 74);
  ctx.strokeStyle = 'rgba(85, 184, 168, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(410, 69);
  ctx.lineTo(458, 69);
  ctx.moveTo(822, 69);
  ctx.lineTo(870, 69);
  ctx.stroke();

  // Main Headline
  ctx.font = `800 46px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('THE CRM HOLDOUT INTEGRITY CHECKLIST', 640, 128 + (1 - titleIn) * 14);

  ctx.font = `500 22px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('A Sample Ratio Mismatch (SRM) Calculator & Audit Guide', 640, 166 + (1 - titleIn) * 10);
  ctx.restore();

  // Left ambient trend chart + Email/SMS/Push channel nodes (Image 1 motif)
  const sideIn = easeOutCubic((localT - 0.6) / 1.0);
  ctx.save();
  ctx.globalAlpha = sideIn * 0.9;

  // Chart axes
  ctx.strokeStyle = 'rgba(138, 174, 198, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(155, 420);
  ctx.lineTo(155, 620);
  ctx.lineTo(430, 620);
  ctx.stroke();

  // Animated Teal conversion curve
  const pts = [
    [170, 565],
    [225, 535],
    [285, 495],
    [340, 520],
    [410, 445],
  ];
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    const wave = Math.sin(globalT * 1.4 + i) * 3;
    if (i === 0) ctx.moveTo(px, py + wave);
    else ctx.lineTo(px, py + wave);
  });
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 3;
  ctx.stroke();

  pts.forEach(([px, py], i) => {
    const wave = Math.sin(globalT * 1.4 + i) * 3;
    ctx.beginPath();
    ctx.arc(px, py + wave, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = C.teal;
    ctx.fill();
  });

  // Channel icon tiles (Email, SMS, Push)
  const channels = [
    { x: 255, y: 295, label: 'EMAIL' },
    { x: 175, y: 365, label: 'SMS' },
    { x: 255, y: 385, label: 'PUSH' },
  ];
  ctx.strokeStyle = 'rgba(138, 174, 198, 0.35)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(295, 330);
  ctx.lineTo(425, 330);
  ctx.moveTo(225, 395);
  ctx.lineTo(255, 405);
  ctx.stroke();
  ctx.setLineDash([]);

  channels.forEach((ch, idx) => {
    const bob = Math.sin(globalT * 1.6 + idx * 1.3) * 3;
    drawPanel(ctx, ch.x, ch.y + bob, 64, 52, 10, '#223342', 'rgba(138, 174, 198, 0.4)', 1.2);
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = C.textSecondary;
    ctx.textAlign = 'center';
    ctx.fillText(ch.label, ch.x + 32, ch.y + 31 + bob);
  });

  // Right ambient metric & target nodes
  const rightNodes = [
    { x: 960, y: 375, label: 'LIFT', accent: C.coral },
    { x: 915, y: 525, label: 'GOAL', accent: C.teal },
  ];
  rightNodes.forEach((rn, idx) => {
    const bob = Math.cos(globalT * 1.5 + idx) * 3;
    drawPanel(ctx, rn.x, rn.y + bob, 64, 58, 10, '#223342', 'rgba(138, 174, 198, 0.4)', 1.2);
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = rn.accent;
    ctx.textAlign = 'center';
    ctx.fillText(rn.label, rn.x + 32, rn.y + 34 + bob);
  });
  ctx.restore();

  // Center Clipboard (Exact Image 1 hero focal anchor)
  const clipIn = easeOutCubic((localT - 0.35) / 0.85);
  const clipY = 212 + (1 - clipIn) * 40;
  ctx.save();
  ctx.globalAlpha = clipIn;

  // Clipboard outer frame + subtle drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawPanel(ctx, 430, clipY, 275, 415, 20, '#223342', 'rgba(148, 184, 210, 0.42)', 2);
  ctx.shadowColor = 'transparent';

  // Inner clipboard sheet
  drawPanel(ctx, 446, clipY + 20, 243, 376, 12, '#283B4B', 'rgba(148, 184, 210, 0.22)', 1);

  // Metallic top clip
  drawPanel(ctx, 502, clipY - 14, 132, 42, 10, '#6B8296', '#9AB1C4', 1.5);
  ctx.beginPath();
  ctx.arc(568, clipY - 14, 14, Math.PI, 0);
  ctx.fillStyle = '#7E95A8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(568, clipY - 14, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = C.bgDeep;
  ctx.fill();

  // 5 Checklist Items ticking sequentially
  const items = [
    ['1. Persistent User', 'Randomization'],
    ['2. Strict Campaign', 'Suppression'],
    ['3. Cross-Channel', 'Exclusion'],
    ['4. SRM Calculator', 'Validation'],
    ['5. Incremental Lift', 'Audit'],
  ];

  items.forEach((lines, idx) => {
    const rowY = clipY + 62 + idx * 64;
    const tickProg = clamp01((localT - (3.2 + idx * 1.7)) / 0.45);
    // Checkbox border
    drawPanel(ctx, 466, rowY, 28, 28, 6, '#1E2E3C', tickProg > 0 ? C.teal : 'rgba(138, 174, 198, 0.4)', 1.5);
    if (tickProg > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(472, rowY + 14);
      ctx.lineTo(478, rowY + 20);
      ctx.lineTo(489, rowY + 8);
      ctx.strokeStyle = C.teal;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = tickProg;
      ctx.stroke();
      ctx.restore();
    }

    ctx.font = `600 14px ${FONT_DISPLAY}`;
    ctx.fillStyle = tickProg > 0 ? C.textPrimary : C.textSecondary;
    ctx.textAlign = 'left';
    ctx.fillText(lines[0], 506, rowY + 12);
    ctx.fillText(lines[1], 506, rowY + 29);
  });
  ctx.restore();

  // Overlapping Mini SRM Calculator Widget on Right (Image 1 signature!)
  const widIn = easeOutCubic((localT - 1.2) / 0.9);
  const wx = 668 + (1 - widIn) * 30;
  const wy = 320;
  ctx.save();
  ctx.globalAlpha = widIn;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 24;
  drawPanel(ctx, wx, wy, 232, 290, 16, '#26394A', 'rgba(148, 184, 210, 0.48)', 1.8);
  ctx.shadowColor = 'transparent';

  // Top progress bars inside widget
  drawPanel(ctx, wx + 18, wy + 18, 196, 10, 5, '#1B2B38', '', 0);
  drawPanel(ctx, wx + 18, wy + 18, 152, 10, 5, C.teal, '', 0);
  drawPanel(ctx, wx + 18, wy + 34, 196, 8, 4, '#1B2B38', '', 0);
  drawPanel(ctx, wx + 18, wy + 34, 108, 8, 4, '#5A90A8', '', 0);

  // Two mini curve windows
  drawPanel(ctx, wx + 18, wy + 54, 92, 62, 8, '#1B2B38', 'rgba(138, 174, 198, 0.25)', 1);
  drawPanel(ctx, wx + 122, wy + 54, 92, 62, 8, '#1B2B38', 'rgba(138, 174, 198, 0.25)', 1);

  // Left normal bell curve (Teal)
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const gx = wx + 26 + u * 76;
    const gy = wy + 106 - Math.exp(-Math.pow((u - 0.5) * 4.2, 2)) * 38;
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Right shifted mismatch curves (Teal vs Coral)
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const gx = wx + 130 + u * 76;
    const gy = wy + 106 - Math.exp(-Math.pow((u - 0.42) * 4.5, 2)) * 34;
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.strokeStyle = '#5BA2C4';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    const gx = wx + 130 + u * 76;
    const gy = wy + 106 - Math.exp(-Math.pow((u - 0.62) * 4.2, 2)) * 32;
    if (i === 0) ctx.moveTo(gx, gy);
    else ctx.lineTo(gx, gy);
  }
  ctx.strokeStyle = C.coral;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Treatment 90% / Holdout 10% Split Bar
  ctx.font = `500 11px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.textAlign = 'left';
  ctx.fillText('Treatment', wx + 18, wy + 136);
  ctx.textAlign = 'right';
  ctx.fillText('Holdout', wx + 214, wy + 136);

  const barAnim = easeOutCubic((localT - 2.0) / 1.0);
  drawPanel(ctx, wx + 18, wy + 144, 152 * barAnim, 26, 5, '#4A96A8', '', 0);
  drawPanel(ctx, wx + 174, wy + 144, 40 * barAnim, 26, 5, C.coral, '', 0);
  ctx.font = `700 12px ${FONT_MONO}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.fillText('90%', wx + 26, wy + 161);
  ctx.textAlign = 'right';
  ctx.fillText('10%', wx + 208, wy + 161);

  // Chi-square mini box + gauges
  drawPanel(ctx, wx + 18, wy + 182, 114, 52, 8, '#1B2B38', 'rgba(138, 174, 198, 0.25)', 1);
  // Dual gauge arcs
  [wx + 48, wx + 98].forEach((gx, i) => {
    ctx.beginPath();
    ctx.arc(gx, wy + 218, 18, Math.PI, 0);
    ctx.strokeStyle = i === 0 ? C.teal : C.coral;
    ctx.lineWidth = 5;
    ctx.stroke();
    // Needle
    const angle = Math.PI + (i === 0 ? 0.68 : 0.25) * Math.PI + Math.sin(globalT * 2 + i) * 0.08;
    ctx.beginPath();
    ctx.moveTo(gx, wy + 218);
    ctx.lineTo(gx + Math.cos(angle) * 14, wy + 218 + Math.sin(angle) * 14);
    ctx.strokeStyle = '#E2EDF5';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  drawPanel(ctx, wx + 140, wy + 182, 74, 52, 8, '#1B2B38', 'rgba(138, 174, 198, 0.25)', 1);
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'right';
  ctx.fillText('χ²', wx + 206, wy + 200);
  ctx.beginPath();
  ctx.moveTo(wx + 148, wy + 226);
  ctx.quadraticCurveTo(wx + 162, wy + 184, wx + 178, wy + 218);
  ctx.quadraticCurveTo(wx + 190, wy + 226, wx + 208, wy + 226);
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bottom Calculate SRM bar
  drawPanel(ctx, wx + 18, wy + 246, 196, 30, 6, '#3B6076', 'rgba(148, 184, 210, 0.4)', 1);
  ctx.font = `700 12px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#F1F5F8';
  ctx.textAlign = 'center';
  ctx.fillText('CALCULATE SRM', wx + 116, wy + 266);
  ctx.restore();
}

// ============================================================================
// SCENE 1 (18 - 40s): HOW CRM HOLDOUT TESTING WORKS (Inspired by Blog Image 2)
// ============================================================================
function renderScene1(ctx: CanvasRenderingContext2D, localT: number, globalT: number) {
  drawChapterHeader(
    ctx,
    2,
    'Holdout Mechanics',
    'HOW CRM HOLDOUT TESTING WORKS',
    'Measuring Incremental Lift vs. The Baseline Customer Journey',
    localT
  );

  // Audience Segment Circle on Left
  const leftIn = easeOutCubic((localT - 0.3) / 0.7);
  ctx.save();
  ctx.globalAlpha = leftIn;
  ctx.beginPath();
  ctx.arc(130, 355, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#1F3344';
  ctx.fill();
  ctx.strokeStyle = '#6EA5C4';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Stylized 3-person group glyph
  drawPeopleGlyph(ctx, 130, 355, '#9EC4DC', 1);

  ctx.font = `700 15px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('AUDIENCE', 130, 428);
  ctx.fillText('SEGMENT', 130, 447);
  ctx.font = `400 13px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('100% Eligible', 130, 468);
  ctx.fillText('Customers', 130, 485);
  ctx.restore();

  // Flowing Split Streams (Top 90% Treatment Teal, Bottom 10% Holdout Coral)
  const flowIn = easeOutCubic((localT - 1.2) / 1.2);
  ctx.save();
  ctx.globalAlpha = flowIn;

  // Top Teal Ribbon Path
  ctx.beginPath();
  ctx.moveTo(178, 355);
  ctx.bezierCurveTo(255, 355, 240, 260, 365, 260);
  ctx.strokeStyle = 'rgba(85, 184, 168, 0.35)';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(178, 355);
  ctx.bezierCurveTo(255, 355, 240, 260, 365, 260);
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = -globalT * 42;
  ctx.stroke();

  // Bottom Coral Ribbon Path
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(178, 355);
  ctx.bezierCurveTo(255, 355, 240, 450, 365, 450);
  ctx.strokeStyle = 'rgba(227, 120, 91, 0.32)';
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(178, 355);
  ctx.bezierCurveTo(255, 355, 240, 450, 365, 450);
  ctx.strokeStyle = C.coral;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 8]);
  ctx.lineDashOffset = -globalT * 28;
  ctx.stroke();
  ctx.setLineDash([]);

  // Animated customer particles flowing along paths
  for (let i = 0; i < 6; i++) {
    const u = (globalT * 0.42 + i / 6) % 1;
    const pt = evalCubicBezier(178, 355, 255, 355, 240, 260, 365, 260, u);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#9BF0E1';
    ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const u = (globalT * 0.34 + i / 3) % 1;
    const pt = evalCubicBezier(178, 355, 255, 355, 240, 450, 365, 450, u);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#F7A68F';
    ctx.fill();
  }

  // Labels on Split Streams
  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.teal;
  ctx.textAlign = 'center';
  ctx.fillText('90%', 298, 240);
  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.fillText('TREATMENT', 298, 294);
  ctx.fillText('GROUP', 298, 311);

  ctx.font = `800 28px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.coral;
  ctx.fillText('10%', 298, 430);
  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.fillText('HOLDOUT', 298, 484);
  ctx.fillText('GROUP', 298, 501);
  ctx.restore();

  // Treatment & Holdout Group Nodes + Activity Cards
  const midIn = easeOutCubic((localT - 3.5) / 1.0);
  ctx.save();
  ctx.globalAlpha = midIn;

  // Treatment Circle
  ctx.beginPath();
  ctx.arc(415, 260, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#203A44';
  ctx.fill();
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawPeopleGlyph(ctx, 415, 260, C.teal, 0.85);

  // Arrow -> CRM Campaigns Card
  drawArrow(ctx, 460, 260, 500, 260, C.textMuted);
  drawPanel(ctx, 506, 200, 248, 120, 14, '#243544', 'rgba(85, 184, 168, 0.35)', 1.5);
  ctx.font = `700 15px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('Receives CRM Campaigns', 630, 228);

  const chLabels = ['Email', 'SMS', 'Push', 'In-App'];
  chLabels.forEach((lbl, idx) => {
    const cx = 540 + idx * 60;
    const pulse = 0.65 + 0.35 * Math.sin(globalT * 3 - idx * 0.7);
    drawPanel(
      ctx,
      cx - 22,
      244,
      44,
      36,
      8,
      '#1C2C3A',
      `rgba(85, 184, 168, ${(0.25 + pulse * 0.45).toFixed(2)})`,
      1.3
    );
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.fillStyle = C.teal;
    ctx.fillText(lbl.slice(0, 4).toUpperCase(), cx, 266);
    ctx.font = `400 11px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    ctx.fillText(lbl, cx, 300);
  });

  // Holdout Circle
  ctx.beginPath();
  ctx.arc(415, 450, 40, 0, Math.PI * 2);
  ctx.fillStyle = '#332C35';
  ctx.fill();
  ctx.strokeStyle = C.coral;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawPeopleGlyph(ctx, 415, 450, C.coral, 0.85);

  // Arrow -> Suppressed Card
  drawArrow(ctx, 460, 450, 500, 450, C.textMuted);
  drawPanel(ctx, 506, 392, 248, 118, 14, '#243544', 'rgba(227, 120, 91, 0.35)', 1.5);

  // Shield icon on left half of holdout card
  ctx.save();
  ctx.translate(562, 434);
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(18, -14);
  ctx.lineTo(15, 6);
  ctx.quadraticCurveTo(0, 22, 0, 22);
  ctx.quadraticCurveTo(0, 22, -15, 6);
  ctx.lineTo(-18, -14);
  ctx.closePath();
  ctx.strokeStyle = C.coral;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = 'rgba(227, 120, 91, 0.14)';
  ctx.fill();
  ctx.stroke();
  ctx.font = `700 14px ${FONT_MONO}`;
  ctx.fillStyle = C.coral;
  ctx.textAlign = 'center';
  ctx.fillText('✕', 0, 5);
  ctx.restore();

  ctx.font = `600 13px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('Suppressed', 562, 476);
  ctx.font = `400 11px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('(No Marketing)', 562, 493);

  drawArrow(ctx, 608, 444, 636, 444, C.textMuted);

  ctx.font = `600 14px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'left';
  ctx.fillText('Organic', 648, 432);
  ctx.fillText('Baseline', 648, 451);
  ctx.fillText('Journey', 648, 470);
  ctx.font = `400 11px ${FONT_BODY}`;
  ctx.fillStyle = C.teal;
  ctx.fillText('Service msgs kept', 648, 492);
  ctx.restore();

  // Right Side: Observed & Baseline Conversions + Incremental Lift Reveal
  const rightIn = easeOutCubic((localT - 10.5) / 1.1);
  ctx.save();
  ctx.globalAlpha = rightIn;

  drawArrow(ctx, 760, 260, 796, 260, C.textMuted);
  drawArrow(ctx, 760, 450, 796, 450, C.textMuted);

  ctx.textAlign = 'center';
  ctx.font = `700 16px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('Observed', 862, 245);
  ctx.fillText('Conversions', 862, 266);
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.fillStyle = C.teal;
  ctx.fillText('4.2%', 862, 294);

  ctx.font = `700 16px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('Baseline', 862, 435);
  ctx.fillText('Conversions', 862, 456);
  ctx.font = `700 18px ${FONT_MONO}`;
  ctx.fillStyle = C.coral;
  ctx.fillText('3.5%', 862, 484);

  // Merging curly bracket
  ctx.strokeStyle = 'rgba(148, 184, 210, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(926, 255);
  ctx.quadraticCurveTo(948, 255, 948, 285);
  ctx.lineTo(948, 335);
  ctx.quadraticCurveTo(948, 355, 968, 355);
  ctx.quadraticCurveTo(948, 355, 948, 375);
  ctx.lineTo(948, 425);
  ctx.quadraticCurveTo(948, 455, 926, 455);
  ctx.stroke();

  // Lift Callout
  ctx.textAlign = 'center';
  ctx.font = `800 18px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('INCREMENTAL LIFT', 1105, 312);
  ctx.font = `500 13px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('= Treatment − Holdout', 1105, 334);

  ctx.font = `800 32px ${FONT_MONO}`;
  ctx.fillStyle = C.teal;
  ctx.fillText('+0.7 pp', 1038, 382);
  ctx.fillText('+20%', 1172, 382);

  // Divider between absolute & relative lift
  ctx.strokeStyle = 'rgba(148, 184, 210, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(1110, 352);
  ctx.lineTo(1110, 412);
  ctx.stroke();

  ctx.font = `500 12px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('Absolute Lift', 1038, 405);
  ctx.fillText('Relative Lift', 1172, 405);

  ctx.font = `600 14px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('True Incremental Revenue & ROI', 1105, 444);
  ctx.restore();

  // Bottom Quality Gate Banner (animates in at 15s)
  const gateIn = easeOutCubic((localT - 15.0) / 0.9);
  ctx.save();
  ctx.globalAlpha = gateIn;
  const gy = 556 + (1 - gateIn) * 16;
  drawPanel(ctx, 290, gy, 700, 96, 14, '#213343', 'rgba(85, 184, 168, 0.5)', 1.8);
  ctx.font = `800 16px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('THE CRUCIAL QUALITY GATE: SAMPLE RATIO MISMATCH (SRM) CHECK', 640, gy + 32);

  ctx.font = `500 15px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('Expected 90:10 vs Observed Split   →   Chi-Square Test (Predeclared Alert Threshold)', 640, gy + 64);
  ctx.restore();
}

// ============================================================================
// SCENE 2 (40 - 58s): THE DENOMINATOR RULE (Intention-to-Treat Ledger)
// ============================================================================
function renderScene2(ctx: CanvasRenderingContext2D, localT: number) {
  drawChapterHeader(
    ctx,
    3,
    'Intention-to-Treat Denominator',
    'WHAT SHOULD THE DENOMINATOR INCLUDE?',
    'One Immutable Row Per Randomized Customer — Never Filter Out Outcomes After Assignment',
    localT
  );

  // Immutable Assignment Table
  const tableIn = easeOutCubic((localT - 0.5) / 0.8);
  ctx.save();
  ctx.globalAlpha = tableIn;
  drawPanel(ctx, 88, 178, 1104, 344, 16, '#1E2D3B', 'rgba(138, 174, 198, 0.38)', 1.5);

  // Table header strip
  drawPanel(ctx, 88, 178, 1104, 46, 16, '#263B4D', '', 0);
  const cols = [
    { label: 'experiment_id', x: 112 },
    { label: 'customer_id', x: 266 },
    { label: 'assigned_variant', x: 422 },
    { label: 'delivery / consent', x: 604 },
    { label: 'orders', x: 814 },
    { label: 'denominator status', x: 938 },
  ];
  ctx.font = `600 13px ${FONT_MONO}`;
  ctx.fillStyle = C.textSecondary;
  ctx.textAlign = 'left';
  cols.forEach((col) => ctx.fillText(col.label, col.x, 206));

  const rows = [
    {
      exp: 'exp_winback_q1',
      cid: 'cust_10482',
      variant: 'Treatment',
      deliv: 'Delivered',
      orders: '1 ($84)',
      status: 'Retained (ITT)',
      highlight: false,
    },
    {
      exp: 'exp_winback_q1',
      cid: 'cust_10489',
      variant: 'Treatment',
      deliv: 'Unsubscribed',
      orders: '0 ($0)',
      status: 'Keep in Denominator',
      highlight: true,
    },
    {
      exp: 'exp_winback_q1',
      cid: 'cust_10494',
      variant: 'Treatment',
      deliv: 'Not Delivered',
      orders: '0 ($0)',
      status: 'Keep in Denominator',
      highlight: true,
    },
    {
      exp: 'exp_winback_q1',
      cid: 'cust_10501',
      variant: 'Holdout',
      deliv: 'Suppressed',
      orders: '1 ($62)',
      status: 'Retained (ITT)',
      highlight: false,
    },
    {
      exp: 'exp_winback_q1',
      cid: 'cust_10508',
      variant: 'Holdout',
      deliv: 'Suppressed',
      orders: '0 ($0)',
      status: 'Retained (ITT)',
      highlight: false,
    },
  ];

  rows.forEach((row, idx) => {
    const rowIn = easeOutCubic((localT - (1.4 + idx * 0.9)) / 0.6);
    if (rowIn <= 0.01) return;
    const ry = 236 + idx * 54;

    ctx.save();
    ctx.globalAlpha = rowIn * tableIn;
    if (row.highlight) {
      drawPanel(ctx, 102, ry - 4, 1076, 44, 8, 'rgba(85, 184, 168, 0.1)', 'rgba(85, 184, 168, 0.42)', 1.2);
    } else if (idx > 0) {
      ctx.strokeStyle = 'rgba(138, 174, 198, 0.14)';
      ctx.beginPath();
      ctx.moveTo(106, ry - 4);
      ctx.lineTo(1174, ry - 4);
      ctx.stroke();
    }

    ctx.font = `500 14px ${FONT_MONO}`;
    ctx.fillStyle = C.textMuted;
    ctx.textAlign = 'left';
    ctx.fillText(row.exp, 112, ry + 23);

    ctx.fillStyle = C.textPrimary;
    ctx.fillText(row.cid, 266, ry + 23);

    ctx.fillStyle = row.variant === 'Treatment' ? C.teal : C.coral;
    ctx.fillText(row.variant, 422, ry + 23);

    ctx.font = `500 14px ${FONT_BODY}`;
    ctx.fillStyle = row.highlight ? C.amber : C.textSecondary;
    ctx.fillText(row.deliv, 604, ry + 23);

    ctx.font = `500 14px ${FONT_MONO}`;
    ctx.fillStyle = C.textPrimary;
    ctx.fillText(row.orders, 814, ry + 23);

    drawCheckBadge(ctx, 948, ry + 18, 10, rowIn, C.teal);
    ctx.font = `600 14px ${FONT_DISPLAY}`;
    ctx.fillStyle = row.highlight ? C.teal : C.textPrimary;
    ctx.fillText(row.status, 968, ry + 23);
    ctx.restore();
  });
  ctx.restore();

  // Bottom 3 Principle Tiles
  const principles = [
    {
      title: '1. Lock Assignment Fields',
      desc: 'Store experiment_id, assignment timestamp, and assigned variant immutably.',
    },
    {
      title: '2. Delivery Is a Separate Diagnostic',
      desc: 'Never drop undelivered or non-purchasing customers from the randomized denominator.',
    },
    {
      title: '3. Honor All Consent Changes',
      desc: 'Respect unsubscribes immediately while keeping the customer in intention-to-treat analysis.',
    },
  ];

  principles.forEach((p, idx) => {
    const pIn = easeOutCubic((localT - (7.8 + idx * 1.6)) / 0.7);
    const px = 88 + idx * 376;
    const py = 548 + (1 - pIn) * 14;
    ctx.save();
    ctx.globalAlpha = pIn;
    drawPanel(ctx, px, py, 352, 112, 12, '#223342', 'rgba(138, 174, 198, 0.3)', 1.4);
    ctx.font = `700 15px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.teal;
    ctx.textAlign = 'left';
    ctx.fillText(p.title, px + 20, py + 34);
    ctx.font = `400 14px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    drawWrappedText(ctx, p.desc, px + 20, py + 60, 312, 20, 'left');
    ctx.restore();
  });
}

// ============================================================================
// SCENE 3 (58 - 84s): SRM CALCULATOR & SPREADSHEET FORMULA (Inspired by Blog Image 3)
// ============================================================================
function renderScene3(ctx: CanvasRenderingContext2D, localT: number) {
  // Subtle top locator
  ctx.save();
  ctx.font = `600 12px ${FONT_MONO}`;
  ctx.fillStyle = C.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText('04 · CHI-SQUARE SRM CALCULATION', 44, 34);
  ctx.restore();

  // Switch from 10k Winback Example (0-16s local) to 200k Scale Sensitivity (16-26s local)
  const isScalePhase = localT >= 15.5;
  const phaseT = isScalePhase ? localT - 15.5 : localT;

  const winIn = easeOutCubic(localT / 0.75);
  const wx = 86;
  const wy = 54 + (1 - winIn) * 20;
  const ww = 1108;
  const wh = 492;

  ctx.save();
  ctx.globalAlpha = winIn;

  // Light-slate studio window matching Blog Image 3!
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawPanel(ctx, wx, wy, ww, wh, 16, C.calcBg, '#C8D4DE', 1.5);
  ctx.shadowColor = 'transparent';

  // macOS window chrome top strip
  drawPanel(ctx, wx, wy, ww, 30, 16, '#E4EBEF', '', 0);
  ctx.fillStyle = '#E4EBEF';
  ctx.fillRect(wx, wy + 18, ww, 12);
  [
    { x: wx + 22, c: '#E06C61' },
    { x: wx + 40, c: '#E6B35A' },
    { x: wx + 58, c: '#55B8A8' },
  ].forEach((dot) => {
    ctx.beginPath();
    ctx.arc(dot.x, wy + 15, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = dot.c;
    ctx.fill();
  });

  // Dark Navy Calculator Banner (Exact Image 3 header!)
  ctx.fillStyle = C.calcHeader;
  ctx.fillRect(wx, wy + 30, ww, 76);
  ctx.font = `800 26px ${FONT_DISPLAY}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText('SAMPLE RATIO MISMATCH (SRM) CALCULATOR', wx + ww / 2, wy + 66);
  ctx.font = `500 14px ${FONT_BODY}`;
  ctx.fillStyle = '#B8CBD9';
  ctx.fillText(
    isScalePhase
      ? 'Scale Audit Example (200,000 Users) — Accurate Pearson Chi-Square = 112.02'
      : 'Hypothetical Winback Experiment (10,000 Users) — Planned 90 / 10 Split',
    wx + ww / 2,
    wy + 92
  );

  // Left Input Card
  const lx = wx + 24;
  const ly = wy + 124;
  drawPanel(ctx, lx, ly, 316, 344, 12, '#FFFFFF', C.calcBorder, 1.2);

  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.calcText;
  ctx.textAlign = 'left';
  ctx.fillText('PLANNED ALLOCATION RATIO', lx + 20, ly + 32);

  // Two ratio boxes
  const drawInputField = (x: number, y: number, w: number, label: string, val: string, unit?: string) => {
    ctx.font = `500 12px ${FONT_BODY}`;
    ctx.fillStyle = C.calcMuted;
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y);
    drawPanel(ctx, x, y + 8, w, 36, 6, '#F4F7F9', '#C9D5DF', 1.2);
    ctx.font = `600 15px ${FONT_MONO}`;
    ctx.fillStyle = C.calcText;
    ctx.fillText(val, x + 12, y + 31);
    if (unit) {
      ctx.font = `400 12px ${FONT_BODY}`;
      ctx.fillStyle = C.calcMuted;
      ctx.textAlign = 'right';
      ctx.fillText(unit, x + w - 12, y + 30);
    }
  };

  drawInputField(lx + 20, ly + 52, 130, 'Treatment:', '90.0%');
  drawInputField(lx + 166, ly + 52, 130, 'Holdout:', '10.0%');

  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.calcText;
  ctx.textAlign = 'left';
  ctx.fillText('OBSERVED SAMPLE COUNTS', lx + 20, ly + 128);

  const obsT = isScalePhase ? '181,420' : '9,200';
  const obsH = isScalePhase ? '18,580' : '800';
  const totalStr = isScalePhase ? '200,000' : '10,000';

  drawInputField(lx + 20, ly + 148, 276, 'Treatment (Target):', obsT, 'users');
  drawInputField(lx + 20, ly + 212, 276, 'Holdout (Control):', obsH, 'users');
  drawInputField(lx + 20, ly + 276, 276, 'Total Sample Size:', totalStr, 'users');

  // Right Diagnostic Result Panel
  const rx = wx + 360;
  const ry = wy + 124;
  const rw = 724;
  drawPanel(ctx, rx, ry, rw, 344, 12, '#FFFFFF', C.calcBorder, 1.2);

  // Alert Header Bar
  drawPanel(ctx, rx, ry, rw, 48, 12, C.calcHeader, '', 0);
  ctx.fillStyle = C.calcHeader;
  ctx.fillRect(rx, ry + 34, rw, 14);
  drawWarningTriangle(ctx, rx + 216, ry + 24, 22, C.amber);
  ctx.font = `800 18px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.amber;
  ctx.textAlign = 'left';
  ctx.fillText('SAMPLE RATIO MISMATCH DETECTED', rx + 236, ry + 31);

  // Big Chi-Square & p-value Counters
  const countProg = easeOutCubic(Math.min(1, phaseT / 1.4));
  const targetChi = isScalePhase ? 112.02 : 44.44;
  const animChi = (targetChi * countProg).toFixed(2);

  ctx.font = `600 13px ${FONT_BODY}`;
  ctx.fillStyle = C.calcMuted;
  ctx.fillText('Chi-Square Statistic (df = 1):', rx + 26, ry + 78);
  ctx.font = `800 38px ${FONT_MONO}`;
  ctx.fillStyle = C.calcText;
  ctx.fillText(animChi, rx + 26, ry + 120);

  // Vertical divider
  ctx.strokeStyle = '#DCE5EC';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rx + 310, ry + 64);
  ctx.lineTo(rx + 310, ry + 126);
  ctx.stroke();

  ctx.font = `600 13px ${FONT_BODY}`;
  ctx.fillStyle = C.calcMuted;
  ctx.fillText('p-value (Threshold: 0.0005):', rx + 334, ry + 78);
  ctx.font = `800 32px ${FONT_MONO}`;
  ctx.fillStyle = C.coralDark;
  ctx.fillText(isScalePhase ? '< 0.0001' : '< 0.000001', rx + 334, ry + 118);

  // Fail Explanation Callout (subtle all-around hairline border, clean tint)
  drawPanel(ctx, rx + 24, ry + 138, rw - 48, 54, 8, '#FCECE9', '#E9B9B0', 1.2);
  ctx.font = `700 13px ${FONT_BODY}`;
  ctx.fillStyle = '#9E3123';
  ctx.textAlign = 'left';
  const failCopy = isScalePhase
    ? 'FAIL: 90.71% vs 9.29% looks tiny—yet at 200,000 users χ² = 112.02 (not 111.11). Sample size matters.'
    : 'FAIL: Observed 92.0% vs 8.0% deviates sharply from expected 9,000 / 1,000. Investigate before trusting lift.';
  drawWrappedText(ctx, failCopy, rx + 38, ry + 161, rw - 76, 19, 'left');

  // Expected vs Observed Split Bars (Exact Image 3 signature!)
  const barX = rx + 148;
  const barW = rw - 178;
  const barAnim = easeOutCubic(Math.min(1, (phaseT - 0.3) / 1.0));

  ctx.font = `600 12px ${FONT_BODY}`;
  ctx.fillStyle = C.calcMuted;
  ctx.textAlign = 'center';
  ctx.fillText('Treatment', barX + barW * 0.45, ry + 216);
  ctx.fillText('Holdout', barX + barW * 0.95, ry + 216);

  // Row 1: Expected Split
  ctx.font = `600 14px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.calcText;
  ctx.textAlign = 'right';
  ctx.fillText('Expected Split:', barX - 14, ry + 248);

  const expW = barW * 0.9 * barAnim;
  drawPanel(ctx, barX, ry + 226, expW, 38, 4, C.tealSolid, '', 0);
  drawPanel(ctx, barX + expW + 3, ry + 226, barW * 0.1 * barAnim - 3, 38, 4, '#D6E0E6', '', 0);

  ctx.textAlign = 'center';
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`90.0% (${isScalePhase ? '180,000' : '9,000'})`, barX + barW * 0.45, ry + 250);
  ctx.fillStyle = C.calcText;
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillText('10.0%', barX + barW * 0.95, ry + 244);
  ctx.font = `500 10px ${FONT_MONO}`;
  ctx.fillStyle = C.calcMuted;
  ctx.fillText(isScalePhase ? '(20,000)' : '(1,000)', barX + barW * 0.95, ry + 258);

  // Row 2: Observed Split with Amber Highlight Box on Holdout!
  ctx.font = `600 14px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.calcText;
  ctx.textAlign = 'right';
  ctx.fillText('Observed Split:', barX - 14, ry + 302);

  const obsRatio = isScalePhase ? 0.9071 : 0.92;
  const obsW = barW * obsRatio * barAnim;
  drawPanel(ctx, barX, ry + 280, obsW, 38, 4, C.tealSolid, '', 0);
  drawPanel(ctx, barX + obsW + 3, ry + 280, barW * (1 - obsRatio) * barAnim - 3, 38, 4, '#F5DEC2', C.amber, 2.2);

  ctx.textAlign = 'center';
  ctx.font = `700 13px ${FONT_MONO}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isScalePhase ? '90.71% (181,420)' : '92.0% (9,200)',
    barX + barW * 0.45,
    ry + 304
  );
  ctx.fillStyle = '#8F4D12';
  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillText(isScalePhase ? '9.29%' : '8.0%', barX + obsW + (barW - obsW) / 2 + 2, ry + 298);
  ctx.font = `500 10px ${FONT_MONO}`;
  ctx.fillText(isScalePhase ? '(18,580)' : '(800)', barX + obsW + (barW - obsW) / 2 + 2, ry + 312);
  ctx.restore();

  // Bottom Dark Spreadsheet Formula Strip (teaches the exact Excel / Sheets formulas!)
  const fIn = easeOutCubic((localT - 4.0) / 0.9);
  ctx.save();
  ctx.globalAlpha = fIn;
  const fy = 568 + (1 - fIn) * 14;
  drawPanel(ctx, 86, fy, 1108, 102, 12, '#1D2D3B', 'rgba(85, 184, 168, 0.45)', 1.5);

  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.teal;
  ctx.textAlign = 'left';
  ctx.fillText('SPREADSHEET FORMULA (EXCEL / GOOGLE SHEETS)', 110, fy + 28);
  ctx.font = `500 12px ${FONT_BODY}`;
  ctx.fillStyle = C.textMuted;
  ctx.textAlign = 'right';
  ctx.fillText('Observed in B2:B3 · Planned fractions in C2:C3', 1170, fy + 28);

  const formulas = [
    { cell: 'D2 (Expected)', code: '=SUM($B$2:$B$3)*C2', x: 110, w: 326 },
    { cell: 'E2 (Cell χ²)', code: '=(B2-D2)^2/D2', x: 454, w: 280 },
    { cell: 'P-Value (df=1)', code: '=CHISQ.DIST.RT(SUM(E2:E3),1)', x: 752, w: 418 },
  ];
  formulas.forEach((f, idx) => {
    const active = localT > 6.5 + idx * 2.2 && localT < 15.5;
    drawPanel(
      ctx,
      f.x,
      fy + 42,
      f.w,
      46,
      8,
      active ? '#233B4B' : '#16232F',
      active ? C.teal : 'rgba(138, 174, 198, 0.25)',
      active ? 1.6 : 1
    );
    ctx.font = `600 11px ${FONT_BODY}`;
    ctx.fillStyle = C.textMuted;
    ctx.textAlign = 'left';
    ctx.fillText(f.cell, f.x + 12, fy + 58);
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillStyle = active ? '#8CF2E2' : C.textPrimary;
    ctx.fillText(f.code, f.x + 12, fy + 78);
  });
  ctx.restore();
}

// ============================================================================
// SCENE 4 (84 - 112s): 5 HIDDEN PITFALLS / ROOT CAUSES (Inspired by Blog Image 4)
// ============================================================================
function renderScene4(ctx: CanvasRenderingContext2D, localT: number, globalT: number) {
  // Top-left Cracked Pipeline + Scanning Magnifying Glass (Exact Image 4 motif!)
  const headIn = easeOutCubic(localT / 0.8);
  ctx.save();
  ctx.globalAlpha = headIn;

  // Top-left pipeline illustration
  ctx.save();
  ctx.translate(64, 52);
  // Pipe body
  const pipeGrad = ctx.createLinearGradient(0, 74, 0, 114);
  pipeGrad.addColorStop(0, '#7E93A6');
  pipeGrad.addColorStop(0.5, '#AFC1D0');
  pipeGrad.addColorStop(1, '#4C6072');
  ctx.fillStyle = pipeGrad;
  ctx.fillRect(10, 78, 250, 34);

  // Pipe flanges
  drawPanel(ctx, 42, 70, 12, 50, 3, '#6C8294', '#A2B6C6', 1);
  drawPanel(ctx, 184, 70, 12, 50, 3, '#6C8294', '#A2B6C6', 1);

  // Jagged crack in center
  ctx.beginPath();
  ctx.moveTo(118, 76);
  ctx.lineTo(128, 92);
  ctx.lineTo(114, 102);
  ctx.lineTo(126, 114);
  ctx.strokeStyle = '#14202C';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Pulsing coral alert sparks
  const sparkPulse = 0.55 + 0.45 * Math.sin(globalT * 6);
  ctx.strokeStyle = `rgba(227, 120, 91, ${sparkPulse.toFixed(2)})`;
  ctx.lineWidth = 2.5;
  [
    [136, 54, 146, 40],
    [152, 64, 166, 56],
    [138, 134, 150, 146],
    [100, 132, 90, 145],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });

  // Magnifying glass gently scanning over crack
  const scanX = 114 + Math.sin(globalT * 1.4) * 14;
  const scanY = 95;
  // Handle
  ctx.beginPath();
  ctx.moveTo(scanX - 28, scanY + 28);
  ctx.lineTo(scanX - 62, scanY + 62);
  ctx.strokeStyle = C.coral;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();
  // Lens ring
  ctx.beginPath();
  ctx.arc(scanX, scanY, 38, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(130, 188, 224, 0.14)';
  ctx.fill();
  ctx.strokeStyle = '#9BB2C4';
  ctx.lineWidth = 5;
  ctx.stroke();

  // SRM Alert Callout Box
  drawPanel(ctx, 166, 12, 140, 44, 8, 'rgba(227, 120, 91, 0.16)', C.coral, 1.5);
  drawWarningTriangle(ctx, 188, 34, 20, C.coral);
  ctx.font = `700 12px ${FONT_MONO}`;
  ctx.fillStyle = C.coral;
  ctx.textAlign = 'left';
  ctx.fillText('SRM ALERT:', 206, 30);
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('p < 0.0005', 206, 46);
  ctx.restore();

  // Top-right Two-Tone Headline (Exact Image 4!)
  ctx.textAlign = 'left';
  ctx.font = `800 40px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.coral;
  ctx.fillText('WHY CRM HOLDOUT TESTS FAIL:', 406, 102);
  ctx.fillStyle = C.textPrimary;
  ctx.fillText('COMMON SRM ROOT CAUSES', 406, 148);
  ctx.font = `500 18px ${FONT_BODY}`;
  ctx.fillStyle = C.textSecondary;
  ctx.fillText('5 Hidden Pitfalls & Experiment Integrity Risks in Lifecycle Marketing', 406, 182);
  ctx.restore();

  // 5 Cards (3 on top row, 2 centered on bottom row — Exact Image 4 Grid!)
  const cards = [
    {
      num: '1. Broken User ID Hashing',
      body: 'Non-uniform hashing or user ID rotation assigns uneven probabilities across Treatment & Holdout.',
      color: C.coral,
      x: 68,
      y: 230,
      w: 368,
    },
    {
      num: '2. Message Leakage to Holdout',
      body: 'Triggered or ad-hoc sends leak to holdout. Contaminates treatment even without changing allocation counts.',
      color: C.amber,
      x: 456,
      y: 230,
      w: 368,
    },
    {
      num: '3. Anonymous-to-Known Stitching',
      body: 'Guests assigned to holdout get re-allocated into treatment after logging in or merging identities.',
      color: C.amber,
      x: 844,
      y: 230,
      w: 368,
    },
    {
      num: '4. Asymmetric Delivery Drops',
      body: 'Bounces or unsubscribes trigger SRM if delivery filters remove treatment users from observed counts.',
      color: C.coral,
      x: 204,
      y: 416,
      w: 422,
    },
    {
      num: '5. Delayed or Dropped Events',
      body: 'Pipeline lag or selective logging drops tracking events for holdout users while treatment logs everything.',
      color: C.amber,
      x: 654,
      y: 416,
      w: 422,
    },
  ];

  cards.forEach((card, idx) => {
    const startSec = 2.8 + idx * 3.8;
    const cIn = easeOutCubic((localT - startSec) / 0.8);
    if (cIn <= 0.01) return;
    const isActive = localT >= startSec && localT < startSec + 3.8;
    const yOff = (1 - cIn) * 16;

    ctx.save();
    ctx.globalAlpha = cIn;
    drawPanel(
      ctx,
      card.x,
      card.y + yOff,
      card.w,
      162,
      14,
      isActive ? '#293D4E' : '#223342',
      isActive ? card.color : 'rgba(138, 174, 198, 0.34)',
      isActive ? 2 : 1.4
    );

    drawWarningTriangle(ctx, card.x + 36, card.y + 42 + yOff, 30, card.color);

    ctx.font = `700 18px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.textPrimary;
    ctx.textAlign = 'left';
    drawWrappedText(ctx, card.num, card.x + 64, card.y + 38 + yOff, card.w - 82, 22, 'left');

    ctx.font = `400 14px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    drawWrappedText(ctx, card.body, card.x + 24, card.y + 92 + yOff, card.w - 48, 21, 'left');
    ctx.restore();
  });

  // Bottom Coral Banner (Exact Image 4 footer bar!)
  const footIn = easeOutCubic((localT - 20.5) / 0.9);
  ctx.save();
  ctx.globalAlpha = footIn;
  drawPanel(ctx, 68, 610, 1144, 58, 12, 'rgba(227, 120, 91, 0.12)', C.coral, 2);
  ctx.font = `700 20px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText(
    'If SRM triggers your predeclared alert threshold, do NOT measure lift. Fix the data pipeline first.',
    640,
    646
  );
  ctx.restore();
}

// ============================================================================
// SCENE 5 (112 - 132s): 3 CHECKPOINTS & LEFT JOIN RECONCILIATION
// ============================================================================
function renderScene5(ctx: CanvasRenderingContext2D, localT: number, globalT: number) {
  drawChapterHeader(
    ctx,
    6,
    '3-Checkpoint Audit',
    'WHERE DID THE MISSING CUSTOMERS GO?',
    'Reconcile Assignment, Execution, and Analysis — Never Filter Treatment by Send-Received',
    localT
  );

  const stages = [
    {
      num: 'CHECKPOINT 1',
      title: 'Assignment',
      color: C.teal,
      bullets: ['Unique customer_id per experiment', 'Configured 90/10 split verified', 'Immutable baseline: 10,000 rows'],
    },
    {
      num: 'CHECKPOINT 2',
      title: 'Execution',
      color: C.amber,
      bullets: ['Compare attempted sends by group', 'Audit delivery & suppression reasons', 'Keep delivery as separate diagnostic'],
    },
    {
      num: 'CHECKPOINT 3',
      title: 'Analysis',
      color: C.teal,
      bullets: ['LEFT JOIN roster to outcome table', 'Retain customers with zero orders', 'Check order feed before filling $0'],
    },
  ];

  stages.forEach((st, idx) => {
    const sIn = easeOutCubic((localT - (0.8 + idx * 1.4)) / 0.8);
    const sx = 72 + idx * 392;
    const sy = 186 + (1 - sIn) * 16;

    ctx.save();
    ctx.globalAlpha = sIn;
    drawPanel(ctx, sx, sy, 352, 210, 14, '#223342', 'rgba(138, 174, 198, 0.36)', 1.5);
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.fillStyle = st.color;
    ctx.textAlign = 'left';
    ctx.fillText(st.num, sx + 22, sy + 34);

    ctx.font = `800 24px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.textPrimary;
    ctx.fillText(st.title, sx + 22, sy + 66);

    st.bullets.forEach((b, bIdx) => {
      ctx.font = `400 14px ${FONT_BODY}`;
      ctx.fillStyle = C.textSecondary;
      ctx.fillText(`•  ${b}`, sx + 22, sy + 106 + bIdx * 32);
    });
    ctx.restore();

    if (idx < 2) {
      const aIn = easeOutCubic((localT - (1.8 + idx * 1.4)) / 0.5);
      ctx.save();
      ctx.globalAlpha = aIn;
      drawArrow(ctx, sx + 358, 290, sx + 386, 290, C.teal);
      ctx.restore();
    }
  });

  // Bottom Left: Animated LEFT JOIN SQL Card
  const sqlIn = easeOutCubic((localT - 6.0) / 0.9);
  ctx.save();
  ctx.globalAlpha = sqlIn;
  drawPanel(ctx, 72, 424, 588, 236, 14, '#192633', 'rgba(85, 184, 168, 0.45)', 1.5);

  // Mini LEFT JOIN Venn diagram on right side of SQL card
  const vx = 532;
  const vy = 492;
  ctx.beginPath();
  ctx.arc(vx - 24, vy, 34, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(85, 184, 168, 0.32)';
  ctx.fill();
  ctx.strokeStyle = C.teal;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(vx + 22, vy, 34, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(148, 184, 210, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = `700 11px ${FONT_MONO}`;
  ctx.fillStyle = C.teal;
  ctx.textAlign = 'center';
  ctx.fillText('LEFT JOIN', vx, vy + 52);

  // SQL snippet
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.teal;
  ctx.fillText('RECONCILIATION PATTERN', 96, 456);

  const sqlLines = [
    'SELECT a.experiment_id, a.customer_id,',
    '       a.assigned_variant,',
    '       o.order_count, o.net_revenue,',
    '       o.outcome_data_available',
    'FROM   immutable_assignments a',
    'LEFT JOIN verified_outcomes o',
    '  ON a.customer_id = o.customer_id;',
  ];
  ctx.font = `500 13.5px ${FONT_MONO}`;
  sqlLines.forEach((line, i) => {
    const highlight = line.includes('LEFT JOIN');
    ctx.fillStyle = highlight ? '#8CF2E2' : '#C9DCE8';
    ctx.fillText(line, 96, 488 + i * 24);
  });
  ctx.restore();

  // Bottom Right: Critical Data Trap Warning
  const trapIn = easeOutCubic((localT - 11.2) / 0.9);
  ctx.save();
  ctx.globalAlpha = trapIn;
  drawPanel(ctx, 684, 424, 524, 236, 14, '#243442', 'rgba(230, 179, 90, 0.45)', 1.5);
  drawWarningTriangle(ctx, 720, 464, 26, C.amber);

  ctx.font = `800 18px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.amber;
  ctx.textAlign = 'left';
  ctx.fillText('MISSING DATA ≠ $0 REVENUE', 746, 470);

  ctx.font = `500 15px ${FONT_BODY}`;
  ctx.fillStyle = C.textPrimary;
  drawWrappedText(
    ctx,
    'Confirm order feed completeness before filling genuine non-purchase outcomes with zero.',
    708,
    510,
    476,
    24,
    'left'
  );

  // Pulse indicator line for send-received filter warning
  const pulse = 0.7 + 0.3 * Math.sin(globalT * 4);
  drawPanel(
    ctx,
    708,
    576,
    476,
    62,
    10,
    'rgba(227, 120, 91, 0.13)',
    `rgba(227, 120, 91, ${(0.35 + pulse * 0.4).toFixed(2)})`,
    1.3
  );
  ctx.font = `600 14px ${FONT_BODY}`;
  ctx.fillStyle = '#F8B9A8';
  drawWrappedText(
    ctx,
    'Never filter Treatment to "send-received" and compare it against every Control customer.',
    724,
    602,
    444,
    21,
    'left'
  );
  ctx.restore();
}

// ============================================================================
// SCENE 6 (132 - 148s): AI AUDIT GUARDRAILS
// ============================================================================
function renderScene6(ctx: CanvasRenderingContext2D, localT: number) {
  drawChapterHeader(
    ctx,
    7,
    'AI Audit Governance',
    'HOW AI SHOULD HELP INVESTIGATE',
    'Use AI to Accelerate Root-Cause Diagnostics — Never to Silently Rewrite Your Denominator',
    localT
  );

  // Left Column: Safe AI Diagnostics
  const leftIn = easeOutCubic((localT - 0.8) / 0.8);
  ctx.save();
  ctx.globalAlpha = leftIn;
  drawPanel(ctx, 84, 186, 540, 356, 16, '#1F3340', 'rgba(85, 184, 168, 0.5)', 1.8);
  ctx.font = `800 20px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.teal;
  ctx.textAlign = 'left';
  ctx.fillText('WHERE AI ADDS VALUE', 114, 232);

  const safeItems = [
    {
      title: 'Draft Reconciliation SQL',
      desc: 'Generate checkpoint queries comparing assignment counts against delivery and order feeds.',
    },
    {
      title: 'Cluster Delivery & Error Reasons',
      desc: 'Group bounce codes, suppression triggers, and opt-out anomalies by variant.',
    },
    {
      title: 'Spot Join-Coverage Shifts',
      desc: 'Surface suspicious drops in join rates by calendar day or acquisition source.',
    },
  ];
  safeItems.forEach((item, idx) => {
    const iy = 264 + idx * 88;
    const itemProg = easeOutCubic((localT - (1.8 + idx * 1.3)) / 0.6);
    drawCheckBadge(ctx, 128, iy + 18, 13, itemProg, C.teal);
    ctx.save();
    ctx.globalAlpha = itemProg * leftIn;
    ctx.font = `700 16px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.textPrimary;
    ctx.fillText(item.title, 154, iy + 16);
    ctx.font = `400 14px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    drawWrappedText(ctx, item.desc, 154, iy + 39, 444, 20, 'left');
    ctx.restore();
  });
  ctx.restore();

  // Right Column: Strictly Prohibited
  const rightIn = easeOutCubic((localT - 5.2) / 0.8);
  ctx.save();
  ctx.globalAlpha = rightIn;
  drawPanel(ctx, 656, 186, 540, 356, 16, '#2D2732', 'rgba(227, 120, 91, 0.5)', 1.8);
  ctx.font = `800 20px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.coral;
  ctx.textAlign = 'left';
  ctx.fillText('STRICTLY PROHIBITED', 686, 232);

  const badItems = [
    {
      title: 'Silently Delete Unmatched Records',
      desc: 'Dropping missing rows hides real pipeline bugs and creates survivorship bias.',
    },
    {
      title: 'Redefine Denominator to Force a Pass',
      desc: 'Never trim cohorts until the Chi-Square p-value turns green.',
    },
    {
      title: 'Mutate Original Assignment Tables',
      desc: 'Keep the randomized ledger read-only; log every fix in a versioned table.',
    },
  ];
  badItems.forEach((item, idx) => {
    const iy = 264 + idx * 88;
    const itemProg = easeOutCubic((localT - (6.2 + idx * 1.3)) / 0.6);
    ctx.save();
    ctx.globalAlpha = itemProg * rightIn;
    ctx.beginPath();
    ctx.arc(700, iy + 18, 13, 0, Math.PI * 2);
    ctx.fillStyle = C.coral;
    ctx.fill();
    ctx.font = `700 13px ${FONT_MONO}`;
    ctx.fillStyle = '#182430';
    ctx.textAlign = 'center';
    ctx.fillText('✕', 700, iy + 23);

    ctx.textAlign = 'left';
    ctx.font = `700 16px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.textPrimary;
    ctx.fillText(item.title, 726, iy + 16);
    ctx.font = `400 14px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    drawWrappedText(ctx, item.desc, 726, iy + 39, 444, 20, 'left');
    ctx.restore();
  });
  ctx.restore();

  // Bottom Governance Flow
  const govIn = easeOutCubic((localT - 10.6) / 0.8);
  ctx.save();
  ctx.globalAlpha = govIn;
  drawPanel(ctx, 84, 576, 1112, 74, 14, '#213241', 'rgba(138, 174, 198, 0.35)', 1.5);
  ctx.font = `700 16px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText(
    'Immutable Assignment Table    →    Review Generated SQL    →    Analyst Sign-Off on Corrected Data',
    640,
    620
  );
  ctx.restore();
}

// ============================================================================
// SCENE 7 (148 - 168s): 5-STEP CHECKLIST & FINAL GATE (Inspired by Blog Image 5)
// ============================================================================
function renderScene7(ctx: CanvasRenderingContext2D, localT: number) {
  drawChapterHeader(
    ctx,
    8,
    'Launch Approval Gate',
    'THE 5-STEP CRM HOLDOUT INTEGRITY CHECKLIST',
    'Essential Quality Gates to Audit Holdout Groups & Detect Sample Ratio Mismatch (SRM)',
    localT
  );

  // Horizontal connecting track behind the 5 cards (Exact Image 5 visual!)
  const lineIn = easeOutCubic((localT - 0.5) / 1.0);
  ctx.save();
  ctx.globalAlpha = lineIn;
  ctx.strokeStyle = 'rgba(138, 174, 198, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 390);
  ctx.lineTo(140 + 1000 * lineIn, 390);
  ctx.stroke();
  ctx.restore();

  const steps = [
    {
      title: '1. Randomization & Assignment',
      body: 'Verify persistent user-level hashing & consistent group allocation across platforms.',
      glyph: 'SPLIT',
    },
    {
      title: '2. Suppression & Exclusion Rules',
      body: 'Suppress marketing interventions only; preserve required service messages.',
      glyph: 'SHIELD',
    },
    {
      title: '3. Cross-Channel Delivery Audit',
      body: 'Check email, SMS, push & in-app logs to catch holdout leakage early.',
      glyph: 'FUNNEL',
    },
    {
      title: '4. Sample Ratio Mismatch Check',
      body: 'Run Pearson Chi-Square on observed vs expected counts against your threshold.',
      glyph: 'CHI',
    },
    {
      title: '5. Incrementality & Lift Audit',
      body: 'Connect trusted conversion, contribution & guardrails to a retention owner.',
      glyph: 'LIFT',
    },
  ];

  const cardW = 212;
  const gap = 22;
  const startX = 66;

  steps.forEach((step, idx) => {
    const startSec = 1.2 + idx * 2.1;
    const cIn = easeOutCubic((localT - startSec) / 0.7);
    if (cIn <= 0.01) return;

    const cx = startX + idx * (cardW + gap);
    const cy = 192 + (1 - cIn) * 20;

    ctx.save();
    ctx.globalAlpha = cIn;
    drawPanel(ctx, cx, cy, cardW, 382, 16, '#233443', 'rgba(138, 174, 198, 0.42)', 1.6);

    // Top inner icon tile (Exact Image 5 card structure!)
    drawPanel(ctx, cx + 16, cy + 16, cardW - 32, 136, 12, '#304556', 'rgba(138, 174, 198, 0.22)', 1);

    // Mint Checkmark Badge at top-right corner of inner tile
    drawCheckBadge(ctx, cx + cardW - 22, cy + 24, 15, clamp01((localT - (startSec + 0.35)) / 0.4), C.teal);

    // Custom vector icon per step
    drawStepIcon(ctx, step.glyph, cx + cardW / 2, cy + 86);

    // Step title & description
    ctx.font = `700 16px ${FONT_DISPLAY}`;
    ctx.fillStyle = C.textPrimary;
    ctx.textAlign = 'left';
    const nextY = drawWrappedText(ctx, step.title, cx + 18, cy + 184, cardW - 36, 22, 'left');

    ctx.font = `400 13.5px ${FONT_BODY}`;
    ctx.fillStyle = C.textSecondary;
    drawWrappedText(ctx, step.body, cx + 18, nextY + 12, cardW - 36, 20, 'left');
    ctx.restore();
  });

  // Bottom Signature Takeaway Bar (Exact Image 5 Teal-Bordered Bar!)
  const barIn = easeOutCubic((localT - 12.2) / 0.9);
  ctx.save();
  ctx.globalAlpha = barIn;
  const by = 602 + (1 - barIn) * 14;
  drawPanel(ctx, 66, by, 1148, 60, 12, '#1F3542', C.teal, 2.2);
  ctx.font = `800 21px ${FONT_DISPLAY}`;
  ctx.fillStyle = C.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('A Broken Holdout Destroys Experiment Validity — Always Audit First', 640, by + 37);
  ctx.restore();
}

// ============================================================================
// HELPER VECTOR GLYPHS
// ============================================================================
function evalCubicBezier(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  t: number
) {
  const mt = 1 - t;
  return {
    x: mt * mt * mt * x0 + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3,
    y: mt * mt * mt * y0 + 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t * y3,
  };
}

function drawPeopleGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  // Center head & torso
  ctx.beginPath();
  ctx.arc(0, -10, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 16, 15, Math.PI, 0);
  ctx.fill();
  // Side heads
  ctx.globalAlpha = 0.72;
  [-16, 16].forEach((ox) => {
    ctx.beginPath();
    ctx.arc(ox, -5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ox, 16, 10, Math.PI, 0);
    ctx.fill();
  });
  ctx.restore();
}

function drawArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - 6, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9, y2 - 5);
  ctx.lineTo(x2 - 9, y2 + 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStepIcon(ctx: CanvasRenderingContext2D, kind: string, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  if (kind === 'SPLIT') {
    ctx.strokeStyle = '#9BB4C7';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 2);
    ctx.lineTo(-26, 2);
    ctx.lineTo(-26, 16);
    ctx.moveTo(0, 2);
    ctx.lineTo(26, 2);
    ctx.lineTo(26, 16);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -24, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#B4C7D6';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-26, 26, 13, 0, Math.PI * 2);
    ctx.fillStyle = C.teal;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(26, 26, 13, 0, Math.PI * 2);
    ctx.fillStyle = C.coral;
    ctx.fill();
  } else if (kind === 'SHIELD') {
    ctx.strokeStyle = '#9BB4C7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-6, -2, 26, 0, Math.PI * 2);
    ctx.stroke();
    drawPeopleGlyph(ctx, -6, 0, '#B4C7D6', 0.65);

    ctx.beginPath();
    ctx.arc(20, 22, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#243544';
    ctx.fill();
    ctx.strokeStyle = C.coral;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, 12);
    ctx.lineTo(30, 32);
    ctx.stroke();
  } else if (kind === 'FUNNEL') {
    ctx.beginPath();
    ctx.moveTo(-26, -8);
    ctx.lineTo(26, -8);
    ctx.lineTo(8, 16);
    ctx.lineTo(8, 34);
    ctx.lineTo(-8, 28);
    ctx.lineTo(-8, 16);
    ctx.closePath();
    ctx.fillStyle = '#92AABF';
    ctx.fill();

    // Small floating channel boxes above funnel
    drawPanel(ctx, -32, -32, 18, 14, 3, C.teal, '', 0);
    drawPanel(ctx, -9, -36, 18, 14, 3, '#B4C7D6', '', 0);
    drawPanel(ctx, 14, -32, 18, 14, 3, C.coral, '', 0);
  } else if (kind === 'CHI') {
    // Mini calculator + tilted balance scale
    drawPanel(ctx, -34, -26, 30, 38, 5, '#8FA8BC', '', 0);
    ctx.fillStyle = '#243544';
    ctx.fillRect(-29, -20, 20, 9);
    ctx.fillStyle = C.coral;
    ctx.fillRect(-16, -6, 7, 13);

    ctx.font = `800 24px ${FONT_MONO}`;
    ctx.fillStyle = C.coral;
    ctx.textAlign = 'center';
    ctx.fillText('%', 22, -4);

    // Tilted balance bar
    ctx.strokeStyle = '#B4C7D6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-30, 22);
    ctx.lineTo(30, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(-10, 34);
    ctx.lineTo(10, 34);
    ctx.closePath();
    ctx.fillStyle = '#B4C7D6';
    ctx.fill();
  } else if (kind === 'LIFT') {
    // Upward Teal arrow + bar chart
    ctx.fillStyle = C.teal;
    ctx.beginPath();
    ctx.moveTo(-26, -30);
    ctx.lineTo(-10, -10);
    ctx.lineTo(-19, -10);
    ctx.lineTo(-19, 32);
    ctx.lineTo(-33, 32);
    ctx.lineTo(-33, -10);
    ctx.lineTo(-42, -10);
    ctx.closePath();
    ctx.fill();

    const bars = [
      { x: -4, h: 18, c: '#8FA8BC' },
      { x: 10, h: 28, c: C.coral },
      { x: 24, h: 42, c: C.teal },
    ];
    bars.forEach((b) => {
      drawPanel(ctx, b.x, 32 - b.h, 10, b.h, 2, b.c, '', 0);
    });

    // Trend line above bars
    ctx.strokeStyle = '#D7E5F0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(14, -8);
    ctx.lineTo(34, -24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBurnedCaptions(ctx: CanvasRenderingContext2D, timeSec: number) {
  const active = CAPTION_CUES.find((c) => timeSec >= c.startSec && timeSec <= c.endSec);
  if (!active) return;

  ctx.save();
  ctx.font = `500 18px ${FONT_BODY}`;
  const maxW = 920;
  const words = active.text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxW && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineH = 26;
  const boxH = lines.length * lineH + 18;
  const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width));
  const boxW = maxLineW + 40;
  const bx = (1280 - boxW) / 2;
  const by = 700 - boxH;

  drawPanel(ctx, bx, by, boxW, boxH, 8, 'rgba(11, 18, 25, 0.86)', 'rgba(148, 184, 210, 0.22)', 1);
  ctx.fillStyle = '#F7FAFC';
  ctx.textAlign = 'center';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 640, by + 26 + idx * lineH);
  });
  ctx.restore();
}

/**
 * Master deterministic frame renderer at 1280x720 logical coordinates.
 * Used identically by both the interactive 60fps player AND the WebM video exporter.
 */
export function renderExplainerFrame(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  options: RenderOptions = {}
): void {
  const t = Math.max(0, Math.min(TOTAL_DURATION_SEC, timeSec));

  ctx.save();
  drawBackdrop(ctx, 1280, 720, t, options.backdropImage);

  // Locate active chapter
  let chIdx = 0;
  for (let i = VIDEO_CHAPTERS.length - 1; i >= 0; i--) {
    if (t >= VIDEO_CHAPTERS[i].startSec) {
      chIdx = i;
      break;
    }
  }
  const ch = VIDEO_CHAPTERS[chIdx];
  const localT = t - ch.startSec;
  const remaining = ch.endSec - t;

  // Smooth fade-out transition in the last 0.38s of each chapter (except the very end)
  const fadeOut = chIdx < VIDEO_CHAPTERS.length - 1 ? clamp01(remaining / 0.38) : 1;
  ctx.save();
  ctx.globalAlpha = fadeOut;

  switch (chIdx) {
    case 0:
      renderScene0(ctx, localT, t);
      break;
    case 1:
      renderScene1(ctx, localT, t);
      break;
    case 2:
      renderScene2(ctx, localT);
      break;
    case 3:
      renderScene3(ctx, localT);
      break;
    case 4:
      renderScene4(ctx, localT, t);
      break;
    case 5:
      renderScene5(ctx, localT, t);
      break;
    case 6:
      renderScene6(ctx, localT);
      break;
    case 7:
      renderScene7(ctx, localT);
      break;
  }
  ctx.restore();

  // Subtle top progress hairline across entire video
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, 0, 1280, 3);
  ctx.fillStyle = C.teal;
  ctx.fillRect(0, 0, 1280 * (t / TOTAL_DURATION_SEC), 3);

  // Optional burned-in YouTube captions (for WebM export)
  if (options.showBurnedCaptions) {
    drawBurnedCaptions(ctx, t);
  }

  ctx.restore();
}
