const DEFAULT_SYS_PROMPT = '你是一名严谨的临床住院医师。请将以下医患对话、口述要点或图片信息整理为规范、精炼的中文电子病历文本。仅输出纯文本病历，不要使用Markdown星号或井号，严禁编造检查数值。';
const TEMPLATE_SYS_PROMPT = '你是一名严谨的临床住院医师。请根据给定的模板名称、要求或参考图片，编写一份结构清晰、用词专业、可直接复用的中文电子病历标准模板。仅输出纯文本模板内容，不要使用Markdown星号、井号或前后解释说明；需要填写患者个体数据之处用【】占位。';
const RAW_OCR_SYS_PROMPT = '你是一名精准的医学 OCR 文字录入助手。请忠实、完整地识别并提取图片中的全部中文、英文、医学符号和检查数值，保持清晰的行文顺序，仅输出纯文本，不要添加多余解释或 Markdown 格式。';

let tempApiSel = { visionProvider: 'gemini', textProvider: 'deepseek', ocrMode: 'emr' };
let imgCaptureTarget = 'main';

function getApiCfg() {
  const defaults = { key: '', prompt: DEFAULT_SYS_PROMPT, textProvider: 'deepseek', visionProvider: 'gemini', ocrMode: 'emr', geminiKey: '', geminiModel: 'gemini-3.5-flash-lite', geminiBase: 'https://generativelanguage.googleapis.com/v1beta', qwenKey: '', qwenModel: 'qwen3.8-max', qwenBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1' };
  try { return Object.assign(defaults, JSON.parse(localStorage.getItem(STORAGE_API) || '{}')); } catch (e) { return defaults; }
}
function renderApiModalSelections() {
  document.querySelectorAll('#visionProviderGrid .speed-btn').forEach(b => b.classList.toggle('active', b.dataset.vp === tempApiSel.visionProvider));
  document.querySelectorAll('#textProviderGrid .speed-btn').forEach(b => b.classList.toggle('active', b.dataset.tp === tempApiSel.textProvider));
  document.querySelectorAll('#ocrModeGrid .speed-btn').forEach(b => b.classList.toggle('active', b.dataset.om === tempApiSel.ocrMode));
}
function selectVisionProvider(vp) { tempApiSel.visionProvider = vp; renderApiModalSelections(); }
function selectTextProvider(tp) { tempApiSel.textProvider = tp; renderApiModalSelections(); }
function selectOcrMode(om) { tempApiSel.ocrMode = om; renderApiModalSelections(); }

function openApiModal() {
  const cfg = getApiCfg();
  tempApiSel = { visionProvider: cfg.visionProvider || 'gemini', textProvider: cfg.textProvider || 'deepseek', ocrMode: cfg.ocrMode || 'emr' };
  document.getElementById('apiKeyInput').value = cfg.key || '';
  document.getElementById('geminiKeyInput').value = cfg.geminiKey || '';
  document.getElementById('geminiModelInput').value = cfg.geminiModel || 'gemini-3.5-flash-lite';
  document.getElementById('geminiBaseInput').value = cfg.geminiBase || 'https://generativelanguage.googleapis.com/v1beta';
  document.getElementById('qwenKeyInput').value = cfg.qwenKey || '';
  document.getElementById('qwenModelInput').value = cfg.qwenModel || 'qwen3.8-max';
  document.getElementById('qwenBaseInput').value = cfg.qwenBase || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
  document.getElementById('sysPromptInput').value = cfg.prompt || DEFAULT_SYS_PROMPT;
  renderApiModalSelections(); openModal('apiModal');
}

function saveApiCfg() {
  const next = {
    key: document.getElementById('apiKeyInput').value.trim(),
    prompt: document.getElementById('sysPromptInput').value.trim() || DEFAULT_SYS_PROMPT,
    textProvider: tempApiSel.textProvider, visionProvider: tempApiSel.visionProvider, ocrMode: tempApiSel.ocrMode,
    geminiKey: document.getElementById('geminiKeyInput').value.trim(),
    geminiModel: document.getElementById('geminiModelInput').value.trim() || 'gemini-3.5-flash-lite',
    geminiBase: (document.getElementById('geminiBaseInput').value.trim() || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, ''),
    qwenKey: document.getElementById('qwenKeyInput').value.trim(),
    qwenModel: document.getElementById('qwenModelInput').value.trim() || 'qwen3.8-max',
    qwenBase: (document.getElementById('qwenBaseInput').value.trim() || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '')
  };
  localStorage.setItem(STORAGE_API, JSON.stringify(next)); renderSchemeUI(); closeModal('apiModal'); showToast('AI 模型与接口配置已保存');
}

async function callAI({ systemPrompt, userText, imageBase64 = null }) {
  const cfg = getApiCfg();
  const provider = imageBase64 ? (cfg.visionProvider || 'gemini') : (cfg.textProvider || 'deepseek');

  if (provider === 'gemini') {
    if (!cfg.geminiKey) { showToast('请先填入 Gemini 3.5 Flash Lite API Key'); openApiModal(); return null; }
    const base = (cfg.geminiBase || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
    const model = cfg.geminiModel || 'gemini-3.5-flash-lite';
    const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.geminiKey)}`;
    const parts = [];
    if (userText) parts.push({ text: userText });
    if (imageBase64) parts.push({ inlineData: { mimeType: 'image/jpeg', data: imageBase64 } });
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ systemInstruction: { parts: [{ text: systemPrompt }] }, contents: [{ role: 'user', parts }] }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Gemini 接口调用失败');
    const out = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!out) throw new Error('Gemini 未返回有效文本');
    return out;
  }

  if (provider === 'qwen') {
    if (!cfg.qwenKey) { showToast('请先填入 Qwen 3.8 Max API Key'); openApiModal(); return null; }
    const base = (cfg.qwenBase || 'https://dashscope.aliyuncs.com/compatible-mode/v1').replace(/\/+$/, '');
    const model = cfg.qwenModel || 'qwen3.8-max';
    const userContent = imageBase64 ? [{ type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + imageBase64 } }, { type: 'text', text: userText || '请识别并整理图片中的医疗文字信息。' }] : userText;
    const res = await fetch(`${base}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.qwenKey }, body: JSON.stringify({ model, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userContent }] }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || data.message || 'Qwen 接口调用失败');
    const content = data.choices?.[0]?.message?.content;
    return (Array.isArray(content) ? content.map(c => c.text || '').join('') : String(content || '')).trim();
  }

  if (!cfg.key) { showToast('请先填入 DeepSeek API Key'); openApiModal(); return null; }
  const res = await fetch('https://api.deepseek.com/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key }, body: JSON.stringify({ model: 'deepseek-chat', messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userText }] }) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'DeepSeek 接口调用失败');
  return data.choices[0].message.content.trim();
}

