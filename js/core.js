const SERVICE_UUID    = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
const CHAR_UUID       = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';
const MOUSE_CHAR_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a9';

const STORAGE_TREE        = 'emr_tree_v2';
const STORAGE_WUBI_CUSTOM = 'emr_wubi_custom_v1';
const STORAGE_WUBI_IMPORT = 'emr_wubi_import_v1';
const STORAGE_API         = 'emr_api_v1';
const STORAGE_PREFS       = 'emr_prefs_v1';

const THEMES = [
  { id: 'aurora',    name: '极光冰璃', tag: '通透晴空蓝', swatch: 'linear-gradient(135deg, #e0f2fe, #38bdf8, #818cf8)' },
  { id: 'obsidian',  name: '黑金尊享', tag: '暗夜鎏金质感', swatch: 'linear-gradient(135deg, #18181b, #78551a, #f4cb6c)' },
  { id: 'sapphire',  name: '深海星曜', tag: '深邃电光蓝紫', swatch: 'linear-gradient(135deg, #091024, #2563eb, #38bdf8)' },
  { id: 'champagne', name: '晨曦香槟', tag: '暖调丝绒玫瑰金', swatch: 'linear-gradient(135deg, #fdf4ed, #f3a683, #c2643b)' },
  { id: 'emerald',   name: '翡翠琉璃', tag: '幽谷翠玉青瓷', swatch: 'linear-gradient(135deg, #061714, #0d9488, #34d399)' },
  { id: 'sakura',    name: '樱雾粉晶', tag: '轻盈落樱透粉', swatch: 'linear-gradient(135deg, #fdf2f6, #f472b6, #c084fc)' },
  { id: 'cyber',     name: '霓虹幻紫', tag: '赛博品红青光', swatch: 'linear-gradient(135deg, #0d071a, #d946ef, #22d3ee)' },
  { id: 'glacier',   name: '北欧冷灰', tag: '极简钛银磨砂', swatch: 'linear-gradient(135deg, #eef1f5, #94a3b8, #0284c7)' },
  { id: 'amber',     name: '暮光琥珀', tag: '醇厚焦糖暖铜', swatch: 'linear-gradient(135deg, #130c08, #ea580c, #f59e0b)' },
  { id: 'violet',    name: '星云暮紫', tag: '梦幻薰衣草晶', swatch: 'linear-gradient(135deg, #f2effb, #a78bfa, #60a5fa)' }
];

const SCHEMES = [
  { id: 'sogou_code', short: '搜狗内码直输', title: '搜狗内码直输（推荐 / 0错字）', desc: '免联网免脚本不碰剪贴板，全生僻字与符号通吃（需先导入自定义短语并切至搜狗拼音中文状态）' },
  { id: 'ps_sendinput', short: 'PowerShell直灌', title: 'PowerShell 底层直灌', desc: '0错字、不碰剪贴板，需允许 Win+R 且电脑处于英文状态' },
  { id: 'wubi', short: '86五笔直输', title: '86 五笔直输', desc: '模拟敲击五笔编码，电脑需切至 86 五笔中文状态' },
  { id: 'alt_x', short: 'Alt+X直输', title: 'Word / WPS / 富文本 Alt+X 直输', desc: '0错字不切窗口，仅限支持 Alt+X 的编辑器（英文状态）' },
  { id: 'base64', short: 'Base64解码', title: 'Base64 离线网页解码', desc: '需配合电脑本地 decode.html 复制粘贴（英文状态）' },
  { id: 'ascii', short: '纯英文直输', title: '纯英文 / 数字直输', desc: '直接输出标准英文、数字与标点符号' }
];

let bleChar = null, mouseChar = null, isSending = false, abortSending = false, activeWorkspace = 'input';
let prefs = loadPrefs(), toastTimer = null;

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function showToast(msg) { const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2300); }
function setStatus(msg) { const el = document.getElementById('status'); el.textContent = msg || ''; el.classList.toggle('show', !!msg); }

function triggerHaptic(style = 'tap') {
  try {
    if (navigator.vibrate) {
      if (style === 'start') navigator.vibrate(22);
      else if (style === 'end') navigator.vibrate([14, 32, 18]);
      else navigator.vibrate(14);
    }
    const lbl = document.createElement('label');
    lbl.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
    const inp = document.createElement('input');
    inp.type = 'checkbox'; inp.setAttribute('switch', '');
    lbl.appendChild(inp); document.body.appendChild(lbl); lbl.click();
    setTimeout(() => { if (lbl.parentNode) lbl.parentNode.removeChild(lbl); }, 60);
  } catch (e) {}
}

function loadPrefs() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_PREFS) || '{}');
    if (typeof raw.customDelay !== 'number') raw.customDelay = raw.speed === 'fast' ? 6 : (raw.speed === 'safe' ? 22 : 14);
    return Object.assign({ mode: 'sogou_code', customDelay: 14, psRunWait: 450, psBootWait: 1300, insertMode: 'replace', theme: 'aurora', mouseDpi: 1200, mouseAccel: true, mouseNaturalScroll: true }, raw);
  } catch (e) {
    return { mode: 'sogou_code', customDelay: 14, psRunWait: 450, psBootWait: 1300, insertMode: 'replace', theme: 'aurora', mouseDpi: 1200, mouseAccel: true, mouseNaturalScroll: true };
  }
}
function savePrefs() { localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs)); renderSchemeUI(); renderMouseSettingsUI(); }
function applyTheme(themeId) {
  const valid = THEMES.find(t => t.id === themeId) || THEMES[0];
  prefs.theme = valid.id; document.documentElement.setAttribute('data-theme', valid.id);
  const lbl = document.getElementById('curThemeLabel'); if (lbl) lbl.textContent = valid.name;
  renderThemeGrid();
}
function selectTheme(themeId) {
  triggerHaptic('tap'); applyTheme(themeId); localStorage.setItem(STORAGE_PREFS, JSON.stringify(prefs));
  const t = THEMES.find(x => x.id === prefs.theme); if (t) showToast(`已切换主题：${t.name}`);
}
function openThemeModal() { renderThemeGrid(); openModal('themeModal'); }
function renderThemeGrid() {
  const grid = document.getElementById('themeGrid'); if (!grid) return;
  grid.innerHTML = THEMES.map(t => `<div class="theme-card ${t.id === prefs.theme ? 'active' : ''}" onclick="selectTheme('${t.id}')"><div class="theme-swatch" style="background:${t.swatch}"></div><div class="theme-card-info"><div class="theme-card-name">${esc(t.name)}</div><div class="theme-card-tag">${esc(t.tag)}</div></div></div>`).join('');
}
function openModal(id) { document.getElementById(id).classList.add('show'); }
function closeModal(id) { document.getElementById(id).classList.remove('show'); }
function maskClick(e, id) { if (e.target.id === id) closeModal(id); }
