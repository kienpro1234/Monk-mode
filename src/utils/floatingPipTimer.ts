export type FloatingCornerSide = 'left' | 'right';

export interface FloatingTimerSnapshot {
  strikeTitle: string;
  mode: 'POMODORO' | 'FLOWTIME';
  running: boolean;
  isOvertime: boolean;
  isBreak?: boolean;
  isSideQuest?: boolean;
  clockText: string;
  subText: string;
  progressPct: number;
  side?: FloatingCornerSide;
}

export interface FloatingTimerCallbacks {
  onToggleRun: () => void;
  onExtend5: () => void;
  onFinishSession: () => void;
  onFocusApp?: () => void;
  onSwitchCornerSide?: (side: FloatingCornerSide) => void;
  onClosed: () => void;
}

interface WindowWithDocumentPiP extends Window {
  documentPictureInPicture?: {
    requestWindow: (options?: {
      width?: number;
      height?: number;
      disallowReturnToOpener?: boolean;
      preferInitialWindowPlacement?: boolean;
    }) => Promise<Window>;
  };
}

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PIP_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    background: #0b1010;
    color: #f6f4ee;
    overflow: hidden;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    user-select: none;
  }
  .pip-card {
    position: relative;
    width: 100%;
    min-height: 100%;
    padding: 9px 12px 10px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    gap: 6px;
    background:
      radial-gradient(210px 120px at 14% 6%, rgba(91, 174, 147, 0.22), transparent 72%),
      linear-gradient(155deg, #16211f 0%, #0b1010 100%);
    border-top: 2px solid #5bae93;
  }
  .pip-card.is-overtime {
    background:
      radial-gradient(210px 120px at 14% 6%, rgba(240, 200, 120, 0.22), transparent 72%),
      linear-gradient(155deg, #211c14 0%, #0e0d0b 100%);
    border-top-color: #f0c878;
  }
  .pip-card.is-break {
    background:
      radial-gradient(210px 120px at 14% 6%, rgba(102, 187, 106, 0.22), transparent 72%),
      linear-gradient(155deg, #142219 0%, #0b110d 100%);
    border-top-color: #66bb6a;
  }
  .top-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    flex-shrink: 0;
  }
  .top-left-group, .top-right-group {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .mode-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.4px;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid rgba(91, 174, 147, 0.55);
    background: rgba(24, 52, 44, 0.78);
    color: #a8d8c6;
    white-space: nowrap;
  }
  .mode-badge.is-overtime {
    border-color: rgba(240, 200, 120, 0.75);
    background: rgba(74, 52, 16, 0.78);
    color: #f5d48a;
  }
  .mode-badge.is-flow {
    border-color: rgba(77, 208, 225, 0.65);
    background: rgba(16, 52, 62, 0.78);
    color: #8ee8f4;
  }
  .mode-badge.is-break {
    border-color: rgba(102, 187, 106, 0.65);
    background: rgba(20, 56, 30, 0.78);
    color: #b9f6ca;
  }
  .live-dot {
    width: 6.5px;
    height: 6.5px;
    border-radius: 50%;
    background: #ef6256;
    box-shadow: 0 0 6px rgba(239, 98, 86, 0.85);
    flex-shrink: 0;
  }
  .live-dot.is-paused {
    background: #e0b35e;
    box-shadow: none;
  }
  .live-dot.is-break {
    background: #66bb6a;
    box-shadow: 0 0 6px rgba(102, 187, 106, 0.85);
  }
  .state-tag {
    font-size: 10.5px;
    font-weight: 700;
    color: #ff9e92;
    white-space: nowrap;
  }
  .state-tag.is-paused { color: #ecc87e; }
  .state-tag.is-break { color: #9ce0a8; }
  .task-title {
    font-size: 12.5px;
    font-weight: 700;
    color: #ece7da;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.25;
    flex-shrink: 0;
    cursor: pointer;
    transition: color 0.14s ease;
  }
  .task-title:hover {
    color: #a8d8c6;
  }
  .clock-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-shrink: 0;
    cursor: pointer;
    border-radius: 7px;
    padding: 2px 3px;
    margin: -2px -3px;
    transition: background 0.14s ease;
  }
  .clock-row:hover {
    background: rgba(91, 174, 147, 0.14);
  }
  .clock-digits {
    font-family: 'Cascadia Mono', 'JetBrains Mono', Consolas, monospace;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: 0.8px;
    color: #f7f5ef;
    line-height: 1;
  }
  .clock-digits.is-overtime { color: #f5d07c; }
  .clock-digits.is-break { color: #a5f0b9; }
  .meta-stack {
    text-align: right;
    min-width: 0;
  }
  .pct-val {
    font-size: 14px;
    font-weight: 800;
    color: #a8d8c6;
    line-height: 1.1;
  }
  .sub-text {
    font-size: 10.5px;
    color: #aab3ad;
    margin-top: 2px;
    white-space: nowrap;
  }
  .track {
    width: 100%;
    height: 5px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.1);
    overflow: hidden;
    flex-shrink: 0;
  }
  .fill {
    height: 100%;
    width: 0%;
    border-radius: 999px;
    background: linear-gradient(90deg, #4ca286, #f0c878);
    transition: width 0.25s ease;
  }
  .btn-row {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
    margin-top: 1px;
  }
  button {
    flex: 1;
    border-radius: 6px;
    border: 1px solid rgba(246, 244, 238, 0.18);
    background: rgba(255, 255, 255, 0.08);
    color: #f6f4ee;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 7px;
    cursor: pointer;
    transition: all 0.15s ease;
    font-family: inherit;
    white-space: nowrap;
  }
  button.mini-icon-btn {
    flex: 0 0 auto;
    padding: 2px 6px;
    font-size: 10px;
    border-radius: 5px;
  }
  button:hover {
    border-color: #f0c878;
    background: rgba(240, 200, 120, 0.18);
  }
  button.primary {
    border-color: rgba(220, 100, 90, 0.8);
    background: linear-gradient(135deg, #8f2c24, #b83c32);
  }
  button.primary.is-paused {
    border-color: rgba(112, 206, 172, 0.8);
    background: linear-gradient(135deg, #286a52, #36876a);
  }
  button.jade {
    border-color: rgba(125, 191, 168, 0.55);
    background: rgba(46, 114, 92, 0.35);
    color: #d0f4e6;
  }
  button.hidden { display: none; }

  /* Ultra-compact adaptive mode when user shrinks corner window very small */
  @media (max-height: 142px) {
    .pip-card { padding: 6px 9px; gap: 4px; }
    .task-title { font-size: 11.5px; }
    .clock-digits { font-size: 23px; }
    .pct-val { font-size: 12px; }
    .sub-text { font-size: 9.5px; }
    button { padding: 3.5px 6px; font-size: 10.5px; }
  }
  @media (max-height: 112px) {
    .top-row { display: none; }
    .clock-digits { font-size: 21px; }
  }
  @media (max-width: 280px) {
    .state-tag { display: none; }
    .clock-digits { font-size: 24px; }
  }
`;

function buildPipBodyHtml(snap: FloatingTimerSnapshot, side: FloatingCornerSide): string {
  const prefix = snap.isBreak ? '☕ ' : snap.isSideQuest ? '✦ ' : '⛰ ';
  const sideLabel = side === 'left' ? '→ Phải' : '← Trái';
  return `
    <div id="pip-card" class="pip-card">
      <div class="top-row">
        <div class="top-left-group">
          <span id="pip-badge" class="mode-badge">
            <span id="pip-dot" class="live-dot"></span>
            <span id="pip-badge-text">POMODORO</span>
          </span>
          <span id="pip-state" class="state-tag">Đang chạy</span>
        </div>
        <div class="top-right-group">
          <button id="pip-side" type="button" class="mini-icon-btn" title="Đổi góc Trái / Phải">${sideLabel}</button>
          <button id="pip-app" type="button" class="mini-icon-btn jade" title="Quay lại giao diện chính phiên Pomodoro này">↗ Mở phiên</button>
        </div>
      </div>
      <div id="pip-title" class="task-title" title="Bấm để quay lại giao diện chính phiên Pomodoro">${escapeHtml(prefix + snap.strikeTitle)}</div>
      <div id="pip-clock-row" class="clock-row" title="Bấm để quay lại giao diện chính phiên Pomodoro">
        <div id="pip-clock" class="clock-digits">${escapeHtml(snap.clockText)}</div>
        <div class="meta-stack">
          <div id="pip-pct" class="pct-val">${Math.max(0, Math.min(100, snap.progressPct))}%</div>
          <div id="pip-sub" class="sub-text">${escapeHtml(snap.subText)}</div>
        </div>
      </div>
      <div class="track"><div id="pip-fill" class="fill" style="width:${Math.max(0, Math.min(100, snap.progressPct))}%"></div></div>
      <div class="btn-row">
        <button id="pip-toggle" type="button" class="primary">${snap.running ? '⏸ Tạm dừng' : '▶ Tiếp tục'}</button>
        <button id="pip-extend" type="button">+5p</button>
        <button id="pip-finish" type="button" class="jade">✓ Chốt</button>
      </div>
    </div>
  `;
}

export class FloatingPipTimerController {
  private childWin: Window | null = null;
  private isDocPipWin = false;
  private callbacks: FloatingTimerCallbacks | null = null;
  private currentSide: FloatingCornerSide = 'right';
  private domRefs: {
    card: HTMLElement;
    badge: HTMLElement;
    badgeText: HTMLElement;
    dot: HTMLElement;
    stateTag: HTMLElement;
    title: HTMLElement;
    clock: HTMLElement;
    pct: HTMLElement;
    sub: HTMLElement;
    fill: HTMLElement;
    toggleBtn: HTMLButtonElement;
    extendBtn: HTMLButtonElement;
    finishBtn: HTMLButtonElement;
    sideBtn: HTMLButtonElement;
  } | null = null;

  public setCallbacks(callbacks: FloatingTimerCallbacks) {
    this.callbacks = callbacks;
  }

  public isOpen(): boolean {
    return Boolean(this.childWin && !this.childWin.closed);
  }

  public moveToCorner(side: FloatingCornerSide) {
    this.currentSide = side;
    if (!this.isOpen() || !this.childWin) return;
    if (!this.isDocPipWin) {
      try {
        const availW = window.screen?.availWidth || 1366;
        const availH = window.screen?.availHeight || 768;
        const winW = Math.max(336, this.childWin.outerWidth || 348);
        const winH = Math.max(162, this.childWin.outerHeight || 196);
        const targetX = side === 'left' ? 16 : Math.max(16, availW - winW - 16);
        const targetY = Math.max(20, availH - winH - 20);
        this.childWin.moveTo(targetX, targetY);
      } catch {
        // Ignore restricted moveTo
      }
    }
    if (this.domRefs) {
      this.domRefs.sideBtn.textContent = side === 'left' ? '→ Phải' : '← Trái';
    }
  }

  public async open(
    initialSnapshot: FloatingTimerSnapshot,
    callbacks: FloatingTimerCallbacks,
    preferredSide: FloatingCornerSide = 'right'
  ): Promise<boolean> {
    this.callbacks = callbacks;
    this.currentSide = preferredSide;

    if (this.isOpen() && this.childWin) {
      this.update(initialSnapshot);
      this.moveToCorner(preferredSide);
      this.childWin.focus();
      return true;
    }

    let win: Window | null = null;
    let isDocPip = false;
    const pipHost = (window as WindowWithDocumentPiP).documentPictureInPicture;
    if (pipHost && typeof pipHost.requestWindow === 'function') {
      try {
        win = await pipHost.requestWindow({
          width: 344,
          height: 158,
          preferInitialWindowPlacement: true,
        });
        isDocPip = Boolean(win);
      } catch {
        try {
          win = await pipHost.requestWindow({ width: 344, height: 158 });
          isDocPip = Boolean(win);
        } catch {
          win = null;
        }
      }
    }

    if (!win) {
      const availW = window.screen?.availWidth || 1366;
      const availH = window.screen?.availHeight || 768;
      const leftPos = preferredSide === 'left' ? 18 : Math.max(18, availW - 368);
      const topPos = Math.max(22, availH - 220);
      win = window.open(
        '',
        'len_nui_floating_timer',
        `popup=yes,width=350,height=176,left=${leftPos},top=${topPos},resizable=yes`
      );
    }

    if (!win) {
      return false;
    }

    this.childWin = win;
    this.isDocPipWin = isDocPip;
    const mounted = this.mountDom(win, initialSnapshot, isDocPip);
    if (!mounted) {
      this.close();
      return false;
    }
    this.update(initialSnapshot);
    if (!isDocPip) {
      try {
        win.resizeTo(356, 204);
      } catch {
        // ignore
      }
      this.moveToCorner(preferredSide);
    }
    try {
      win.requestAnimationFrame(() => {
        if (this.childWin === win) {
          this.update(initialSnapshot);
        }
      });
    } catch {
      // ignore
    }
    return true;
  }

  private mountDom(win: Window, initialSnapshot: FloatingTimerSnapshot, isDocPip: boolean): boolean {
    const doc = win.document;
    const bodyMarkup = buildPipBodyHtml(initialSnapshot, this.currentSide);

    if (isDocPip) {
      doc.title = 'Đồng Hồ Tập Trung — Lên Núi';
      if (doc.head) {
        doc.head.innerHTML = `<meta charset="utf-8" /><style>${PIP_STYLES}</style>`;
      }
      if (doc.body) {
        doc.body.innerHTML = bodyMarkup;
      }
    } else {
      const fullHtml = `<!doctype html><html lang="vi"><head><meta charset="utf-8"/><title>Đồng Hồ Tập Trung — Lên Núi</title><style>${PIP_STYLES}</style></head><body>${bodyMarkup}</body></html>`;
      doc.open();
      doc.write(fullHtml);
      doc.close();
    }

    const card = doc.getElementById('pip-card');
    const badge = doc.getElementById('pip-badge');
    const badgeText = doc.getElementById('pip-badge-text');
    const dot = doc.getElementById('pip-dot');
    const stateTag = doc.getElementById('pip-state');
    const title = doc.getElementById('pip-title');
    const clock = doc.getElementById('pip-clock');
    const pct = doc.getElementById('pip-pct');
    const sub = doc.getElementById('pip-sub');
    const fill = doc.getElementById('pip-fill');
    const toggleBtn = doc.getElementById('pip-toggle') as HTMLButtonElement | null;
    const extendBtn = doc.getElementById('pip-extend') as HTMLButtonElement | null;
    const finishBtn = doc.getElementById('pip-finish') as HTMLButtonElement | null;
    const sideBtn = doc.getElementById('pip-side') as HTMLButtonElement | null;
    const appBtn = doc.getElementById('pip-app') as HTMLButtonElement | null;

    if (
      !card ||
      !badge ||
      !badgeText ||
      !dot ||
      !stateTag ||
      !title ||
      !clock ||
      !pct ||
      !sub ||
      !fill ||
      !toggleBtn ||
      !extendBtn ||
      !finishBtn ||
      !sideBtn ||
      !appBtn
    ) {
      return false;
    }

    sideBtn.addEventListener('click', () => {
      const next: FloatingCornerSide = this.currentSide === 'left' ? 'right' : 'left';
      this.moveToCorner(next);
      this.callbacks?.onSwitchCornerSide?.(next);
    });
    const returnToSession = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      this.callbacks?.onFocusApp?.();
    };
    appBtn.addEventListener('click', returnToSession);
    title.addEventListener('click', returnToSession);
    const clockRowEl = doc.getElementById('pip-clock-row');
    clockRowEl?.addEventListener('click', returnToSession);
    toggleBtn.addEventListener('click', () => this.callbacks?.onToggleRun());
    extendBtn.addEventListener('click', () => this.callbacks?.onExtend5());
    finishBtn.addEventListener('click', () => this.callbacks?.onFinishSession());

    this.domRefs = {
      card,
      badge,
      badgeText,
      dot,
      stateTag,
      title,
      clock,
      pct,
      sub,
      fill,
      toggleBtn,
      extendBtn,
      finishBtn,
      sideBtn,
    };

    const onWinClosed = () => {
      if (this.childWin !== win) return;
      this.childWin = null;
      this.domRefs = null;
      this.callbacks?.onClosed();
    };
    win.addEventListener('pagehide', onWinClosed, { once: true });
    win.addEventListener('beforeunload', onWinClosed, { once: true });
    return true;
  }

  public update(snapshot: FloatingTimerSnapshot) {
    if (!this.isOpen() || !this.domRefs) return;
    const {
      card,
      badge,
      badgeText,
      dot,
      stateTag,
      title,
      clock,
      pct,
      sub,
      fill,
      toggleBtn,
      extendBtn,
      finishBtn,
      sideBtn,
    } = this.domRefs;

    const clampedPct = Math.max(0, Math.min(100, snapshot.progressPct));
    const prefix = snapshot.isBreak ? '☕ ' : snapshot.isSideQuest ? '✦ ' : '⛰ ';

    if (snapshot.isBreak) {
      card.className = 'pip-card is-break';
      badge.className = 'mode-badge is-break';
      badgeText.textContent = 'NGHỈ NGẮN';
      dot.className = 'live-dot is-break';
      stateTag.className = 'state-tag is-break';
      stateTag.textContent = 'Phục hồi';
      clock.className = 'clock-digits is-break';
      toggleBtn.className = 'hidden';
      extendBtn.className = 'hidden';
      finishBtn.className = 'hidden';
    } else {
      card.className = snapshot.isOvertime ? 'pip-card is-overtime' : 'pip-card';
      if (snapshot.isOvertime) {
        badge.className = 'mode-badge is-overtime';
        badgeText.textContent = 'VƯỢT GIỜ FLOW';
      } else if (snapshot.mode === 'FLOWTIME') {
        badge.className = 'mode-badge is-flow';
        badgeText.textContent = 'FLOWTIME';
      } else {
        badge.className = 'mode-badge';
        badgeText.textContent = 'POMODORO';
      }
      dot.className = snapshot.running ? 'live-dot' : 'live-dot is-paused';
      stateTag.className = snapshot.running ? 'state-tag' : 'state-tag is-paused';
      stateTag.textContent = snapshot.running ? 'Đang chạy' : 'Tạm dừng';
      clock.className = snapshot.isOvertime ? 'clock-digits is-overtime' : 'clock-digits';
      toggleBtn.className = snapshot.running ? 'primary' : 'primary is-paused';
      toggleBtn.textContent = snapshot.running ? '⏸ Tạm dừng' : '▶ Tiếp tục';
      extendBtn.className = snapshot.mode === 'POMODORO' ? '' : 'hidden';
      finishBtn.className = 'jade';
    }

    title.textContent = prefix + snapshot.strikeTitle;
    clock.textContent = snapshot.clockText;
    pct.textContent = `${clampedPct}%`;
    sub.textContent = snapshot.subText;
    fill.style.width = `${clampedPct}%`;

    if (snapshot.side) {
      this.currentSide = snapshot.side;
      sideBtn.textContent = snapshot.side === 'left' ? '→ Phải' : '← Trái';
    }
  }

  public close() {
    const w = this.childWin;
    this.childWin = null;
    this.domRefs = null;
    this.isDocPipWin = false;
    if (w && !w.closed) {
      try {
        w.close();
      } catch {
        // Ignore
      }
    }
  }
}