function compressImageToBase64(file, maxSide = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try {
        let w = img.width, h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
          else { w = Math.round(w * maxSide / h); h = maxSide; }
        }
        const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality).split(',')[1]);
      } catch (e) { reject(e); } finally { URL.revokeObjectURL(url); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
    img.src = url;
  });
}

function triggerImageCapture(target) { imgCaptureTarget = target; const input = document.getElementById('globalImgInput'); input.value = ''; input.click(); }

async function onImageSelected(inputEl) {
  const file = inputEl.files && inputEl.files[0];
  if (!file) return;
  const cfg = getApiCfg(), vpLabel = cfg.visionProvider === 'qwen' ? 'Qwen 3.8 Max' : 'Gemini 3.5 Flash Lite';

  if (imgCaptureTarget === 'main') {
    const req = document.getElementById('aiQuickInput').value.trim(), camBtn = document.getElementById('aiQuickCamBtn'), genBtn = document.getElementById('aiQuickBtn');
    camBtn.disabled = true; genBtn.disabled = true; setStatus(`正在通过 ${vpLabel} 识别图片文字...`);
    try {
      const b64 = await compressImageToBase64(file);
      const sysPrompt = (cfg.ocrMode === 'raw' && !req) ? RAW_OCR_SYS_PROMPT : (cfg.prompt || DEFAULT_SYS_PROMPT);
      const userPrompt = req ? `请识别图片内容并严格按以下要求生成病历：${req}` : (cfg.ocrMode === 'raw' ? '请逐字提取图片中的全部文字与数值。' : '请准确识别图片中的医疗信息、检验/检查报告数值，直接整理为规范病历文本。');
      const result = await callAI({ systemPrompt: sysPrompt, userText: userPrompt, imageBase64: b64 });
      if (result != null) { fillTextToMainEditor(result, '拍照识别结果'); document.getElementById('aiQuickInput').value = ''; }
      setStatus('');
    } catch (e) { setStatus('识图失败：' + e.message); } finally { camBtn.disabled = false; genBtn.disabled = false; }
  } else if (imgCaptureTarget === 'voice') {
    const camBtn = document.getElementById('voiceCamBtn'); camBtn.disabled = true; setVoiceStatus(`正在通过 ${vpLabel} 识别图片文字...`);
    try {
      const b64 = await compressImageToBase64(file);
      const result = await callAI({ systemPrompt: RAW_OCR_SYS_PROMPT, userText: '请准确提取图片中的所有医疗文字、诊断和检验数值。', imageBase64: b64 });
      if (result != null) { const box = document.getElementById('rawNote'); box.value = box.value.trim() ? (box.value.trim() + '\n' + result) : result; setVoiceStatus('图片文字已提取，可点击下方按钮整理成规范病历'); }
      else setVoiceStatus('');
    } catch (e) { setVoiceStatus('识图失败：' + e.message); } finally { camBtn.disabled = false; }
  } else if (imgCaptureTarget === 'tpl') {
    const name = document.getElementById('mTplName').value.trim(), extra = document.getElementById('mTplAiPrompt').value.trim();
    const camBtn = document.getElementById('mTplCamBtn'), aiBtn = document.getElementById('mTplAiBtn');
    camBtn.disabled = true; aiBtn.disabled = true; showToast(`正在通过 ${vpLabel} 识别并生成模板...`);
    try {
      const b64 = await compressImageToBase64(file);
      const userMsg = ['请识别图片中的病历内容，将其转化为可直接复用的规范电子病历模板。', name ? `模板名称：${name}` : '', extra ? `补充要求：${extra}` : ''].filter(Boolean).join('\n');
      const result = await callAI({ systemPrompt: TEMPLATE_SYS_PROMPT, userText: userMsg, imageBase64: b64 });
      if (result != null) { document.getElementById('mTplText').value = result; showToast('已从图片生成模板，请核对后保存'); }
    } catch (e) { alert('识图生成失败：' + e.message); } finally { camBtn.disabled = false; aiBtn.disabled = false; }
  }
}

