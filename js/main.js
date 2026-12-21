document.addEventListener('DOMContentLoaded', () => {
  applyTheme(prefs.theme);
  buildWubiDict();
  renderSchemeUI();
  renderMouseSettingsUI();
  renderMainTemplates();
  updateCharCount();
  refreshVoiceMainPreview();
  initPhysicalKeypads();
  initVirtualKeyboard();
  initTouchpadEvents();
  initDockMicEvents();
  autoLoadRepoWubi();
});