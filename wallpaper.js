'use strict';

// Keep the clock area clear. Use the same glyphs as the rose even on phones
// without a system font for the selected language.
function composeWallpaper(model, name, language, width, height) {
  const picture = document.createElement('canvas');
  picture.width = width;
  picture.height = height;
  const pen = picture.getContext('2d', { alpha: false });
  const art = renderPrint(model, width, height);
  pen.drawImage(art, 0, 0, width, height);
  if (!art.isConnected) art.width = art.height = 1;
  pen.scale(width / 1290, height / 2796);

  let seed = 965;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  function glint(x, y, r, opacity, flare = false) {
    pen.globalAlpha = opacity;
    const glow = pen.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, '#fffbe6');
    glow.addColorStop(.08, '#ffdf9bda');
    glow.addColorStop(.24, '#ffa35b57');
    glow.addColorStop(1, '#f54e7400');
    pen.fillStyle = glow;
    pen.fillRect(x - r, y - r, 2*r, 2*r);
    if (flare) {
      pen.fillStyle = '#fff3d5';
      pen.beginPath();
      pen.moveTo(x-r*.30, y);
      for (const [a,b] of [[0,-.5],[.30,0],[0,.5],[-.30,0]]) {
        pen.quadraticCurveTo(x, y, x+a*r, y+b*r);
      }
      pen.fill();
    }
  }
  pen.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 195; i++) {
    const x = rand()*1290, y = rand()*2796;
    const rim = Math.min(1, Math.hypot((x-645)/610, (y-1150)/620) ** 4);
    const quiet = (y < 600 || (y > 1870 && Math.abs(x-645) < 420));
    glint(x, y, 5 + rand() ** 3 * 27, (.18 + rand()*.65)*rim*(quiet ? .20 : 1));
  }
  glint(160, 794, 45, .83, true);
  glint(1160, 1524, 51, .9, true);
  glint(355, 1756, 29, .75, true);
  pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'source-over';
  const [x,y,w,h,aspect] = atlasMetrics[language];
  const glyph = document.createElement('canvas');
  glyph.width = w;
  glyph.height = h;
  const stamp = glyph.getContext('2d');
  for (let row = 0; row < h;) {
    const strip = (y+row) % 1024;
    const n = Math.min(h-row, 1024-strip);
    stamp.drawImage(masks[Math.floor((y+row)/1024)], x, strip, w, n, 0, row, w, n);
    row += n;
  }
  const pixels = stamp.getImageData(0, 0, w, h);
  const ink = pixels.data;
  for (let i = 0; i < ink.length; i += 4) {
    ink[i+3] = ink[i]; ink[i] = 255; ink[i+1] = 230; ink[i+2] = 207;
  }
  stamp.putImageData(pixels, 0, 0);
  const textHeight = Math.min(name ? 70 : 94, 930 / aspect);
  const textWidth = textHeight * aspect;
  const mid = name ? 2290 : 2190;
  pen.shadowColor = '#f76f935c';
  pen.shadowBlur = width * .022;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(glyph, 645 - textWidth/2, mid - textHeight/2, textWidth, textHeight);
  if (name) {
    pen.font = 'italic 110px Georgia, "Times New Roman", serif';
    const ratio = Math.min(1, 976 / Math.max(1,pen.measureText(name).width));
    pen.font = 'italic ' + (110*ratio) + 'px Georgia, "Times New Roman", serif';
    pen.textAlign = 'center';
    pen.direction = /[\u0590-\u08ff]/.test(name) ? 'rtl' : 'ltr';
    pen.fillStyle = '#fff3eb';
    const bounds = pen.measureText(name);
    const baseline = 2146 + (bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent)/2;
    pen.fillText(name, 645, baseline, 992);
  }
  pen.shadowBlur = 0;
  const band = name ? 2010 : 2050;
  const fade = pen.createLinearGradient(456, 0, 834, 0);
  fade.addColorStop(0, '#ffb7a200');
  fade.addColorStop(.5, '#ffcca99a');
  fade.addColorStop(1, '#ffb7a200');
  pen.fillStyle = fade;
  pen.fillRect(456, band-1, 160, 2);
  pen.fillRect(674, band-1, 160, 2);
  glint(645, band, 37, .96, true);
  return picture;
}