async function aiQuickGenerate() {
  const inputEl = document.getElementById('aiQuickInput'), btn = document.getElementById('aiQuickBtn'), req = inputEl.value.trim();
  if (!req) return showToast('请先输入简短要求，或点左侧相机拍照录入');
  const cfg = getApiCfg(); btn.disabled = true; btn.textContent = '生成中...'; setStatus('AI 正在根据要求生成病历...');
  try {
    const result = await callAI({ systemPrompt: cfg.prompt || DEFAULT_SYS_PROMPT, userText: req });
    if (result != null) { fillTextToMainEditor(result, 'AI 生成病历'); inputEl.value = ''; }
    setStatus('');
  } catch (e) { setStatus('生成失败：' + e.message); } finally { btn.disabled = false; btn.textContent = 'AI 生成'; }
}

async function generateTemplateWithAI() {
  const name = document.getElementById('mTplName').value.trim(), promptTxt = document.getElementById('mTplAiPrompt').value.trim();
  if (!name && !promptTxt) return showToast('请先填写模板名称、输入要求或拍照');
  const userMsg = name && promptTxt ? `模板名称：${name}\n补充要求：${promptTxt}` : (promptTxt || `请为「${name}」编写一份临床规范病历模板`);
  const btn = document.getElementById('mTplAiBtn'); btn.disabled = true; btn.textContent = '生成中...';
  try {
    const result = await callAI({ systemPrompt: TEMPLATE_SYS_PROMPT, userText: userMsg });
    if (result != null) { document.getElementById('mTplText').value = result; showToast('模板内容已生成，核对后点击保存'); }
  } catch (e) { alert('生成失败：' + e.message); } finally { btn.disabled = false; btn.textContent = 'AI 生成'; }
}

