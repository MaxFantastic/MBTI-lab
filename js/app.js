(function () {
  'use strict';

  const ns = window.MBTI;
  const QUESTIONS = ns.QUESTIONS;
  const SCALE_OPTIONS = ns.SCALE_OPTIONS;
  const TOTAL = QUESTIONS.length;

  const STORAGE_PROGRESS_KEY = 'mbtiLab.progress.v1';
  const STORAGE_RESULT_KEY = 'mbtiLab.lastResult.v1';

  const state = {
    view: 'home',
    answers: new Array(TOTAL).fill(null),
    currentIndex: 0,
    result: null,
    isSharedView: false,
    advanceTimer: null,
    cardTheme: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    cardNickname: '',
    cardDataUrl: '',
    cardBlob: null,
    cardFilename: 'TYPE-MBTI.png',
    toastTimer: null
  };

  // DOM references
  const els = {};

  function cacheDom() {
    els.app = document.getElementById('app');
    els.navHomeBtn = document.getElementById('navHomeBtn');
    els.navActionBtn = document.getElementById('navActionBtn');
    els.navQuizCounter = document.getElementById('navQuizCounter');
    els.progressTrack = document.getElementById('progressTrack');
    els.progressFill = document.getElementById('progressFill');

    els.views = {
      home: document.getElementById('viewHome'),
      quiz: document.getElementById('viewQuiz'),
      result: document.getElementById('viewResult')
    };

    // Home
    els.startBtn = document.getElementById('startBtn');
    els.resumeBtn = document.getElementById('resumeBtn');
    els.lastResultBtn = document.getElementById('lastResultBtn');
    els.homeSecondaryActions = document.getElementById('homeSecondaryActions');

    // Quiz
    els.quizStep = document.getElementById('quizStep');
    els.quizAxisLabel = document.getElementById('quizAxisLabel');
    els.quizCard = document.getElementById('quizCard');
    els.quizQuestion = document.getElementById('quizQuestion');
    els.likertGroup = document.getElementById('likertGroup');
    els.quizSelectionHint = document.getElementById('quizSelectionHint');
    els.prevBtn = document.getElementById('prevBtn');
    els.nextBtn = document.getElementById('nextBtn');
    els.quizResetBtn = document.getElementById('quizResetBtn');

    // Result
    els.sharedBanner = document.getElementById('sharedBanner');
    els.sharedBannerBtn = document.getElementById('sharedBannerBtn');
    els.resultGroupBadge = document.getElementById('resultGroupBadge');
    els.resultCode = document.getElementById('resultCode');
    els.resultName = document.getElementById('resultName');
    els.resultEnName = document.getElementById('resultEnName');
    els.resultTagline = document.getElementById('resultTagline');
    els.resultKeywords = document.getElementById('resultKeywords');
    els.resultEmblem = document.getElementById('resultEmblem');
    els.resultSummary = document.getElementById('resultSummary');
    els.resultAxes = document.getElementById('resultAxes');
    els.resultTraits = document.getElementById('resultTraits');
    els.resultStrengths = document.getElementById('resultStrengths');
    els.resultBlindspots = document.getElementById('resultBlindspots');
    els.resultWorkStyle = document.getElementById('resultWorkStyle');
    els.resultMatches = document.getElementById('resultMatches');
    els.openCardBtn = document.getElementById('openCardBtn');
    els.copyShareBtn = document.getElementById('copyShareBtn');
    els.retakeBtn = document.getElementById('retakeBtn');

    // Card modal
    els.cardModal = document.getElementById('cardModal');
    els.cardModalBackdrop = document.getElementById('cardModalBackdrop');
    els.cardModalClose = document.getElementById('cardModalClose');
    els.cardPreviewImg = document.getElementById('cardPreviewImg');
    els.cardPreviewStatus = document.getElementById('cardPreviewStatus');
    els.cardNicknameInput = document.getElementById('cardNicknameInput');
    els.cardThemeLight = document.getElementById('cardThemeLight');
    els.cardThemeDark = document.getElementById('cardThemeDark');
    els.downloadCardBtn = document.getElementById('downloadCardBtn');
    els.shareCardHint = document.getElementById('shareCardHint');

    // Toast
    els.toast = document.getElementById('toast');
  }

  // Persistence helpers
  function safeReadJson(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function safeWriteJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota or private mode failures
    }
  }

  function safeRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_err) {
      // Ignore
    }
  }

  function loadProgress() {
    const saved = safeReadJson(STORAGE_PROGRESS_KEY);
    if (!saved || !Array.isArray(saved.answers) || saved.answers.length !== TOTAL) {
      return null;
    }
    const answeredCount = saved.answers.filter((v) => typeof v === 'number').length;
    if (answeredCount === 0) return null;
    return {
      answers: saved.answers.map((v) => (typeof v === 'number' && v >= -3 && v <= 3 ? v : null)),
      currentIndex: Math.max(0, Math.min(TOTAL - 1, Number(saved.currentIndex) || 0)),
      answeredCount
    };
  }

  function saveProgress() {
    safeWriteJson(STORAGE_PROGRESS_KEY, {
      answers: state.answers,
      currentIndex: state.currentIndex,
      updatedAt: new Date().toISOString()
    });
  }

  function loadLastResult() {
    const saved = safeReadJson(STORAGE_RESULT_KEY);
    if (!saved || !saved.code || !Array.isArray(saved.leftPcts)) return null;
    return ns.buildResultFromPercentages(saved.code, saved.leftPcts, {
      completedAt: saved.completedAt,
      isShared: false
    });
  }

  function saveLastResult(result) {
    safeWriteJson(STORAGE_RESULT_KEY, {
      code: result.code,
      leftPcts: result.axes.map((a) => a.leftPct),
      completedAt: result.completedAt
    });
  }

  // Toast
  function showToast(message) {
    if (!els.toast) return;
    window.clearTimeout(state.toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    state.toastTimer = window.setTimeout(() => {
      els.toast.classList.remove('is-visible');
    }, 2200);
  }

  // View Switching
  function setView(viewName, options) {
    const opts = options || {};
    state.view = viewName;
    els.app.dataset.view = viewName;

    Object.keys(els.views).forEach((key) => {
      const active = key === viewName;
      els.views[key].hidden = !active;
      els.views[key].classList.toggle('is-active', active);
    });

    // Sync top navigation chrome
    if (viewName === 'home') {
      els.navQuizCounter.hidden = true;
      els.progressTrack.hidden = true;
      els.navActionBtn.hidden = true;
      refreshHomeButtons();
    } else if (viewName === 'quiz') {
      els.navQuizCounter.hidden = false;
      els.progressTrack.hidden = false;
      els.navActionBtn.hidden = false;
      els.navActionBtn.textContent = '退出';
    } else if (viewName === 'result') {
      els.navQuizCounter.hidden = true;
      els.progressTrack.hidden = true;
      els.navActionBtn.hidden = false;
      els.navActionBtn.textContent = '重测';
    }

    if (!opts.preserveScroll) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function refreshHomeButtons() {
    const progress = loadProgress();
    const last = loadLastResult();

    let showSecondary = false;
    if (progress && progress.answeredCount > 0 && progress.answeredCount < TOTAL) {
      els.resumeBtn.hidden = false;
      els.resumeBtn.textContent = `继续上次进度（${progress.answeredCount}/${TOTAL}）`;
      showSecondary = true;
    } else {
      els.resumeBtn.hidden = true;
    }

    if (last) {
      els.lastResultBtn.hidden = false;
      els.lastResultBtn.textContent = `查看上次结果（${last.code} ${last.profile.name}）`;
      showSecondary = true;
    } else {
      els.lastResultBtn.hidden = true;
    }

    els.homeSecondaryActions.hidden = !showSecondary;
  }

  // Build 7-point Likert buttons once
  function initLikertButtons() {
    els.likertGroup.innerHTML = '';
    SCALE_OPTIONS.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `likert-btn likert-${opt.side}`;
      btn.dataset.value = String(opt.value);
      btn.dataset.index = String(idx);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('aria-label', `${opt.label}（快捷键 ${idx + 1}）`);

      const ring = document.createElement('span');
      ring.className = `likert-circle likert-size-${Math.abs(opt.value)}`;
      ring.setAttribute('aria-hidden', 'true');

      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = opt.label;

      const keyHint = document.createElement('span');
      keyHint.className = 'likert-key';
      keyHint.setAttribute('aria-hidden', 'true');
      keyHint.textContent = String(idx + 1);

      btn.appendChild(ring);
      btn.appendChild(keyHint);
      btn.appendChild(sr);

      btn.addEventListener('click', () => handleSelectAnswer(opt.value));
      els.likertGroup.appendChild(btn);
    });
  }

  function formatStep(n) {
    return String(n).padStart(2, '0');
  }

  function renderQuizQuestion(animateDirection) {
    const q = QUESTIONS[state.currentIndex];
    const axisMeta = ns.AXIS_META[q.axis];
    const selectedVal = state.answers[state.currentIndex];
    const answeredCount = state.answers.filter((v) => typeof v === 'number').length;
    const pct = Math.round(((state.currentIndex + 1) / TOTAL) * 100);

    els.navQuizCounter.textContent = `${formatStep(state.currentIndex + 1)} / ${TOTAL}`;
    els.progressFill.style.width = `${pct}%`;
    els.progressTrack.setAttribute('aria-valuenow', String(pct));

    els.quizStep.textContent = `问题 ${formatStep(state.currentIndex + 1)}`;
    els.quizAxisLabel.textContent = `${axisMeta.title} · ${q.axis[0]} / ${q.axis[1]}`;
    els.quizQuestion.textContent = q.text;

    // Update radio states
    const buttons = els.likertGroup.querySelectorAll('.likert-btn');
    buttons.forEach((btn) => {
      const val = Number(btn.dataset.value);
      const isSelected = selectedVal !== null && val === selectedVal;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    });

    if (selectedVal !== null) {
      const opt = SCALE_OPTIONS.find((o) => o.value === selectedVal);
      els.quizSelectionHint.textContent = opt ? `已选择：${opt.label}` : '';
    } else {
      els.quizSelectionHint.textContent = `已完成 ${answeredCount} / ${TOTAL} 题`;
    }

    // Navigation controls
    els.prevBtn.disabled = state.currentIndex === 0;
    const isLast = state.currentIndex === TOTAL - 1;
    els.nextBtn.textContent = isLast ? '查看测评结果' : '下一题';
    els.nextBtn.disabled = isLast ? answeredCount < TOTAL : selectedVal === null;
    els.nextBtn.classList.toggle('is-primary', isLast && answeredCount === TOTAL);

    // Subtle card transition
    if (animateDirection) {
      els.quizCard.classList.remove('is-enter-next', 'is-enter-prev');
      // Force reflow to restart animation smoothly
      void els.quizCard.offsetWidth;
      els.quizCard.classList.add(animateDirection === 'prev' ? 'is-enter-prev' : 'is-enter-next');
    }
  }

  function handleSelectAnswer(value) {
    window.clearTimeout(state.advanceTimer);
    state.answers[state.currentIndex] = value;
    saveProgress();
    renderQuizQuestion(null);

    const isLast = state.currentIndex === TOTAL - 1;
    const answeredCount = state.answers.filter((v) => typeof v === 'number').length;

    if (isLast) {
      if (answeredCount === TOTAL) {
        state.advanceTimer = window.setTimeout(() => {
          finishQuiz();
        }, 280);
      }
      return;
    }

    state.advanceTimer = window.setTimeout(() => {
      if (state.view === 'quiz' && state.currentIndex < TOTAL - 1) {
        state.currentIndex += 1;
        saveProgress();
        renderQuizQuestion('next');
      }
    }, 220);
  }

  function startFreshQuiz() {
    window.clearTimeout(state.advanceTimer);
    state.answers = new Array(TOTAL).fill(null);
    state.currentIndex = 0;
    state.isSharedView = false;
    safeRemove(STORAGE_PROGRESS_KEY);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setView('quiz');
    renderQuizQuestion('next');
  }

  function resumeSavedQuiz() {
    const progress = loadProgress();
    if (!progress) {
      startFreshQuiz();
      return;
    }
    window.clearTimeout(state.advanceTimer);
    state.answers = progress.answers;
    // Jump to first unanswered if current is already answered and not last
    const firstUnanswered = state.answers.findIndex((v) => v === null);
    state.currentIndex = firstUnanswered !== -1 ? firstUnanswered : progress.currentIndex;
    state.isSharedView = false;
    setView('quiz');
    renderQuizQuestion('next');
  }

  function finishQuiz() {
    window.clearTimeout(state.advanceTimer);
    const result = ns.calculateResult(state.answers, { isShared: false });
    state.result = result;
    state.isSharedView = false;
    saveLastResult(result);
    safeRemove(STORAGE_PROGRESS_KEY);

    const hash = ns.encodeResultHash(result);
    if (hash) {
      window.history.replaceState(null, '', hash);
    }
    renderResult(result);
    setView('result');
  }

  function renderResult(result) {
    if (!result) return;
    const p = result.profile;
    const g = result.group;

    // Bind dynamic group theme tokens via data-group attribute
    els.views.result.dataset.group = g.code;

    els.sharedBanner.hidden = !result.isShared;
    els.resultGroupBadge.textContent = `${g.code} · ${g.name} · ${g.enName}`;
    els.resultCode.textContent = result.code;
    els.resultName.textContent = p.name;
    els.resultEnName.textContent = p.enName;
    els.resultTagline.textContent = p.tagline;
    els.resultSummary.textContent = p.summary;

    // Keywords
    els.resultKeywords.innerHTML = '';
    p.keywords.forEach((kw) => {
      const span = document.createElement('span');
      span.className = 'keyword-pill';
      span.textContent = kw;
      els.resultKeywords.appendChild(span);
    });

    // Dynamic geometric SVG emblem
    els.resultEmblem.innerHTML = ns.buildEmblemSvg(result.axes, {
      size: 132,
      accent: 'var(--group-fill)',
      track: 'var(--fill-track)',
      ariaLabel: `${result.code} 四维几何徽章`
    });

    // 4 Axis bars
    els.resultAxes.innerHTML = '';
    result.axes.forEach((axis) => {
      const dominantIsLeft = axis.dominantPole === axis.leftPole;
      const row = document.createElement('article');
      row.className = 'axis-row';
      row.innerHTML = [
        `<div class="axis-meta">`,
        `  <span class="axis-title">${axis.title}</span>`,
        `  <span class="axis-clarity">${axis.dominantPole} · ${axis.dominantName}（${axis.clarity}）</span>`,
        `</div>`,
        `<div class="axis-poles">`,
        `  <span class="pole-label ${dominantIsLeft ? 'is-dominant' : ''}"><strong>${axis.leftPole}</strong> ${axis.leftName} <em class="tabular">${axis.leftPct}%</em></span>`,
        `  <span class="pole-label pole-right ${!dominantIsLeft ? 'is-dominant' : ''}"><em class="tabular">${axis.rightPct}%</em> ${axis.rightName} <strong>${axis.rightPole}</strong></span>`,
        `</div>`,
        `<div class="axis-bar" role="progressbar" aria-label="${axis.title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${axis.leftPct}">`,
        `  <span class="axis-fill ${dominantIsLeft ? 'is-left' : 'is-right'}" style="width: ${axis.dominantPct}%"></span>`,
        `  <span class="axis-midtick" aria-hidden="true"></span>`,
        `</div>`,
        `<p class="axis-desc">${axis.interpretation}</p>`
      ].join('');
      els.resultAxes.appendChild(row);
    });

    // Lists
    const fillList = (container, items) => {
      container.innerHTML = '';
      items.forEach((txt) => {
        const li = document.createElement('li');
        li.textContent = txt;
        container.appendChild(li);
      });
    };
    fillList(els.resultTraits, p.traits);
    fillList(els.resultStrengths, p.strengths);
    fillList(els.resultBlindspots, p.blindspots);

    els.resultWorkStyle.textContent = p.workStyle;

    // Matches
    els.resultMatches.innerHTML = '';
    p.matches.forEach((m) => {
      const target = ns.TYPES[m.code];
      const item = document.createElement('div');
      item.className = 'match-item';
      item.innerHTML = [
        `<div class="match-head">`,
        `  <span class="match-code">${m.code}</span>`,
        `  <span class="match-name">${target ? target.name : ''}</span>`,
        `</div>`,
        `<p class="match-reason">${m.reason}</p>`
      ].join('');
      els.resultMatches.appendChild(item);
    });
  }

  // Share Card Modal
  async function refreshCardPreview() {
    if (!state.result) return;
    els.cardPreviewStatus.hidden = false;
    els.cardPreviewStatus.textContent = '正在生成高清卡片…';

    try {
      const out = await ns.generateCardPng(state.result, {
        theme: state.cardTheme,
        nickname: state.cardNickname
      });
      state.cardDataUrl = out.dataUrl;
      state.cardBlob = out.blob;
      state.cardFilename = out.filename;
      els.cardPreviewImg.src = out.dataUrl;
      els.cardPreviewImg.alt = `${state.result.code} ${state.result.profile.name} 人格档案卡片`;
      els.cardPreviewStatus.hidden = true;
    } catch (_err) {
      els.cardPreviewStatus.textContent = '卡片渲染失败，请重试';
    }
  }

  function syncCardThemeControls() {
    const isLight = state.cardTheme === 'light';
    els.cardThemeLight.classList.toggle('is-active', isLight);
    els.cardThemeLight.setAttribute('aria-pressed', isLight ? 'true' : 'false');
    els.cardThemeDark.classList.toggle('is-active', !isLight);
    els.cardThemeDark.setAttribute('aria-pressed', !isLight ? 'true' : 'false');
  }

  function openCardModal() {
    if (!state.result) return;
    syncCardThemeControls();
    els.cardModal.hidden = false;
    document.body.classList.add('has-modal');

    const canNativeShare = canShareCardFile();
    els.shareCardHint.textContent = canNativeShare
      ? 'iPhone 用户点击「保存 / 分享图片」后可选择「存储图像」，也可直接长按卡片保存。'
      : '点击保存即可下载 1080 × 1440 高清 PNG；手机端也可长按卡片直接存图。';
    els.downloadCardBtn.textContent = canNativeShare ? '保存 / 分享图片' : '保存高清 PNG';

    refreshCardPreview();
  }

  function closeCardModal() {
    els.cardModal.hidden = true;
    document.body.classList.remove('has-modal');
  }

  function canShareCardFile() {
    if (!navigator.share || !navigator.canShare || typeof File === 'undefined') return false;
    try {
      const dummy = new File([new Uint8Array([0])], 'test.png', { type: 'image/png' });
      return navigator.canShare({ files: [dummy] });
    } catch (_err) {
      return false;
    }
  }

  async function handleSaveCard() {
    if (!state.cardDataUrl) return;
    const filename = state.cardFilename || 'TYPE-MBTI.png';

    // Prefer native share sheet on iOS / mobile Safari for one-tap "Save Image"
    if (state.cardBlob && canShareCardFile()) {
      try {
        const file = new File([state.cardBlob], filename, { type: 'image/png' });
        await navigator.share({
          files: [file],
          title: `我的 MBTI：${state.result.code} ${state.result.profile.name}`
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // Fall through to anchor download
      }
    }

    const link = document.createElement('a');
    link.href = state.cardBlob ? URL.createObjectURL(state.cardBlob) : state.cardDataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (state.cardBlob) {
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    }
    showToast('已开始下载人格档案卡片');
  }

  async function handleCopyShare() {
    if (!state.result) return;
    const r = state.result;
    const dims = r.axes.map((a) => `${a.dominantPole} ${a.dominantPct}%`).join(' · ');
    const hash = ns.encodeResultHash(r);
    const shareUrl = window.location.protocol.startsWith('http')
      ? `${window.location.origin}${window.location.pathname}${hash}`
      : hash;
    const text = `我的 MBTI 是 ${r.code}（${r.profile.name}）\n${dims}\n“${r.profile.tagline}”\n查看完整结果：${shareUrl}`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('已复制结果与分享链接');
        return;
      }
    } catch (_err) {
      // Fallback below
    }

    // Legacy clipboard fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('已复制结果与分享链接');
    } catch (_err) {
      showToast('请手动复制浏览器地址栏链接');
    }
    ta.remove();
  }

  // Event Binding
  function bindEvents() {
    els.navHomeBtn.addEventListener('click', () => {
      window.clearTimeout(state.advanceTimer);
      setView('home');
    });

    els.navActionBtn.addEventListener('click', () => {
      window.clearTimeout(state.advanceTimer);
      if (state.view === 'quiz') {
        setView('home');
      } else if (state.view === 'result') {
        startFreshQuiz();
      }
    });

    els.startBtn.addEventListener('click', startFreshQuiz);
    els.resumeBtn.addEventListener('click', resumeSavedQuiz);
    els.lastResultBtn.addEventListener('click', () => {
      const last = loadLastResult();
      if (last) {
        state.result = last;
        state.isSharedView = false;
        renderResult(last);
        const hash = ns.encodeResultHash(last);
        if (hash) window.history.replaceState(null, '', hash);
        setView('result');
      }
    });

    els.prevBtn.addEventListener('click', () => {
      window.clearTimeout(state.advanceTimer);
      if (state.currentIndex > 0) {
        state.currentIndex -= 1;
        saveProgress();
        renderQuizQuestion('prev');
      }
    });

    els.nextBtn.addEventListener('click', () => {
      window.clearTimeout(state.advanceTimer);
      const isLast = state.currentIndex === TOTAL - 1;
      if (isLast) {
        const answeredCount = state.answers.filter((v) => typeof v === 'number').length;
        if (answeredCount === TOTAL) {
          finishQuiz();
        }
      } else if (state.answers[state.currentIndex] !== null) {
        state.currentIndex += 1;
        saveProgress();
        renderQuizQuestion('next');
      }
    });

    els.quizResetBtn.addEventListener('click', () => {
      startFreshQuiz();
      showToast('已重置并从第 1 题开始');
    });

    els.sharedBannerBtn.addEventListener('click', startFreshQuiz);
    els.openCardBtn.addEventListener('click', openCardModal);
    els.copyShareBtn.addEventListener('click', handleCopyShare);
    els.retakeBtn.addEventListener('click', startFreshQuiz);

    // Card modal events
    els.cardModalClose.addEventListener('click', closeCardModal);
    els.cardModalBackdrop.addEventListener('click', closeCardModal);
    els.cardThemeLight.addEventListener('click', () => {
      state.cardTheme = 'light';
      syncCardThemeControls();
      refreshCardPreview();
    });
    els.cardThemeDark.addEventListener('click', () => {
      state.cardTheme = 'dark';
      syncCardThemeControls();
      refreshCardPreview();
    });

    let nickTimer = null;
    els.cardNicknameInput.addEventListener('input', (e) => {
      state.cardNickname = e.target.value;
      window.clearTimeout(nickTimer);
      nickTimer = window.setTimeout(refreshCardPreview, 180);
    });

    els.downloadCardBtn.addEventListener('click', handleSaveCard);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (!els.cardModal.hidden) {
        if (e.key === 'Escape') {
          closeCardModal();
        }
        return;
      }
      if (state.view !== 'quiz') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key >= '1' && e.key <= '7') {
        const idx = Number(e.key) - 1;
        const opt = SCALE_OPTIONS[idx];
        if (opt) {
          e.preventDefault();
          handleSelectAnswer(opt.value);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        if (state.currentIndex > 0) {
          e.preventDefault();
          window.clearTimeout(state.advanceTimer);
          state.currentIndex -= 1;
          saveProgress();
          renderQuizQuestion('prev');
        }
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
          return;
        }
        if (state.answers[state.currentIndex] !== null) {
          e.preventDefault();
          if (state.currentIndex < TOTAL - 1) {
            state.currentIndex += 1;
            saveProgress();
            renderQuizQuestion('next');
          } else {
            finishQuiz();
          }
        }
      }
    });

    // Hash change support (shared links)
    window.addEventListener('hashchange', () => {
      const shared = ns.decodeResultHash(window.location.hash);
      if (shared) {
        if (!els.cardModal.hidden) {
          closeCardModal();
        }
        state.result = shared;
        state.isSharedView = true;
        renderResult(shared);
        setView('result');
      }
    });

    // Keep default card theme synced with OS preference if modal isn't open
    if (window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = (ev) => {
        if (els.cardModal.hidden) {
          state.cardTheme = ev.matches ? 'dark' : 'light';
        }
      };
      if (mql.addEventListener) mql.addEventListener('change', onChange);
    }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!window.location.protocol.startsWith('http')) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
        // Silent fail on unsupported environments
      });
    });
  }

  function init() {
    cacheDom();
    initLikertButtons();
    bindEvents();

    const shared = ns.decodeResultHash(window.location.hash);
    if (shared) {
      state.result = shared;
      state.isSharedView = true;
      renderResult(shared);
      setView('result');
    } else {
      setView('home');
    }

    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
