(function (root) {
  'use strict';

  const ns = (root.MBTI = root.MBTI || {});

  const FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif';
  const NO_START_PUNCT = new Set(['，', '。', '、', '；', '：', '？', '！', '）', '》', '”', '’', '·', ',', '.', ';', ':', '?', '!']);

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  /**
   * Wrap text cleanly for both CJK and Latin characters with CJK kinsoku punctuation handling.
   */
  function wrapText(ctx, text, maxWidth) {
    const str = String(text || '');
    const lines = [];
    let current = '';

    for (let i = 0; i < str.length; i += 1) {
      const ch = str[i];
      if (ch === '\n') {
        lines.push(current);
        current = '';
        continue;
      }

      const next = current + ch;
      if (ctx.measureText(next).width > maxWidth && current.length > 0) {
        // Avoid starting a new line with closing/delimiter punctuation
        if (NO_START_PUNCT.has(ch) && current.length > 1) {
          const carry = current[current.length - 1];
          lines.push(current.slice(0, -1));
          current = carry + ch;
        } else {
          lines.push(current);
          current = ch === ' ' ? '' : ch;
        }
      } else {
        current = next;
      }
    }

    if (current) lines.push(current);
    return lines;
  }

  function fitSingleLine(ctx, text, maxWidth) {
    const str = String(text || '');
    if (ctx.measureText(str).width <= maxWidth) return str;
    let out = str;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
      out = out.slice(0, -1);
    }
    return `${out}…`;
  }

  function formatDateStamp(iso) {
    const d = iso ? new Date(iso) : new Date();
    const valid = Number.isNaN(d.getTime()) ? new Date() : d;
    const yyyy = valid.getFullYear();
    const mm = String(valid.getMonth() + 1).padStart(2, '0');
    const dd = String(valid.getDate()).padStart(2, '0');
    return `${yyyy}.${mm}.${dd}`;
  }

  function drawBrandMark(ctx, x, y, size, color) {
    const bars = [
      { rx: 0.08, ry: 0.40, rw: 0.14, rh: 0.48, alpha: 1 },
      { rx: 0.31, ry: 0.22, rw: 0.14, rh: 0.66, alpha: 0.72 },
      { rx: 0.54, ry: 0.12, rw: 0.14, rh: 0.76, alpha: 1 },
      { rx: 0.77, ry: 0.34, rw: 0.14, rh: 0.54, alpha: 0.72 }
    ];
    bars.forEach((b) => {
      ctx.save();
      ctx.globalAlpha = b.alpha;
      const bw = size * b.rw;
      roundRectPath(ctx, x + size * b.rx, y + size * b.ry, bw, size * b.rh, bw / 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    });
  }

  function drawCornerTick(ctx, x1, y1, cx, cy, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawEmblemOnCanvas(ctx, axes, x, y, size, palette) {
    // Concentric Swiss instrument housing
    roundRectPath(ctx, x, y, size, size, 26);
    ctx.fillStyle = palette.surfaceSubtle;
    ctx.fill();
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Corner registration L-ticks
    const inset = 18;
    const arm = 9;
    ctx.save();
    ctx.strokeStyle = palette.hairlineStrong;
    ctx.lineWidth = 1.5;
    drawCornerTick(ctx, x + inset, y + inset + arm, x + inset, y + inset, x + inset + arm, y + inset);
    drawCornerTick(ctx, x + size - inset - arm, y + inset, x + size - inset, y + inset, x + size - inset, y + inset + arm);
    drawCornerTick(ctx, x + inset, y + size - inset - arm, x + inset, y + size - inset, x + inset + arm, y + size - inset);
    drawCornerTick(ctx, x + size - inset - arm, y + size - inset, x + size - inset, y + size - inset, x + size - inset, y + size - inset - arm);
    ctx.restore();

    const padX = Math.round(size * 0.18);
    const gap = Math.round(size * 0.078);
    const pillarW = (size - padX * 2 - gap * 3) / 4;
    const rx = pillarW / 2;
    const railTop = y + Math.round(size * 0.15);
    const railH = Math.round(size * 0.67);
    const midY = railTop + railH / 2;

    // 50% equilibrium datum ticks & dashed inner hairline
    ctx.save();
    ctx.strokeStyle = palette.hairlineStrong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + inset, midY);
    ctx.lineTo(x + inset + 8, midY);
    ctx.moveTo(x + size - inset - 8, midY);
    ctx.lineTo(x + size - inset, midY);
    ctx.stroke();

    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(x + inset + 12, midY);
    ctx.lineTo(x + size - inset - 12, midY);
    ctx.strokeStyle = palette.hairline;
    ctx.stroke();
    ctx.restore();

    axes.forEach((axis, i) => {
      const px = x + padX + i * (pillarW + gap);
      const rawPct = typeof axis.leftPct === 'number' && Number.isFinite(axis.leftPct) ? axis.leftPct : 50;
      const pct = Math.max(16, Math.min(88, Math.round(rawPct)));
      const fillH = Math.max(Math.round(pillarW), Math.round((pct / 100) * railH));
      const py = railTop + (railH - fillH);
      const cx = px + rx;

      // Full capsule rail
      roundRectPath(ctx, px, railTop, pillarW, railH, rx);
      ctx.fillStyle = palette.track;
      ctx.fill();

      // Dominant ratio capsule
      ctx.save();
      ctx.globalAlpha = rawPct >= 50 ? 1 : 0.82;
      roundRectPath(ctx, px, py, pillarW, fillH, rx);
      ctx.fillStyle = palette.accentFill;
      ctx.fill();
      ctx.restore();

      // Concentric specular pupil inside top cap
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, py + rx, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.restore();

      // Bottom index marker
      ctx.beginPath();
      ctx.arc(cx, railTop + railH + 13, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = palette.hairlineStrong;
      ctx.fill();
    });
  }

  /**
   * Generate a 1080×1440 Swiss editorial Personality Card PNG.
   * Returns Promise<{ dataUrl, blob, filename }>.
   */
  async function generateCardPng(result, options) {
    const opts = options || {};
    const theme = opts.theme === 'dark' ? 'dark' : 'light';
    const nickname = String(opts.nickname || '').trim().slice(0, 20);
    const W = 1080;
    const H = 1440;
    const M = 84;
    const CW = W - M * 2; // 912

    const groupTheme = result.group[theme] || result.group.light;
    const lightAccent = result.group.code === 'NF' ? '#0C6B63' : groupTheme.accent;

    const palette = theme === 'dark'
      ? {
          bg: '#070708',
          surface: '#141416',
          surfaceSubtle: '#1C1C20',
          label: '#F5F5F7',
          label2: '#AEAEB2',
          label3: '#98989D',
          hairline: 'rgba(245, 245, 247, 0.12)',
          hairlineStrong: 'rgba(245, 245, 247, 0.25)',
          track: 'rgba(245, 245, 247, 0.11)',
          accent: groupTheme.accent,
          accentFill: groupTheme.fill,
          accentSoft: groupTheme.soft,
          accentBorder: groupTheme.border || 'rgba(245, 245, 247, 0.22)'
        }
      : {
          bg: '#EEEEF2',
          surface: '#FFFFFF',
          surfaceSubtle: '#F6F6F9',
          label: '#1D1D1F',
          label2: '#515154',
          label3: '#59595E',
          hairline: 'rgba(29, 29, 31, 0.10)',
          hairlineStrong: 'rgba(29, 29, 31, 0.22)',
          track: 'rgba(29, 29, 31, 0.08)',
          accent: lightAccent,
          accentFill: groupTheme.fill,
          accentSoft: groupTheme.soft,
          accentBorder: groupTheme.border || 'rgba(29, 29, 31, 0.16)'
        };

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 1. Outer Gallery Mat & Inner Sheet Frame
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    roundRectPath(ctx, 32, 32, W - 64, H - 64, 38);
    ctx.fillStyle = palette.surface;
    ctx.fill();
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 2. Masthead Row
    drawBrandMark(ctx, M, 89, 26, palette.label);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `600 23px ${FONT_STACK}`;
    ctx.fillStyle = palette.label;
    ctx.fillText('TYPE · MBTI', M + 36, 103);

    ctx.textAlign = 'right';
    ctx.font = `500 21px ${FONT_STACK}`;
    ctx.fillStyle = palette.label3;
    ctx.fillText(`ARCHIVE · ${formatDateStamp(result.completedAt)}`, W - M, 103);
    ctx.textAlign = 'left';

    // Top rule
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M, 142);
    ctx.lineTo(W - M, 142);
    ctx.stroke();

    // 3. Group Classification & Optional Dedication
    roundRectPath(ctx, M, 182, 10, 10, 3);
    ctx.fillStyle = palette.accentFill;
    ctx.fill();

    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.fillStyle = palette.accent;
    const groupText = `${result.group.code} · ${result.group.name}  /  ${result.group.enName.toUpperCase()}`;
    ctx.fillText(groupText, M + 20, 188);
    const groupW = ctx.measureText(groupText).width + 44;

    if (nickname) {
      ctx.textAlign = 'right';
      ctx.font = `500 22px ${FONT_STACK}`;
      ctx.fillStyle = palette.label2;
      const maxNickW = Math.max(180, CW - groupW);
      ctx.fillText(fitSingleLine(ctx, `FOR · ${nickname}`, maxNickW), W - M, 188);
      ctx.textAlign = 'left';
    }

    // 4. Optical Hero Zone: 4-Letter Code + Archetype Title locked to Emblem [228..440]
    const emblemSize = 212;
    const emblemX = W - M - emblemSize;
    const emblemY = 228;
    drawEmblemOnCanvas(ctx, result.axes, emblemX, emblemY, emblemSize, palette);

    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 158px ${FONT_STACK}`;
    ctx.fillStyle = palette.label;
    ctx.fillText(result.code, M - 5, 356);

    ctx.font = `600 50px ${FONT_STACK}`;
    ctx.fillStyle = palette.label;
    ctx.fillText(result.profile.name, M, 430);

    const nameW = ctx.measureText(result.profile.name).width;
    ctx.font = `400 30px ${FONT_STACK}`;
    ctx.fillStyle = palette.label3;
    ctx.fillText(result.profile.enName, M + nameW + 20, 428);

    // 5. Tagline & Keyword Capsules
    ctx.font = `400 28px ${FONT_STACK}`;
    ctx.fillStyle = palette.label2;
    const taglineLines = wrapText(ctx, result.profile.tagline, CW).slice(0, 2);
    let ty = 502;
    taglineLines.forEach((line) => {
      ctx.fillText(line, M, ty);
      ty += 42;
    });

    let pillX = M;
    const pillY = taglineLines.length > 1 ? 564 : 536;
    const ph = 48;
    ctx.textBaseline = 'middle';
    ctx.font = `600 22px ${FONT_STACK}`;
    result.profile.keywords.forEach((kw) => {
      const tw = ctx.measureText(kw).width;
      const pw = tw + 40;
      if (pillX + pw > W - M) return;
      roundRectPath(ctx, pillX, pillY, pw, ph, ph / 2);
      ctx.fillStyle = palette.accentSoft;
      ctx.fill();
      ctx.strokeStyle = palette.accentBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = palette.accent;
      ctx.fillText(kw, pillX + 20, pillY + ph / 2 + 1);
      pillX += pw + 14;
    });

    // 6. Four-Dimension Calibrated Spectrum
    const dimsTop = 644;
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M, dimsTop);
    ctx.lineTo(W - M, dimsTop);
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.font = `600 19px ${FONT_STACK}`;
    ctx.fillStyle = palette.label3;
    ctx.fillText('DIMENSION SPECTRUM · 四维偏好光谱', M, dimsTop + 40);

    ctx.textAlign = 'right';
    ctx.font = `500 18px ${FONT_STACK}`;
    ctx.fillText('50% EQUILIBRIUM', W - M, dimsTop + 40);
    ctx.textAlign = 'left';

    let rowY = dimsTop + 102;
    const rowStep = 96;

    result.axes.forEach((axis) => {
      const leftDom = axis.dominantPole === axis.leftPole;
      const rightDom = axis.dominantPole === axis.rightPole;

      // Left Pole
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.font = `${leftDom ? 600 : 500} ${leftDom ? 24 : 23}px ${FONT_STACK}`;
      ctx.fillStyle = leftDom ? palette.label : palette.label3;
      ctx.fillText(`${axis.leftPole}  ${axis.leftName}  ${axis.leftPct}%`, M, rowY);

      // Center Axis Title & Clarity
      ctx.textAlign = 'center';
      ctx.font = `500 19px ${FONT_STACK}`;
      ctx.fillStyle = palette.label3;
      ctx.fillText(`${axis.title} · ${axis.clarity}`, W / 2, rowY - 1);

      // Right Pole
      ctx.textAlign = 'right';
      ctx.font = `${rightDom ? 600 : 500} ${rightDom ? 24 : 23}px ${FONT_STACK}`;
      ctx.fillStyle = rightDom ? palette.label : palette.label3;
      ctx.fillText(`${axis.rightPct}%  ${axis.rightName}  ${axis.rightPole}`, W - M, rowY);
      ctx.textAlign = 'left';

      // Spectrum Track
      const barY = rowY + 18;
      const barH = 14;
      roundRectPath(ctx, M, barY, CW, barH, barH / 2);
      ctx.fillStyle = palette.track;
      ctx.fill();

      // Dominant Capsule Fill
      const pct = Math.max(0, Math.min(100, axis.dominantPct));
      const fillW = Math.max(28, Math.round((CW * pct) / 100));
      const fillX = leftDom ? M : (M + CW - fillW);
      roundRectPath(ctx, fillX, barY, fillW, barH, barH / 2);
      ctx.fillStyle = palette.accentFill;
      ctx.fill();

      // Center 50% Zero Datum Tick
      const midX = M + CW / 2;
      ctx.fillStyle = palette.surface;
      ctx.fillRect(midX - 2, barY - 1, 4, barH + 2);
      ctx.fillStyle = palette.hairlineStrong;
      ctx.fillRect(midX - 0.75, barY - 4, 1.5, barH + 8);

      rowY += rowStep;
    });

    // 7. Editorial Profile Summary Box
    const noteTop = 1126;
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M, noteTop);
    ctx.lineTo(W - M, noteTop);
    ctx.stroke();

    const boxY = 1152;
    const boxH = 148;
    roundRectPath(ctx, M, boxY, CW, boxH, 20);
    ctx.fillStyle = palette.surfaceSubtle;
    ctx.fill();
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Vertical Accent Rule inside Summary Box
    roundRectPath(ctx, M + 24, boxY + 26, 4, boxH - 52, 2);
    ctx.fillStyle = palette.accentFill;
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.font = `400 23.5px ${FONT_STACK}`;
    ctx.fillStyle = palette.label2;
    const sumLines = wrapText(ctx, result.profile.summary, CW - 76).slice(0, 3);
    const lineStep = 36;
    const blockH = (sumLines.length - 1) * lineStep;
    let sy = boxY + boxH / 2 - blockH / 2 + 1;
    sumLines.forEach((line) => {
      ctx.fillText(line, M + 48, sy);
      sy += lineStep;
    });

    // 8. Colophon Footer
    ctx.textBaseline = 'middle';
    ctx.font = `600 18px ${FONT_STACK}`;
    ctx.fillStyle = palette.label3;
    ctx.fillText('28-ITEM PERSONALITY PROFILE · 本地隐私计算', M, 1352);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.label2;
    ctx.fillText('TYPE · MBTI', W - M, 1352);
    ctx.textAlign = 'left';

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((b) => resolve(b), 'image/png');
      } else {
        resolve(null);
      }
    });

    return {
      dataUrl,
      blob,
      filename: `TYPE-MBTI-${result.code}.png`
    };
  }

  ns.generateCardPng = generateCardPng;
  ns.wrapCardText = wrapText;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generateCardPng, wrapCardText: wrapText };
  }
})(typeof window !== 'undefined' ? window : globalThis);
