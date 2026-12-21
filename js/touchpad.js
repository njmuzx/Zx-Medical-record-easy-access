let mouseBleBusy = false, mouseFlushTimer = null;
let mouseAccX = 0, mouseAccY = 0, mouseAccWheel = 0;
const mouseCmdQueue = [];
let dragLocked = false;

function clampDpi(v) { return Math.max(400, Math.min(4000, Math.round((parseInt(v, 10) || 1200) / 100) * 100)); }
function setMouseDpi(dpi) { prefs.mouseDpi = clampDpi(dpi); savePrefs(); }
function stepMouseDpi(delta) { setMouseDpi((prefs.mouseDpi || 1200) + delta); }
function onDpiSlider(val) { prefs.mouseDpi = clampDpi(val); localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs)); renderMouseSettingsUI(); }
function toggleMouseAccel() { prefs.mouseAccel = !prefs.mouseAccel; savePrefs(); showToast(prefs.mouseAccel ? '指针加速已开启' : '指针加速已关闭'); }
function toggleScrollDir() { prefs.mouseNaturalScroll = !prefs.mouseNaturalScroll; savePrefs(); showToast(prefs.mouseNaturalScroll ? '滚轮方向：自然滚动' : '滚轮方向：传统方向'); }

function renderMouseSettingsUI() {
  const dpi = clampDpi(prefs.mouseDpi);
  const badge = document.getElementById('dpiValBadge'), slider = document.getElementById('dpiSlider');
  if (badge) badge.textContent = `${dpi} DPI`;
  if (slider) slider.value = dpi;
  document.querySelectorAll('#dpiPresetGrid .dpi-preset-btn').forEach(b => b.classList.toggle('active', parseInt(b.dataset.dpi, 10) === dpi));
  const accBtn = document.getElementById('btnAccelToggle');
  if (accBtn) { accBtn.classList.toggle('on', !!prefs.mouseAccel); accBtn.textContent = prefs.mouseAccel ? '指针加速：开' : '指针加速：关'; }
  const scrBtn = document.getElementById('btnScrollDirToggle');
  if (scrBtn) { scrBtn.classList.toggle('on', !!prefs.mouseNaturalScroll); scrBtn.textContent = prefs.mouseNaturalScroll ? '滚轮：自然' : '滚轮：传统'; }
}

function switchWorkspace(target) {
  if (activeWorkspace === target) return;
  triggerHaptic('tap'); activeWorkspace = target;
  const isMouse = target === 'mouse';
  document.getElementById('dockInputBtn').classList.toggle('active', !isMouse);
  document.getElementById('dockMouseBtn').classList.toggle('active', isMouse);
  const msEl = document.getElementById('mouseScreen');
  if (isMouse) {
    document.getElementById('txt').blur(); renderMouseSettingsUI(); msEl.classList.add('open');
    if (!bleChar) showToast('请点击右上角「连蓝牙」后使用触控板与数字键');
    else if (!mouseChar) showToast('数字小键盘已就绪（刷入新版固件可使用触控板）');
  } else {
    if (dragLocked) { dragLocked = false; updateDragUI(); queueMouseCmd(0x05, 0, 0, 0); }
    msEl.classList.remove('open');
  }
}

