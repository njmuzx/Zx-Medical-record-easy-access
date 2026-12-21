/* ================= 无线触控板 + 全设备自适应 & 手动三档尺寸键盘 ================= */
#mouseScreen {
  z-index: 55;
  overflow: hidden;
  overscroll-behavior: none;
  background: transparent;
  opacity: 0;
  pointer-events: none;
  transform: translateY(14px);
  transition: opacity 0.2s ease, transform 0.22s ease;
}
#mouseScreen.open {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
.mouse-bg-layer {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--bg-base);
  overflow: hidden;
  pointer-events: none;
}

/* 基础容器 + 手动尺寸缩放变量 */
.mouse-wrap {
  --kbd-scale: 1;
  --kbd-font-scale: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 4px calc(64px + env(safe-area-inset-bottom));
  width: 100%;
  max-width: 1160px;
  margin: 0 auto;
  min-height: 0;
}
.mouse-wrap[data-kbd-size="md"] { --kbd-scale: 1;    --kbd-font-scale: 1; }
.mouse-wrap[data-kbd-size="lg"] { --kbd-scale: 1.18; --kbd-font-scale: 1.12; }
.mouse-wrap[data-kbd-size="xl"] { --kbd-scale: 1.36; --kbd-font-scale: 1.24; }

/* 关闭触控板时：隐藏触控区与鼠标实体键，键盘自动沉底停靠在拇指热区 */
.mouse-wrap.pad-hidden .pad-stage,
.mouse-wrap.pad-hidden .mouse-btn-bar {
  display: none;
}
.mouse-wrap.pad-hidden .kbd-card,
.mouse-wrap.pad-hidden .numpad-card {
  margin-top: auto;
}

/* 第一行：模式切换栏 */
.kbd-mode-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
  background: var(--glass);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  padding: 3px;
  margin: 0 2px;
  flex-shrink: 0;
}
.kbd-mode-btn {
  height: 30px;
  border-radius: 9px;
  background: transparent;
  color: var(--text-sub);
  font-size: clamp(11.5px, 3vw, 13.5px);
  font-weight: 700;
  white-space: nowrap;
}
.kbd-mode-btn.active {
  background: var(--dock-pill);
  color: var(--dock-pill-text);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.16);
}

/* 第二行：触控板开关 + 尺寸三档 + DPI 折叠 */
.kbd-ctrl-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  padding: 0 2px;
  flex-shrink: 0;
}
.ctrl-chip-btn {
  height: 30px;
  padding: 0 9px;
  border-radius: 10px;
  background: var(--accent-soft);
  border: 1px solid rgba(10, 102, 255, 0.25);
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
  flex-shrink: 0;
}
.ctrl-chip-btn.off {
  background: var(--glass);
  border-color: var(--glass-border);
  color: var(--text-muted);
}

.kbd-size-seg {
  display: inline-flex;
  align-items: center;
  background: var(--glass);
  border: 1px solid var(--glass-border);
  border-radius: 10px;
  padding: 2px;
  gap: 2px;
  flex: 1;
  max-width: 196px;
}
.kbd-size-seg button {
  flex: 1;
  height: 24px;
  border-radius: 7.5px;
  background: transparent;
  color: var(--text-sub);
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}
.kbd-size-seg button.active {
  background: var(--glass-strong);
  color: var(--accent);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.10);
}

.dpi-chip-btn {
  height: 30px;
  padding: 0 9px;
  border-radius: 10px;
  background: var(--glass);
  border: 1px solid var(--glass-border);
  color: var(--accent);
  font-size: 11.5px;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
  margin-left: auto;
}
.dpi-chip-btn.open {
  background: var(--accent-soft);
  border-color: var(--accent);
}

/* DPI 展开抽屉（默认收起） */
.dpi-card {
  background: var(--glass-strong);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: 14px;
  padding: 8px 10px;
  box-shadow: var(--glass-shadow);
  flex-shrink: 0;
  margin: 0 2px;
}
.dpi-top-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; }
.dpi-toggles { display: flex; gap: 5px; }
.mini-toggle { font-size: 11px; font-weight: 600; padding: 4px 9px; border-radius: 99px; background: var(--chip-bg); color: var(--text-sub); border: 1px solid var(--glass-edge); }
.mini-toggle.on { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }
.dpi-presets { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 6px; }
.dpi-preset-btn { padding: 5px 4px; border-radius: 8px; background: var(--glass-soft); border: 1px solid var(--glass-edge); color: var(--text-sub); font-size: 11.5px; font-weight: 700; }
.dpi-preset-btn.active { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }
.dpi-slider-row { display: flex; align-items: center; gap: 7px; }

