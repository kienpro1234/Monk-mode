/* Lên Núi Vault Companion — Popup Controller */

const statusBar = document.getElementById('statusBar');
const settingsPanel = document.getElementById('settingsPanel');
const toggleSettingsBtn = document.getElementById('toggleSettingsBtn');
const serverUrlInput = document.getElementById('serverUrlInput');
const tokenInput = document.getElementById('tokenInput');
const saveConfigBtn = document.getElementById('saveConfigBtn');
const siteBanner = document.getElementById('siteBanner');
const matchesList = document.getElementById('matchesList');

let currentTab = null;

function setStatus(text, kind) {
  statusBar.textContent = text;
  statusBar.className = `status-bar ${kind || ''}`;
}

toggleSettingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('hidden');
});

saveConfigBtn.addEventListener('click', async () => {
  saveConfigBtn.disabled = true;
  saveConfigBtn.textContent = 'Đang kiểm tra...';
  await chrome.runtime.sendMessage({
    type: 'SAVE_CONFIG',
    serverUrl: serverUrlInput.value,
    pairingToken: tokenInput.value,
  });
  saveConfigBtn.disabled = false;
  saveConfigBtn.textContent = '💾 Lưu & Kiểm tra kết nối';
  await refreshPopup();
});

async function refreshPopup() {
  const cfg = await chrome.runtime.sendMessage({ type: 'GET_CONFIG' });
  serverUrlInput.value = cfg.serverUrl || 'http://127.0.0.1:5173';
  tokenInput.value = cfg.pairingToken || '';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTab = tab || null;
  const tabUrl = currentTab?.url || '';
  let hostLabel = tabUrl;
  try {
    hostLabel = new URL(tabUrl).hostname || tabUrl;
  } catch {
    // ignore
  }
  siteBanner.textContent = `Trang hiện tại: ${hostLabel || '(Trống)'}`;

  if (!cfg.pairingToken) {
    setStatus('⚙️ Chưa ghép nối — hãy dán Mã Ghép Nối từ Super App!', 'warn');
    settingsPanel.classList.remove('hidden');
    matchesList.innerHTML =
      '<div class="empty">Mở Super App Lên Núi → Alt+5 (Két Mật Khẩu) → tab <strong>Kết nối Trình duyệt</strong> để copy Mã Ghép Nối 256-bit.</div>';
    return;
  }

  const status = await chrome.runtime.sendMessage({ type: 'CHECK_STATUS' });
  if (!status || !status.ok) {
    setStatus(`❌ ${status?.error || 'Không kết nối được Super App'}`, 'err');
    if (status?.authFailed) settingsPanel.classList.remove('hidden');
    matchesList.innerHTML = '<div class="empty">Hãy đảm bảo Super App Lên Núi đang chạy trên máy.</div>';
    return;
  }

  if (!status.unlocked) {
    setStatus('🔒 Két đang khóa — Hãy nhập Mật Khẩu Chủ trong Super App', 'warn');
    matchesList.innerHTML =
      '<div class="empty">Vì an toàn Zero-Knowledge, Extension không thể đọc bất kỳ mật khẩu nào khi Két đang khóa.</div>';
    return;
  }

  setStatus(`🟢 Két đang mở (${status.syncedCount || 0} tài khoản sẵn sàng)`, 'ok');
  settingsPanel.classList.add('hidden');

  const res = await chrome.runtime.sendMessage({ type: 'FETCH_MATCHES', url: tabUrl });
  const matches = res?.matches || [];
  if (matches.length === 0) {
    matchesList.innerHTML = `<div class="empty">Không có tài khoản nào gắn với <strong>${hostLabel}</strong>.<br/>Hãy thêm URL web này vào mục tài khoản trong Két Lên Núi.</div>`;
    return;
  }

  matchesList.innerHTML = '';
  for (const acc of matches) {
    const card = document.createElement('div');
    card.className = 'acc-card';

    const t = document.createElement('div');
    t.className = 'acc-title';
    t.textContent = `🔑 ${acc.title}`;

    const u = document.createElement('div');
    u.className = 'acc-user';
    u.textContent = acc.username || '(Không có username)';

    const btns = document.createElement('div');
    btns.className = 'acc-btns';

    const fillBtn = document.createElement('button');
    fillBtn.className = 'acc-btn fill';
    fillBtn.textContent = '⚡ Tự điền ngay';
    fillBtn.addEventListener('click', async () => {
      if (!currentTab?.id) return;
      try {
        await chrome.tabs.sendMessage(currentTab.id, { type: 'FILL_ACCOUNT', account: acc });
        window.close();
      } catch {
        setStatus('⚠️ Hãy F5 lại trang web này 1 lần rồi bấm Tự điền lại!', 'warn');
      }
    });
    btns.appendChild(fillBtn);

    if (acc.password) {
      const cpBtn = document.createElement('button');
      cpBtn.className = 'acc-btn';
      cpBtn.textContent = '📋 Copy MK';
      cpBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText(acc.password).catch(() => {});
        cpBtn.textContent = '✓ Đã copy';
        setTimeout(() => (cpBtn.textContent = '📋 Copy MK'), 1800);
      });
      btns.appendChild(cpBtn);
    }

    if (acc.totp?.code) {
      const totpBtn = document.createElement('button');
      totpBtn.className = 'acc-btn totp';
      totpBtn.textContent = `🔐 2FA: ${acc.totp.code} (${acc.totp.secondsLeft}s)`;
      totpBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText(acc.totp.code).catch(() => {});
        totpBtn.textContent = '✓ Đã copy 2FA';
        setTimeout(
          () => (totpBtn.textContent = `🔐 2FA: ${acc.totp.code} (${acc.totp.secondsLeft}s)`),
          1800
        );
      });
      btns.appendChild(totpBtn);
    }

    card.appendChild(t);
    card.appendChild(u);
    card.appendChild(btns);
    matchesList.appendChild(card);
  }
}

void refreshPopup();
