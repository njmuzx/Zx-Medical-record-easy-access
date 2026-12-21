// ================= 触控鼠标内置虚拟物理键盘（常规键盘 / 全键盘 / 数字键 / 纯触控） =================
const HID_SPECIAL = {
  ESC: 0x29, BACKSPACE: 0x2A, TAB: 0x2B, ENTER: 0x28, SPACE: 0x2C,
  CAPS: 0x39, PRTSC: 0x46, INS: 0x49, HOME: 0x4A, PGUP: 0x4B,
  DEL: 0x4C, END: 0x4D, PGDN: 0x4E,
  RIGHT: 0x4F, LEFT: 0x50, DOWN: 0x51, UP: 0x52,
  F1: 0x3A, F2: 0x3B, F3: 0x3C, F4: 0x3D, F5: 0x3E, F6: 0x3F,
  F7: 0x40, F8: 0x41, F9: 0x42, F10: 0x43, F11: 0x44, F12: 0x45
};

const SHIFT_MAP = {
  '`':'~','1':'!','2':'@','3':'#','4':'$','5':'%','6':'^','7':'&','8':'*','9':'(','0':')',
  '-':'_','=':'+','[':'{',']':'}','\\':'|',';':':',"'":'"',',':'<','.':'>','/':'?'
};

let kbdState = {
  mode: 'std',      // 'std' 常规键盘 | 'full' 全键盘 | 'numpad' 数字键 | 'pad' 纯触控
  size: 'md',       // 'md' 标准 | 'lg' 加大 | 'xl' 超大
  hidePad: false,   // 是否关闭/隐藏触控板
  shift: false,
  ctrl: false,
  alt: false,
  win: false,
  dpiExpanded: false
};

function charToHidCode(ch) {
  const c = ch.toLowerCase();
  if (c >= 'a' && c <= 'z') return 0x04 + (c.charCodeAt(0) - 97);
  if (c >= '1' && c <= '9') return 0x1E + (c.charCodeAt(0) - 49);
  if (c === '0') return 0x27;
  const map = {
    '-':0x2D,'=':0x2E,'[':0x2F,']':0x30,'\\':0x31,';':0x33,"'":0x34,'`':0x35,',':0x36,'.':0x37,'/':0x38,' ':0x2C
  };
  return map[c] || 0;
}

function setKbdMode(mode) {
  triggerHaptic('tap');
  kbdState.mode = mode;
  prefs.kbdMode = mode;
  localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
  clearKbdModifiers();
  renderKbdWorkspace();
}

function setKbdSize(size) {
  if (!['md', 'lg', 'xl'].includes(size)) return;
  triggerHaptic('tap');
  kbdState.size = size;
  prefs.kbdSize = size;
  localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
  syncKbdControlsUI();
}

function toggleTouchpadVisible() {
  triggerHaptic('tap');
  if (kbdState.mode === 'pad') {
    showToast('纯触控模式下需保持触控板开启');
    return;
  }
  kbdState.hidePad = !kbdState.hidePad;
  prefs.hideTouchpad = kbdState.hidePad;
  localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
  if (kbdState.hidePad && typeof dragLocked !== 'undefined' && dragLocked) {
    dragLocked = false;
    updateDragUI();
    queueMouseCmd(0x05, 0, 0, 0);
  }
  syncKbdControlsUI();
  showToast(kbdState.hidePad ? '已关闭触控板，键盘区已释放' : '已重新显示触控板');
}

function toggleDpiExpand() {
  triggerHaptic('tap');
  kbdState.dpiExpanded = !kbdState.dpiExpanded;
  updateDpiCardCollapse();
}

function updateDpiCardCollapse() {
  const card = document.getElementById('dpiCardBox');
  const btn  = document.getElementById('btnDpiExpand');
  if (!card || !btn) return;
  card.style.display = kbdState.dpiExpanded ? 'block' : 'none';
  btn.classList.toggle('open', !!kbdState.dpiExpanded);
}

function syncKbdControlsUI() {
  const wrap    = document.getElementById('mouseWrap');
  const padBtn  = document.getElementById('btnPadToggle');
  const sizeSeg = document.getElementById('kbdSizeSeg');
  const isPadOnly = kbdState.mode === 'pad';
  const padHidden = !isPadOnly && !!kbdState.hidePad;

  if (wrap) {
    wrap.classList.toggle('pad-hidden', padHidden);
    wrap.setAttribute('data-kbd-size', kbdState.size || 'md');
  }

  if (padBtn) {
    padBtn.style.display = isPadOnly ? 'none' : 'inline-flex';
    padBtn.classList.toggle('off', padHidden);
    padBtn.textContent = padHidden ? '触控板：关' : '触控板：开';
  }

  if (sizeSeg) {
    sizeSeg.style.display = isPadOnly ? 'none' : 'inline-flex';
    sizeSeg.querySelectorAll('button[data-size]').forEach(b => {
      b.classList.toggle('active', b.dataset.size === (kbdState.size || 'md'));
    });
  }
}