/* 上半区：触控板 + 滚轮条 */
.pad-stage {
  flex: 1;
  min-height: 64px;
  display: flex;
  gap: 5px;
  position: relative;
  padding: 0 2px;
}
.touchpad-surface {
  flex: 1;
  position: relative;
  background: var(--glass);
  backdrop-filter: blur(26px) saturate(185%);
  -webkit-backdrop-filter: blur(26px) saturate(185%);
  border: 1.5px solid var(--glass-border);
  border-radius: 16px;
  box-shadow: var(--glass-shadow);
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.touchpad-surface.dragging {
  border-color: var(--danger);
  box-shadow: 0 0 0 2px var(--danger-soft), var(--glass-shadow);
}
.pad-grid-bg {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(var(--glass-edge) 1.2px, transparent 1.2px);
  background-size: 24px 24px;
  pointer-events: none;
  opacity: 0.9;
}
.pad-hint {
  position: relative;
  z-index: 1;
  text-align: center;
  pointer-events: none;
  color: var(--text-muted);
  font-size: 11px;
  line-height: 1.45;
  padding: 0 10px;
  opacity: 0.85;
}
.pad-hint strong { display: block; font-size: 13px; color: var(--text-sub); margin-bottom: 1px; }
.touch-dot {
  position: absolute;
  width: 50px;
  height: 50px;
  margin-left: -25px;
  margin-top: -25px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--accent) 0%, transparent 70%);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.14s ease;
  z-index: 2;
}
.touch-dot.show { opacity: 0.48; }

.scroll-strip {
  width: 36px;
  flex-shrink: 0;
  background: var(--glass);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border: 1.5px solid var(--glass-border);
  border-radius: 14px;
  box-shadow: var(--glass-shadow);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  padding: 6px 0;
  color: var(--text-muted);
  font-size: 11px;
  font-weight: 700;
}
.scroll-strip-line {
  width: 4px;
  flex: 1;
  margin: 4px 0;
  border-radius: 99px;
  background: linear-gradient(180deg, transparent, var(--accent-soft), var(--accent), var(--accent-soft), transparent);
  opacity: 0.7;
}