function resetMouseState() { dragLocked = false; mouseAccX = 0; mouseAccY = 0; mouseAccWheel = 0; mouseCmdQueue.length = 0; mouseBleBusy = false; updateDragUI(); }
function updateDragUI() {
  const btn = document.getElementById('mBtnDrag'), pad = document.getElementById('touchpadArea'), title = document.getElementById('padStatusTitle');
  if (btn) { btn.classList.toggle('locked', dragLocked); btn.textContent = dragLocked ? '松开拖拽' : '拖拽锁'; }
  if (pad) pad.classList.toggle('dragging', dragLocked);
  if (title) title.textContent = dragLocked ? '左键已锁定 — 滑动以框选/拖拽' : '单指滑动控制光标';
}
function toggleDragLock() {
  if (!mouseChar) return showToast(bleChar ? '请先升级新版 ESP32-S3 固件' : '请先连接蓝牙');
  triggerHaptic('tap'); dragLocked = !dragLocked; updateDragUI(); queueMouseCmd(dragLocked ? 0x03 : 0x04, 1, 0, 0);
}
function queueMouseCmd(type, a1, a2, a3) { if (!mouseChar) return; mouseCmdQueue.push(new Uint8Array([type, a1 & 0xFF, a2 & 0xFF, a3 & 0xFF])); pumpMouseBLE(); }
async function sendMousePacketRaw(pkt) {
  if (!mouseChar) return;
  if (mouseChar.writeValueWithoutResponse) await mouseChar.writeValueWithoutResponse(pkt);
  else if (mouseChar.writeValueWithResponse) await mouseChar.writeValueWithResponse(pkt);
  else await mouseChar.writeValue(pkt);
}
async function pumpMouseBLE() {
  if (mouseBleBusy || !mouseChar) return;
  let pkt = null;
  if (mouseCmdQueue.length > 0) pkt = mouseCmdQueue.shift();
  else {
    const dx = Math.max(-127, Math.min(127, Math.trunc(mouseAccX)));
    const dy = Math.max(-127, Math.min(127, Math.trunc(mouseAccY)));
    const wh = Math.max(-127, Math.min(127, Math.trunc(mouseAccWheel)));
    if (dx === 0 && dy === 0 && wh === 0) return;
    mouseAccX -= dx; mouseAccY -= dy; mouseAccWheel -= wh;
    pkt = new Uint8Array([0x01, dx & 0xFF, dy & 0xFF, wh & 0xFF]);
  }
  mouseBleBusy = true;
  try { await sendMousePacketRaw(pkt); } catch (e) {} finally {
    mouseBleBusy = false;
    const hasMore = mouseCmdQueue.length > 0 || Math.trunc(mouseAccX) !== 0 || Math.trunc(mouseAccY) !== 0 || Math.trunc(mouseAccWheel) !== 0;
    if (hasMore && !mouseFlushTimer) mouseFlushTimer = setTimeout(() => { mouseFlushTimer = null; pumpMouseBLE(); }, 12);
  }
}

