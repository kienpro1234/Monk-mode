param(
    [Parameter(Mandatory = $true)][string]$ServerUrl,
    [Parameter(Mandatory = $true)][string]$DataDir,
    [Parameter(Mandatory = $true)][int]$ParentPid
)

$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$nativeCode = @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

public static class TrayNativeIcon {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool DestroyIcon(IntPtr hIcon);

    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll")]
    public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    [DllImport("dwmapi.dll")]
    public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);
}

public class FloatingPomoWidgetForm : Form {
    private sealed class HitBtn {
        public string Id;
        public RectangleF Rect;
        public string Tooltip;
    }

    private readonly string _serverUrl;
    private readonly System.Windows.Forms.Timer _tickTimer;
    private readonly ContextMenuStrip _ctxMenu;
    private readonly List<HitBtn> _buttons = new List<HitBtn>();
    private float _scale = 1.0f;

    // Synced anchor state
    private string _mode = "POMODORO";
    private bool _running = false;
    private bool _isBreak = false;
    private bool _isSideQuest = false;
    private string _strikeTitle = "Đang tập trung";
    private int _anchorPomoLeft = 1500;
    private int _pomoTotalSeconds = 1500;
    private int _anchorOvertime = 0;
    private int _anchorFlowElapsed = 0;
    private int _pomoSelectedMins = 25;
    private bool _allowFlowOvertime = true;
    private long _updatedAtMs = 0;
    private string _corner = "bottom-right";

    // UI interaction state
    private bool _compactMode = false;
    private bool _hasCustomPos = false;
    private string _hoverBtnId = null;
    private string _pressedBtnId = null;
    private bool _isDragging = false;
    private Point _dragStartCursor;
    private Point _dragStartLoc;
    private bool _dragMoved = false;
    private int _pulsePhase = 0;
    private double _cardOpacity = 0.96;
    private bool _shouldBeVisible = false;
    private int _zOrderTick = 0;

    // ToolTip
    private readonly ToolTip _toolTip = new ToolTip();
    private string _lastTipId = null;

    public FloatingPomoWidgetForm(string serverUrl) {
        _serverUrl = serverUrl;
        this.FormBorderStyle = FormBorderStyle.None;
        this.StartPosition = FormStartPosition.Manual;
        this.ShowInTaskbar = false;
        this.TopMost = true;
        this.DoubleBuffered = true;
        this.BackColor = Color.FromArgb(14, 21, 20);
        this.Opacity = _cardOpacity;

        this.SetStyle(
            ControlStyles.AllPaintingInWmPaint |
            ControlStyles.UserPaint |
            ControlStyles.OptimizedDoubleBuffer |
            ControlStyles.ResizeRedraw,
            true
        );

        using (Graphics g = this.CreateGraphics()) {
            _scale = Math.Max(1.0f, g.DpiX / 96.0f);
        }

        _ctxMenu = BuildContextMenu();

        ApplyDimensionsAndShape();
        SnapToCorner(_corner, true);

        _tickTimer = new System.Windows.Forms.Timer();
        _tickTimer.Interval = 500;
        _tickTimer.Tick += delegate {
            if (!_shouldBeVisible) return;
            if (!this.Visible || this.WindowState == FormWindowState.Minimized) {
                if (this.WindowState == FormWindowState.Minimized) {
                    this.WindowState = FormWindowState.Normal;
                }
                TrayNativeIcon.ShowWindow(this.Handle, 4);
                this.Visible = true;
            }
            _zOrderTick++;
            // Re-assert HWND_TOPMOST every 1000ms so Win+D (Show Desktop) or full-screen focus never buries the widget
            if (_zOrderTick >= 2 && !_ctxMenu.Visible && this.IsHandleCreated) {
                _zOrderTick = 0;
                TrayNativeIcon.SetWindowPos(
                    this.Handle,
                    new IntPtr(-1),
                    0, 0, 0, 0,
                    0x0053 // SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE | SWP_SHOWWINDOW
                );
            }
            if (_running || _isBreak) {
                _pulsePhase = (_pulsePhase + 1) % 8;
                this.Invalidate();
            }
        };
        _tickTimer.Start();
    }

    protected override bool ShowWithoutActivation {
        get { return true; }
    }

    protected override CreateParams CreateParams {
        get {
            CreateParams cp = base.CreateParams;
            // WS_EX_TOPMOST (0x8) | WS_EX_TOOLWINDOW (0x80) | WS_EX_NOACTIVATE (0x08000000)
            cp.ExStyle |= 0x00000008 | 0x00000080 | 0x08000000;
            // CS_DROPSHADOW
            cp.ClassStyle |= 0x00020000;
            return cp;
        }
    }

    protected override void OnHandleCreated(EventArgs e) {
        base.OnHandleCreated(e);
        try {
            int pref = 2; // DWMWCP_ROUND on Windows 11
            TrayNativeIcon.DwmSetWindowAttribute(this.Handle, 33, ref pref, sizeof(int));
        } catch {
            // Ignore on older Windows 10 builds
        }
    }

    private int Si(float logicalPx) {
        return (int)Math.Round(logicalPx * _scale);
    }

    private float Sf(float logicalPx) {
        return logicalPx * _scale;
    }

    private ContextMenuStrip BuildContextMenu() {
        ContextMenuStrip m = new ContextMenuStrip();
        m.ShowImageMargin = false;
        m.BackColor = Color.FromArgb(20, 29, 27);
        m.ForeColor = Color.FromArgb(242, 238, 226);

        ToolStripMenuItem cBR = new ToolStripMenuItem("Ghim góc Dưới Phải");
        cBR.Click += delegate { SetCornerAndNotify("bottom-right"); };
        ToolStripMenuItem cBL = new ToolStripMenuItem("Ghim góc Dưới Trái");
        cBL.Click += delegate { SetCornerAndNotify("bottom-left"); };
        ToolStripMenuItem cTR = new ToolStripMenuItem("Ghim góc Trên Phải");
        cTR.Click += delegate { SetCornerAndNotify("top-right"); };
        ToolStripMenuItem cTL = new ToolStripMenuItem("Ghim góc Trên Trái");
        cTL.Click += delegate { SetCornerAndNotify("top-left"); };

        ToolStripMenuItem mCompact = new ToolStripMenuItem("Chuyển chế độ Viên Thuốc / Thẻ Đầy Đủ");
        mCompact.Click += delegate { ToggleCompactMode(); };

        ToolStripMenuItem mOp100 = new ToolStripMenuItem("Độ đậm: 100% (Rõ nét nhất)");
        mOp100.Click += delegate { _cardOpacity = 1.0; this.Opacity = 1.0; };
        ToolStripMenuItem mOp92 = new ToolStripMenuItem("Độ đậm: 92% (Mặc định)");
        mOp92.Click += delegate { _cardOpacity = 0.92; this.Opacity = 0.92; };
        ToolStripMenuItem mOp80 = new ToolStripMenuItem("Độ đậm: 80% (Nhìn xuyên nhẹ)");
        mOp80.Click += delegate { _cardOpacity = 0.80; this.Opacity = 0.80; };

        ToolStripMenuItem mOpenApp = new ToolStripMenuItem("Mở Cửa Sổ Phòng Tập Trung");
        mOpenApp.Click += delegate { PostActionAsync("FOCUS_APP", null); };

        ToolStripMenuItem mClose = new ToolStripMenuItem("Ẩn Đồng Hồ Nổi Ngoài Desktop");
        mClose.Click += delegate { HideWidgetAndNotify(); };

        m.Items.Add(cBR);
        m.Items.Add(cBL);
        m.Items.Add(cTR);
        m.Items.Add(cTL);
        m.Items.Add(new ToolStripSeparator());
        m.Items.Add(mCompact);
        m.Items.Add(mOp100);
        m.Items.Add(mOp92);
        m.Items.Add(mOp80);
        m.Items.Add(new ToolStripSeparator());
        m.Items.Add(mOpenApp);
        m.Items.Add(mClose);
        return m;
    }