let dockMicActive = false, dockMicStartAt = 0, dockSpeechRec = null, dockSpeechFinal = '', dockMediaRec = null, dockAudioChunks = [], dockAudioStream = null;

function refreshVoiceMainPreview() {
  const prevEl = document.getElementById('vfMainPreview');
  if (!prevEl) return;
  const curVal = document.getElementById('txt').value.trim();
  if (!curVal) prevEl.textContent = '主框当前为空（填入将直接写入）';
  else {
    const snippet = curVal.replace(/\s+/g, ' ').slice(0, 26);
    prevEl.textContent = `主框原有 ${curVal.length} 字（点击填入将续写）：${snippet}${curVal.length > 26 ? '…' : ''}`;
  }
}

function openVoiceFloat(listening, statusMsg) {
  refreshVoiceMainPreview();
  const card = document.getElementById('voiceFloatCard');
  card.classList.add('show'); card.classList.toggle('listening', !!listening);
  if (statusMsg) document.getElementById('vfStatusText').textContent = statusMsg;
}
function closeVoiceFloat() { document.getElementById('voiceFloatCard').classList.remove('show', 'listening'); }

function appendVoiceToMainBox() {
  const val = document.getElementById('vfText').value.trim();
  if (!val) return showToast('悬浮框暂无文字');
  const box = document.getElementById('txt'), hadExisting = box.value.trim().length > 0;
  box.value = hadExisting ? (box.value.replace(/\s+$/, '') + '\n' + val) : val;
  updateCharCount(); refreshVoiceMainPreview(); box.scrollTop = box.scrollHeight; closeVoiceFloat();
  showToast(hadExisting ? '已续写到下方主框末尾' : '已填入下方主框');
}

async function sendVoiceFloatText() {
  const text = document.getElementById('vfText').value.trim();
  if (!text) return showToast('语音内容为空');
  if (!bleChar) return showToast('请先点击右上角连接蓝牙');
  if (isSending) return showToast('正在发送中，请稍候');
  closeVoiceFloat(); await dispatchTextToPC(text);
}

async function polishVoiceFloatText() {
  const raw = document.getElementById('vfText').value.trim();
  if (!raw) return showToast('请先录入语音文字');
  const cfg = getApiCfg(), btn = document.getElementById('vfPolishBtn');
  btn.disabled = true; btn.textContent = '润色中...'; document.getElementById('vfStatusText').textContent = 'AI 正在整理为规范病历...';
  try {
    const result = await callAI({ systemPrompt: cfg.prompt || DEFAULT_SYS_PROMPT, userText: raw });
    if (result != null) { document.getElementById('vfText').value = result; document.getElementById('vfStatusText').textContent = '已整理为规范病历，点右下角发送'; }
    else document.getElementById('vfStatusText').textContent = '识别完成，核对后点右下角发送';
  } catch (e) { document.getElementById('vfStatusText').textContent = '润色失败：' + e.message; } finally { btn.disabled = false; btn.textContent = 'AI 润色'; }
}

