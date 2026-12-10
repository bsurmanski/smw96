import { mountSmw96App } from './app.js';

const THEME_KEY = 'smw96-theme';
const root = document.documentElement;
const themeBtn = document.getElementById('theme-toggle');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  if (themeBtn) {
    themeBtn.textContent = theme === 'dark' ? 'Light' : 'Dark';
    themeBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`);
  }
}

applyTheme(localStorage.getItem(THEME_KEY) || 'dark');

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });
}

const appRoot = document.getElementById('smw96-root');
if (appRoot) {
  mountSmw96App(appRoot, { autoLoadDemo: true });
}