function initTouchpadEvents() {
  const pad = document.getElementById('touchpadArea'), dot = document.getElementById('touchDot'), strip = document.getElementById('scrollStrip');
  const tp = { mode: 'none', maxFingers: 0, startX: 0, startY: 0, lastX: 0, lastY: 0, lastMidY: 0, startTime: 0, lastTime: 0, moved: false, twoMoved: false };
  function moveTouchDot(clientX, clientY) {
    const rect = pad.getBoundingClientRect();
    dot.style.left = (clientX - rect.left) + 'px'; dot.style.top = (clientY - rect.top) + 'px'; dot.classList.add('show');
  }
  pad.addEventListener('touchstart', e => {
    e.preventDefault(); if (!mouseChar) return;
    const n = e.touches.length;
    if (n === 1) {
      const t = e.touches[0]; tp.mode = 'single'; tp.maxFingers = Math.max(tp.maxFingers, 1);
      tp.startX = tp.lastX = t.clientX; tp.startY = tp.lastY = t.clientY;
      tp.startTime = Date.now(); tp.lastTime = performance.now(); tp.moved = false; moveTouchDot(t.clientX, t.clientY);
    } else if (n === 2) {
      tp.mode = 'two'; tp.maxFingers = 2; tp.lastMidY = (e.touches[0].clientY + e.touches[1].clientY) / 2; tp.twoMoved = false;
      if (!tp.startTime) tp.startTime = Date.now(); dot.classList.remove('show');
    }
  }, { passive: false });
  pad.addEventListener('touchmove', e => {
    e.preventDefault(); if (!mouseChar) return;
    const n = e.touches.length;
    if (n === 1 && tp.mode === 'single') {
      const t = e.touches[0], now = performance.now();
      const rawDx = t.clientX - tp.lastX, rawDy = t.clientY - tp.lastY, dt = Math.max(4, now - tp.lastTime);
      tp.lastX = t.clientX; tp.lastY = t.clientY; tp.lastTime = now;
      if (!tp.moved && Math.hypot(t.clientX - tp.startX, t.clientY - tp.startY) > 6) tp.moved = true;
      const baseMult = clampDpi(prefs.mouseDpi) / 800, vel = Math.hypot(rawDx, rawDy) / dt;
      const accel = prefs.mouseAccel ? (1 + Math.min(1.4, vel * 0.65)) : 1;
      mouseAccX += rawDx * baseMult * accel; mouseAccY += rawDy * baseMult * accel;
      moveTouchDot(t.clientX, t.clientY); pumpMouseBLE();
    } else if (n === 2) {
      const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2, dy = midY - tp.lastMidY; tp.lastMidY = midY;
      if (Math.abs(dy) > 1.5) tp.twoMoved = true;
      mouseAccWheel += (prefs.mouseNaturalScroll ? dy : -dy) * 0.085; pumpMouseBLE();
    }
  }, { passive: false });
  function onPadEnd(e) {
    e.preventDefault();
    if (e.touches.length === 0) {
      dot.classList.remove('show'); const dur = Date.now() - tp.startTime;
      if (mouseChar) {
        if (tp.maxFingers === 1 && !tp.moved && dur < 260) { if (dragLocked) { dragLocked = false; updateDragUI(); } queueMouseCmd(0x02, 1, 0, 0); }
        else if (tp.maxFingers === 2 && !tp.twoMoved && dur < 320) queueMouseCmd(0x02, 2, 0, 0);
      }
      tp.mode = 'none'; tp.maxFingers = 0; tp.startTime = 0;
    } else if (e.touches.length === 1 && tp.mode === 'two') tp.mode = 'wait_release';
  }
  pad.addEventListener('touchend', onPadEnd, { passive: false });
  pad.addEventListener('touchcancel', onPadEnd, { passive: false });

  let stripLastY = 0;
  strip.addEventListener('touchstart', e => { e.preventDefault(); if (e.touches.length > 0) stripLastY = e.touches[0].clientY; }, { passive: false });
  strip.addEventListener('touchmove', e => {
    e.preventDefault(); if (!mouseChar || e.touches.length === 0) return;
    const y = e.touches[0].clientY, dy = y - stripLastY; stripLastY = y;
    mouseAccWheel += (prefs.mouseNaturalScroll ? dy : -dy) * 0.11; pumpMouseBLE();
  }, { passive: false });

  function bindPhysicalBtn(elId, btnMask) {
    const el = document.getElementById(elId); let active = false;
    el.addEventListener('touchstart', e => {
      e.preventDefault(); if (!mouseChar) return showToast(bleChar ? '请先升级新版 ESP32-S3 固件' : '请先连接蓝牙');
      triggerHaptic('tap'); active = true; el.classList.add('pressed');
      if (btnMask === 1 && dragLocked) { dragLocked = false; updateDragUI(); }
      queueMouseCmd(0x03, btnMask, 0, 0);
    }, { passive: false });
    const release = e => { e.preventDefault(); if (!active) return; active = false; el.classList.remove('pressed'); queueMouseCmd(0x04, btnMask, 0, 0); };
    el.addEventListener('touchend', release, { passive: false });
    el.addEventListener('touchcancel', release, { passive: false });
    el.addEventListener('click', () => { if (!('ontouchstart' in window)) { if (!mouseChar) return showToast(bleChar ? '请先升级新版 ESP32-S3 固件' : '请先连接蓝牙'); queueMouseCmd(0x02, btnMask, 0, 0); } });
  }
  bindPhysicalBtn('mBtnLeft', 1); bindPhysicalBtn('mBtnRight', 2); bindPhysicalBtn('mBtnMid', 4);
}