    private static GraphicsPath CreateRoundRectPath(RectangleF rect, float radius) {
        GraphicsPath path = new GraphicsPath();
        float d = Math.Min(radius * 2f, Math.Min(rect.Width, rect.Height));
        if (d <= 0.5f) {
            path.AddRectangle(rect);
            return path;
        }
        path.AddArc(rect.X, rect.Y, d, d, 180, 90);
        path.AddArc(rect.Right - d, rect.Y, d, d, 270, 90);
        path.AddArc(rect.Right - d, rect.Bottom - d, d, d, 0, 90);
        path.AddArc(rect.X, rect.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }

    private void ApplyDimensionsAndShape() {
        int w = _compactMode ? Si(292) : Si(332);
        int h = _compactMode ? Si(46) : Si(152);
        this.Size = new Size(w, h);
        float radius = _compactMode ? Sf(22) : Sf(13);
        using (GraphicsPath gp = CreateRoundRectPath(new RectangleF(0, 0, w, h), radius)) {
            Region oldRegion = this.Region;
            this.Region = new Region(gp);
            if (oldRegion != null) oldRegion.Dispose();
        }
    }

    public void SnapToCorner(string corner, bool force) {
        if (string.IsNullOrEmpty(corner)) corner = "bottom-right";
        _corner = corner;
        if (!force && _hasCustomPos) return;
        Rectangle wa = Screen.PrimaryScreen.WorkingArea;
        int margin = Si(18);
        int x = corner.EndsWith("left") ? (wa.Left + margin) : Math.Max(wa.Left + margin, wa.Right - this.Width - margin);
        int y = corner.StartsWith("top") ? (wa.Top + margin) : Math.Max(wa.Top + margin, wa.Bottom - this.Height - margin);
        this.Location = new Point(x, y);
        if (this.Visible && this.IsHandleCreated) {
            TrayNativeIcon.SetWindowPos(this.Handle, new IntPtr(-1), x, y, this.Width, this.Height, 0x0010);
        }
    }

    public void ShowTopMostNoActivate() {
        _shouldBeVisible = true;
        if (!this.Visible) {
            this.Visible = true;
        }
        if (this.WindowState == FormWindowState.Minimized) {
            this.WindowState = FormWindowState.Normal;
        }
        // Call ShowWindow + SetWindowPos AFTER Visible=true so even if the very 1st ShowWindow
        // was swallowed by STARTF_USESHOWWINDOW=SW_HIDE (WindowStyle Hidden), the widget ALWAYS appears!
        TrayNativeIcon.ShowWindow(this.Handle, 4); // SW_SHOWNOACTIVATE
        TrayNativeIcon.SetWindowPos(
            this.Handle,
            new IntPtr(-1), // HWND_TOPMOST
            this.Location.X,
            this.Location.Y,
            this.Width,
            this.Height,
            0x0050 // SWP_NOACTIVATE | SWP_SHOWWINDOW
        );
        this.Invalidate();
    }

    public void HideWidget() {
        _shouldBeVisible = false;
        if (this.Visible) {
            this.Visible = false;
        }
    }

    public void UpdateFromState(
        string mode,
        bool running,
        bool isBreak,
        bool isSideQuest,
        string strikeTitle,
        int pomoSecondsLeft,
        int pomoTotalSeconds,
        int overtimeSeconds,
        int flowElapsedSeconds,
        int pomoSelectedMins,
        bool allowFlowOvertime,
        long updatedAtMs,
        string corner
    ) {
        bool cornerChanged = !string.IsNullOrEmpty(corner) && !string.Equals(corner, _corner, StringComparison.OrdinalIgnoreCase);
        _mode = string.Equals(mode, "FLOWTIME", StringComparison.OrdinalIgnoreCase) ? "FLOWTIME" : "POMODORO";
        _running = running;
        _isBreak = isBreak;
        _isSideQuest = isSideQuest;
        _strikeTitle = string.IsNullOrEmpty(strikeTitle) ? "Đang tập trung" : strikeTitle;
        _anchorPomoLeft = Math.Max(0, pomoSecondsLeft);
        _pomoTotalSeconds = Math.Max(1, pomoTotalSeconds);
        _anchorOvertime = Math.Max(0, overtimeSeconds);
        _anchorFlowElapsed = Math.Max(0, flowElapsedSeconds);
        _pomoSelectedMins = Math.Max(1, pomoSelectedMins);
        _allowFlowOvertime = allowFlowOvertime;
        _updatedAtMs = updatedAtMs > 0 ? updatedAtMs : DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

        if (cornerChanged) {
            _hasCustomPos = false;
            SnapToCorner(corner, true);
        } else if (!this.Visible && !_hasCustomPos) {
            SnapToCorner(_corner, true);
        }

        ShowTopMostNoActivate();
        this.Invalidate();
    }

    private void ToggleCompactMode() {
        Point oldLoc = this.Location;
        int oldW = this.Width;
        int oldH = this.Height;
        _compactMode = !_compactMode;
        ApplyDimensionsAndShape();
        if (!_hasCustomPos) {
            SnapToCorner(_corner, true);
        } else {
            int nx = _corner.EndsWith("right") ? (oldLoc.X + oldW - this.Width) : oldLoc.X;
            int ny = _corner.StartsWith("bottom") ? (oldLoc.Y + oldH - this.Height) : oldLoc.Y;
            Rectangle wa = Screen.FromPoint(oldLoc).WorkingArea;
            nx = Math.Max(wa.Left + 8, Math.Min(wa.Right - this.Width - 8, nx));
            ny = Math.Max(wa.Top + 8, Math.Min(wa.Bottom - this.Height - 8, ny));
            this.Location = new Point(nx, ny);
        }
        this.Invalidate();
    }

    private void SetCornerAndNotify(string nextCorner) {
        _hasCustomPos = false;
        SnapToCorner(nextCorner, true);
        PostActionAsync("SET_CORNER", nextCorner);
        this.Invalidate();
    }

    private void HideWidgetAndNotify() {
        HideWidget();
        PostActionAsync("CLOSE_WIDGET", null);
    }

    private void PostActionAsync(string action, string corner) {
        string payload = string.IsNullOrEmpty(corner)
            ? string.Format("{{\"action\":\"{0}\"}}", action)
            : string.Format("{{\"action\":\"{0}\",\"corner\":\"{1}\"}}", action, corner);
        ThreadPool.QueueUserWorkItem(delegate {
            try {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create(_serverUrl + "/api/daemon/pomo-widget-action");
                req.Method = "POST";
                req.Timeout = 2500;
                byte[] bytes = Encoding.UTF8.GetBytes(payload);
                req.ContentType = "application/json; charset=utf-8";
                req.ContentLength = bytes.Length;
                using (Stream s = req.GetRequestStream()) {
                    s.Write(bytes, 0, bytes.Length);
                }
                using (WebResponse resp = req.GetResponse()) {
                    // done
                }
            } catch {
                // ignore network race
            }
        });
    }

    private static string FormatClock(int totalSecs) {
        int s = Math.Max(0, totalSecs);
        int h = s / 3600;
        int m = (s % 3600) / 60;
        int r = s % 60;
        if (h > 0) {
            return string.Format("{0}:{1:D2}:{2:D2}", h, m, r);
        }
        return string.Format("{0:D2}:{1:D2}", m, r);
    }

    private static string FormatDurationShort(int mins) {
        if (mins >= 60) {
            int h = mins / 60;
            int m = mins % 60;
            return m > 0 ? string.Format("{0}g {1}p", h, m) : string.Format("{0} giờ", h);
        }
        return string.Format("{0}p", mins);
    }

    private void ComputeLiveClock(
        out string clockText,
        out string subText,
        out int progressPct,
        out bool isOvertimeNow,
        out int liveElapsedSecs
    ) {
        long nowMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        int deltaSec = (_running && _updatedAtMs > 0)
            ? (int)Math.Max(0, Math.Min(43200, (nowMs - _updatedAtMs) / 1000))
            : 0;

        isOvertimeNow = false;

        if (_isBreak) {
            int rem = Math.Max(0, _anchorPomoLeft - deltaSec);
            liveElapsedSecs = Math.Max(0, _pomoTotalSeconds - rem);
            clockText = FormatClock(rem);
            progressPct = Math.Min(100, (int)Math.Round((double)liveElapsedSecs / Math.Max(1, _pomoTotalSeconds) * 100.0));
            subText = "Thả lỏng mắt & uống nước";
            return;
        }

        if (_mode == "FLOWTIME") {
            int fl = _anchorFlowElapsed + deltaSec;
            liveElapsedSecs = fl;
            clockText = FormatClock(fl);
            int mins = fl > 0 ? Math.Max(1, (int)Math.Round(fl / 60.0)) : 0;
            progressPct = Math.Min(100, (int)Math.Round((double)fl / (45.0 * 60.0) * 100.0));
            subText = "Đã chạy " + FormatDurationShort(mins);
            return;
        }

        // POMODORO mode
        int remSec = _anchorPomoLeft;
        int ovSec = _anchorOvertime;
        if (deltaSec > 0) {
            if (ovSec > 0) {
                ovSec += deltaSec;
                remSec = 0;
            } else if (remSec > deltaSec) {
                remSec -= deltaSec;
            } else {
                int extra = deltaSec - remSec;
                remSec = 0;
                if (_allowFlowOvertime) {
                    ovSec = extra;
                }
            }
        }

        isOvertimeNow = (ovSec > 0);
        liveElapsedSecs = Math.Max(0, _pomoTotalSeconds - remSec) + ovSec;
        int elapsedMins = liveElapsedSecs > 0 ? Math.Max(1, (int)Math.Round(liveElapsedSecs / 60.0)) : 0;

        if (isOvertimeNow) {
            clockText = "+" + FormatClock(ovSec);
            progressPct = 100;
            subText = "Tổng " + FormatDurationShort(elapsedMins) + " (vượt giờ)";
        } else {
            clockText = FormatClock(remSec);
            progressPct = Math.Min(100, (int)Math.Round((double)(_pomoTotalSeconds - remSec) / Math.Max(1, _pomoTotalSeconds) * 100.0));
            subText = string.Format("{0}/{1} phút", elapsedMins, _pomoSelectedMins);
        }
    }

    private void AddButton(string id, RectangleF rect, string tooltip) {
        HitBtn b = new HitBtn();
        b.Id = id;
        b.Rect = rect;
        b.Tooltip = tooltip;
        _buttons.Add(b);
    }

    private void DrawPillButton(
        Graphics g,
        string id,
        RectangleF rect,
        string text,
        Font font,
        Color bgNormal,
        Color bgHover,
        Color borderNormal,
        Color borderHover,
        Color fgColor,
        float radius,
        string tooltip
    ) {
        AddButton(id, rect, tooltip);
        bool isHover = string.Equals(_hoverBtnId, id, StringComparison.Ordinal);
        bool isPressed = string.Equals(_pressedBtnId, id, StringComparison.Ordinal);

        Color fill = isPressed ? ControlPaint.Dark(bgHover, 0.1f) : (isHover ? bgHover : bgNormal);
        Color border = isHover ? borderHover : borderNormal;

        using (GraphicsPath gp = CreateRoundRectPath(rect, radius))
        using (SolidBrush br = new SolidBrush(fill))
        using (Pen pen = new Pen(border, Sf(1.0f)))
        using (SolidBrush textBrush = new SolidBrush(fgColor))
        using (StringFormat sf = new StringFormat()) {
            g.FillPath(br, gp);
            g.DrawPath(pen, gp);
            sf.Alignment = StringAlignment.Center;
            sf.LineAlignment = StringAlignment.Center;
            sf.Trimming = StringTrimming.None;
            sf.FormatFlags = StringFormatFlags.NoWrap;
            g.DrawString(text, font, textBrush, rect, sf);
        }
    }

    protected override void OnPaint(PaintEventArgs e) {
        base.OnPaint(e);
        Graphics g = e.Graphics;
        g.SmoothingMode = SmoothingMode.HighQuality;
        g.TextRenderingHint = TextRenderingHint.ClearTypeGridFit;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;

        _buttons.Clear();

        string clockText;
        string subText;
        int progressPct;
        bool isOvertimeNow;
        int liveElapsedSecs;
        ComputeLiveClock(out clockText, out subText, out progressPct, out isOvertimeNow, out liveElapsedSecs);

        // Mode accent palette
        Color accentMain = Color.FromArgb(91, 174, 147); // Jade
        Color accentGlow = Color.FromArgb(168, 216, 198);
        Color accentSecondary = Color.FromArgb(240, 200, 120); // Gold
        string modeLabel = "POMODORO";

        if (_isBreak) {
            accentMain = Color.FromArgb(102, 187, 106);
            accentGlow = Color.FromArgb(185, 246, 202);
            accentSecondary = Color.FromArgb(128, 222, 234);
            modeLabel = "NGHỈ NGẮN";
        } else if (isOvertimeNow) {
            accentMain = Color.FromArgb(240, 200, 120);
            accentGlow = Color.FromArgb(255, 229, 165);
            accentSecondary = Color.FromArgb(245, 162, 85);
            modeLabel = "VƯỢT GIỜ FLOW";
        } else if (_mode == "FLOWTIME") {
            accentMain = Color.FromArgb(77, 208, 225);
            accentGlow = Color.FromArgb(162, 234, 244);
            accentSecondary = Color.FromArgb(91, 174, 147);
            modeLabel = "FLOWTIME";
        }

        if (!_running && !_isBreak) {
            accentMain = Color.FromArgb(196, 152, 84);
        }

        RectangleF outer = new RectangleF(0.5f, 0.5f, this.Width - 1.5f, this.Height - 1.5f);
        float cardRadius = _compactMode ? Sf(23) : Sf(13);

        // Background rich ink-jade gradient
        using (GraphicsPath bgPath = CreateRoundRectPath(outer, cardRadius))
        using (LinearGradientBrush bgBrush = new LinearGradientBrush(
            new PointF(0, 0),
            new PointF(this.Width, this.Height),
            Color.FromArgb(255, 22, 33, 31),
            Color.FromArgb(255, 11, 16, 16)
        )) {
            g.FillPath(bgBrush, bgPath);

            // Soft radial ambient top-left glow (zero hard edge)
            using (GraphicsPath glowPath = new GraphicsPath()) {
                glowPath.AddEllipse(-Sf(45), -Sf(55), Sf(230), Sf(145));
                using (PathGradientBrush pgb = new PathGradientBrush(glowPath)) {
                    pgb.CenterColor = Color.FromArgb(42, accentMain.R, accentMain.G, accentMain.B);
                    pgb.SurroundColors = new Color[] { Color.FromArgb(0, accentMain.R, accentMain.G, accentMain.B) };
                    g.SetClip(bgPath);
                    g.FillPath(pgb, glowPath);
                    g.ResetClip();
                }
            }

            // Crisp glowing border
            using (Pen borderPen = new Pen(Color.FromArgb(_running ? 185 : 120, accentMain.R, accentMain.G, accentMain.B), Sf(1.5f))) {
                g.DrawPath(borderPen, bgPath);
            }
        }

        if (_compactMode) {
            PaintCompactPill(g, clockText, progressPct, isOvertimeNow, accentMain, accentGlow, accentSecondary);
        } else {
            PaintFullCard(g, modeLabel, clockText, subText, progressPct, isOvertimeNow, liveElapsedSecs, accentMain, accentGlow, accentSecondary);
        }
    }

    private void PaintCompactPill(
        Graphics g,
        string clockText,
        int progressPct,
        bool isOvertimeNow,
        Color accentMain,
        Color accentGlow,
        Color accentSecondary
    ) {
        float h = this.Height;
        float w = this.Width;

        // Pulsing status dot
        int pulseAlpha = (_running || _isBreak) ? (175 + (_pulsePhase < 4 ? _pulsePhase * 20 : (7 - _pulsePhase) * 20)) : 140;
        Color dotColor = _isBreak
            ? Color.FromArgb(pulseAlpha, 102, 187, 106)
            : (_running ? Color.FromArgb(pulseAlpha, 239, 98, 86) : Color.FromArgb(180, 220, 175, 92));
        float dotSize = Sf(9);
        using (SolidBrush db = new SolidBrush(dotColor)) {
            g.FillEllipse(db, Sf(13), (h - dotSize) / 2f, dotSize, dotSize);
        }

        // Crisp Clock
        using (Font clockFont = new Font("Consolas", 14.0f, FontStyle.Bold, GraphicsUnit.Point))
        using (SolidBrush cb = new SolidBrush(isOvertimeNow ? Color.FromArgb(245, 206, 122) : Color.FromArgb(246, 244, 238)))
        using (StringFormat sf = new StringFormat()) {
            sf.LineAlignment = StringAlignment.Center;
            sf.FormatFlags = StringFormatFlags.NoWrap;
            g.DrawString(clockText, clockFont, cb, new RectangleF(Sf(27), 0, Sf(88), h - Sf(2)), sf);
        }

        // Percentage pill
        using (Font pctFont = new Font("Segoe UI", 8.2f, FontStyle.Bold, GraphicsUnit.Point))
        using (SolidBrush pb = new SolidBrush(accentGlow))
        using (StringFormat sf = new StringFormat()) {
            sf.LineAlignment = StringAlignment.Center;
            sf.FormatFlags = StringFormatFlags.NoWrap;
            g.DrawString(progressPct + "%", pctFont, pb, new RectangleF(Sf(114), 0, Sf(38), h - Sf(2)), sf);
        }

        // Mini buttons on right: [Play/Pause] [Flip L/R] [Expand] [Close]
        using (Font btnFont = new Font("Segoe UI Symbol", 8.5f, FontStyle.Bold, GraphicsUnit.Point)) {
            float btnSz = Sf(24);
            float btnY = (h - btnSz) / 2f;
            float gap = Sf(4.5f);
            float rx = w - Sf(10);

            rx -= btnSz;
            DrawPillButton(g, "CLOSE", new RectangleF(rx, btnY, btnSz, btnSz), "✕", btnFont,
                Color.FromArgb(30, 255, 255, 255), Color.FromArgb(165, 196, 56, 48),
                Color.FromArgb(40, 255, 255, 255), Color.FromArgb(220, 255, 138, 128),
                Color.FromArgb(220, 218, 210), Sf(12), "Ẩn đồng hồ nổi");

            rx -= (btnSz + gap);
            DrawPillButton(g, "COMPACT", new RectangleF(rx, btnY, btnSz, btnSz), "+", btnFont,
                Color.FromArgb(26, 255, 255, 255), Color.FromArgb(65, 91, 174, 147),
                Color.FromArgb(45, 255, 255, 255), Color.FromArgb(190, 125, 191, 168),
                Color.FromArgb(236, 232, 222), Sf(12), "Mở rộng thẻ đầy đủ");

            rx -= (btnSz + gap);
            bool isLeft = _corner.EndsWith("left");
            DrawPillButton(g, "FLIP_H", new RectangleF(rx, btnY, btnSz, btnSz), isLeft ? "→" : "←", btnFont,
                Color.FromArgb(26, 255, 255, 255), Color.FromArgb(65, 240, 200, 120),
                Color.FromArgb(45, 255, 255, 255), Color.FromArgb(200, 240, 200, 120),
                Color.FromArgb(236, 232, 222), Sf(12), isLeft ? "Đẩy sang góc Phải" : "Đẩy sang góc Trái");

            rx -= (btnSz + gap);
            DrawPillButton(g, "FOCUS_APP", new RectangleF(rx, btnY, btnSz, btnSz), "↗", btnFont,
                Color.FromArgb(46, 91, 174, 147), Color.FromArgb(92, 91, 174, 147),
                Color.FromArgb(145, 125, 191, 168), Color.FromArgb(225, 168, 216, 198),
                Color.FromArgb(228, 248, 240), Sf(12), "Quay lại giao diện chính phiên Pomodoro này");

            if (!_isBreak) {
                rx -= (btnSz + gap);
                DrawPillButton(g, "TOGGLE", new RectangleF(rx, btnY, btnSz, btnSz), _running ? "⏸" : "▶", btnFont,
                    _running ? Color.FromArgb(170, 165, 50, 42) : Color.FromArgb(180, 46, 114, 92),
                    _running ? Color.FromArgb(210, 198, 62, 52) : Color.FromArgb(220, 62, 144, 118),
                    Color.FromArgb(110, 255, 255, 255), Color.FromArgb(220, 255, 240, 210),
                    Color.White, Sf(12), _running ? "Tạm dừng" : "Tiếp tục chạy");
            }
        }

        // Thin progress glow line along bottom
        float barX = Sf(18);
        float barW = w - Sf(36);
        float barY = h - Sf(4.5f);
        float barH = Sf(2.5f);
        using (SolidBrush trackBr = new SolidBrush(Color.FromArgb(30, 255, 255, 255))) {
            g.FillRectangle(trackBr, barX, barY, barW, barH);
        }
        float fillW = Math.Max(0, barW * (Math.Max(0, Math.Min(100, progressPct)) / 100.0f));
        if (fillW > 1f) {
            using (LinearGradientBrush fb = new LinearGradientBrush(
                new PointF(barX, barY),
                new PointF(barX + Math.Max(2f, fillW), barY),
                accentMain,
                accentSecondary
            )) {
                g.FillRectangle(fb, barX, barY, fillW, barH);
            }
        }
    }

    private void PaintFullCard(
        Graphics g,
        string modeLabel,
        string clockText,
        string subText,
        int progressPct,
        bool isOvertimeNow,
        int liveElapsedSecs,
        Color accentMain,
        Color accentGlow,
        Color accentSecondary
    ) {
        float padX = Sf(14);
        float w = this.Width;

        // Top luminous hairline accent bar
        float topBarW = Sf(96);
        using (GraphicsPath tbPath = CreateRoundRectPath(new RectangleF((w - topBarW) / 2f, Sf(2), topBarW, Sf(2.5f)), Sf(1.5f)))
        using (LinearGradientBrush tbb = new LinearGradientBrush(
            new PointF((w - topBarW) / 2f, 0),
            new PointF((w + topBarW) / 2f, 0),
            accentMain,
            accentSecondary
        )) {
            g.FillPath(tbb, tbPath);
        }

        // ROW 1: Mode Badge + Live State + 4 Mini Controls (y=11..33)
        float badgeY = Sf(11);
        float badgeH = Sf(21);
        using (Font badgeFont = new Font("Segoe UI", 7.8f, FontStyle.Bold, GraphicsUnit.Point)) {
            SizeF textSz = g.MeasureString(modeLabel, badgeFont);
            float badgeW = textSz.Width + Sf(22);
            RectangleF badgeRect = new RectangleF(padX, badgeY, badgeW, badgeH);
            using (GraphicsPath bp = CreateRoundRectPath(badgeRect, Sf(10.5f)))
            using (SolidBrush bFill = new SolidBrush(Color.FromArgb(46, accentMain.R, accentMain.G, accentMain.B)))
            using (Pen bPen = new Pen(Color.FromArgb(145, accentMain.R, accentMain.G, accentMain.B), Sf(1.0f))) {
                g.FillPath(bFill, bp);
                g.DrawPath(bPen, bp);
            }

            // Pulsing dot inside mode badge
            int pulseAlpha = (_running || _isBreak) ? (175 + (_pulsePhase < 4 ? _pulsePhase * 20 : (7 - _pulsePhase) * 20)) : 145;
            Color dotColor = _isBreak
                ? Color.FromArgb(pulseAlpha, 102, 187, 106)
                : (_running ? Color.FromArgb(pulseAlpha, 240, 96, 84) : Color.FromArgb(185, 225, 178, 92));
            float dotSz = Sf(7);
            using (SolidBrush db = new SolidBrush(dotColor)) {
                g.FillEllipse(db, padX + Sf(7), badgeY + (badgeH - dotSz) / 2f, dotSz, dotSz);
            }
            using (SolidBrush tb = new SolidBrush(accentGlow))
            using (StringFormat sf = new StringFormat()) {
                sf.LineAlignment = StringAlignment.Center;
                sf.FormatFlags = StringFormatFlags.NoWrap;
                g.DrawString(modeLabel, badgeFont, tb, new RectangleF(padX + Sf(17), badgeY, badgeW - Sf(18), badgeH), sf);
            }

            // Running/Paused status text next to badge
            string stateLabel = _isBreak ? "Phục hồi" : (_running ? "Đang chạy" : "Tạm dừng");
            Color stateCol = _isBreak
                ? Color.FromArgb(156, 224, 168)
                : (_running ? Color.FromArgb(255, 158, 146) : Color.FromArgb(236, 200, 126));
            using (Font stFont = new Font("Segoe UI", 7.8f, FontStyle.Bold, GraphicsUnit.Point))
            using (SolidBrush sb = new SolidBrush(stateCol))
            using (StringFormat sf = new StringFormat()) {
                sf.LineAlignment = StringAlignment.Center;
                sf.FormatFlags = StringFormatFlags.NoWrap;
                g.DrawString(stateLabel, stFont, sb, new RectangleF(padX + badgeW + Sf(7), badgeY, Sf(80), badgeH), sf);
            }
        }

        // Top-Right mini controls: [Flip L/R] [Flip U/D] [Compact] [Close]
        using (Font miniFont = new Font("Segoe UI Symbol", 8.5f, FontStyle.Bold, GraphicsUnit.Point)) {
            float btnSz = Sf(22);
            float gap = Sf(4);
            float rx = w - padX;

            rx -= btnSz;
            DrawPillButton(g, "CLOSE", new RectangleF(rx, badgeY, btnSz, btnSz), "✕", miniFont,
                Color.FromArgb(22, 255, 255, 255), Color.FromArgb(175, 198, 54, 46),
                Color.FromArgb(35, 255, 255, 255), Color.FromArgb(230, 255, 140, 130),
                Color.FromArgb(215, 210, 200), Sf(6), "Ẩn đồng hồ nổi khỏi Desktop");

            rx -= (btnSz + gap);
            DrawPillButton(g, "COMPACT", new RectangleF(rx, badgeY, btnSz, btnSz), "–", miniFont,
                Color.FromArgb(22, 255, 255, 255), Color.FromArgb(72, 91, 174, 147),
                Color.FromArgb(35, 255, 255, 255), Color.FromArgb(185, 125, 191, 168),
                Color.FromArgb(232, 228, 218), Sf(6), "Thu gọn thành viên thuốc mini");

            rx -= (btnSz + gap);
            bool isTop = _corner.StartsWith("top");
            DrawPillButton(g, "FLIP_V", new RectangleF(rx, badgeY, btnSz, btnSz), isTop ? "↓" : "↑", miniFont,
                Color.FromArgb(22, 255, 255, 255), Color.FromArgb(65, 240, 200, 120),
                Color.FromArgb(35, 255, 255, 255), Color.FromArgb(200, 240, 200, 120),
                Color.FromArgb(232, 228, 218), Sf(6), isTop ? "Đẩy xuống góc Dưới" : "Đẩy lên góc Trên");

            rx -= (btnSz + gap);
            bool isLeft = _corner.EndsWith("left");
            DrawPillButton(g, "FLIP_H", new RectangleF(rx, badgeY, btnSz, btnSz), isLeft ? "→" : "←", miniFont,
                Color.FromArgb(22, 255, 255, 255), Color.FromArgb(65, 240, 200, 120),
                Color.FromArgb(35, 255, 255, 255), Color.FromArgb(200, 240, 200, 120),
                Color.FromArgb(232, 228, 218), Sf(6), isLeft ? "Đẩy sang góc Phải màn hình" : "Đẩy sang góc Trái màn hình");
        }

        // ROW 2: Task Title (y=36..54)
        string titlePrefix = _isBreak ? "☕ " : (_isSideQuest ? "✦ " : "⛰ ");
        string displayTitle = titlePrefix + _strikeTitle;
        using (Font titleFont = new Font("Segoe UI", 9.0f, FontStyle.Bold, GraphicsUnit.Point))
        using (SolidBrush titleBr = new SolidBrush(Color.FromArgb(236, 231, 218)))
        using (StringFormat sf = new StringFormat()) {
            sf.Trimming = StringTrimming.EllipsisCharacter;
            sf.FormatFlags = StringFormatFlags.NoWrap;
            sf.LineAlignment = StringAlignment.Center;
            g.DrawString(displayTitle, titleFont, titleBr, new RectangleF(padX, Sf(36), w - padX * 2f, Sf(19)), sf);
        }

        // ROW 3: Hero Clock + Right Meta (y=56..96)
        using (Font clockFont = new Font("Consolas", 25.0f, FontStyle.Bold, GraphicsUnit.Point))
        using (SolidBrush clockBr = new SolidBrush(
            _isBreak
                ? Color.FromArgb(165, 240, 185)
                : (isOvertimeNow ? Color.FromArgb(245, 208, 124) : Color.FromArgb(247, 245, 239))
        ))
        using (StringFormat sf = new StringFormat()) {
            sf.LineAlignment = StringAlignment.Center;
            sf.FormatFlags = StringFormatFlags.NoWrap;
            g.DrawString(clockText, clockFont, clockBr, new RectangleF(padX - Sf(2), Sf(55), Sf(175), Sf(42)), sf);
        }

        // Right-aligned % + subText
        using (Font pctFont = new Font("Segoe UI", 11.5f, FontStyle.Bold, GraphicsUnit.Point))
        using (Font subFont = new Font("Segoe UI", 8.2f, FontStyle.Regular, GraphicsUnit.Point))
        using (SolidBrush pctBr = new SolidBrush(accentGlow))
        using (SolidBrush subBr = new SolidBrush(Color.FromArgb(175, 182, 176)))
        using (StringFormat sfR = new StringFormat()) {
            sfR.Alignment = StringAlignment.Far;
            sfR.LineAlignment = StringAlignment.Center;
            sfR.FormatFlags = StringFormatFlags.NoWrap;
            sfR.Trimming = StringTrimming.EllipsisCharacter;
            g.DrawString(progressPct + "%", pctFont, pctBr, new RectangleF(w - padX - Sf(134), Sf(58), Sf(134), Sf(19)), sfR);
            g.DrawString(subText, subFont, subBr, new RectangleF(w - padX - Sf(152), Sf(77), Sf(152), Sf(17)), sfR);
        }

        // ROW 4: Rounded Gradient Progress Bar (y=99..104)
        RectangleF trackRect = new RectangleF(padX, Sf(99), w - padX * 2f, Sf(5.5f));
        using (GraphicsPath tp = CreateRoundRectPath(trackRect, Sf(2.75f)))
        using (SolidBrush tBr = new SolidBrush(Color.FromArgb(26, 255, 255, 255))) {
            g.FillPath(tBr, tp);
        }
        float pctRatio = Math.Max(0f, Math.Min(1f, progressPct / 100.0f));
        float fillWidth = trackRect.Width * pctRatio;
        if (fillWidth >= Sf(4)) {
            RectangleF fillRect = new RectangleF(trackRect.X, trackRect.Y, fillWidth, trackRect.Height);
            using (GraphicsPath fp = CreateRoundRectPath(fillRect, Sf(2.75f)))
            using (LinearGradientBrush fBr = new LinearGradientBrush(
                new PointF(fillRect.X, fillRect.Y),
                new PointF(fillRect.Right + 1f, fillRect.Y),
                accentMain,
                accentSecondary
            )) {
                g.FillPath(fBr, fp);
            }
        }

        // ROW 5: Interactive Bottom Action Buttons (y=113..140)
        float actY = Sf(113);
        float actH = Sf(27);
        float actGap = Sf(5.5f);
        float availW = w - padX * 2f;

        using (Font actFont = new Font("Segoe UI", 8.2f, FontStyle.Bold, GraphicsUnit.Point)) {
            if (_isBreak) {
                float appW = (availW - actGap) / 2f;
                DrawPillButton(g, "FOCUS_APP", new RectangleF(padX, actY, appW, actH), "↗ Mở Lên Núi", actFont,
                    Color.FromArgb(46, 91, 174, 147), Color.FromArgb(88, 91, 174, 147),
                    Color.FromArgb(140, 125, 191, 168), Color.FromArgb(220, 168, 216, 198),
                    Color.FromArgb(236, 248, 242), Sf(7), "Mở lại cửa sổ chính Lên Núi");

                DrawPillButton(g, "CLOSE", new RectangleF(padX + appW + actGap, actY, appW, actH), "Ẩn Đồng Hồ", actFont,
                    Color.FromArgb(24, 255, 255, 255), Color.FromArgb(65, 255, 255, 255),
                    Color.FromArgb(55, 255, 255, 255), Color.FromArgb(140, 255, 255, 255),
                    Color.FromArgb(228, 224, 214), Sf(7), "Ẩn thẻ nổi ngoài Desktop");
            } else {
                bool showExtend = (_mode == "POMODORO");
                float curX = padX;
                float toggleW = showExtend ? Sf(94) : Sf(128);
                float extendW = showExtend ? Sf(44) : 0f;
                float finishW = Sf(72);
                float appW = availW - toggleW - finishW - (showExtend ? (extendW + actGap * 3f) : (actGap * 2f));

                DrawPillButton(
                    g,
                    "TOGGLE",
                    new RectangleF(curX, actY, toggleW, actH),
                    _running ? "⏸ Tạm dừng" : "▶ Tiếp tục",
                    actFont,
                    _running ? Color.FromArgb(190, 152, 46, 38) : Color.FromArgb(205, 42, 114, 88),
                    _running ? Color.FromArgb(230, 186, 58, 48) : Color.FromArgb(235, 56, 144, 112),
                    _running ? Color.FromArgb(220, 232, 108, 96) : Color.FromArgb(220, 112, 206, 172),
                    Color.FromArgb(255, 245, 215),
                    Color.White,
                    Sf(7),
                    _running ? "Tạm dừng đồng hồ Pomodoro" : "Tiếp tục chạy đồng hồ Pomodoro"
                );
                curX += toggleW + actGap;

                if (showExtend) {
                    DrawPillButton(
                        g,
                        "EXTEND_5",
                        new RectangleF(curX, actY, extendW, actH),
                        "+5p",
                        actFont,
                        Color.FromArgb(28, 240, 200, 120),
                        Color.FromArgb(72, 240, 200, 120),
                        Color.FromArgb(115, 240, 200, 120),
                        Color.FromArgb(230, 240, 200, 120),
                        Color.FromArgb(248, 224, 166),
                        Sf(7),
                        "Cộng thêm 5 phút vào hiệp hiện tại"
                    );
                    curX += extendW + actGap;
                }

                bool canFinish = (liveElapsedSecs > 0);
                DrawPillButton(
                    g,
                    canFinish ? "FINISH" : "FINISH_DISABLED",
                    new RectangleF(curX, actY, finishW, actH),
                    "✓ Chốt",
                    actFont,
                    canFinish ? Color.FromArgb(38, 91, 174, 147) : Color.FromArgb(16, 255, 255, 255),
                    canFinish ? Color.FromArgb(92, 91, 174, 147) : Color.FromArgb(16, 255, 255, 255),
                    canFinish ? Color.FromArgb(140, 125, 191, 168) : Color.FromArgb(32, 255, 255, 255),
                    canFinish ? Color.FromArgb(225, 168, 216, 198) : Color.FromArgb(32, 255, 255, 255),
                    canFinish ? Color.FromArgb(208, 244, 230) : Color.FromArgb(110, 120, 116),
                    Sf(7),
                    canFinish ? "Chốt hiệp & lưu thời gian tập trung vào Sổ Quỹ Thời Gian" : "Chạy ít nhất 1 giây để chốt hiệp"
                );
                curX += finishW + actGap;

                DrawPillButton(
                    g,
                    "FOCUS_APP",
                    new RectangleF(curX, actY, Math.Max(Sf(52), appW), actH),
                    "↗ Phiên",
                    actFont,
                    Color.FromArgb(42, 91, 174, 147),
                    Color.FromArgb(88, 91, 174, 147),
                    Color.FromArgb(135, 125, 191, 168),
                    Color.FromArgb(220, 168, 216, 198),
                    Color.FromArgb(226, 248, 240),
                    Sf(7),
                    "Quay lại giao diện chính phiên Pomodoro này"
                );
            }
        }
    }

    private HitBtn HitTestButton(Point p) {
        for (int i = _buttons.Count - 1; i >= 0; i--) {
            if (_buttons[i].Rect.Contains(p)) {
                return _buttons[i];
            }
        }
        return null;
    }

    protected override void OnMouseMove(MouseEventArgs e) {
        base.OnMouseMove(e);
        if (_isDragging) {
            Point cur = Cursor.Position;
            int dx = cur.X - _dragStartCursor.X;
            int dy = cur.Y - _dragStartCursor.Y;
            if (Math.Abs(dx) > 3 || Math.Abs(dy) > 3) {
                _dragMoved = true;
                _hasCustomPos = true;
                this.Location = new Point(_dragStartLoc.X + dx, _dragStartLoc.Y + dy);
            }
            return;
        }

        HitBtn hit = HitTestButton(e.Location);
        string nextHover = (hit != null && hit.Id != "FINISH_DISABLED") ? hit.Id : null;
        if (!string.Equals(nextHover, _hoverBtnId, StringComparison.Ordinal)) {
            _hoverBtnId = nextHover;
            this.Cursor = Cursors.Hand;
            this.Invalidate();
        }
        string tipId = hit != null ? hit.Id : "";
        if (!string.Equals(tipId, _lastTipId, StringComparison.Ordinal)) {
            _lastTipId = tipId;
            if (hit != null && !string.IsNullOrEmpty(hit.Tooltip)) {
                _toolTip.SetToolTip(this, hit.Tooltip);
            } else {
                _toolTip.SetToolTip(this, "Bấm vào để quay lại phiên Pomodoro • Kéo thả để di chuyển • Chuột phải chọn góc");
            }
        }
    }

    protected override void OnMouseLeave(EventArgs e) {
        base.OnMouseLeave(e);
        if (_hoverBtnId != null || _pressedBtnId != null) {
            _hoverBtnId = null;
            _pressedBtnId = null;
            this.Cursor = Cursors.Default;
            this.Invalidate();
        }
    }

    protected override void OnMouseDown(MouseEventArgs e) {
        base.OnMouseDown(e);
        if (e.Button == MouseButtons.Right) {
            _ctxMenu.Show(this, e.Location);
            return;
        }
        if (e.Button != MouseButtons.Left) return;

        HitBtn hit = HitTestButton(e.Location);
        if (hit != null && hit.Id != "FINISH_DISABLED") {
            _pressedBtnId = hit.Id;
            this.Invalidate();
            return;
        }

        _isDragging = true;
        _dragMoved = false;
        _dragStartCursor = Cursor.Position;
        _dragStartLoc = this.Location;
    }

    protected override void OnMouseUp(MouseEventArgs e) {
        base.OnMouseUp(e);
        if (e.Button != MouseButtons.Left) return;

        if (_isDragging) {
            bool wasDragged = _dragMoved;
            _isDragging = false;
            _dragMoved = false;
            if (!wasDragged) {
                // Single click on the floating Pomodoro body (without dragging) returns straight to the active Pomodoro session!
                PostActionAsync("FOCUS_APP", null);
            }
            return;
        }

        string pressed = _pressedBtnId;
        _pressedBtnId = null;
        this.Invalidate();

        if (string.IsNullOrEmpty(pressed)) return;
        HitBtn hit = HitTestButton(e.Location);
        if (hit == null || !string.Equals(hit.Id, pressed, StringComparison.Ordinal)) return;

        if (pressed == "TOGGLE") {
            // Optimistic local clock freeze/unfreeze for 0ms perceived lag
            string ct; string st; int pct; bool ov; int liveEl;
            ComputeLiveClock(out ct, out st, out pct, out ov, out liveEl);
            long nowMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            int deltaSec = (_running && _updatedAtMs > 0) ? (int)Math.Max(0, (nowMs - _updatedAtMs) / 1000) : 0;
            if (_running && deltaSec > 0) {
                if (_mode == "FLOWTIME") {
                    _anchorFlowElapsed += deltaSec;
                } else if (_anchorOvertime > 0) {
                    _anchorOvertime += deltaSec;
                } else if (_anchorPomoLeft > deltaSec) {
                    _anchorPomoLeft -= deltaSec;
                } else {
                    int extra = deltaSec - _anchorPomoLeft;
                    _anchorPomoLeft = 0;
                    if (_allowFlowOvertime) _anchorOvertime = extra;
                }
            }
            _running = !_running;
            _updatedAtMs = nowMs;
            this.Invalidate();
            PostActionAsync("TOGGLE_RUN", null);
        } else if (pressed == "EXTEND_5") {
            if (_anchorOvertime == 0) {
                _anchorPomoLeft += 300;
                _pomoTotalSeconds += 300;
                _pomoSelectedMins += 5;
                this.Invalidate();
            }
            PostActionAsync("EXTEND_5", null);
        } else if (pressed == "FINISH") {
            PostActionAsync("FINISH_SESSION", null);
        } else if (pressed == "FOCUS_APP") {
            PostActionAsync("FOCUS_APP", null);
        } else if (pressed == "COMPACT") {
            ToggleCompactMode();
        } else if (pressed == "FLIP_H") {
            string v = _corner.StartsWith("top") ? "top" : "bottom";
            string h = _corner.EndsWith("left") ? "right" : "left";
            SetCornerAndNotify(v + "-" + h);
        } else if (pressed == "FLIP_V") {
            string v = _corner.StartsWith("top") ? "bottom" : "top";
            string h = _corner.EndsWith("left") ? "left" : "right";
            SetCornerAndNotify(v + "-" + h);
        } else if (pressed == "CLOSE") {
            HideWidgetAndNotify();
        }
    }

    protected override void OnMouseDoubleClick(MouseEventArgs e) {
        base.OnMouseDoubleClick(e);
        if (e.Button != MouseButtons.Left) return;
        if (_dragMoved) return;
        HitBtn hit = HitTestButton(e.Location);
        if (hit == null) {
            PostActionAsync("FOCUS_APP", null);
        }
    }

    protected override void Dispose(bool disposing) {
        if (disposing) {
            if (_tickTimer != null) {
                _tickTimer.Stop();
                _tickTimer.Dispose();
            }
            if (_ctxMenu != null) _ctxMenu.Dispose();
            if (_toolTip != null) _toolTip.Dispose();
        }
        base.Dispose(disposing);
    }
}
'@

Add-Type -TypeDefinition $nativeCode -ReferencedAssemblies @('System.Windows.Forms', 'System.Drawing')
try { [TrayNativeIcon]::SetProcessDPIAware() | Out-Null } catch {}

function New-MountainIcon {
    $bmp = New-Object System.Drawing.Bitmap 32, 32
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)

