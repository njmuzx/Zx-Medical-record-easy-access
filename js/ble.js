let physSendBusy = false;
const physKeyQueue = [];

function updateSendingUI() {
  const sendBtn = document.getElementById('sendBtn'), stopBtn = document.getElementById('stopBtn'), vfSendBtn = document.getElementById('vfSendBtn');
  if (sendBtn) sendBtn.disabled = isSending;
  if (vfSendBtn) vfSendBtn.disabled = isSending;
  if (stopBtn) stopBtn.classList.toggle('active', isSending);
}

function updateBleConnUI(connected) {
  ['connBtn', 'mouseConnBtn'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle('ok', connected); });
  ['connText', 'mouseConnText'].forEach(id => { const el = document.getElementById(id); if (el) el.textContent = connected ? '已连接' : '连蓝牙'; });
}

async function connectBLE() {
  try {
    setStatus('正在搜索 EMR-Key...');
    const dev = await navigator.bluetooth.requestDevice({ filters: [{ name: 'EMR-Key' }], optionalServices: [SERVICE_UUID] });
    dev.addEventListener('gattserverdisconnected', () => {
      bleChar = null; mouseChar = null; isSending = false; abortSending = false;
      physKeyQueue.length = 0; physSendBusy = false;
      resetMouseState(); updateSendingUI(); updateBleConnUI(false);
      showToast('蓝牙已断开，点击右上角重连');
    });
    const server = await dev.gatt.connect();
    const service = await server.getPrimaryService(SERVICE_UUID);
    bleChar = await service.getCharacteristic(CHAR_UUID);
    try { mouseChar = await service.getCharacteristic(MOUSE_CHAR_UUID); } catch (e) { mouseChar = null; }
    updateBleConnUI(true); setStatus('');
    showToast(mouseChar ? 'EMR-Key 已连接（键鼠通道就绪）' : 'EMR-Key 已连接（键盘就绪，刷入新固件可用鼠标）');
  } catch (e) { setStatus('连接失败：' + (e.message || e)); }
}

async function sendChunkRaw(chunk) {
  if (bleChar.writeValueWithoutResponse) await bleChar.writeValueWithoutResponse(chunk);
  else if (bleChar.writeValueWithResponse) await bleChar.writeValueWithResponse(chunk);
  else await bleChar.writeValue(chunk);
}

async function writeBlePayload(payload, doneMsg) {
  const chunkSize = 20;
  abortSending = false; isSending = true; updateSendingUI();
  setStatus(`正在发送至电脑 (${payload.length} 字节)...`);
  try {
    for (let i = 0; i < payload.length; i += chunkSize) {
      if (abortSending) return;
      await sendChunkRaw(payload.slice(i, i + chunkSize));
      if (abortSending) return;
      await new Promise(r => setTimeout(r, 20));
    }
    if (!abortSending) { setStatus(doneMsg); showToast('发送完成'); }
  } catch (e) {
    if (!abortSending) setStatus('发送失败：' + (e.message || e));
  } finally { isSending = false; updateSendingUI(); }
}

async function stopTyping() {
  triggerHaptic('tap');
  abortSending = true; isSending = false; physKeyQueue.length = 0; updateSendingUI();
  if (!bleChar) { setStatus('已停止本地发送'); return showToast('已停止发送'); }
  try {
    await sendChunkRaw(new Uint8Array([0x07]));
    setStatus('已发送停止指令，硬件队列已中断'); showToast('已停止电脑输入');
  } catch (e) { setStatus('停止指令发送异常：' + (e.message || e)); }
}

async function dispatchTextToPC(text) {
  const mode = prefs.mode;
  let res;
  if (mode === 'sogou_code') res = encodeForSogouCode(text);
  else if (mode === 'ps_sendinput') res = encodeForPsSendInput(text);
  else if (mode === 'wubi') res = encodeForWubi(text);
  else if (mode === 'alt_x') res = encodeForAltX(text);
  else if (mode === 'base64') res = encodeForBase64(text);
  else res = encodeForAscii(text);

  const { payload, missing } = res;
  let doneMsg = '已全部发送至电脑端输出';
  if (missing.length > 0) doneMsg = `已发送！未收录极生僻字符：${missing.join('')}`;
  else if (mode === 'ps_sendinput') doneMsg = '已发送，电脑正在通过底层直灌输出（期间勿碰键鼠）';
  await writeBlePayload(payload, doneMsg);
}