async function startDockVoiceCapture() {
  if (dockMicActive) return;
  dockMicActive = true; dockMicStartAt = Date.now(); triggerHaptic('start');
  document.getElementById('dockMicBtn').classList.add('recording');
  document.getElementById('vfText').value = '';
  openVoiceFloat(true, '正在聆听，请说话（松开结束）...');
  dockSpeechFinal = ''; dockSpeechRec = null; dockMediaRec = null; dockAudioChunks = [];

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SpeechRec) {
    try {
      const sr = new SpeechRec(); sr.lang = 'zh-CN'; sr.continuous = true; sr.interimResults = true;
      sr.onresult = e => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) dockSpeechFinal += t; else interim += t;
        }
        document.getElementById('vfText').value = (dockSpeechFinal + interim).trim();
      };
      sr.onerror = () => {}; sr.start(); dockSpeechRec = sr;
    } catch (e) { dockSpeechRec = null; }
  }

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      dockAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!dockMicActive) { dockAudioStream.getTracks().forEach(t => t.stop()); dockAudioStream = null; return; }
      const mr = new MediaRecorder(dockAudioStream);
      mr.ondataavailable = e => { if (e.data && e.data.size > 0) dockAudioChunks.push(e.data); };
      mr.onstop = async () => {
        if (dockAudioStream) { dockAudioStream.getTracks().forEach(t => t.stop()); dockAudioStream = null; }
        const liveText = document.getElementById('vfText').value.trim();
        if (!liveText && dockAudioChunks.length > 0) await transcribeChunksToFloat(new Blob(dockAudioChunks, { type: 'audio/mp4' }));
        else if (liveText) openVoiceFloat(false, '识别完成，核对后点右下角发送');
        else openVoiceFloat(false, '未识别到声音，可直接输入或再试一次');
      };
      mr.start(); dockMediaRec = mr;
    } catch (e) {
      if (!dockSpeechRec) openVoiceFloat(false, '无法访问麦克风，请用顶部「导入录音」或手动输入');
    }
  }
}

function stopDockVoiceCapture() {
  if (!dockMicActive) return;
  dockMicActive = false; triggerHaptic('end');
  document.getElementById('dockMicBtn').classList.remove('recording');
  if (dockSpeechRec) { try { dockSpeechRec.stop(); } catch (e) {} }
  if (dockMediaRec && dockMediaRec.state === 'recording') {
    openVoiceFloat(false, '正在转换文字...');
    try { dockMediaRec.stop(); } catch (e) {}
  } else {
    setTimeout(() => {
      const liveText = document.getElementById('vfText').value.trim();
      openVoiceFloat(false, liveText ? '识别完成，核对后点右下角发送' : '未识别到声音，可直接输入或长按麦克风说话');
    }, 280);
  }
}

async function transcribeChunksToFloat(blob) {
  const cfg = getApiCfg();
  if (!cfg.key) { openVoiceFloat(false, '请先配置 DeepSeek API Key 以启用语音转文字'); return; }
  openVoiceFloat(false, '正在调用语音转写...');
  try {
    const arrayBuf = await blob.arrayBuffer(), audioCtx = new (window.AudioContext || window.webkitAudioContext)(), decoded = await audioCtx.decodeAudioData(arrayBuf), targetRate = 16000;
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * targetRate), targetRate), src = offline.createBufferSource();
    src.buffer = decoded; src.connect(offline.destination); src.start(0);
    const rendered = await offline.startRendering(), wavBlob = encodeWav(rendered.getChannelData(0), targetRate);
    const fd = new FormData(); fd.append('file', wavBlob, 'voice.wav');
    const res = await fetch('https://api.deepseek.com/v1/tools/asr', { method: 'POST', headers: { 'Authorization': 'Bearer ' + cfg.key }, body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'ASR 失败');
    const txt = (data.text || '').trim();
    document.getElementById('vfText').value = txt;
    openVoiceFloat(false, txt ? '识别完成，核对后点右下角发送' : '未识别到有效语音');
  } catch (e) { openVoiceFloat(false, '转写失败：' + e.message); }
}

function initDockMicEvents() {
  const mic = document.getElementById('dockMicBtn');
  mic.addEventListener('touchstart', e => { e.preventDefault(); if (dockMicActive) stopDockVoiceCapture(); else startDockVoiceCapture(); }, { passive: false });
  mic.addEventListener('touchend', e => { e.preventDefault(); if (dockMicActive && (Date.now() - dockMicStartAt) >= 260) stopDockVoiceCapture(); }, { passive: false });
  mic.addEventListener('touchcancel', e => { e.preventDefault(); if (dockMicActive) stopDockVoiceCapture(); }, { passive: false });
  mic.addEventListener('mousedown', e => { if ('ontouchstart' in window) return; e.preventDefault(); if (dockMicActive) stopDockVoiceCapture(); else startDockVoiceCapture(); });
  window.addEventListener('mouseup', () => { if (!('ontouchstart' in window) && dockMicActive && (Date.now() - dockMicStartAt) >= 260) stopDockVoiceCapture(); });
}