    $bgBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 22, 21, 19))
    $g.FillEllipse($bgBrush, 1, 1, 30, 30)

    $borderPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 226, 179, 84)), 2
    $g.DrawEllipse($borderPen, 2, 2, 28, 28)

    $sunBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 212, 102, 74))
    $g.FillEllipse($sunBrush, 18, 6, 7, 7)

    $peakPoints = [System.Drawing.Point[]]@(
        (New-Object System.Drawing.Point 5, 24),
        (New-Object System.Drawing.Point 14, 9),
        (New-Object System.Drawing.Point 19, 17),
        (New-Object System.Drawing.Point 22, 13),
        (New-Object System.Drawing.Point 27, 24)
    )
    $peakBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 232, 227, 213))
    $g.FillPolygon($peakBrush, $peakPoints)

    $g.Dispose()
    $bgBrush.Dispose()
    $borderPen.Dispose()
    $sunBrush.Dispose()
    $peakBrush.Dispose()

    $hIcon = $bmp.GetHicon()
    $rawIcon = [System.Drawing.Icon]::FromHandle($hIcon)
    $cloned = $rawIcon.Clone()
    $rawIcon.Dispose()
    [TrayNativeIcon]::DestroyIcon($hIcon) | Out-Null
    $bmp.Dispose()
    return $cloned
}

