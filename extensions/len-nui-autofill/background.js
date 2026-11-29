/* Lên Núi Vault Companion — Background Service Worker (Manifest V3) */

const DEFAULT_SERVER_URL = 'http://127.0.0.1:5173';

async function getConfig() {
  const res = await chrome.storage.local.get(['vaultServerUrl', 'vaultPairingToken']);
  return {
    serverUrl: (res.vaultServerUrl || DEFAULT_SERVER_URL).replace(/\/+$/, ''),
    pairingToken: (res.vaultPairingToken || '').trim(),
  };
}

async function callBridge(path, method = 'GET', bodyObj = null) {
  const cfg = await getConfig();
  if (!cfg.pairingToken) {
    return { ok: false, unpaired: true, error: 'Chưa nhập Mã Ghép Nối từ Super App Lên Núi.' };
  }
  try {
    const res = await fetch(`${cfg.serverUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Vault-Bridge-Token': cfg.pairingToken,
      },
      body: bodyObj ? JSON.stringify(bodyObj) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      return { ok: false, authFailed: true, error: 'Sai Mã Ghép Nối. Hãy copy lại từ tab Kết nối Trình duyệt.' };
    }
    if (!res.ok) {
      return { ok: false, error: data.error || `HTTP ${res.status}` };
    }
    return data;
  } catch {
    return {
      ok: false,
      offline: true,
      error: 'Không kết nối được Super App Lên Núi (hãy chắc chắn app đang chạy).',
    };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === 'GET_CONFIG') {
      sendResponse({ ok: true, ...(await getConfig()) });
      return;
    }
    if (msg.type === 'SAVE_CONFIG') {
      const cleanUrl = String(msg.serverUrl || DEFAULT_SERVER_URL).trim().replace(/\/+$/, '');
      const cleanToken = String(msg.pairingToken || '').trim();
      await chrome.storage.local.set({
        vaultServerUrl: cleanUrl,
        vaultPairingToken: cleanToken,
      });
      const status = await callBridge('/api/vault-bridge/status', 'GET');
      sendResponse({ ok: true, status });
      return;
    }
    if (msg.type === 'CHECK_STATUS') {
      const status = await callBridge('/api/vault-bridge/status', 'GET');
      sendResponse(status);
      return;
    }
    if (msg.type === 'FETCH_MATCHES') {
      const targetUrl = msg.url || sender?.tab?.url || '';
      const result = await callBridge('/api/vault-bridge/match', 'POST', { url: targetUrl });
      sendResponse(result);
      return;
    }
    sendResponse({ ok: false, error: 'Unknown message' });
  })();
  return true;
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'trigger-autofill') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) return;
  chrome.tabs.sendMessage(tab.id, { type: 'OPEN_INLINE_PICKER' }).catch(() => {});
});
