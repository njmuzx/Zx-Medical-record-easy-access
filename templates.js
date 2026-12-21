const defaultTree = [
  {
    name: '通用查体',
    subs: [
      {
        name: '入院查体',
        items: [
          { name: '常规查体', text: '神志清，精神可，呼吸平稳。双肺呼吸音清，未闻及干湿性啰音。心率齐，各瓣膜听诊区未闻及病理性杂音。腹软，无压痛及反跳痛，双下肢无水肿。' },
          { name: '阴性体征', text: '无畏寒发热，无胸闷胸痛，无恶心呕吐，无腹痛腹泻，饮食睡眠可，二便正常。' }
        ]
      },
      {
        name: '医患沟通',
        items: [
          { name: '知情沟通', text: '已向患者及家属详细告知目前病情、进一步诊疗方案及相关风险，患者及家属表示充分理解并配合治疗。' }
        ]
      }
    ]
  }
];

let tree = loadTree(), curCat = 0, curSub = 0, searchQuery = '', editCtx = { cat: 0, sub: 0, idx: -1 }, blurTimer = null;

function updateCharCount() { document.getElementById('charCount').textContent = document.getElementById('txt').value.length + ' 字'; }
function clearTxt() { document.getElementById('txt').value = ''; updateCharCount(); refreshVoiceMainPreview(); setStatus(''); }
function onTxtFocus() { clearTimeout(blurTimer); document.body.classList.add('txt-focused'); }
function onTxtBlur() { blurTimer = setTimeout(() => { document.body.classList.remove('txt-focused'); }, 120); }
function setInsertMode(mode) { prefs.insertMode = mode; savePrefs(); showToast(mode === 'replace' ? '点击模板将替换输入框内容' : '点击模板将追加到输入框末尾'); }

function loadTree() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_TREE) || 'null');
    if (Array.isArray(saved) && saved.length > 0) return saved;
    const old = JSON.parse(localStorage.getItem('emr_templates_v1') || 'null');
    if (Array.isArray(old) && old.length > 0) return [{ name: '常用模板', subs: [{ name: '默认分组', items: old }] }];
  } catch (e) {}
  return defaultTree;
}
function saveTree() { localStorage.setItem(STORAGE_TREE, JSON.stringify(tree)); renderMainTemplates(); renderMgrView(); }

function fillTextToMainEditor(text, tipName) {
  const box = document.getElementById('txt');
  if (prefs.insertMode === 'append' && box.value.trim().length > 0) {
    box.value = box.value.replace(/\s+$/, '') + '\n' + text;
    showToast(tipName ? `已追加「${tipName}」到下方输入框` : '已追加到下方输入框');
  } else {
    box.value = text;
    showToast(tipName ? `已填入「${tipName}」，请核对后发送` : '已填入下方输入框，请核对后发送');
  }
  updateCharCount(); refreshVoiceMainPreview(); box.scrollTop = box.scrollHeight;
}
function saveCurrentAsTemplate() {
  const content = document.getElementById('txt').value.trim();
  if (!content) return showToast('输入框为空，暂无可保存内容');
  openTplModal(-1, content);
}