async function saveWallpaper(model, name, language) {
  if (document.getElementById('roseWallpaper')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'roseWallpaper';
  dialog.setAttribute('aria-labelledby', 'wallTitle');
  dialog.innerHTML = `
    <style>
      #roseWallpaper {width:min(370px,92vw);padding:18px 20px 22px;max-height:94dvh;overscroll-behavior:contain;border-radius:26px;border:1px solid #ffc9d236;color:#fff2ee;background:linear-gradient(145deg,#28141e,#120d14 65%);box-shadow:0 24px 100px #0009}
      #roseWallpaper::backdrop {background:#070107af;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
      #roseWallpaper h2 {display:flex;align-items:center;justify-content:space-between;margin:0;font:normal 25px Georgia,serif;letter-spacing:-.02em}
      #roseWallpaper button {background:#ffffff13;width:36px;height:36px}
      #roseWallpaper img {display:block;width:min(100%,26dvh);height:auto;aspect-ratio:1290/2796;margin:18px auto 12px;box-shadow:0 0 0 1px #ffcbce36,0 8px 22px #0006;border-radius:16px;user-select:auto;-webkit-user-select:auto;-webkit-touch-callout:default}
      #roseWallpaper p {font-size:13px;color:#e0c7cf;text-align:center;line-height:1.45;margin:14px 0}
      #roseWallpaper a {display:flex;align-items:center;justify-content:center;gap:9px;min-height:46px;text-decoration:none;color:#2e101b;background:#ffcede;font-size:15px;font-weight:500;border-radius:14px}
      #roseWallpaper a:hover {background:#ffe8f1}
      #roseWallpaper a:focus-visible {outline:2px solid white;outline-offset:3px}
      #roseWallpaper svg {height:18px;width:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
      @media (orientation:portrait) and (max-height:550px) {
        #roseWallpaper {padding:10px 14px 14px}
        #roseWallpaper img {width:min(26dvh,calc(43dvh - 78px));margin:6px auto}
        #roseWallpaper p {margin:8px 0}
      }
      @media (orientation:landscape) and (max-height:550px) {
        #roseWallpaper {width:min(510px,94vw);padding:16px 16px 16px calc(34dvh + 34px);min-height:calc(74dvh + 32px);align-content:center}
        #roseWallpaper img {position:absolute;top:16px;left:16px;width:34dvh;margin:0}
      }
    </style>
    <h2 id="wallTitle">Your wallpaper<button type="button" aria-label="Close" autofocus><svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg></button></h2>
    <img hidden alt="">
    <p role="status">Preparing your rose…</p>
    <a hidden download="Rose.png"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>Download PNG</a>`;
  let url;
  const closed = new Promise(resolve => {
    dialog.onclose = () => {
      dialog.remove();
      if (url) URL.revokeObjectURL(url);
      resolve();
    };
  });
  const preview = dialog.querySelector('img');
  const link = dialog.querySelector('a');
  const message = dialog.querySelector('p');
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onkeydown = event => event.stopPropagation();
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  };
  document.body.append(dialog);
  dialog.showModal();
  // Paint the progress state before beginning the high-resolution render.
  await Promise.race([closed, new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))]);
  for (const [width, height] of [[1290,2796],[860,1864]]) {
    if (!dialog.open) break;
    let image;
    try {
      image = composeWallpaper(model, name, language, width, height);
      // A cancelled export must release playback immediately. A slow encoder
      // can otherwise resume playback after the user opens another dialog.
      const png = await Promise.race([closed, new Promise(resolve => image.toBlob(resolve, 'image/png'))]);
      if (!dialog.open) break;
      if (!png) throw Error('PNG export unavailable');
      url = URL.createObjectURL(png);
      preview.src = url;
      preview.alt = [name, phrases[language][1]].filter(Boolean).join(' · ');
      link.href = url;
      preview.hidden = link.hidden = false;
      message.textContent = matchMedia('(pointer: coarse)').matches
        ? 'Press and hold the image to save it to your photos.'
        : width + ' × ' + height + ' pixels';
      break;
    } catch {
      if (width === 860) message.textContent = 'Couldn’t prepare the wallpaper. Close this window and try again.';
    } finally {
      if (image) image.width = image.height = 1;
    }
  }
  return closed;
}