async function sendText() {
  const text = document.getElementById('txt').value;
  if (!text.trim()) return showToast('输入框内容为空');
  if (!bleChar) return showToast('请先点击右上角连接蓝牙');
  if (isSending) return showToast('正在发送中，如需重发请先点停止输入');
  await dispatchTextToPC(text);
}

function getPhysKeyBytes(physCode) {
  if (physCode === 'BACKSPACE') return [0x08];
  if (physCode === 'TAB') return [0x09];
  if (physCode === 'ENTER') return [0x0A];
  if (physCode === 'SPACE') return [0x20];
  if (typeof physCode === 'string' && physCode.length === 1) {
    const c = physCode.charCodeAt(0);
    if (c >= 0x20 && c <= 0x7E) return [c];
  }
  return null;
}

function sendPhysicalKey(physCode) {
  if (!bleChar) { showToast('请先点击右上角连接蓝牙'); return; }
  const bytes = getPhysKeyBytes(physCode);
  if (!bytes) return;
  physKeyQueue.push(new Uint8Array(bytes));
  pumpPhysKeyQueue();
}

// 发送原始 HID 按键（Esc / F1-F12 / 方向键 / Del 等，配合新版 hid_keyboard.h）
function sendRawHidKey(hidUsage) {
  if (!bleChar) { showToast('请先点击右上角连接蓝牙'); return; }
  physKeyQueue.push(new Uint8Array([0x0E, hidUsage & 0xFF]));
  pumpPhysKeyQueue();
}

// 发送修饰键组合（Ctrl / Shift / Alt / Win + 原始 HID 按键）
function sendRawHidCombo(modMask, hidUsage) {
  if (!bleChar) { showToast('请先点击右上角连接蓝牙'); return; }
  physKeyQueue.push(new Uint8Array([0x0F, modMask & 0x0F, hidUsage & 0xFF]));
  pumpPhysKeyQueue();
}

async function pumpPhysKeyQueue() {
  if (physSendBusy || !bleChar || physKeyQueue.length === 0) return;
  physSendBusy = true;
  try {
    while (physKeyQueue.length > 0 && bleChar) {
      await sendChunkRaw(physKeyQueue.shift());
    }
  } catch (e) {} finally { physSendBusy = false; }
}

function bindHardwareKeyButton(el, physCode, allowRepeat) {
  let holdTimer = null, repeatTimer = null, active = false;
  const startPress = e => {
    e.preventDefault();
    if (active) return;
    active = true; el.classList.add('pressed'); triggerHaptic('tap');
    sendPhysicalKey(physCode);
    if (allowRepeat) {
      holdTimer = setTimeout(() => {
        repeatTimer = setInterval(() => { if (active && bleChar) sendPhysicalKey(physCode); }, 85);
      }, 380);
    }
  };
  const endPress = e => {
    if (e) e.preventDefault();
    if (!active) return;
    active = false; el.classList.remove('pressed');
    clearTimeout(holdTimer); clearInterval(repeatTimer); holdTimer = null; repeatTimer = null;
  };
  el.addEventListener('touchstart', startPress, { passive: false });
  el.addEventListener('touchend', endPress, { passive: false });
  el.addEventListener('touchcancel', endPress, { passive: false });
  el.addEventListener('mousedown', e => { if (!('ontouchstart' in window)) startPress(e); });
  window.addEventListener('mouseup', () => { if (!('ontouchstart' in window) && active) endPress(); });
}

function initPhysicalKeypads() {
  const mainDelBtn = document.getElementById('mainHwDelBtn');
  if (mainDelBtn) bindHardwareKeyButton(mainDelBtn, 'BACKSPACE', true);
  document.querySelectorAll('#mouseScreen .np-key[data-phys]').forEach(btn => {
    const code = btn.dataset.phys;
    bindHardwareKeyButton(btn, code, code === 'BACKSPACE');
  });
}