/* THREADLINE — small persisted UI state (theme) */

const ThemeState = (() => {
  const KEY = 'threadline-theme';

  function get() {
    return localStorage.getItem(KEY) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }

  function set(theme) {
    localStorage.setItem(KEY, theme);
    document.documentElement.setAttribute('data-theme', theme);
  }

  function init() {
    set(get());
  }

  function toggle() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    set(next);
    return next;
  }

  return { get, set, init, toggle };
})();

ThemeState.init();