function Invoke-ApiPost {
    param(
        [string]$Endpoint,
        [string]$JsonBody = ''
    )
    try {
        $req = [System.Net.HttpWebRequest]::Create("$ServerUrl$Endpoint")
        $req.Method = 'POST'
        $req.Timeout = 2500
        if ([string]::IsNullOrEmpty($JsonBody)) {
            $req.ContentLength = 0
        } else {
            $bytes = [System.Text.Encoding]::UTF8.GetBytes($JsonBody)
            $req.ContentType = 'application/json; charset=utf-8'
            $req.ContentLength = $bytes.Length
            $stream = $req.GetRequestStream()
            $stream.Write($bytes, 0, $bytes.Length)
            $stream.Close()
        }
        $resp = $req.GetResponse()
        $resp.Close()
    } catch {}
}

function Read-JsonSafe {
    param([string]$FilePath)
    if (-not (Test-Path -LiteralPath $FilePath)) { return $null }
    try {
        $raw = [System.IO.File]::ReadAllText($FilePath, [System.Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
        return $raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

$statusPath = Join-Path $DataDir 'tray-status.json'
$notifyPath = Join-Path $DataDir 'tray-notify.json'
$pomoAlertPath = Join-Path $DataDir 'tray-pomo-alert.json'
$pomoWidgetPath = Join-Path $DataDir 'tray-pomo-widget.json'

$script:pomoAlertForm = $null
$script:lastPomoAlertTs = 0L
$script:floatingWidget = $null
$script:lastWidgetWriteTicks = 0L

function Close-PomoReminderPopup {
    if ($script:pomoAlertForm -ne $null) {
        try {
            if (-not $script:pomoAlertForm.IsDisposed) {
                $script:pomoAlertForm.Close()
                $script:pomoAlertForm.Dispose()
            }
        } catch {}
        $script:pomoAlertForm = $null
    }
}

function Close-FloatingPomoWidget {
    if ($script:floatingWidget -ne $null) {
        try {
            if (-not $script:floatingWidget.IsDisposed) {
                $script:floatingWidget.HideWidget()
                $script:floatingWidget.Close()
                $script:floatingWidget.Dispose()
            }
        } catch {}
        $script:floatingWidget = $null
    }
}

function Sync-FloatingPomoWidgetFromDisk {
    if (-not (Test-Path -LiteralPath $pomoWidgetPath)) {
        if ($script:floatingWidget -ne $null -and $script:floatingWidget.Visible) {
            $script:floatingWidget.HideWidget()
        }
        return
    }
    try {
        $ticks = [System.IO.File]::GetLastWriteTimeUtc($pomoWidgetPath).Ticks
        if ($ticks -eq $script:lastWidgetWriteTicks) { return }
        $script:lastWidgetWriteTicks = $ticks
    } catch {
        return
    }

    $w = Read-JsonSafe $pomoWidgetPath
    if (-not $w) { return }

    if ($w.visible -ne $true) {
        if ($script:floatingWidget -ne $null -and -not $script:floatingWidget.IsDisposed) {
            $script:floatingWidget.HideWidget()
        }
        return
    }

    if ($script:floatingWidget -eq $null -or $script:floatingWidget.IsDisposed) {
        $script:floatingWidget = New-Object FloatingPomoWidgetForm($ServerUrl)
    }

    $mode = if ($w.mode) { [string]$w.mode } else { 'POMODORO' }
    $running = [bool]$w.running
    $isBreak = [bool]$w.isBreak
    $isSideQuest = [bool]$w.isSideQuest
    $strikeTitle = if ($w.strikeTitle) { [string]$w.strikeTitle } else { 'Đang tập trung' }
    $pomoLeft = if ($null -ne $w.pomoSecondsLeft) { [int]$w.pomoSecondsLeft } else { 1500 }
    $pomoTotal = if ($null -ne $w.pomoTotalSeconds) { [int]$w.pomoTotalSeconds } else { 1500 }
    $overtime = if ($null -ne $w.overtimeSeconds) { [int]$w.overtimeSeconds } else { 0 }
    $flowElapsed = if ($null -ne $w.flowElapsedSeconds) { [int]$w.flowElapsedSeconds } else { 0 }
    $selectedMins = if ($null -ne $w.pomoSelectedMins) { [int]$w.pomoSelectedMins } else { 25 }
    $allowOv = if ($null -ne $w.allowFlowOvertime) { [bool]$w.allowFlowOvertime } else { $true }
    $updatedAtMs = if ($null -ne $w.updatedAtMs) { [int64]$w.updatedAtMs } else { [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }
    $corner = if ($w.corner) { [string]$w.corner } else { 'bottom-right' }

    $script:floatingWidget.UpdateFromState(
        $mode,
        $running,
        $isBreak,
        $isSideQuest,
        $strikeTitle,
        $pomoLeft,
        $pomoTotal,
        $overtime,
        $flowElapsed,
        $selectedMins,
        $allowOv,
        $updatedAtMs,
        $corner
    )
}

function Show-PomoReminderPopup {
    param(
        [string]$Title,
        [string]$Body,
        [bool]$PlaySound = $true
    )
    Close-PomoReminderPopup

    $f = New-Object System.Windows.Forms.Form
    $f.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
    $f.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
    $f.ShowInTaskbar = $false
    $f.TopMost = $true
    $f.Width = 404
    $f.Height = 172
    $f.BackColor = [System.Drawing.Color]::FromArgb(255, 16, 24, 23)

    $wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $f.Location = New-Object System.Drawing.Point(($wa.Right - $f.Width - 18), ($wa.Bottom - $f.Height - 18))

    # Glowing amber-crimson border panel
    $borderPanel = New-Object System.Windows.Forms.Panel
    $borderPanel.Dock = [System.Windows.Forms.DockStyle]::Fill
    $borderPanel.Padding = New-Object System.Windows.Forms.Padding(2)
    $borderPanel.BackColor = [System.Drawing.Color]::FromArgb(255, 240, 178, 92)

    $innerPanel = New-Object System.Windows.Forms.Panel
    $innerPanel.Dock = [System.Windows.Forms.DockStyle]::Fill
    $innerPanel.BackColor = [System.Drawing.Color]::FromArgb(255, 16, 24, 23)
    $innerPanel.Padding = New-Object System.Windows.Forms.Padding(14, 12, 14, 12)

    $lblTag = New-Object System.Windows.Forms.Label
    $lblTag.Text = 'LÊN NÚI  •  NHẮC VÀO POMODORO'
    $lblTag.Font = New-Object System.Drawing.Font('Segoe UI', 8, [System.Drawing.FontStyle]::Bold)
    $lblTag.ForeColor = [System.Drawing.Color]::FromArgb(255, 240, 200, 120)
    $lblTag.Location = New-Object System.Drawing.Point(14, 10)
    $lblTag.Size = New-Object System.Drawing.Size(320, 16)

    $btnX = New-Object System.Windows.Forms.Button
    $btnX.Text = '✕'
    $btnX.Font = New-Object System.Drawing.Font('Segoe UI', 8.5, [System.Drawing.FontStyle]::Bold)
    $btnX.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $btnX.FlatAppearance.BorderSize = 0
    $btnX.ForeColor = [System.Drawing.Color]::FromArgb(255, 184, 180, 169)
    $btnX.BackColor = [System.Drawing.Color]::FromArgb(255, 16, 24, 23)
    $btnX.Location = New-Object System.Drawing.Point(364, 6)
    $btnX.Size = New-Object System.Drawing.Size(26, 24)
    $btnX.Cursor = [System.Windows.Forms.Cursors]::Hand
    $btnX.Add_Click({
        Close-PomoReminderPopup
        Invoke-ApiPost '/api/daemon/pomo-reminder-action' '{"action":"DISMISS"}'
    })

    $lblTitle = New-Object System.Windows.Forms.Label
    $lblTitle.Text = $Title
    $lblTitle.Font = New-Object System.Drawing.Font('Segoe UI', 11, [System.Drawing.FontStyle]::Bold)
    $lblTitle.ForeColor = [System.Drawing.Color]::FromArgb(255, 255, 244, 224)
    $lblTitle.Location = New-Object System.Drawing.Point(14, 30)
    $lblTitle.Size = New-Object System.Drawing.Size(372, 24)

    $lblBody = New-Object System.Windows.Forms.Label
    $lblBody.Text = $Body
    $lblBody.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $lblBody.ForeColor = [System.Drawing.Color]::FromArgb(255, 205, 218, 212)
    $lblBody.Location = New-Object System.Drawing.Point(14, 58)
    $lblBody.Size = New-Object System.Drawing.Size(372, 54)

    $btnStart = New-Object System.Windows.Forms.Button
    $btnStart.Text = 'Vào App & Bật Pomodoro Ngay'
    $btnStart.Font = New-Object System.Drawing.Font('Segoe UI', 9, [System.Drawing.FontStyle]::Bold)
    $btnStart.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $btnStart.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(255, 125, 191, 168)
    $btnStart.BackColor = [System.Drawing.Color]::FromArgb(255, 47, 107, 87)
    $btnStart.ForeColor = [System.Drawing.Color]::White
    $btnStart.Location = New-Object System.Drawing.Point(14, 122)
    $btnStart.Size = New-Object System.Drawing.Size(238, 32)
    $btnStart.Cursor = [System.Windows.Forms.Cursors]::Hand
    $btnStart.Add_Click({
        Close-PomoReminderPopup
        Invoke-ApiPost '/api/daemon/pomo-reminder-action' '{"action":"OPEN_POMO"}'
    })

    $btnSnooze = New-Object System.Windows.Forms.Button
    $btnSnooze.Text = 'Hoãn 30 phút'
    $btnSnooze.Font = New-Object System.Drawing.Font('Segoe UI', 9)
    $btnSnooze.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat
    $btnSnooze.FlatAppearance.BorderColor = [System.Drawing.Color]::FromArgb(255, 100, 115, 110)
    $btnSnooze.BackColor = [System.Drawing.Color]::FromArgb(255, 28, 36, 35)
    $btnSnooze.ForeColor = [System.Drawing.Color]::FromArgb(255, 232, 224, 204)
    $btnSnooze.Location = New-Object System.Drawing.Point(262, 122)
    $btnSnooze.Size = New-Object System.Drawing.Size(124, 32)
    $btnSnooze.Cursor = [System.Windows.Forms.Cursors]::Hand
    $btnSnooze.Add_Click({
        Close-PomoReminderPopup
        Invoke-ApiPost '/api/daemon/pomo-reminder-action' '{"action":"SNOOZE","mins":30}'
    })

    $innerPanel.Controls.Add($lblTag)
    $innerPanel.Controls.Add($btnX)
    $innerPanel.Controls.Add($lblTitle)
    $innerPanel.Controls.Add($lblBody)
    $innerPanel.Controls.Add($btnStart)
    $innerPanel.Controls.Add($btnSnooze)
    $borderPanel.Controls.Add($innerPanel)
    $f.Controls.Add($borderPanel)

    $script:pomoAlertForm = $f
    $f.Visible = $true
    $handle = $f.Handle
    try {
        $pref = 2
        [TrayNativeIcon]::DwmSetWindowAttribute($handle, 33, [ref]$pref, 4) | Out-Null
    } catch {}
    [TrayNativeIcon]::ShowWindow($handle, 4) | Out-Null
    [TrayNativeIcon]::SetWindowPos($handle, [IntPtr](-1), $f.Location.X, $f.Location.Y, $f.Width, $f.Height, 0x0050) | Out-Null
    if ($PlaySound) {
        [System.Media.SystemSounds]::Exclamation.Play()
    }
}

$notifyIcon = New-Object System.Windows.Forms.NotifyIcon
$notifyIcon.Icon = New-MountainIcon
$notifyIcon.Text = 'LÊN NÚI — Đang chạy nền bảo vệ kỷ luật'
$notifyIcon.Visible = $true

$menu = New-Object System.Windows.Forms.ContextMenuStrip
$itemStatus = New-Object System.Windows.Forms.ToolStripMenuItem 'Trạng thái: Đang theo dõi...'
$itemStatus.Enabled = $false

$itemWorkReturn = New-Object System.Windows.Forms.ToolStripMenuItem '🏠 Xác Nhận Đã Đi Làm Về Ngay'
$itemWorkReturn.Add_Click({
    Invoke-ApiPost '/api/daemon/confirm-work-return'
})

$itemPomoToggle = New-Object System.Windows.Forms.ToolStripMenuItem '⏱️ Bật / Tạm Dừng Pomodoro'
$itemPomoToggle.Add_Click({
    Invoke-ApiPost '/api/daemon/tray-pomo-toggle'
})

$itemWidgetToggle = New-Object System.Windows.Forms.ToolStripMenuItem '🪟 Hiện / Ẩn Đồng Hồ Nổi Desktop'
$itemWidgetToggle.Add_Click({
    Invoke-ApiPost '/api/daemon/tray-widget-toggle'
})

$itemOpen = New-Object System.Windows.Forms.ToolStripMenuItem 'Mở Cửa Sổ App Lên Núi'
$itemOpen.Font = New-Object System.Drawing.Font($itemOpen.Font, [System.Drawing.FontStyle]::Bold)
$itemOpen.Add_Click({
    Invoke-ApiPost '/api/daemon/open-window'
})

$itemCheck = New-Object System.Windows.Forms.ToolStripMenuItem 'Kiểm Tra Nghĩa Vụ Hôm Nay'
$itemCheck.Add_Click({
    $st = Read-JsonSafe $statusPath
    if ($st -and $st.summaryBody) {
        $icon = [System.Windows.Forms.ToolTipIcon]::Info
        if ($st.pendingCount -gt 0) { $icon = [System.Windows.Forms.ToolTipIcon]::Warning }
        $notifyIcon.ShowBalloonTip(5000, [string]$st.summaryTitle, [string]$st.summaryBody, $icon)
    } else {
        $notifyIcon.ShowBalloonTip(4000, 'Lên Núi', 'Hệ thống đang theo dõi nền 24/7.', [System.Windows.Forms.ToolTipIcon]::Info)
    }
})

$sep = New-Object System.Windows.Forms.ToolStripSeparator
$itemQuit = New-Object System.Windows.Forms.ToolStripMenuItem 'Tắt Tiến Trình Chạy Nền'
$itemQuit.Add_Click({
    Close-PomoReminderPopup
    Close-FloatingPomoWidget
    Invoke-ApiPost '/api/daemon/quit'
    $notifyIcon.Visible = $false
    [System.Windows.Forms.Application]::Exit()
})

$menu.Items.Add($itemStatus) | Out-Null
$menu.Items.Add((New-Object System.Windows.Forms.ToolStripSeparator)) | Out-Null
$menu.Items.Add($itemWorkReturn) | Out-Null
$menu.Items.Add($itemPomoToggle) | Out-Null
$menu.Items.Add($itemWidgetToggle) | Out-Null
$menu.Items.Add((New-Object System.Windows.Forms.ToolStripSeparator)) | Out-Null
$menu.Items.Add($itemOpen) | Out-Null
$menu.Items.Add($itemCheck) | Out-Null
$menu.Items.Add($sep) | Out-Null
$menu.Items.Add($itemQuit) | Out-Null
$notifyIcon.ContextMenuStrip = $menu

$notifyIcon.Add_DoubleClick({
    Invoke-ApiPost '/api/daemon/open-window'
})
$notifyIcon.Add_BalloonTipClicked({
    Invoke-ApiPost '/api/daemon/open-window'
})

$script:lastNotifyTs = 0L

# Fast 250ms timer exclusively for ultra-snappy floating Pomodoro widget file watcher
$widgetTimer = New-Object System.Windows.Forms.Timer
$widgetTimer.Interval = 250
$widgetTimer.Add_Tick({
    Sync-FloatingPomoWidgetFromDisk
})
$widgetTimer.Start()

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 2000
$timer.Add_Tick({
    $parent = Get-Process -Id $ParentPid -ErrorAction SilentlyContinue
    if (-not $parent) {
        Close-PomoReminderPopup
        Close-FloatingPomoWidget
        $widgetTimer.Stop()
        $timer.Stop()
        $notifyIcon.Visible = $false
        [System.Windows.Forms.Application]::Exit()
        return
    }

    $st = Read-JsonSafe $statusPath
    if ($st) {
        if ($st.tooltip) {
            $tip = [string]$st.tooltip
            if ($tip.Length -gt 63) { $tip = $tip.Substring(0, 60) + '...' }
            $notifyIcon.Text = $tip
        }
        if ($st.menuLabel) {
            $itemStatus.Text = [string]$st.menuLabel
        }
        if ($st.workShiftMenuLabel) {
            $itemWorkReturn.Text = [string]$st.workShiftMenuLabel
        }
        if ($st.pomoMenuLabel) {
            $itemPomoToggle.Text = [string]$st.pomoMenuLabel
        }
    }

    $nt = Read-JsonSafe $notifyPath
    if ($nt -and $nt.ts) {
        $ts = [int64]$nt.ts
        if ($ts -gt $script:lastNotifyTs) {
            $script:lastNotifyTs = $ts
            $level = [string]$nt.level
            $icon = [System.Windows.Forms.ToolTipIcon]::Info
            if ($level -eq 'error') { $icon = [System.Windows.Forms.ToolTipIcon]::Error }
            elseif ($level -eq 'warning') { $icon = [System.Windows.Forms.ToolTipIcon]::Warning }
            $title = if ($nt.title) { [string]$nt.title } else { 'Lên Núi' }
            $body = if ($nt.body) { [string]$nt.body } else { '' }
            $notifyIcon.ShowBalloonTip(7000, $title, $body, $icon)
        }
    }

    $pa = Read-JsonSafe $pomoAlertPath
    if ($pa) {
        if ($pa.active -eq $false) {
            Close-PomoReminderPopup
        } elseif ($pa.active -eq $true -and $pa.ts) {
            $pats = [int64]$pa.ts
            if ($pats -gt $script:lastPomoAlertTs) {
                $script:lastPomoAlertTs = $pats
                $pTitle = if ($pa.title) { [string]$pa.title } else { 'Nhắc vào Pomodoro!' }
                $pBody = if ($pa.body) { [string]$pa.body } else { 'Đã đến lúc bật Pomodoro cho Công Phá hoặc Việc Vặt để tránh lãng phí thời gian.' }
                $pSound = if ($null -ne $pa.playSound) { [bool]$pa.playSound } else { $true }
                Show-PomoReminderPopup -Title $pTitle -Body $pBody -PlaySound $pSound
            }
        }
    }
})
$timer.Start()

$ctx = New-Object System.Windows.Forms.ApplicationContext
[System.Windows.Forms.Application]::Run($ctx)
