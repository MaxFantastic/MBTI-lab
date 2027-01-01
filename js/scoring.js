(function (root) {
  'use strict';

  const ns = (root.MBTI = root.MBTI || {});

  function getDeps() {
    if (typeof module !== 'undefined' && module.exports && (!ns.QUESTIONS || !ns.TYPES)) {
      const q = require('../data/questions.js');
      const t = require('../data/types.js');
      return {
        QUESTIONS: ns.QUESTIONS || q.QUESTIONS,
        TYPES: ns.TYPES || t.TYPES,
        GROUPS: ns.GROUPS || t.GROUPS,
        AXIS_META: ns.AXIS_META || t.AXIS_META
      };
    }
    return {
      QUESTIONS: ns.QUESTIONS,
      TYPES: ns.TYPES,
      GROUPS: ns.GROUPS,
      AXIS_META: ns.AXIS_META
    };
  }

  const AXIS_ORDER = ['EI', 'SN', 'TF', 'JP'];
  const AXIS_POLES = {
    EI: ['E', 'I'],
    SN: ['S', 'N'],
    TF: ['T', 'F'],
    JP: ['J', 'P']
  };

  function getClarity(dominantPct) {
    const delta = Math.abs(dominantPct - 50);
    if (delta <= 6) return '均衡';
    if (delta <= 20) return '倾向';
    return '鲜明';
  }

  function buildAxisInterpretation(axis, dominantPole, pct) {
    const { AXIS_META } = getDeps();
    const meta = AXIS_META[axis];
    if (!meta) return '';
    const isLeft = dominantPole === meta.left;
    const base = isLeft ? meta.leftDesc : meta.rightDesc;
    const delta = Math.abs(pct - 50);
    if (delta <= 6) {
      return `你在「${meta.leftName} / ${meta.rightName}」之间比较均衡，会随情境灵活切换。`;
    }
    return base;
  }

  /**
   * Compute full MBTI result from an array or map of answers keyed by question index (0..27) or question id (1..28).
   * Each value should be an integer in [-3, 3], where +3 = strongly agree, 0 = neutral, -3 = strongly disagree.
   */
  function calculateResult(answers, opts) {
    const { QUESTIONS, TYPES, GROUPS, AXIS_META } = getDeps();
    const sums = { EI: 0, SN: 0, TF: 0, JP: 0 };
    const counts = { EI: 0, SN: 0, TF: 0, JP: 0 };
    const maxPerAxis = { EI: 0, SN: 0, TF: 0, JP: 0 };

    QUESTIONS.forEach((q, idx) => {
      const raw = Array.isArray(answers)
        ? answers[idx]
        : (answers && answers[q.id] !== undefined ? answers[q.id] : answers && answers[idx]);
      const val = typeof raw === 'number' && Number.isFinite(raw) ? Math.max(-3, Math.min(3, raw)) : 0;
      const [leftPole] = AXIS_POLES[q.axis];
      const signed = q.pole === leftPole ? val : -val;
      sums[q.axis] += signed;
      maxPerAxis[q.axis] += 3;
      if (raw !== null && raw !== undefined) counts[q.axis] += 1;
    });

    const axes = AXIS_ORDER.map((axis) => {
      const [leftPole, rightPole] = AXIS_POLES[axis];
      const max = maxPerAxis[axis] || 21;
      const sum = sums[axis];
      const leftPct = Math.round(((sum + max) / (2 * max)) * 100);
      const rightPct = 100 - leftPct;
      const dominantPole = sum >= 0 ? leftPole : rightPole;
      const dominantPct = dominantPole === leftPole ? leftPct : rightPct;
      const meta = AXIS_META[axis];
      return {
        axis,
        title: meta.title,
        leftPole,
        rightPole,
        leftName: meta.leftName,
        rightName: meta.rightName,
        leftEn: meta.leftEn,
        rightEn: meta.rightEn,
        leftPct,
        rightPct,
        dominantPole,
        dominantName: dominantPole === leftPole ? meta.leftName : meta.rightName,
        dominantPct,
        clarity: getClarity(dominantPct),
        interpretation: buildAxisInterpretation(axis, dominantPole, dominantPct)
      };
    });

    const code = axes.map((a) => a.dominantPole).join('');
    const profile = TYPES[code];
    const group = GROUPS[profile.group];

    return {
      code,
      profile,
      group,
      axes,
      completedAt: (opts && opts.completedAt) || new Date().toISOString(),
      isShared: Boolean(opts && opts.isShared)
    };
  }

  /**
   * Build result object directly from validated left-pole percentages (for URL hash sharing).
   */
  function buildResultFromPercentages(code, leftPcts, opts) {
    const { TYPES, GROUPS, AXIS_META } = getDeps();
    const upper = String(code || '').toUpperCase();
    if (!TYPES[upper]) return null;
    if (!Array.isArray(leftPcts) || leftPcts.length !== 4) return null;

    const axes = AXIS_ORDER.map((axis, i) => {
      const [leftPole, rightPole] = AXIS_POLES[axis];
      const leftPct = Math.max(0, Math.min(100, Math.round(leftPcts[i])));
      const rightPct = 100 - leftPct;
      const dominantPole = leftPct > 50
        ? leftPole
        : (leftPct < 50 ? rightPole : (upper[i] === rightPole ? rightPole : leftPole));
      const dominantPct = dominantPole === leftPole ? leftPct : rightPct;
      const meta = AXIS_META[axis];
      return {
        axis,
        title: meta.title,
        leftPole,
        rightPole,
        leftName: meta.leftName,
        rightName: meta.rightName,
        leftEn: meta.leftEn,
        rightEn: meta.rightEn,
        leftPct,
        rightPct,
        dominantPole,
        dominantName: dominantPole === leftPole ? meta.leftName : meta.rightName,
        dominantPct,
        clarity: getClarity(dominantPct),
        interpretation: buildAxisInterpretation(axis, dominantPole, dominantPct)
      };
    });

    const resolvedCode = axes.map((a) => a.dominantPole).join('');
    const profile = TYPES[resolvedCode];
    const group = GROUPS[profile.group];

    return {
      code: resolvedCode,
      profile,
      group,
      axes,
      completedAt: (opts && opts.completedAt) || new Date().toISOString(),
      isShared: Boolean(opts && opts.isShared)
    };
  }

  /**
   * Encode result into compact URL hash: #r=ENTJ-74-68-81-62 (E%, S%, T%, J%).
   */
  function encodeResultHash(result) {
    if (!result || !result.code || !Array.isArray(result.axes) || result.axes.length !== 4) return '';
    const pcts = result.axes.map((a) => String(Math.max(0, Math.min(100, Math.round(a.leftPct)))));
    return `#r=${result.code}-${pcts.join('-')}`;
  }

  /**
   * Strictly parse and validate a shared result hash.
   * Returns null if malformed or inconsistent.
   */
  function decodeResultHash(hash) {
    const { TYPES } = getDeps();
    if (typeof hash !== 'string') return null;
    const match = hash.trim().match(/^#?r=([EI][SN][TF][JP])-(\d{1,3})-(\d{1,3})-(\d{1,3})-(\d{1,3})$/i);
    if (!match) return null;
    const code = match[1].toUpperCase();
    if (!TYPES[code]) return null;
    const pcts = [match[2], match[3], match[4], match[5]].map((v) => Number(v));
    if (pcts.some((n) => !Number.isInteger(n) || n < 0 || n > 100)) return null;
    return buildResultFromPercentages(code, pcts, { isShared: true });
  }

  /**
   * Minimalist Swiss 4-pillar geometric SVG emblem.
   * Each pillar encodes the user's E/I, S/N, T/F, J/P axis ratio deterministically.
   */
  function buildEmblemSvg(axes, options) {
    const opts = options || {};
    const size = opts.size || 128;
    const accent = opts.accent || 'currentColor';
    const track = opts.track || 'rgba(127, 127, 134, 0.16)';
    const label = opts.ariaLabel || '人格四维几何徽章';

    const list = Array.isArray(axes) && axes.length === 4
      ? axes
      : [
          { leftPct: 68, dominantPole: 'E' },
          { leftPct: 34, dominantPole: 'N' },
          { leftPct: 76, dominantPole: 'T' },
          { leftPct: 62, dominantPole: 'J' }
        ];

    const viewW = 128;
    const viewH = 128;
    const padX = 23;
    const gap = 10;
    const pillarW = 13; // 23*2 + 13*4 + 10*3 = 128 (exact integer symmetry)
    const rx = 6.5;
    const railTop = 18;
    const railH = 88;
    const midY = railTop + railH / 2; // 62

    const cornerTicks = [
      'M11 17V11H17',
      'M111 11H117V17',
      'M11 111V117H17',
      'M111 117H117V111'
    ].join(' ');

    const bars = list.map((axis, i) => {
      const x = padX + i * (pillarW + gap);
      const cx = x + rx;
      const rawPct = typeof axis.leftPct === 'number' && Number.isFinite(axis.leftPct) ? axis.leftPct : 50;
      const pct = Math.max(16, Math.min(88, Math.round(rawPct)));
      const fillH = Math.max(14, Math.round((pct / 100) * railH));
      const y = railTop + (railH - fillH);
      const fillOpacity = rawPct >= 50 ? '1' : '0.82';

      return [
        `<rect x="${x}" y="${railTop}" width="${pillarW}" height="${railH}" rx="${rx}" fill="${track}" />`,
        `<rect x="${x}" y="${y}" width="${pillarW}" height="${fillH}" rx="${rx}" fill="${accent}" fill-opacity="${fillOpacity}" />`,
        `<circle cx="${cx}" cy="${(y + rx).toFixed(1)}" r="2" fill="#FFFFFF" fill-opacity="0.9" />`,
        `<circle cx="${cx}" cy="114" r="1.35" fill="currentColor" fill-opacity="0.28" />`
      ].join('');
    }).join('');

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" width="${size}" height="${size}" role="img" aria-label="${label}" class="emblem-svg">`,
      `<path d="${cornerTicks}" fill="none" stroke="currentColor" stroke-opacity="0.22" stroke-width="1" />`,
      `<line x1="11" y1="${midY}" x2="16" y2="${midY}" stroke="currentColor" stroke-opacity="0.34" stroke-width="1" />`,
      `<line x1="18" y1="${midY}" x2="${viewW - 18}" y2="${midY}" stroke="currentColor" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="2 3" />`,
      `<line x1="${viewW - 16}" y1="${midY}" x2="${viewW - 11}" y2="${midY}" stroke="currentColor" stroke-opacity="0.34" stroke-width="1" />`,
      bars,
      `</svg>`
    ].join('');
  }

  ns.AXIS_ORDER = AXIS_ORDER;
  ns.AXIS_POLES = AXIS_POLES;
  ns.calculateResult = calculateResult;
  ns.buildResultFromPercentages = buildResultFromPercentages;
  ns.encodeResultHash = encodeResultHash;
  ns.decodeResultHash = decodeResultHash;
  ns.buildAxisInterpretation = buildAxisInterpretation;
  ns.buildEmblemSvg = buildEmblemSvg;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      AXIS_ORDER,
      AXIS_POLES,
      calculateResult,
      buildResultFromPercentages,
      encodeResultHash,
      decodeResultHash,
      buildAxisInterpretation,
      buildEmblemSvg
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