function clearKbdModifiers() {
  kbdState.shift = false;
  kbdState.ctrl = false;
  kbdState.alt = false;
  kbdState.win = false;
  syncModifierUI();
}

function syncModifierUI() {
  document.querySelectorAll('#kbdPanel .kb-key[data-mod]').forEach(el => {
    const m = el.dataset.mod;
    el.classList.toggle('mod-active', !!kbdState[m]);
  });
  document.querySelectorAll('#kbdPanel .kb-key[data-ch]').forEach(el => {
    const ch = el.dataset.ch;
    if (/^[a-z]$/.test(ch)) {
      el.textContent = kbdState.shift ? ch.toUpperCase() : ch;
    } else if (SHIFT_MAP[ch]) {
      el.textContent = kbdState.shift ? SHIFT_MAP[ch] : ch;
    }
  });
}

function getActiveModMask() {
  let mask = 0;
  if (kbdState.ctrl)  mask |= 0x01;
  if (kbdState.shift) mask |= 0x02;
  if (kbdState.alt)   mask |= 0x04;
  if (kbdState.win)   mask |= 0x08;
  return mask;
}

function handleVirtualKeyPress(btn) {
  if (!bleChar) {
    showToast('请先点击右上角连接蓝牙');
    return;
  }
  const mod = btn.dataset.mod;
  if (mod) {
    kbdState[mod] = !kbdState[mod];
    syncModifierUI();
    return;
  }

  const sp = btn.dataset.sp;
  const ch = btn.dataset.ch;
  const modMask = getActiveModMask();

  if (sp) {
    const hid = HID_SPECIAL[sp];
    if (modMask > 0 && hid) {
      sendRawHidCombo(modMask, hid);
      clearKbdModifiers();
    } else if (sp === 'BACKSPACE' || sp === 'ENTER' || sp === 'TAB' || sp === 'SPACE') {
      sendPhysicalKey(sp);
    } else if (hid) {
      sendRawHidKey(hid);
    }
    return;
  }

  if (ch) {
    if (modMask === 0) {
      sendPhysicalKey(ch);
    } else if (modMask === 0x02) {
      const out = /^[a-z]$/.test(ch) ? ch.toUpperCase() : (SHIFT_MAP[ch] || ch);
      sendPhysicalKey(out);
      clearKbdModifiers();
    } else {
      const hid = charToHidCode(ch);
      if (hid) sendRawHidCombo(modMask, hid);
      clearKbdModifiers();
    }
  }
}

function makeKeyBtn(label, attrs = '', cls = '') {
  return `<button class="kb-key ${cls}" ${attrs}>${label}</button>`;
}

function buildStdKeyboardHTML() {
  const r1 = ['1','2','3','4','5','6','7','8','9','0'].map(c => makeKeyBtn(c, `data-ch="${c}"`)).join('');
  const r2 = ['q','w','e','r','t','y','u','i','o','p'].map(c => makeKeyBtn(c, `data-ch="${c}"`)).join('');
  const r3 = ['a','s','d','f','g','h','j','k','l'].map(c => makeKeyBtn(c, `data-ch="${c}"`)).join('');
  const r4 =
    makeKeyBtn('⇧', 'data-mod="shift"', 'fn w-15') +
    ['z','x','c','v','b','n','m'].map(c => makeKeyBtn(c, `data-ch="${c}"`)).join('') +
    makeKeyBtn('⌫', 'data-sp="BACKSPACE" data-repeat="1"', 'del w-15');
  const r5 =
    makeKeyBtn('/', 'data-ch="/"', 'sym') +
    makeKeyBtn('-', 'data-ch="-"', 'sym') +
    makeKeyBtn('.', 'data-ch="."', 'sym') +
    makeKeyBtn('空格', 'data-sp="SPACE"', 'space') +
    makeKeyBtn(',', 'data-ch=","', 'sym') +
    makeKeyBtn('↵ 回车', 'data-sp="ENTER"', 'ent w-18');

  return `
    <div class="kbd-row">${r1}</div>
    <div class="kbd-row">${r2}</div>
    <div class="kbd-row kbd-row-pad">${r3}</div>
    <div class="kbd-row">${r4}</div>
    <div class="kbd-row">${r5}</div>
  `;
}