/* 鼠标实体按键栏 */
.mouse-btn-bar {
  display: flex;
  gap: 5px;
  flex-shrink: 0;
  padding: 0 2px;
}
.m-btn {
  height: clamp(46px, 6.2dvh, 56px);
  border-radius: 13px;
  background: var(--glass-strong);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-shadow);
  color: var(--text);
  font-size: 14px;
  font-weight: 700;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.mouse-wrap.has-kbd .m-btn {
  height: clamp(30px, 4dvh, 38px);
  border-radius: 10px;
  font-size: 12.5px;
}
.m-btn.pressed { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); transform: scale(0.96); }
.m-btn-left { flex: 2.1; }
.m-btn-right { flex: 2.1; }
.m-btn-drag { flex: 1.25; font-size: 12px; color: var(--text-sub); }
.m-btn-mid { flex: 1.05; font-size: 12px; color: var(--text-sub); }
.m-btn-drag.locked { background: linear-gradient(135deg, #ef4444, #dc2626); color: #fff; border-color: transparent; box-shadow: 0 4px 14px rgba(239, 68, 68, 0.35); }

/* ================= 下半区：自适应 + 手动三档比例缩放键盘 ================= */
.kbd-card {
  background: var(--glass);
  backdrop-filter: blur(24px) saturate(185%);
  -webkit-backdrop-filter: blur(24px) saturate(185%);
  border: 1px solid var(--glass-border);
  border-radius: 15px;
  padding: 5px 2px;
  box-shadow: var(--glass-shadow);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: clamp(4px, 0.7dvh, 7px);
}
.kbd-fn-scroll {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding: 0 2px 2px;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.kbd-fn-scroll::-webkit-scrollbar { display: none; }
.kbd-row {
  display: flex;
  gap: 3px;
  width: 100%;
}
.kbd-row-pad { padding: 0 3.5%; }
.kbd-tight { gap: 2px; }

/* 常规键盘键帽 */
.kb-key {
  flex: 1;
  min-width: 0;
  height: calc(clamp(44px, 6.2dvh, 58px) * var(--kbd-scale));
  border-radius: 9px;
  background: var(--glass-strong);
  border: 1px solid var(--glass-edge);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08);
  color: var(--text);
  font-size: calc(clamp(16px, 4.3vw, 20px) * var(--kbd-font-scale));
  font-weight: 700;
  padding: 0;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* 全键盘键帽 */
.kb-key.compact {
  height: calc(clamp(38px, 5.2dvh, 50px) * var(--kbd-scale));
  font-size: calc(clamp(11.5px, 3.1vw, 15px) * var(--kbd-font-scale));
  border-radius: 6.5px;
}

/* 顶部 F1-F12 / Esc 滑动功能条 */
.kb-key.fn-mini {
  flex: 0 0 auto;
  padding: 0 11px;
  height: calc(clamp(28px, 3.6dvh, 34px) * var(--kbd-scale));
  font-size: calc(11.5px * var(--kbd-font-scale));
  border-radius: 8px;
  background: var(--glass-soft);
  color: var(--text-sub);
}

.kb-key.fn, .kb-key.sym { background: var(--glass-soft); color: var(--text-sub); font-size: calc(clamp(12px, 3.2vw, 14.5px) * var(--kbd-font-scale)); }
.kb-key.compact.fn { font-size: calc(clamp(10px, 2.6vw, 13px) * var(--kbd-font-scale)); }
.kb-key.del { background: var(--danger-soft); color: var(--danger); border-color: rgba(239, 68, 68, 0.22); font-size: calc(clamp(12.5px, 3.3vw, 15.5px) * var(--kbd-font-scale)); }
.kb-key.ent { background: var(--accent-soft); color: var(--accent); border-color: rgba(10, 102, 255, 0.22); font-size: calc(clamp(12.5px, 3.3vw, 14.5px) * var(--kbd-font-scale)); }
.kb-key.w-13 { flex: 1.3; }
.kb-key.w-14 { flex: 1.4; }
.kb-key.w-15 { flex: 1.5; }
.kb-key.w-16 { flex: 1.6; }
.kb-key.w-18 { flex: 1.85; }
.kb-key.space { flex: 4.4; font-size: calc(13px * var(--kbd-font-scale)); color: var(--text-sub); }
.kb-key.pressed { background: var(--accent); color: var(--accent-text); border-color: transparent; transform: scale(0.94); }
.kb-key.del.pressed { background: var(--danger); color: #ffffff; }
.kb-key.mod-active {
  background: linear-gradient(135deg, var(--ai), var(--ai-2));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 2px 10px rgba(99, 102, 241, 0.35);
}

/* 底部大号数字小键盘 */
.numpad-card {
  background: var(--glass);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: 15px;
  padding: 7px 6px;
  box-shadow: var(--glass-shadow);
  flex-shrink: 0;
}
.numpad-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.np-key {
  height: calc(clamp(48px, 6.8dvh, 64px) * var(--kbd-scale));
  border-radius: 11px;
  background: var(--glass-strong);
  border: 1px solid var(--glass-edge);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);
  color: var(--text);
  font-size: calc(clamp(18.5px, 4.8vw, 22px) * var(--kbd-font-scale));
  font-weight: 700;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.np-key.sym { font-size: calc(16.5px * var(--kbd-font-scale)); color: var(--text-sub); background: var(--glass-soft); }
.np-key.del { color: var(--danger); background: var(--danger-soft); border-color: rgba(239, 68, 68, 0.25); font-size: calc(14px * var(--kbd-font-scale)); }
.np-key.ent { color: var(--accent); background: var(--accent-soft); border-color: rgba(10, 102, 255, 0.22); font-size: calc(14px * var(--kbd-font-scale)); }
.np-key.pressed { background: var(--accent); color: var(--accent-text); border-color: transparent; transform: scale(0.94); }
.np-key.del.pressed { background: var(--danger); color: #ffffff; }

/* ================= 手机横屏专属自适应 ================= */
@media (max-height: 500px) and (orientation: landscape) {
  #mouseScreen .screen-header { padding: 4px 10px; }
  .mouse-wrap {
    gap: 3px;
    padding: 4px 10px calc(54px + env(safe-area-inset-bottom));
  }
  .kbd-mode-btn { height: 25px; font-size: 11.5px; }
  .ctrl-chip-btn, .dpi-chip-btn { height: 26px; font-size: 11px; }
  .kbd-size-seg button { height: 20px; font-size: 11px; }
  .pad-stage { min-height: 48px; }
  .pad-hint { display: none; }
  .mouse-wrap.has-kbd .m-btn { height: 26px; font-size: 11.5px; }
  .kbd-card { padding: 4px 6px; gap: 3px; }
  .kbd-row, .kbd-tight { gap: 4px; }
  .kb-key { height: calc(clamp(30px, 8.2dvh, 40px) * var(--kbd-scale)); font-size: 15px; }
  .kb-key.compact { height: calc(clamp(26px, 7.2dvh, 34px) * var(--kbd-scale)); font-size: 13px; }
  .kb-key.fn-mini { height: 23px; font-size: 11px; flex: 1; padding: 0 4px; }
  .np-key { height: calc(clamp(34px, 9.5dvh, 44px) * var(--kbd-scale)); font-size: 17px; }
}

/* ================= iPad / 平板 / 电脑宽屏增强 ================= */
@media (min-width: 768px) and (min-height: 501px) {
  .mouse-wrap {
    padding: 10px 20px calc(74px + env(safe-area-inset-bottom));
    gap: 8px;
  }
  .kbd-card { padding: 10px; gap: 7px; border-radius: 18px; }
  .kbd-row { gap: 7px; }
  .kbd-tight { gap: 5px; }
  .kb-key { height: calc(clamp(50px, 6.2dvh, 64px) * var(--kbd-scale)); font-size: calc(19px * var(--kbd-font-scale)); border-radius: 11px; }
  .kb-key.compact { height: calc(clamp(44px, 5.4dvh, 54px) * var(--kbd-scale)); font-size: calc(15px * var(--kbd-font-scale)); border-radius: 9px; }
  .kb-key.fn-mini { height: 34px; font-size: 12.5px; flex: 1; padding: 0 6px; }
  .np-key { height: calc(clamp(54px, 7dvh, 66px) * var(--kbd-scale)); font-size: calc(21px * var(--kbd-font-scale)); }
  .mouse-wrap.has-kbd .m-btn { height: 42px; font-size: 13.5px; }
}
