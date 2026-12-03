(() => {
  'use strict';

  const LAN_HOST_FALLBACK = '192.168.18.151';
  const qrContainer = document.getElementById('qr-container');
  const downloadBtn = document.getElementById('download-qr-btn');

  const DARK_INK = '#1c1917';
  const ACCENT_INK = '#b45309';
  const QUIET_MODULES = 4;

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
    // Use High ('H', 30%) error correction so the center paw emblem scans effortlessly
    const qr = window.qrcode(0, 'H');
    qr.addData(text, 'Byte');
    qr.make();
    return qr;
  }

  function isFinderCell(row, col, count) {
    const inTopLeft = row < 7 && col < 7;
    const inTopRight = row < 7 && col >= count - 7;
    const inBottomLeft = row >= count - 7 && col < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  }

  function isCenterBadgeCell(row, col, count) {
    const center = (count - 1) / 2;
    const dx = col - center;
    const dy = row - center;
    const radius = Math.max(2.6, count * 0.088);
    return Math.hypot(dx, dy) <= radius;
  }

  function addSvgEl(parent, tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) {
      el.setAttribute(key, String(val));
    }
    parent.appendChild(el);
    return el;
  }

  function drawSvgFinder(svg, x, y) {
    // Outer rounded frame (7x7)
    addSvgEl(svg, 'rect', {
      x: x + 0.5,
      y: y + 0.5,
      width: 6,
      height: 6,
      rx: 1.5,
      fill: 'none',
      stroke: DARK_INK,
      'stroke-width': 1
    });
    // Inner rounded eye (3x3) in warm amber-copper
    addSvgEl(svg, 'rect', {
      x: x + 2,
      y: y + 2,
      width: 3,
      height: 3,
      rx: 0.85,
      fill: ACCENT_INK
    });
  }

  function drawSvgCenterPaw(svg, total) {
    const center = total / 2;
    const badgeRadius = Math.max(2.9, (total - QUIET_MODULES * 2) * 0.095);

    addSvgEl(svg, 'circle', {
      cx: center,
      cy: center,
      r: badgeRadius,
      fill: '#ffffff'
    });

    addSvgEl(svg, 'circle', {
      cx: center,
      cy: center,
      r: badgeRadius - 0.35,
      fill: '#fef3c7',
      stroke: ACCENT_INK,
      'stroke-width': 0.35
    });

    const scale = (badgeRadius * 1.25) / 24;
    const g = addSvgEl(svg, 'g', {
      transform: `translate(${center - 12 * scale}, ${center - 12 * scale}) scale(${scale})`,
      fill: ACCENT_INK
    });

    addSvgEl(g, 'path', {
      d: 'M8.5 5.2a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0Zm4.9-1.4a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0Zm6.3 1.4a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM5.6 10.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm16.8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM12 9.4c3.4 0 6.2 3.1 6.2 6.3 0 2.4-1.8 4.1-3.9 4.1-.9 0-1.6-.3-2.3-.3s-1.4.3-2.3.3c-2.1 0-3.9-1.7-3.9-4.1 0-3.2 2.8-6.3 6.2-6.3Z'
    });
  }

  function renderQrSvg(qr, targetUrl) {
    const count = qr.getModuleCount();
    const total = count + QUIET_MODULES * 2;
    const svgNS = 'http://www.w3.org/2000/svg';

    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${total} ${total}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `PawTag QR code linking to ${targetUrl}`);

    addSvgEl(svg, 'rect', {
      width: total,
      height: total,
      fill: '#ffffff'
    });

    // Data modules as crisp rounded dots/squircles
    const modulesGroup = addSvgEl(svg, 'g', { fill: DARK_INK });
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (!qr.isDark(row, col)) continue;
        if (isFinderCell(row, col, count)) continue;
        if (isCenterBadgeCell(row, col, count)) continue;

        addSvgEl(modulesGroup, 'rect', {
          x: col + QUIET_MODULES + 0.08,
          y: row + QUIET_MODULES + 0.08,
          width: 0.84,
          height: 0.84,
          rx: 0.28
        });
      }
    }

    // Custom rounded finder corners
    drawSvgFinder(svg, QUIET_MODULES, QUIET_MODULES);
    drawSvgFinder(svg, QUIET_MODULES + count - 7, QUIET_MODULES);
    drawSvgFinder(svg, QUIET_MODULES, QUIET_MODULES + count - 7);

    // Center paw emblem
    drawSvgCenterPaw(svg, total);

    qrContainer.replaceChildren(svg);
  }

  function fillRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function strokeRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  }

  function drawCanvasFinder(ctx, originX, originY, cell) {
    ctx.strokeStyle = DARK_INK;
    ctx.lineWidth = cell;
    strokeRoundedRect(
      ctx,
      originX + cell * 0.5,
      originY + cell * 0.5,
      cell * 6,
      cell * 6,
      cell * 1.5
    );

    ctx.fillStyle = ACCENT_INK;
    fillRoundedRect(
      ctx,
      originX + cell * 2,
      originY + cell * 2,
      cell * 3,
      cell * 3,
      cell * 0.85
    );
  }

  function drawCanvasPaw(ctx, cx, cy, badgeRadius) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx, cy, badgeRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = ACCENT_INK;
    ctx.lineWidth = badgeRadius * 0.11;
    ctx.beginPath();
    ctx.arc(cx, cy, badgeRadius - badgeRadius * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const scale = (badgeRadius * 1.25) / 24;
    ctx.save();
    ctx.translate(cx - 12 * scale, cy - 12 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = ACCENT_INK;
    const paw = new Path2D(
      'M8.5 5.2a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0Zm4.9-1.4a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0Zm6.3 1.4a2.1 2.1 0 1 1-4.2 0 2.1 2.1 0 0 1 4.2 0ZM5.6 10.6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm16.8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM12 9.4c3.4 0 6.2 3.1 6.2 6.3 0 2.4-1.8 4.1-3.9 4.1-.9 0-1.6-.3-2.3-.3s-1.4.3-2.3.3c-2.1 0-3.9-1.7-3.9-4.1 0-3.2 2.8-6.3 6.2-6.3Z'
    );
    ctx.fill(paw);
    ctx.restore();
  }

  function downloadBrandedQrPng() {
    const targetUrl = getDestinationUrl();
    const qr = createQrMatrix(targetUrl);
    const count = qr.getModuleCount();
    const total = count + QUIET_MODULES * 2;

    const width = 760;
    const height = 860;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm card surface
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#d6cfc2';
    ctx.lineWidth = 4;
    strokeRoundedRect(ctx, 24, 24, width - 48, height - 48, 36);

    // Subtle collar-tag keyring hole accent at top
    ctx.fillStyle = '#efe8da';
    ctx.strokeStyle = '#d6cfc2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, 62, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // PawTag header above QR
    ctx.fillStyle = DARK_INK;
    ctx.font = '800 58px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PawTag', width / 2, 146);

    // QR white frame
    const frameSize = 576;
    const frameX = (width - frameSize) / 2;
    const frameY = 192;

    ctx.fillStyle = '#ffffff';
    fillRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 28);
    ctx.strokeStyle = '#e7e0d4';
    ctx.lineWidth = 2;
    strokeRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 28);

    const cell = Math.floor((frameSize - 32) / total);
    const qrSize = cell * total;
    const originX = frameX + (frameSize - qrSize) / 2;
    const originY = frameY + (frameSize - qrSize) / 2;

    // Rounded data modules
    ctx.fillStyle = DARK_INK;
    for (let r = 0; r < count; r += 1) {
      for (let c = 0; c < count; c += 1) {
        if (!qr.isDark(r, c)) continue;
        if (isFinderCell(r, c, count)) continue;
        if (isCenterBadgeCell(r, c, count)) continue;

        fillRoundedRect(
          ctx,
          originX + (c + QUIET_MODULES + 0.08) * cell,
          originY + (r + QUIET_MODULES + 0.08) * cell,
          cell * 0.84,
          cell * 0.84,
          cell * 0.28
        );
      }
    }

    // Finder corners
    drawCanvasFinder(ctx, originX + QUIET_MODULES * cell, originY + QUIET_MODULES * cell, cell);
    drawCanvasFinder(ctx, originX + (QUIET_MODULES + count - 7) * cell, originY + QUIET_MODULES * cell, cell);
    drawCanvasFinder(ctx, originX + QUIET_MODULES * cell, originY + (QUIET_MODULES + count - 7) * cell, cell);

    // Center paw emblem
    const badgeRadius = Math.max(2.9, count * 0.095) * cell;
    drawCanvasPaw(ctx, originX + qrSize / 2, originY + qrSize / 2, badgeRadius);

    const link = document.createElement('a');
    link.download = 'pawtag-qr.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  const targetUrl = getDestinationUrl();
  renderQrSvg(createQrMatrix(targetUrl), targetUrl);
  downloadBtn.addEventListener('click', downloadBrandedQrPng);
})();