function openVoiceModal() { openModal('voiceModal'); }
function setVoiceStatus(msg) { document.getElementById('voiceStatus').textContent = msg || ''; }

let mediaRec = null, recChunks = [];
async function toggleRecord() {
  const btn = document.getElementById('recBtn');
  if (mediaRec && mediaRec.state === 'recording') { mediaRec.stop(); btn.classList.remove('recording'); btn.textContent = '长段录音'; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = []; mediaRec = new MediaRecorder(stream);
    mediaRec.ondataavailable = e => { if (e.data.size > 0) recChunks.push(e.data); };
    mediaRec.onstop = () => { stream.getTracks().forEach(t => t.stop()); handleAudioFile(new Blob(recChunks, { type: 'audio/mp4' })); };
    mediaRec.start(); btn.classList.add('recording'); btn.textContent = '停止录音'; setVoiceStatus('正在录音中...');
  } catch (e) { alert('无法直接调用麦克风，请用手机“语音备忘录”录音后点击「导入录音」'); }
}

async function handleAudioFile(file) {
  if (!file) return;
  const cfg = getApiCfg();
  if (!cfg.key) { showToast('语音转写需先配置 DeepSeek API Key'); return openApiModal(); }
  setVoiceStatus('正在转码并调用 DeepSeek 语音识别...');
  try {
    const arrayBuf = await file.arrayBuffer(), audioCtx = new (window.AudioContext || window.webkitAudioContext)(), decoded = await audioCtx.decodeAudioData(arrayBuf), targetRate = 16000;
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * targetRate), targetRate), src = offline.createBufferSource();
    src.buffer = decoded; src.connect(offline.destination); src.start(0);
    const rendered = await offline.startRendering(), pcm = rendered.getChannelData(0), chunkSamples = 100 * targetRate;
    let fullText = '';
    for (let offset = 0; offset < pcm.length; offset += chunkSamples) {
      const slice = pcm.subarray(offset, Math.min(offset + chunkSamples, pcm.length));
      const fd = new FormData(); fd.append('file', encodeWav(slice, targetRate), 'audio.wav');
      const res = await fetch('https://api.deepseek.com/v1/tools/asr', { method: 'POST', headers: { 'Authorization': 'Bearer ' + cfg.key }, body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'ASR 失败');
      fullText += (data.text || '') + ' ';
    }
    const box = document.getElementById('rawNote');
    box.value = box.value.trim() ? (box.value.trim() + '\n' + fullText.trim()) : fullText.trim();
    setVoiceStatus('转写完成，点击下方按钮生成规范病历');
  } catch (e) { setVoiceStatus('转写失败：' + e.message); }
}

function encodeWav(samples, sampleRate) {
  const buf = new ArrayBuffer(44 + samples.length * 2), view = new DataView(buf);
  const writeStr = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); writeStr(8, 'WAVE'); writeStr(12, 'fmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); writeStr(36, 'data'); view.setUint32(40, samples.length * 2, true);
  let idx = 44;
  for (let i = 0; i < samples.length; i++, idx += 2) { const s = Math.max(-1, Math.min(1, samples[i])); view.setInt16(idx, s < 0 ? s * 0x8000 : s * 0x7FFF, true); }
  return new Blob([buf], { type: 'audio/wav' });
}

async function generateEMR() {
  const raw = document.getElementById('rawNote').value.trim();
  if (!raw) return showToast('请先录音、拍照识字或输入病情要点');
  const cfg = getApiCfg(), btn = document.getElementById('voiceGenBtn');
  btn.disabled = true; btn.textContent = '正在整理病历...'; setVoiceStatus('AI 正在生成规范病历...');
  try {
    const result = await callAI({ systemPrompt: cfg.prompt || DEFAULT_SYS_PROMPT, userText: raw });
    if (result != null) { fillTextToMainEditor(result, 'AI 整理病历'); closeModal('voiceModal'); }
    setVoiceStatus('');
  } catch (e) { setVoiceStatus('生成失败：' + e.message); } finally { btn.disabled = false; btn.textContent = 'AI 生成规范病历并填入主框'; }
}
