/* Lên Núi Vault Companion — Safe User-Initiated Autofill Content Script */

(() => {
  if (window.__LEN_NUI_VAULT_CONTENT_LOADED__) return;
  window.__LEN_NUI_VAULT_CONTENT_LOADED__ = true;

  let activePickerEl = null;
  let lastFocusedInput = null;
  let cachedMatches = [];
  let lastFetchTs = 0;

  function isVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 12 && rect.height > 12;
  }

  function isPasswordInput(el) {
    return el && el.tagName === 'INPUT' && (el.type || '').toLowerCase() === 'password';
  }

  function isUsernameCandidate(el) {
    if (!el || el.tagName !== 'INPUT' || el.disabled || el.readOnly) return false;
    const type = (el.type || 'text').toLowerCase();
    if (!['text', 'email', 'tel', 'username'].includes(type)) return false;
    const hint = `${el.name || ''} ${el.id || ''} ${el.autocomplete || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`.toLowerCase();
    if (/search|tim|query|otp|captcha|coupon|promo|amount|price/.test(hint)) return false;
    if (type === 'email') return true;
    if (/user|email|mail|login|account|phone|sdt|identifier|id|member|tai\s*khoan|dang\s*nhap/.test(hint)) {
      return true;
    }
    // Also accept if inside a form containing a password input
    if (el.form && el.form.querySelector('input[type="password"]')) return true;
    return false;
  }

  function setNativeInputValue(input, value) {
    if (!input) return;
    input.focus();
    const proto = window.HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'a' }));
  }

  function findLoginInputs(anchorInput) {
    const scope = (anchorInput && anchorInput.form) || document;
    const allInputs = Array.from(scope.querySelectorAll('input')).filter(isVisible);
    let pwInput = allInputs.find(isPasswordInput) || null;
    if (!pwInput && scope !== document) {
      pwInput = Array.from(document.querySelectorAll('input[type="password"]')).find(isVisible) || null;
    }

    let userInput = null;
    if (anchorInput && isUsernameCandidate(anchorInput)) {
      userInput = anchorInput;
    } else if (pwInput) {
      const idx = allInputs.indexOf(pwInput);
      for (let i = idx - 1; i >= 0; i--) {
        if (isUsernameCandidate(allInputs[i])) {
          userInput = allInputs[i];
          break;
        }
      }
      if (!userInput) {
        userInput = allInputs.find((el) => el !== pwInput && isUsernameCandidate(el)) || null;
      }
    } else {
      userInput = allInputs.find(isUsernameCandidate) || null;
    }
    return { userInput, pwInput };
  }

  function showToast(text) {
    const toast = document.createElement('div');
    toast.textContent = text;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      zIndex: '2147483647',
      padding: '10px 14px',
      borderRadius: '10px',
      background: '#11191d',
      color: '#a8d8c6',
      border: '1px solid #5BAE93',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px',
      fontWeight: '700',
      boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
    });
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2800);
  }

  function fillCredential(account, anchorInput) {
    const { userInput, pwInput } = findLoginInputs(anchorInput || lastFocusedInput);
    let filledAny = false;
    if (userInput && account.username) {
      setNativeInputValue(userInput, account.username);
      filledAny = true;
    }
    if (pwInput && account.password) {
      setNativeInputValue(pwInput, account.password);
      filledAny = true;
    }
    if (!filledAny && lastFocusedInput) {
      setNativeInputValue(lastFocusedInput, account.password || account.username || '');
      filledAny = true;
    }
    if (account.totp && account.totp.code) {
      navigator.clipboard?.writeText(account.totp.code).catch(() => {});
      showToast(`🔐 Đã điền "${account.title}" • Đã copy mã 2FA: ${account.totp.code}`);
    } else if (filledAny) {
      showToast(`🔐 Đã điền tài khoản "${account.title}" từ Két Lên Núi!`);
    } else {
      showToast('⚠️ Không tìm thấy ô nhập tài khoản / mật khẩu trên trang này.');
    }
    closePicker();
    return filledAny;
  }

  function closePicker() {
    if (activePickerEl) {
      activePickerEl.remove();
      activePickerEl = null;
    }
  }

  function renderInlinePicker(anchorEl, matches) {
    closePicker();
    if (!anchorEl || !matches || matches.length === 0) return;

    const rect = anchorEl.getBoundingClientRect();
    const box = document.createElement('div');
    box.id = 'len-nui-vault-inline-picker';
    Object.assign(box.style, {
      position: 'fixed',
      top: `${Math.min(window.innerHeight - 220, rect.bottom + 6)}px`,
      left: `${Math.max(10, Math.min(window.innerWidth - 310, rect.left))}px`,
      width: '296px',
      zIndex: '2147483647',
      background: '#11171b',
      color: '#f6f4ee',
      border: '1px solid rgba(125, 191, 168, 0.6)',
      borderRadius: '11px',
      boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      overflow: 'hidden',
    });

    const header = document.createElement('div');
    Object.assign(header.style, {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '8px 11px',
      background: 'rgba(91, 174, 147, 0.16)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
      fontSize: '11.5px',
      fontWeight: '800',
      color: '#a8d8c6',
    });
    header.innerHTML = '<span>🔐 Két Mật Khẩu Lên Núi</span>';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✕';
    Object.assign(closeBtn.style, {
      background: 'transparent',
      border: 'none',
      color: '#9ea8a4',
      cursor: 'pointer',
      fontSize: '12px',
    });
    closeBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      closePicker();
    });
    header.appendChild(closeBtn);
    box.appendChild(header);

    const list = document.createElement('div');
    Object.assign(list.style, { maxHeight: '220px', overflowY: 'auto' });

    for (const acc of matches) {
      const btn = document.createElement('button');
      btn.type = 'button';
      Object.assign(btn.style, {
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '2px',
        padding: '9px 12px',
        background: 'transparent',
        border: 'none',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        color: '#f6f4ee',
        cursor: 'pointer',
        textAlign: 'left',
      });
      btn.addEventListener('mouseenter', () => {
        btn.style.background = 'rgba(91, 174, 147, 0.18)';
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.background = 'transparent';
      });
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        fillCredential(acc, anchorEl);
      });

      const titleLine = document.createElement('div');
      titleLine.textContent = `🔑 ${acc.title}`;
      Object.assign(titleLine.style, { fontSize: '13px', fontWeight: '700' });

      const subLine = document.createElement('div');
      subLine.textContent =
        (acc.username || '(Không có username)') +
        (acc.totp?.code ? ` • 2FA: ${acc.totp.code}` : '');
      Object.assign(subLine.style, { fontSize: '11.5px', color: '#9ea8a4' });

      btn.appendChild(titleLine);
      btn.appendChild(subLine);
      list.appendChild(btn);
    }

    box.appendChild(list);
    document.body.appendChild(box);
    activePickerEl = box;
  }

  async function queryMatchesForCurrentPage(force = false) {
    const now = Date.now();
    if (!force && now - lastFetchTs < 2500 && cachedMatches.length > 0) {
      return cachedMatches;
    }
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'FETCH_MATCHES',
        url: window.location.href,
      });
      if (res && res.ok && res.unlocked && Array.isArray(res.matches)) {
        cachedMatches = res.matches;
        lastFetchTs = now;
        return cachedMatches;
      }
      cachedMatches = [];
      return [];
    } catch {
      return [];
    }
  }

  document.addEventListener(
    'focusin',
    async (e) => {
      const target = e.target;
      if (!isPasswordInput(target) && !isUsernameCandidate(target)) return;
      lastFocusedInput = target;
      const matches = await queryMatchesForCurrentPage(false);
      if (matches.length > 0 && document.activeElement === target) {
        renderInlinePicker(target, matches);
      }
    },
    true
  );

  document.addEventListener('mousedown', (e) => {
    if (activePickerEl && !activePickerEl.contains(e.target) && e.target !== lastFocusedInput) {
      closePicker();
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'FILL_ACCOUNT' && msg.account) {
      const ok = fillCredential(msg.account, lastFocusedInput);
      sendResponse({ ok });
      return true;
    }
    if (msg.type === 'OPEN_INLINE_PICKER') {
      (async () => {
        const matches = await queryMatchesForCurrentPage(true);
        if (matches.length === 0) {
          showToast('🔒 Két đang khóa hoặc không có tài khoản khớp trang này.');
          return;
        }
        const { userInput, pwInput } = findLoginInputs(lastFocusedInput);
        const anchor = lastFocusedInput || pwInput || userInput;
        if (matches.length === 1) {
          fillCredential(matches[0], anchor);
        } else if (anchor) {
          renderInlinePicker(anchor, matches);
        }
      })();
      sendResponse({ ok: true });
      return true;
    }
    return false;
  });
})();
