(() => {
  'use strict';

  const LAN_HOST_FALLBACK = '192.168.18.151';
  const qrContainer = document.getElementById('qr-container');
  const downloadBtn = document.getElementById('download-qr-btn');

  function getDestinationUrl() {
    const loc = window.location;
    if (loc.protocol === 'http:' || loc.protocol === 'https:') {
      const isLoopback = loc.hostname === 'localhost' || loc.hostname === '127.0.0.1' || loc.hostname === '[::1]';
      const host = isLoopback
        ? `${LAN_HOST_FALLBACK}${loc.port ? `:${loc.port}` : ''}`
        : loc.host;
      const dir = loc.pathname.replace(/\/[^/]*$/, '/');
      return `${loc.protocol}//${host}${dir}cat.html`;
    }
    return `http://${LAN_HOST_FALLBACK}:8765/cat.html`;
  }

  function createQrMatrix(text) {
    const qr = window.qrcode(0, 'M');
    qr.addData(text, 'Byte');
    qr.make();
    return qr;
  }

  function renderQrSvg(qr, targetUrl) {
    const count = qr.getModuleCount();
    const quiet = 2;
    const total = count + quiet * 2;
    const svgNS = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `PawTag QR code linking to ${targetUrl}`);

    const bg = document.createElementNS(svgNS, 'rect');
    bg.setAttribute('width', String(total));
    bg.setAttribute('height', String(total));
    bg.setAttribute('fill', '#ffffff');
    svg.appendChild(bg);

    let pathData = '';
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) {
          pathData += `M${col + quiet},${row + quiet}h1v1h-1z`;
        }
      }
    }

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', pathData);
    path.setAttribute('fill', '#141413');
    svg.appendChild(path);

    qrContainer.replaceChildren(svg);
  }

  function downloadBrandedQrPng() {
    const targetUrl = getDestinationUrl();
    const qr = createQrMatrix(targetUrl);
    const count = qr.getModuleCount();

    const width = 720;
    const height = 780;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#d6cfc2';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    ctx.fillStyle = '#1c1917';
    ctx.font = '800 56px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PawTag', width / 2, 118);

    const qrBoxSize = 540;
    const qrOriginX = (width - qrBoxSize) / 2;
    const qrOriginY = 165;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrOriginX, qrOriginY, qrBoxSize, qrBoxSize);

    const quiet = 2;
    const cell = Math.floor(qrBoxSize / (count + quiet * 2));
    const actualSize = cell * (count + quiet * 2);
    const offsetX = qrOriginX + Math.floor((qrBoxSize - actualSize) / 2);
    const offsetY = qrOriginY + Math.floor((qrBoxSize - actualSize) / 2);

    ctx.fillStyle = '#141413';
    for (let r = 0; r < count; r += 1) {
      for (let c = 0; c < count; c += 1) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(offsetX + (c + quiet) * cell, offsetY + (r + quiet) * cell, cell, cell);
        }
      }
    }

    const link = document.createElement('a');
    link.download = 'pawtag-qr.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  const targetUrl = getDestinationUrl();
  renderQrSvg(createQrMatrix(targetUrl), targetUrl);
  downloadBtn.addEventListener('click', downloadBrandedQrPng);
})();
