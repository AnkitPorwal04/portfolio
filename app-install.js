'use strict';

(() => {
  const current = document.currentScript;
  const url = new URL('sw.js', current.src);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(url).catch(() => {
      // The portfolio remains usable when browsers block local caching.
    });
  }

  const button = document.getElementById('install-portfolio');
  const group = document.getElementById('install-portfolio-options');
  const help = document.getElementById('install-portfolio-help');
  const standalone = matchMedia('(display-mode: standalone)');
  const installed = () => standalone.matches || navigator.standalone === true;
  let invitation = null;
  let accepted = false;

  function update() {
    group.hidden = accepted || installed();
    button.hidden = !invitation;
  }
  function finish() {
    accepted = true;
    invitation = null;
    update();
  }
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    invitation = event;
    update();
  });
  addEventListener('appinstalled', finish);
  standalone.addEventListener('change', update);
  button.addEventListener('click', async () => {
    const prompt = invitation;
    if (!prompt) return;
    invitation = null;
    button.disabled = true;
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === 'accepted') finish();
    } catch {
      help.textContent = 'To install, use your browser’s menu to add this site as an app.';
    } finally {
      button.disabled = false;
      update();
    }
  });
  update();
})();