function highlightText(str, q) {
  const safe = esc(str);
  if (!q) return safe;
  return safe.replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`);
}
function onSearchInput() { searchQuery = document.getElementById('searchInput').value.trim(); document.getElementById('searchClearBtn').classList.toggle('show', searchQuery.length > 0); renderMainTemplates(); }
function clearSearch() { document.getElementById('searchInput').value = ''; searchQuery = ''; document.getElementById('searchClearBtn').classList.remove('show'); renderMainTemplates(); }

function renderMainTemplates() {
  if (curCat >= tree.length) curCat = Math.max(0, tree.length - 1);
  const subs = tree[curCat]?.subs || [];
  if (curSub >= subs.length) curSub = Math.max(0, subs.length - 1);
  const listEl = document.getElementById('tplList'), catNavWrap = document.getElementById('catNavWrap'), titleEl = document.getElementById('tplToolbarTitle');

  if (searchQuery) {
    catNavWrap.style.display = 'none';
    const qLower = searchQuery.toLowerCase(), matches = [];
    tree.forEach(c => (c.subs || []).forEach(s => (s.items || []).forEach(item => {
      if (c.name.toLowerCase().includes(qLower) || s.name.toLowerCase().includes(qLower) || item.name.toLowerCase().includes(qLower) || item.text.toLowerCase().includes(qLower))
        matches.push({ catName: c.name, subName: s.name, item });
    })));
    titleEl.textContent = `搜索结果 (${matches.length})`;
    if (matches.length === 0) { listEl.innerHTML = '<div class="empty-state">未找到匹配的病历模板</div>'; return; }
    listEl.innerHTML = '';
    matches.forEach(m => {
      const card = document.createElement('div'); card.className = 'tpl-card';
      card.innerHTML = `<div class="tpl-card-head"><span class="tpl-card-name">${highlightText(m.item.name, searchQuery)}</span><span class="tpl-card-badge path">${highlightText(m.catName + ' › ' + m.subName, searchQuery)}</span></div><div class="tpl-card-preview">${highlightText(m.item.text, searchQuery)}</div>`;
      card.onclick = () => fillTextToMainEditor(m.item.text, m.item.name); listEl.appendChild(card);
    });
    return;
  }

  catNavWrap.style.display = 'block'; titleEl.textContent = '快捷病历模板（点选填入下方）';
  const catEl = document.getElementById('catTabs'); catEl.innerHTML = '';
  tree.forEach((c, idx) => { const b = document.createElement('button'); b.className = 'cat-tab' + (idx === curCat ? ' active' : ''); b.textContent = c.name; b.onclick = () => { curCat = idx; curSub = 0; renderMainTemplates(); }; catEl.appendChild(b); });
  const subEl = document.getElementById('subTabs'); subEl.innerHTML = '';
  subs.forEach((s, idx) => { const b = document.createElement('button'); b.className = 'sub-tab' + (idx === curSub ? ' active' : ''); b.textContent = s.name; b.onclick = () => { curSub = idx; renderMainTemplates(); }; subEl.appendChild(b); });

  const items = subs[curSub]?.items || [];
  if (items.length === 0) { listEl.innerHTML = '<div class="empty-state">该子目录下暂无模板，点击顶部「目录」添加</div>'; return; }
  listEl.innerHTML = '';
  items.forEach(item => {
    const card = document.createElement('div'); card.className = 'tpl-card';
    card.innerHTML = `<div class="tpl-card-head"><span class="tpl-card-name">${esc(item.name)}</span><span class="tpl-card-badge">${item.text.length}字</span></div><div class="tpl-card-preview">${esc(item.text)}</div>`;
    card.onclick = () => fillTextToMainEditor(item.text, item.name); listEl.appendChild(card);
  });
}

function openMgrScreen() { renderMgrView(); document.getElementById('mgrScreen').classList.add('open'); }
function closeMgrScreen() { document.getElementById('mgrScreen').classList.remove('open'); renderMainTemplates(); }
function renderMgrView() {
  if (curCat >= tree.length) curCat = Math.max(0, tree.length - 1);
  const subs = tree[curCat]?.subs || [];
  if (curSub >= subs.length) curSub = Math.max(0, subs.length - 1);
  const catEl = document.getElementById('mgrCatTabs'); catEl.innerHTML = '';
  tree.forEach((c, idx) => { const b = document.createElement('button'); b.className = 'cat-tab' + (idx === curCat ? ' active' : ''); b.textContent = c.name; b.onclick = () => { curCat = idx; curSub = 0; renderMgrView(); }; catEl.appendChild(b); });
  document.getElementById('mgrCatOps').innerHTML = tree[curCat] ? `<span>当前主目录：<b>${esc(tree[curCat].name)}</b></span><div class="row"><button class="btn-xs btn-soft-blue" onclick="renameCat()">重命名</button><button class="btn-xs btn-soft-red" onclick="delCat()">删除</button></div>` : '';
  const subEl = document.getElementById('mgrSubTabs'); subEl.innerHTML = '';
  subs.forEach((s, idx) => { const b = document.createElement('button'); b.className = 'sub-tab' + (idx === curSub ? ' active' : ''); b.textContent = s.name; b.onclick = () => { curSub = idx; renderMgrView(); }; subEl.appendChild(b); });
  document.getElementById('mgrSubOps').innerHTML = subs[curSub] ? `<span>当前子目录：<b>${esc(subs[curSub].name)}</b></span><div class="row"><button class="btn-xs btn-soft-blue" onclick="renameSub()">重命名</button><button class="btn-xs btn-soft-red" onclick="delSub()">删除</button></div>` : '';
  const mList = document.getElementById('mgrTplList'), items = subs[curSub]?.items || [];
  if (items.length === 0) { mList.innerHTML = '<div class="empty-state" style="padding:18px 0;">暂无模板，点击右上角「+ 新增模板」</div>'; return; }
  mList.innerHTML = '';
  items.forEach((t, idx) => {
    const row = document.createElement('div'); row.className = 'mgr-tpl-row';
    row.innerHTML = `<div style="flex:1;min-width:0;"><div style="font-size:14px;font-weight:700;margin-bottom:3px;">${esc(t.name)}</div><div class="tpl-card-preview">${esc(t.text)}</div></div><div class="row" style="flex-shrink:0;"><button class="btn-xs btn-soft-blue" onclick="openTplModal(${idx})">编辑</button><button class="btn-xs btn-soft-red" onclick="delTpl(${idx})">删除</button></div>`;
    mList.appendChild(row);
  });
}

function addCat() { const n = prompt('输入新主目录名称（如：骨科查体）'); if (n && n.trim()) { tree.push({ name: n.trim(), subs: [{ name: '默认子项', items: [] }] }); curCat = tree.length - 1; curSub = 0; saveTree(); } }
function renameCat() { const n = prompt('修改主目录名称', tree[curCat].name); if (n && n.trim()) { tree[curCat].name = n.trim(); saveTree(); } }
function delCat() { if (tree.length <= 1) return alert('至少保留一个主目录'); if (confirm(`确定删除主目录「${tree[curCat].name}」及其下所有模板？`)) { tree.splice(curCat, 1); saveTree(); } }
function addSub() { const n = prompt('输入新子目录名称（如：术后病程）'); if (n && n.trim()) { tree[curCat].subs.push({ name: n.trim(), items: [] }); curSub = tree[curCat].subs.length - 1; saveTree(); } }
function renameSub() { const n = prompt('修改子目录名称', tree[curCat].subs[curSub].name); if (n && n.trim()) { tree[curCat].subs[curSub].name = n.trim(); saveTree(); } }
function delSub() { if (tree[curCat].subs.length <= 1) return alert('至少保留一个子目录'); if (confirm(`确定删除子目录「${tree[curCat].subs[curSub].name}」？`)) { tree[curCat].subs.splice(curSub, 1); saveTree(); } }

function openTplModal(idx, prefillText) {
  editCtx = { cat: curCat, sub: curSub, idx };
  const isNew = idx === -1;
  document.getElementById('tplModalTitle').textContent = isNew ? '新增病历模板' : '编辑病历模板';
  document.getElementById('mTplName').value = isNew ? '' : tree[curCat].subs[curSub].items[idx].name;
  document.getElementById('mTplText').value = isNew ? (prefillText || '') : tree[curCat].subs[curSub].items[idx].text;
  document.getElementById('mTplAiPrompt').value = '';
  const catSel = document.getElementById('mTplCat');
  catSel.innerHTML = tree.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('');
  catSel.value = String(curCat); syncModalSubOptions(curSub); openModal('tplModal');
}
function syncModalSubOptions(selectedSub) {
  const cIdx = parseInt(document.getElementById('mTplCat').value, 10) || 0, subSel = document.getElementById('mTplSub'), subs = tree[cIdx]?.subs || [];
  subSel.innerHTML = subs.map((s, i) => `<option value="${i}">${esc(s.name)}</option>`).join('');
  subSel.value = String(selectedSub != null && selectedSub < subs.length ? selectedSub : 0);
}
function saveTpl() {
  const name = document.getElementById('mTplName').value.trim(), text = document.getElementById('mTplText').value.trim();
  if (!name || !text) return alert('请填写模板名称和内容');
  const targetCat = parseInt(document.getElementById('mTplCat').value, 10) || 0, targetSub = parseInt(document.getElementById('mTplSub').value, 10) || 0;
  if (editCtx.idx === -1) tree[targetCat].subs[targetSub].items.push({ name, text });
  else if (targetCat === editCtx.cat && targetSub === editCtx.sub) tree[editCtx.cat].subs[editCtx.sub].items[editCtx.idx] = { name, text };
  else { tree[editCtx.cat].subs[editCtx.sub].items.splice(editCtx.idx, 1); tree[targetCat].subs[targetSub].items.push({ name, text }); }
  curCat = targetCat; curSub = targetSub; saveTree(); closeModal('tplModal'); showToast('模板已保存');
}
function delTpl(idx) { if (confirm('确定删除该模板？')) { tree[curCat].subs[curSub].items.splice(idx, 1); saveTree(); } }

function openBackupModal() { document.getElementById('restoreInput').value = ''; openModal('backupModal'); }
function backupData() {
  const dump = JSON.stringify({ tree, customWubi: localStorage.getItem(STORAGE_WUBI_CUSTOM) || '' });
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(dump).then(() => showToast('备份已复制到剪贴板，请存到备忘录')).catch(() => prompt('请全选复制以下备份文本：', dump));
  else prompt('请全选复制以下备份文本：', dump);
}
function restoreData() {
  const raw = document.getElementById('restoreInput').value.trim();
  if (!raw) return alert('请先粘贴备份文本');
  try {
    const obj = JSON.parse(raw);
    if (!Array.isArray(obj.tree) || obj.tree.length === 0) throw new Error('格式无效');
    tree = obj.tree;
    if (typeof obj.customWubi === 'string') { localStorage.setItem(STORAGE_WUBI_CUSTOM, obj.customWubi); buildWubiDict(); }
    curCat = 0; curSub = 0; saveTree(); closeModal('backupModal'); showToast('数据恢复成功');
  } catch (e) { alert('恢复失败：备份内容格式有误'); }
}