function buildFullKeyboardHTML() {
  const fnKeys = ['ESC','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','HOME','END','PGUP','PGDN','PRTSC'];
  const r0 = fnKeys.map(k => makeKeyBtn(k === 'ESC' ? 'Esc' : (k === 'PRTSC' ? 'Prt' : k), `data-sp="${k}"`, 'fn-mini')).join('');
  const r1 = ['`','1','2','3','4','5','6','7','8','9','0','-','='].map(c => makeKeyBtn(c, `data-ch="${c}"`, 'compact')).join('') +
    makeKeyBtn('⌫', 'data-sp="BACKSPACE" data-repeat="1"', 'del compact w-14');
  const r2 = makeKeyBtn('Tab', 'data-sp="TAB"', 'fn compact w-13') +
    ['q','w','e','r','t','y','u','i','o','p','[',']','\\'].map(c => makeKeyBtn(c, `data-ch="${c}"`, 'compact')).join('');
  const r3 = makeKeyBtn('Cap', 'data-sp="CAPS"', 'fn compact w-14') +
    ['a','s','d','f','g','h','j','k','l',';',"'"].map(c => makeKeyBtn(c, `data-ch="${c}"`, 'compact')).join('') +
    makeKeyBtn('↵', 'data-sp="ENTER"', 'ent compact w-16');
  const r4 = makeKeyBtn('⇧', 'data-mod="shift"', 'fn compact w-15') +
    ['z','x','c','v','b','n','m',',','.','/'].map(c => makeKeyBtn(c, `data-ch="${c}"`, 'compact')).join('') +
    makeKeyBtn('↑', 'data-sp="UP" data-repeat="1"', 'fn compact') +
    makeKeyBtn('Del', 'data-sp="DEL" data-repeat="1"', 'del compact w-13');
  const r5 =
    makeKeyBtn('Ctrl', 'data-mod="ctrl"', 'fn compact w-14') +
    makeKeyBtn('Win', 'data-mod="win"', 'fn compact w-13') +
    makeKeyBtn('Alt', 'data-mod="alt"', 'fn compact w-13') +
    makeKeyBtn('Space', 'data-sp="SPACE"', 'space compact') +
    makeKeyBtn('←', 'data-sp="LEFT" data-repeat="1"', 'fn compact') +
    makeKeyBtn('↓', 'data-sp="DOWN" data-repeat="1"', 'fn compact') +
    makeKeyBtn('→', 'data-sp="RIGHT" data-repeat="1"', 'fn compact');

  return `
    <div class="kbd-fn-scroll">${r0}</div>
    <div class="kbd-row kbd-tight">${r1}</div>
    <div class="kbd-row kbd-tight">${r2}</div>
    <div class="kbd-row kbd-tight">${r3}</div>
    <div class="kbd-row kbd-tight">${r4}</div>
    <div class="kbd-row kbd-tight">${r5}</div>
  `;
}

function bindKbdPanelEvents() {
  document.querySelectorAll('#kbdPanel .kb-key').forEach(btn => {
    const allowRepeat = btn.dataset.repeat === '1';
    let holdTimer = null, repeatTimer = null, active = false;

    const startPress = e => {
      e.preventDefault();
      if (active) return;
      active = true;
      btn.classList.add('pressed');
      triggerHaptic('tap');
      handleVirtualKeyPress(btn);
      if (allowRepeat) {
        holdTimer = setTimeout(() => {
          repeatTimer = setInterval(() => { if (active && bleChar) handleVirtualKeyPress(btn); }, 85);
        }, 380);
      }
    };
    const endPress = e => {
      if (e) e.preventDefault();
      if (!active) return;
      active = false;
      btn.classList.remove('pressed');
      clearTimeout(holdTimer); clearInterval(repeatTimer);
      holdTimer = null; repeatTimer = null;
    };

    btn.addEventListener('touchstart', startPress, { passive: false });
    btn.addEventListener('touchend', endPress, { passive: false });
    btn.addEventListener('touchcancel', endPress, { passive: false });
    btn.addEventListener('mousedown', e => { if (!('ontouchstart' in window)) startPress(e); });
    window.addEventListener('mouseup', () => { if (!('ontouchstart' in window) && active) endPress(); });
  });
}

function renderKbdWorkspace() {
  const wrap       = document.getElementById('mouseWrap');
  const numpadCard = document.getElementById('numpadCardBox');
  const kbdPanel   = document.getElementById('kbdPanel');
  if (!numpadCard || !kbdPanel) return;

  document.querySelectorAll('#kbdModeBar .kbd-mode-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === kbdState.mode);
  });

  const hasKbd = kbdState.mode !== 'pad';
  if (wrap) wrap.classList.toggle('has-kbd', hasKbd);

  if (kbdState.mode === 'numpad') {
    numpadCard.style.display = 'block';
    kbdPanel.style.display = 'none';
  } else if (kbdState.mode === 'pad') {
    numpadCard.style.display = 'none';
    kbdPanel.style.display = 'none';
  } else {
    numpadCard.style.display = 'none';
    kbdPanel.style.display = 'block';
    kbdPanel.innerHTML = kbdState.mode === 'full' ? buildFullKeyboardHTML() : buildStdKeyboardHTML();
    bindKbdPanelEvents();
    syncModifierUI();
  }
  syncKbdControlsUI();
  updateDpiCardCollapse();
}

function initVirtualKeyboard() {
  kbdState.mode = prefs.kbdMode || 'std';
  kbdState.size = prefs.kbdSize || 'md';
  kbdState.hidePad = !!prefs.hideTouchpad;
  renderKbdWorkspace();
}
