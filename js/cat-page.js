(() => {
  'use strict';

  const copyBtn = document.getElementById('copy-address-btn');
  const addressEl = document.getElementById('home-address');
  const statusEl = document.getElementById('copy-status');

  copyBtn.addEventListener('click', async () => {
    const text = addressEl.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      statusEl.textContent = 'Home address copied to clipboard.';
    } catch {
      statusEl.textContent = 'Copy unavailable here — please select the address text above.';
    }
  });
})();
