(() => {
  'use strict';
  const { PI, sin, cos } = Math;
  const tau = 2 * PI;
  const ink = '#061d2c', deep = '#052033', steel = '#336078', rim = '#98dfeb';
  const paths = new Map();

  function shape(c, data, fill, line, width = 1) {
    let p = paths.get(data);
    if (!p) paths.set(data, p = new Path2D(data));
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(p); }
    return p;
  }
  function finish(c, fill, line, width = 1) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
  }
  function oval(c, x, y, rx, ry, fill, line, width, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, tau);
    finish(c, fill, line, width);
  }
  function disk(c, x, y, r, ...colors) { oval(c, x, y, r, r, ...colors); }
  function panel(c, x, y, w, h, r, ...colors) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    finish(c, ...colors);
  }
  function wire(c, points, width, color) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    finish(c, null, color, width);
  }
  function stops(gradient, colors) {
    colors.forEach((v, i) => gradient.addColorStop(i / (colors.length - 1), v));
    return gradient;
  }
  function ramp(c, x, y, u, v, ...colors) {
    return stops(c.createLinearGradient(x, y, u, v), colors);
  }
  function vert(c, y, v, ...colors) { return ramp(c, 0, y, 0, v, ...colors); }
  function ball(c, x, y, r, ...colors) { return stops(c.createRadialGradient(x, y, 0, x, y, r), colors); }
  function glow(c, x, y, r, tint, a = 1) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a;
    disk(c, x, y, r, ball(c, x, y, r, tint, tint + '35', tint + '00'));
    c.restore();
  }
  function led(c, x, y, r, color, power = 1) {
    disk(c, x, y, r, color);
    glow(c, x, y, r * 5, color, power * 0.7);
    disk(c, x, y, r * 0.58, '#fffdea');
  }
  function bolt(c, x, y, r) {
    disk(c, x, y + r * 0.27, r * 1.14, '#00152599');
    disk(c, x, y, r, '#395066');
    disk(c, x - r * 0.14, y - r * 0.4, r * 0.62, '#c0dedd');
  }
  function streak(c, x, y, r, a, b, color, w) {
    c.beginPath(); c.arc(x, y, r, a, b); finish(c, null, color, w);
  }
  function metal(c, y, v) {
    return vert(c, y, v, '#efffff', '#729cab', '#385e75', '#183450', '#407487');
  }
  function enamel(c, y, v) {
    return vert(c, y, v, '#fffaaa', '#ffdb46', '#ffb314', '#e8790b', '#a44917');
  }
  function start(c) { c.save(); c.lineJoin = c.lineCap = 'round'; }

  const beams = new Map();
  function beam(c, length, radius, hue, strength = 1) {
    const key = [length, radius, hue].join();
    if (!beams.has(key)) {
      const strip = document.createElement('canvas');
      const w = strip.width = 2 * length;
      const h = strip.height = 4 * radius;
      const ctx = strip.getContext('2d');
      const image = ctx.createImageData(w, h);
      const rgb = parseInt(hue.slice(1), 16);
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const intensity = 209 * Math.pow(1 - u, 1.48);
        const span = 2 * (3 + (radius - 3) * u);
        for (let y = 0; y < h; y++) {
          const v = (y + 0.5 - h / 2) / span;
          const fade = 1 - v * v;
          if (fade <= 0) continue;
          const k = (y * w + x) * 4;
          image.data[k] = rgb >> 16;
          image.data[k + 1] = (rgb >> 8) & 255;
          image.data[k + 2] = rgb & 255;
          image.data[k + 3] = intensity * fade * fade;
        }
      }
      ctx.putImageData(image, 0, 0);
      beams.set(key, strip);
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= strength;
    c.drawImage(beams.get(key), 0, -radius, length, radius * 2);
    c.restore();
  }

  function sub(c, t, thrust, light) {
    start(c);
    for (let i = 0; i < 9 + 12 * thrust; i++) {
      const u = (t * (0.73 + i * 0.015) + i * 0.618) % 1;
      const x = -46 - u * (24 + 70 * thrust);
      const y = 2 - u * u * 17 + 7 * sin(i * 42 + u * 3);
      c.save(); c.globalAlpha *= (1 - u) * (0.4 + thrust * 0.6);
      const r = 0.45 + (i % 3) * 0.42 + u * 0.7;
      disk(c, x, y, r, '#49fff82b', '#9cfcff', 0.23);
      disk(c, x - 0.3 * r, y - 0.5 * r, r * 0.32, '#ffffff');
      c.restore();
    }
    if (light) {
      c.save(); c.translate(42, 7); c.rotate(0.13);
      beam(c, 224, 74, '#b8faff', 0.68);
      beam(c, 103, 23, '#eeffde', 0.6);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 17; i++) {
        const u = (t * 0.09 + i * 0.618) % 1;
        const x = 12 + 150 * u;
        const y = sin(57.9 * i + t * 0.66) * x * 0.23;
        c.save(); c.globalAlpha *= 0.44 * sin(PI * u) * (1 - u);
        disk(c, x, y, 0.24 + i % 4 * 0.16, '#dbffff');
        c.restore();
      }
      c.restore();
    }
    shape(c, 'M-19 -5 Q-31 -16 -37 -17 L-42 -17 Q-44 -17 -42 -12 L-37 -2 Z', enamel(c, -17, -4), ink, 1.1);
    shape(c, 'M-42 -14 L-35 -14 L-32 -6 L-39 -6Z', '#de590c');
    shape(c, 'M-21 7 L-38 7 L-40 17 Q-40 19 -35 18 L-22 13Z', enamel(c, 7, 18), ink, 1);
    panel(c, -48, -0.5, 16, 5, 2, metal(c, 0, 5), ink, 0.8);
    oval(c, -44, 2, 3.2, 11, '#b3ffff1a', '#b3ffff38', 0.5);
    for (let i = 0; i < 3; i++) {
      const a = i * tau / 3 + t * 11 + 1.2 * thrust;
      oval(c, -44 + cos(a) * 0.7, 2 + sin(a) * 5, 1.7, 1 + 4.7 * Math.abs(sin(a)),
        metal(c, -9, 15), ink, 0.48, 0.18 * sin(a));
    }
    shape(c, 'M-37 -9 L-41 -9 L-45 -8 Q-46 -10 -44 -11 L-36 -12 Z M-37 12 L-44 12 Q-46 14 -44 15 L-35 15Z', metal(c, -12, 14), ink, 0.9);
    oval(c, -46.6, 2, 3.4, 2.25, enamel(c, 0, 5), ink, 0.72);
    panel(c, -40, -5, 10, 14, 3, metal(c, -6, 10), ink, 0.9);
    for (const x of [-14, 19]) {
      panel(c, x - 2, 16, 4.7, 10, 1, metal(c, 18, 27), ink, 1);
      panel(c, x - 3.5, 21, 7.7, 3, 0.8, enamel(c, 21, 24), ink, 0.65);
    }
    shape(c, 'M-26 24 L25 24 Q29 24 31 21 L33 22 Q31 28 24 28 L-24 28 Q-27 28 -26 24Z', metal(c, 24, 28), ink, 0.95);
    shape(c, 'M-17 25 H-7 M-23 25 H-21 M19 25 H25', null, '#ffffed', 0.56);
    wire(c, [-16, -14, -20.5, -29], 1, ink);
    wire(c, [-16.7, -15, -20.7, -29], 0.32, rim);
    panel(c, -22, -30, 2.9, 3.1, 1, steel, ink, 0.45);
    led(c, -20.6, -29.8, 1.55, '#ff4223', 0.5 + 0.5 * sin(t * 5));
    shape(c, 'M-13 -17 V-22 Q-13 -25 -10 -25 H1 Q5 -25 6 -19 L7 -16Z', enamel(c, -26, -17), ink, 1);
    panel(c, -10.8, -27, 11.6, 2.6, 1.3, metal(c, -27, -24), ink, 0.7);
    panel(c, -10.4, -23.6, 12.5, 2.4, 1, ink);
    panel(c, -8.9, -23.2, 7.8, 0.8, 0.4, '#47f8ff');
    shape(c, 'M-4 -27 V-29 Q-4 -32 -1 -32 H4 V-28 H0 V-27Z', metal(c, -32, -28), ink, 0.6);
    panel(c, 2, -33, 5, 6, 1.4, enamel(c, -33, -27), ink, 0.65);
    oval(c, 6.5, -30, 1.1, 2.35, '#6dfffe', ink, 0.6);
    const hull = shape(c, 'M-36 1 C-35 -11 -24 -20 1 -21 C25 -23 41 -15 42 1 C43 15 31 22 7 22 C-17 22 -36 14 -36 1Z',
      ball(c, -1, -22, 46, '#fffec7', '#ffe755', '#ffbe16', '#ff9210', '#ae4413'), ink, 1.3);
    c.save(); c.clip(hull);
    shape(c, 'M-37 0 C-20 19 24 18 42 5 L44 25 H-38Z', '#97370073');
    shape(c, 'M-37 5 Q-11 27 41 11 L43 23 H-38Z', metal(c, 13, 23), ink, 0.7);
    shape(c, 'M-4 18 Q18 22 36 14 L34 20 L-4 25Z', '#102f45a1');
    shape(c, 'M-26 -14 Q-36 1 -26 16 L-33 10 Q-39 1 -32 -10Z', metal(c, -13, 15), ink, 0.8);
    shape(c, 'M-23 -17 Q-31 0 -21 16 M-15 -19 Q-22 3 -14 18 M-10 -20 Q-14 -14 -12 -10 H-3 L3 -16 M-10 18 L-12 11 H-6 L1 17', null, '#904913b0', 0.52);
    shape(c, 'M-14 -19 Q-21 2 -13 17 M-12 11.7 H-7 M-11 -9.4 H-4', null, '#ffffc183', 0.54);
    shape(c, 'M-30 -8 Q-18 -24 20 -20 L13 -18 Q-16 -20 -30 -8Z', '#ffffdfc9');
    shape(c, 'M-17 -14 Q-11 -17 -3 -17 M-25 -10 L-22 -12', null, '#fffdd9', 1.25);
    for (const [x, y] of [[-22,-10],[-24,0],[-21,9],[-14,-10],[-13,10],[-8,10],[-9,-12],[35,-8],[36,11]]) bolt(c, x, y, 0.64);
    panel(c, -27, -5.8, 8.6, 12.3, 2.8, '#d98012', '#fff999', 0.5);
    for (let i = 0; i < 4; i++) {
      panel(c, -25.9, -4.5 + i * 2.55, 6, 1.57, 0.72, ink);
      panel(c, -25.9, -3.1 + i * 2.55, 6, 0.45, 0.22, '#ffcf28');
    }
    panel(c, -16, -7, 12.5, 12.9, 2.6, '#ffd042', '#ed9114', 0.48);
    c.save();
    const m = c.getTransform();
    if (m.a * m.d < m.b * m.c) { c.translate(-19.1, 0); c.scale(-1, 1); }
    shape(c, 'M-12 -4.3 Q-14 -4.3 -14 -2 V0 Q-14 2.6 -12 2.6 Q-10 2.6 -10 0 V-2 Q-10 -4.3 -12 -4.3Z M-8 -4 H-4.9 L-7.5 2.6', null, '#142935', 1.62);
    c.restore();
    panel(c, -15, 4, 10.1, 0.85, 0.38, '#eb5422');
    shape(c, 'M-25 9 L-22 12 L-8 15 L-10 13Z', '#fff8c4');
    shape(c, 'M33 -13 Q44 -5 43 12 H37 Q41 -4 33 -13Z', '#ffe760');
    c.restore();

    c.save(); c.translate(16.2, -1.05);
    disk(c, -0.7, 1.6, 20.7, '#ac481882');
    disk(c, 0, 0, 20, enamel(c, -20, 20), '#793c18', 0.68);
    disk(c, 0, 0, 18.9, metal(c, -19, 19), ink, 1);
    for (let i = 0; i < 12; i++) bolt(c, 17.45 * cos(i * PI / 6), 17.45 * sin(i * PI / 6), 0.8);
    disk(c, 0, 0, 16.3, '#041929', '#c4f8ff', 0.36);
    disk(c, 0, 0, 14.95, ball(c, -4, -8, 24, '#096491', '#0a3e62', '#002a50', '#028aa1', '#45fdf4'));
    streak(c, 0, 0, 14.55, 0.45, 2.58, '#9efff4', 0.53);
    shape(c, 'M-14 0 A14 14 0 0 1 11 -8 Q8 2 -14 3Z', vert(c, -16, 3, '#aaffffbe', '#33fff824'));
    shape(c, 'M-10 -9 Q-5 -14 4 -12 Q-1 -11 -8 -2 L-13 -1 Q-12 -6 -10 -9Z', '#a1feff60');
    streak(c, 0, 0, 12, 3.85, 4.76, '#fefff7', 1.8);
    streak(c, 0, 0, 12.4, 4.98, 5.18, '#eaffff', 1.4);
    oval(c, -11.1, -4.65, 1.4, 2.4, '#edffff', null, 0, 0.47);
    disk(c, -8.6, -0.2, 0.88, '#cbffff');
    streak(c, 0, 0, 12.4, 0.55, 1.26, '#67fbff', 0.77);
    glow(c, 6, 9.5, 9, '#1affff', 0.32);
    glow(c, -6, -10.2, 7, '#69ffff', 0.17 + 0.07 * sin(t * 2));
    c.restore();
    shape(c, 'M34 14 L34 10 Q35 5 38 3 L41 3 L44 10 L42 12Z', metal(c, 3, 13), ink, 0.9);
    oval(c, 41.6, 7.1, 3.1, 5.1, '#122a35', ink, 0.5, -0.26);
    oval(c, 42.6, 7.05, 2.2, 4.1, light ? '#ffffcb' : rim, null, 0, -0.26);
    if (light) { glow(c, 43, 7, 13.5, '#fffeb8', 0.85); glow(c, 48, 7.5, 26, '#b2feff', 0.26); }
    panel(c, -34, -1.5, 4, 4.7, 1.2, ink);
    led(c, -32, 0.7, 1.38, '#52ffdb', 0.7);
    c.restore();
  }


  function cable(c, data, width = 8) {
    shape(c, data, null, ink, width);
    shape(c, data, null, '#2b556a', width * 0.53);
    shape(c, data, null, '#477a8b', width * 0.14);
  }
  function hazard(c, x, y, w, h, color) {
    c.save(); c.translate(x, y);
    const strip = panel(c, 0, 0, w, h, 1, color, ink);
    c.clip();
    for (let i = -h; i < w; i += h * 1.25) wire(c, [i, h, i + h * 0.68, 0], h * 0.51, '#173349');
    c.restore();
    return strip;
  }

  function dock(c, t, ready) {
    start(c);
    const tint = ready ? '#59ff98' : '#59deff';
    const pulse = (1 + sin(t * 3.8)) / 2;
    cable(c, 'M-14 74 C-17 140 43 118 18 204 S40 288 20 430 S27 659 42 920', 14);
    cable(c, 'M56 46 C73 124 -31 101 -20 194 S-36 292 -11 413 S-12 620 -33 920', 7);
    cable(c, 'M-54 32 C-86 130 26 112 -1 195 S3 321 14 439 S-16 628 9 920', 5);
    for (let i = 0; i < 7; i++) {
      const u = 0.29 + i * 0.047;
      const x = -14 + u * (-9 + u * (189 - 148 * u));
      const y = 74 + u * (198 + u * (-234 + 166 * u));
      wire(c, [x - 5.7, y + 3, x + 5.7, y - 3], 2.2, ink);
    }
    for (const [x, y] of [[-42,-101], [35,-93], [46,-84]]) {
      wire(c, [x, -41, x, y], 4.4, ink);
      wire(c, [x + 0.6, -41, x + 0.6, y], 1.3, rim);
      panel(c, x - 4.5, y + 9, 9, 21, 2, steel, ink, 2);
      panel(c, x - 3.6, y + 8.5, 7.3, 5, 0.8, enamel(c, y+8, y+13), ink, 1.2);
      panel(c, x - 3, y - 2, 6, 9, 2, deep, ink);
      led(c, x, y, 2.9, '#fb513a', 0.6 + 0.5 * sin(t * 7.2 + x));
    }
    panel(c, -14, -102, 27, 24, 6, steel, ink, 2);
    panel(c, -19, -94, 37, 5, 2, metal(c, -94, -89), ink, 2);
    panel(c, -10, -106, 19, 9, 4, '#14425a', ink, 2);
    panel(c, -7, -105, 13, 5, 2, tint);
    glow(c, 0, -104, 22, tint, 0.28 + pulse * 0.6);
    panel(c, -33, -88, 66, 45, 13, enamel(c, -88, -63), ink, 2);
    panel(c, -27, -81, 54, 15, 5, deep, '#96501d', 1.8);
    for (let i = -2; i < 3; i++) {
      panel(c, i * 10 - 4, -78, 8, 8, 1.9, vert(c, -78, -70, '#245473', tint));
    }
    panel(c, -46, -70, 92, 40, 4, metal(c, -70, -51), ink, 2);
    panel(c, -22, 64, 44, 37, 5, metal(c, 85, 100), ink, 2);
    panel(c, -30, 94, 60, 9, 3, metal(c, 94, 104), ink, 2);
    panel(c, -42, 42, 84, 48, 10, metal(c, 66, 92), ink, 2);
    hazard(c, -29, 76, 58, 9, '#fab535');
    for (const s of [-1, 1]) {
      c.save(); c.scale(s, 1);
      panel(c, 47, -38, 44, 87, 16, steel, ink, 2);
      panel(c, 74, -25, 20, 52, 4, metal(c, -27, 25), ink, 2);
      for (let i = 0; i < 5; i++) panel(c, 80, -19 + i * 9, 12, 4, 1, ink);
      panel(c, 48, -55, 33, 118, 10, ramp(c, 48, 0, 81, 0, '#142f43', '#6797a9', '#1d4862'), ink, 2.2);
      panel(c, 51, -50, 25, 24, 6, enamel(c, -50, -26), ink, 1.7);
      panel(c, 51, 35, 25, 24, 6, enamel(c, 35, 59), ink, 1.7);
      bolt(c, 69, -42, 2); bolt(c, 69, 51, 2);
      panel(c, 52, -21, 24, 53, 5, deep, '#3c6b7f', 1.5);
      for (let i = 0; i < 4; i++) {
        const y = -14 + i * 11;
        panel(c, 67, y, 5, 8, 2, tint);
        glow(c, 70, y + 4, 8, tint, 0.36);
      }
      panel(c, 54, 58, 18, 19, 5, metal(c, 60, 76), ink, 2);
      panel(c, 51, 69, 24, 8, 2, metal(c, 69, 77), ink, 2);
      c.translate(63, 78); c.rotate(PI / 2); c.scale(1, 3.1);
      beam(c, 62, 9, tint, 0.19 + pulse * 0.1);
      c.restore();
    }

    c.translate(0, 5);
    disk(c, 0, 0, 68, metal(c, -67, 68), ink, 3.2);
    disk(c, 0, 0, 63, '#103247', ink, 1.6);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4;
      const paint = i % 2 === 0;
      streak(c, 0, 0, 57, a - 0.307, a + 0.307, paint ? enamel(c, 58 * sin(a) - 13, 58 * sin(a) + 13) : metal(c, 58 * sin(a) - 22, 58 * sin(a) + 22), 10);
      for (const d of [-0.26, 0.26]) bolt(c, 57 * cos(a+d), 57 * sin(a+d), 2);
      if (paint) streak(c, 0, 0, 57, a - 0.12, a + 0.12, '#5b3c2388', 2);
    }
    disk(c, 0, 0, 50.5, metal(c, -50, 50), '#091925', 2);
    disk(c, 0, 0, 46, ball(c, 0, 0, 45, ready ? '#10483d' : '#0a3652', '#011322', '#032036', '#185969'), ink, 3);
    for (let i = 0; i < 16; i++) {
      c.save(); c.rotate(i * PI / 8);
      wire(c, [30, 0, 45, 0], 1.1, '#001521be');
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      const d = i * PI / 2;
      streak(c, 0, 0, 42, d + 0.16, d + 1.42, tint, 3.2);
      const a = d + PI * 0.25 + 0.48 * sin(t * 2);
      glow(c, 42 * cos(a), 42 * sin(a), 22, tint, 0.37 + 0.3 * pulse);
    }
    disk(c, 0, 0, 30, null, tint + '77', 1.6);
    if (ready) {
      const p = (t / 1.65) % 1;
      c.save(); c.globalAlpha *= 0.78 * (1 - p);
      disk(c, 0, 0, 46 + p * 59, null, tint, 2.1);
      c.restore();
    }
    glow(c, 0, 0, 50, tint, 0.22 + 0.18 * pulse);
    shape(c, 'M-15 -1 L0 -14 L15 -1 M-11 -3 V11 H-3 V3 H3 V11 H11 V-3', null, '#d7ffff', 3.3);
    c.restore();
  }

  function beacon(c, t, active) {
    start(c);
    const hue = active ? '#51ffad' : '#ffba22';
    const pulse = 0.5 + 0.5 * sin(t * 5);
    glow(c, 0, -4, 60, hue, 0.15 + 0.14 * pulse);
    if (!active) {
      for (let j = 0; j < 2; j++) {
        const a = (0.82 * t + j * 0.5) % 1;
        c.save(); c.globalAlpha *= (1 - a);
        for (const b of [0, PI]) streak(c, 0, -28, 8 + 25 * a, b - 0.71, b + 0.71, '#fff28b', 2.6);
        c.restore();
      }
    }
    wire(c, [0, -14, 0, -31], 4.3, ink);
    wire(c, [0, -14, 0, -31], 1.8, rim);
    panel(c, -4, -34, 8, 10, 3, hue, ink, 1.6);
    led(c, 0, -31, 3.6, hue, 0.3 + pulse);
    panel(c, -6.5, -21, 13, 10, 2.3, metal(c, -21, -11), ink, 1.6);
    for (const side of [-1, 1]) {
      c.save(); c.scale(side, 1);
      shape(c, 'M8 16 Q21 17 20 32 L9 26 L6 24Z', active ? '#21be98' : enamel(c, 18, 31), ink, 1.5);
      c.restore();
    }
    panel(c, -7, 23, 14, 11, 3, steel, ink, 1.6);
    panel(c, -4, 31, 8, 5, 1.7, hue, ink, 1.1);
    panel(c, -14, -16, 28, 44, 11, active ? vert(c, -17, 26, '#d4fff3', '#43ebb0', '#106c7b') : enamel(c, -16, 27), ink, 2);
    panel(c, -17, -8, 34, 25, 5.7, metal(c, -9, 18), ink, 1.5);
    disk(c, 0, 4, 13.2, ink, '#e1fbff', 1.3);
    disk(c, 0, 4, 10.1, ball(c, -4, 0, 17, '#113f58', ink), hue, 1.9);
    glow(c, 0, 4, 25, hue, 0.23 + pulse * 0.2);
    if (active) shape(c, 'M-5 4 L-1 8 L6 0', null, '#ecffff', 2.8);
    else {
      wire(c, [0, -1.5, 0, 4], 3.1, '#fffcca');
      disk(c, 0, 8.8, 1.64, '#fffcca');
    }
    panel(c, -6.8, 20, 13.6, 3, 1.4, ink);
    panel(c, -5, 20.5, 10, 1.8, 0.8, hue);
    glow(c, 0, 34, 15, hue, 0.36);
    c.restore();
  }


  function frozen(c, x, y) {
    c.save(); c.translate(x, y);
    disk(c, 0, 0, 10.1, '#063a65', '#92faff', 1.6);
    for (let i = 0; i < 6; i++) {
      c.rotate(PI / 3);
      wire(c, [0, 0, 0, 7], 1.5, '#d6ffff');
      wire(c, [-1.9, 4.9, 0, 3.2, 1.9, 4.9], 1.2, '#d6ffff');
    }
    c.restore();
  }

  function jelly(c, t, stun) {
    start(c);
    if (stun) t = 0.9;
    const wave = sin(t * 3.15);
    const edge = stun ? '#8df2ff' : '#ff8ae5';
    const hue = stun ? '#29bcff' : '#ff3cab';
    const core = stun ? '#0d4693' : '#670d86';
    glow(c, 0, -17, 69, hue, 0.16);
    oval(c, 0, -5, 33 - 3 * wave, 11, vert(c, -17, 5, core, deep, core), edge, 1.3);
    for (let i = -4; i <= 4; i++) {
      const x = i * (6.6 - 0.6 * wave);
      const h = 47 - Math.abs(i) * 3.8 + 5.3 * cos(4 * i) - 2 * wave;
      const a = i * 1.85 + t * 3.15;
      const f = sin(a);
      const b = sin(a - 1.2);
      const u = x + 7.5 * b + i;
      const thick = i % 2 === 0;
      c.beginPath(); c.moveTo(x, -8);
      c.bezierCurveTo(x + i * 0.5, 9 + 3 * f, x - 9 * f, h * 0.34, x - 4 * b, h * 0.57);
      c.bezierCurveTo(x + 2.7 * b, h * 0.78, u + 8.6 * f, h - 9, u, h);
      finish(c, null, core + 'ec', thick ? 5.3 : 3.4);
      finish(c, null, vert(c, 0, h, edge, hue, edge), thick ? 3 : 1.3);
      disk(c, u, h, thick ? 2 : 1.4, '#eaffff');
      if (thick) glow(c, u, h, 9, hue, 0.4);
    }

    c.save(); c.translate(0, -5);
    c.scale(1 - 0.07 * wave, 1 + 0.09 * wave);
    const bell = shape(c, 'M-37 0 C-39 -18 -27 -39 -2 -39 C22 -40 38 -24 37 -1 C35 8 28 1 24 0 Q18 6 11 1 Q4 8 -4 2 Q-13 9 -21 1 Q-30 6 -37 0Z',
      ball(c, -12, -32, 46, stun ? '#c1ffff' : '#ffd7fd', edge, hue, core + 'e0', core + 'a0'), '#381851', 2.5);
    c.save(); c.clip(bell);
    for (let j = -2; j <= 2; j++) {
      c.beginPath();
      c.moveTo(-2, -40);
      c.quadraticCurveTo(j * 13, -31, j * 11.6 + 1, 4);
      finish(c, null, edge + '88', 2.1);
    }
    shape(c, 'M-37 0 C-32 -11 -31 -34 -8 -37 Q-26 -34 -28 -10 L-22 -15 L-24 0Z', '#fff0ff46');
    oval(c, -14, -30, 8.8, 2.9, '#fff0ffd3', null, 0, -0.5);
    disk(c, -24, -23.8, 2.4, '#ffffffdc');
    for (let j = -2; j <= 2; j++) {
      const x = j * 14;
      const y = -13 + 1.2 * j * j;
      oval(c, x, y, 4.2 - Math.abs(j) * 0.5, 5.8 - Math.abs(j) * 0.7, hue, core, 1.2, 0.29 * j);
      led(c, x, y, 2.7, edge, 0.5 + 0.36 * sin(t * 4 + j));
    }
    c.restore();
    shape(c, 'M-37 0 C-39 -17 -27 -39 -2 -39 Q25 -39 34 -15', null, edge, 1.8);
    shape(c, 'M-37 0 C-33 5 -28 0 -24 -2 Q-19 6 -13 -1 Q-6 7 0 0 Q7 7 13 0 Q19 6 25 -2 Q32 4 37 -1', null, edge, 3.6);
    shape(c, 'M-37 0 C-33 5 -28 0 -24 -2 Q-19 6 -13 -1 Q-6 7 0 0 Q7 7 13 0 Q19 6 25 -2 Q32 4 37 -1', null, '#fdedff', 1);
    c.restore();
    if (stun) frozen(c, 0, -18);
    c.restore();
  }

  function mine(c, t, stun) {
    start(c);
    if (stun) t = 0;
    const hue = stun ? '#29ccff' : '#ff4029';
    const tint = stun ? '#98ffff' : '#ffbb53';
    const pulse = 0.5 + 0.5 * sin(7 * t);
    glow(c, 0, 0, 48, hue, 0.14 + 0.12 * pulse);
    c.rotate(0.13 * sin(t * 1.5));
    for (let i = 0; i < 9; i++) {
      c.rotate(tau / 9);
      shape(c, 'M-4 19 L-2.6 31 L0 35 L2.6 31 L4 19Z', ramp(c, -4, 0, 4, 0, '#9bb3bc', steel, deep), ink, 1.5);
      panel(c, -5.2, 20, 10.4, 5.2, 1.2, '#172e4a', ink, 1.3);
      panel(c, -2.8, 28, 5.6, 3.6, 1.2, hue, ink, 0.9);
      disk(c, -0.8, 29.5, 0.95, tint);
    }
    disk(c, 0, 0, 23.2, ball(c, -9, -17, 41, '#b8ccce', '#45647e', '#142f49', '#0b1326'), ink, 2);
    streak(c, 0, 0, 21, 3.75, 4.93, '#d3efff', 1.2);
    streak(c, 0, 0, 21.3, 0.45, 2.12, hue + 'aa', 1.8);
    for (let i = 0; i < 6; i++) {
      c.save(); c.rotate(tau * i / 6);
      bolt(c, 0, 18.2, 2.3);
      c.rotate(PI / 6);
      wire(c, [0, 14, 0, 22], 1.2, ink);
      c.restore();
    }
    disk(c, 0, 0, 14.4, metal(c, -16, 16), ink, 1.6);
    disk(c, 0, 0, 11.7, stun ? deep : '#451125', ink, 1.3);
    if (stun) frozen(c, 0, 0);
    else {
      disk(c, 0, 0, 9.7, ball(c, -2.7, -4, 14, '#fffabd', hue, '#c51236', '#56052f'), hue, 1.1);
      wire(c, [-4.3, -4.3, 4.3, 4.3], 2.75, '#fff7b4');
      wire(c, [-4.3, 4.3, 4.3, -4.3], 2.75, '#fff7b4');
      glow(c, 0, 0, 17 + 12 * pulse, hue, 0.25 + 0.56 * pulse);
    }
    c.restore();
  }

  function eel(c, t, stun) {
    start(c);
    if (stun) t = 0;
    const hue = stun ? '#52c6ff' : '#ff593b';
    const edge = stun ? '#b1ffff' : '#ffc356';
    const fin = stun ? '#235899' : '#aa2451';
    const top = stun ? '#2069a7' : '#64315a';
    const a = sin(t * 6.2), b = sin(t * 6.2 - 1.5);
    glow(c, 30, -4, 38, hue, 0.18);
    c.save(); c.translate(-38, a * 7); c.rotate(-0.4 * b);
    shape(c, 'M2 0 Q-8 -14 -23 -17 Q-13 -6 -16 1 L-22 14 Q-11 12 2 0Z', vert(c, -17, 14, hue, fin, hue), ink, 1.8);
    shape(c, 'M-18 -14 L-2 -2 M-14 -7 L-3 -1 M-17 10 L-2 2', null, edge, 0.96);
    c.restore();
    shape(c, 'M-24 -6 L-36 -16 L-18 -13 L-23 -22 L-3 -15 L-10 -25 L6 -20 L15 -18 L8 -26 Q33 -24 42 -11 L23 -6Z', vert(c, -22, -9, hue, fin, deep), ink, 1.65);
    shape(c, 'M-8 -23 L4 -13 M11 -24 L22 -15 M-20 -19 L-9 -11', null, edge, 1.21);
    shape(c, 'M-3 9 L-14 21 L2 17 L-1 24 Q16 22 23 14Z', vert(c, 10, 23, fin, hue), ink, 1.55);
    c.beginPath();
    c.moveTo(-43, 7 * a);
    c.bezierCurveTo(-31, -8 + 7 * a, -20, -8 + 4 * b, -5, -12);
    c.bezierCurveTo(22, -20, 46, -21, 59, -1);
    c.bezierCurveTo(54, 8, 42, 17, 19, 17);
    c.bezierCurveTo(-10, 17, -10, 5 + 4 * b, -28, 7 + 7 * a);
    c.quadraticCurveTo(-38, 6 + 7 * a, -43, 7 * a);
    finish(c, vert(c, -16, 18, top, '#26304c', '#13273e', steel), ink, 2);
    c.save(); c.clip();
    shape(c, 'M-15 -12 Q35 -24 55 -9 L53 -5 Q29 -17 -15 -10Z', hue);
    shape(c, 'M-10 10 Q28 20 57 3 L49 21 H0Z', '#8aabc2');
    shape(c, 'M52 2 L61 0 L59 5 L53 8 L38 9 L28 4 L42 5 Z', ink, ink, 1.8);
    shape(c, 'M37 4 L40 8 L41 5 M45 4 L48 8 L49 3 M52 2 L54.5 6 L56 1 M41 10 L44 6 L46 10 M49 10 L52 6 L53 10', '#fff3d1');
    c.beginPath();
    c.moveTo(-40, a * 7); c.lineTo(-30, a * 7 - 2);
    c.lineTo(-24, b * 4 + 2); c.lineTo(-13, b * 4 - 4);
    c.lineTo(-17, b * 4 + 3); c.lineTo(-4, -5);
    c.lineTo(-6, 3); c.lineTo(9, -5);
    finish(c, null, hue, 3.4); finish(c, null, edge, 1.3);
    c.restore();
    for (let i = 0; i < 3; i++) {
      c.save(); c.translate(17 + 4.8 * i, 0);
      shape(c, 'M1 -8 Q-4 -1 0 5', null, ink, 2.1);
      shape(c, 'M2 -8 Q-3 -1 1 5', null, hue, 1.4);
      c.restore();
    }
    shape(c, 'M19 5 Q6 0 -9 13 Q-1 12 -5 19 Q14 16 19 5Z', vert(c, 3, 19, top, fin, hue), ink, 1.7);
    shape(c, 'M15 7 L-2 15 M11 7 L-3 11', null, edge, 0.85);
    shape(c, 'M30 -9 L47 -5 Q41 3 35 -1Z', ink, ink, 1.8);
    if (!stun) {
      shape(c, 'M33 -7 L44 -5 Q38 1 33 -7Z', edge);
      disk(c, 39, -4, 1.5, ink);
      glow(c, 39, -4.5, 12, hue, 0.74);
      for (let i = 0; i < 3; i++) {
        const x = i * 10 - 26;
        glow(c, x, i === 0 ? 7 * a : b * 3, 8, hue, 0.35 + 0.27 * sin(t * 9 + i * 3));
      }
    } else frozen(c, 35, -4);
    c.restore();
  }


  const reefs = [
    { deep: '#031222', face: '#0c3851', ledge: '#176977', edge: '#50c7b1', sprout: '#35f2c6', twig: '#ff9258', tip: '#fff2ac' },
    { deep: '#0e0e2e', face: '#2a2755', ledge: '#584a86', edge: '#a38de4', sprout: '#d89bff', twig: '#55d6ed', tip: '#aeffef' },
    { deep: '#090e20', face: '#22263e', ledge: '#7b3944', edge: '#e65e40', sprout: '#f36933', twig: '#ffae4d', tip: '#fff8a8' }
  ];

  function poly(c, points, ...colors) {
    c.beginPath();
    for (const p of points) c.lineTo(p[0], p[1]);
    c.closePath();
    finish(c, ...colors);
  }

  function nearer(points, a, b) {
    if (!points.length) return [];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const k = ((a[0] + b[0]) * dx + (a[1] + b[1]) * dy) / 2;
    const side = ([x, y]) => x * dx + y * dy - k;
    const output = [];
    let p = points[points.length - 1], d = side(p);
    for (const q of points) {
      const e = side(q);
      if ((d > 0) !== (e > 0)) {
        const u = d / (d - e);
        output.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
      }
      if (e <= 0) output.push(q);
      p = q; d = e;
    }
    return output;
  }

  function rock(c, rx, ry, seed, biome) {
    start(c);
    let state = (seed * 7919 + 11939) >>> 0;
    function rand() {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    const p = reefs[biome];
    const n = Math.round(14 + (rx + ry) / 25);
    const outline = [];
    for (let i = 0; i < n * 2; i++) {
      const a = i * PI / n + 0.6 * (rand() - 0.5) * PI / n;
      const r = 0.92 + 0.12 * rand();
      outline.push([rx * r * cos(a), ry * r * sin(a)]);
    }
    for (let i = 1; i < n; i++) {
      const [x, y] = outline[i];
      if (rand() < 0.36) continue;
      const h = 7 + rand() * 25;
      for (let j = -2; j <= 2; j++) {
        const u = x + j * 3, v = y + h * (1 - 0.32 * Math.abs(j));
        c.beginPath(); c.moveTo(u, y - 10);
        c.quadraticCurveTo(u - 6, v - 10, u + 2, v);
        finish(c, null, p.deep, 0.8 + rand() * 2);
        if (rand() < 0.33) disk(c, u + 2, v, 1 + rand(), p.edge + '88');
      }
    }

    poly(c, outline, p.deep, p.deep, 2.8);
    const centers = [[0, 0]];
    const count = 7 + Math.round(rx * ry / 3200);
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + 0.6 * rand(), r = Math.sqrt((i + 1) / count) * 0.91;
      centers.push([r * rx * cos(a), r * ry * sin(a)]);
    }
    c.save(); c.clip();
    for (const center of centers) {
      let cell = outline;
      for (const other of centers) {
        if (center !== other) cell = nearer(cell, center, other);
      }
      if (cell.length < 3) continue;
      const [cx, cy] = center;
      const inset = cell.map(([x, y]) => {
        const r = rand() * 0.25 + 0.67;
        return [cx + (x - cx) * r, cy + (y - cy) * r];
      });
      const top = Math.min(...cell.map(point => point[1]));
      const foot = Math.max(...cell.map(point => point[1]));
      const shade = top < -ry * 0.4 ? p.ledge : p.face;
      poly(c, cell, ramp(c, cx - 15, top, cx + 9, foot, shade, p.face, p.deep));
      for (let j = 0; j < cell.length; j++) {
        const k = (j + 1) % cell.length;
        const lit = cell[k][0] > cell[j][0];
        const shade = lit ? (top < -ry * 0.47 ? p.edge : p.ledge) : p.deep;
        c.save(); c.globalAlpha *= (lit ? 0.09 : 0.35) + 0.33 * rand();
        poly(c, [cell[j], cell[k], inset[k], inset[j]], shade);
        c.restore();
        if (lit && rand() > 0.55) wire(c, [...cell[j], ...cell[k]], 1.65, shade + '80');
      }
      for (let i = 0; i < 10; i++) {
        const x = cx + rand() * 46 - 23, y = cy + rand() * 40 - 20;
        oval(c, x, y, 0.2 + rand() * 2.9, 0.5 + rand() * 1.5, p.deep + '55', null, 0, -0.5);
      }
      poly(c, cell, null, p.deep + 'a8', 1.6);
      if (biome === 2 && rand() < 0.29) {
        for (let k = 0; k < Math.min(cell.length - 1, 2); k++) {
          const points = [...cell[k], ...cell[k + 1]];
          wire(c, points, 7, '#ec442228');
          wire(c, points, 2.6, '#ff4227ab');
          wire(c, points, 0.8, p.tip);
        }
      }
    }
    poly(c, outline, vert(c, -ry, ry, p.edge + '17', p.deep + '22', p.deep + 'ad', p.deep + 'ce', p.face + 'a2'));
    for (let i = 0; i < rx * ry / 45; i++) {
      const x = (rand() * 2 - 1) * rx;
      const y = (rand() * 2 - 1) * ry;
      const v = rand() * 1.2;
      if (v > 0.3) oval(c, x, y, v, v * 0.56, p.edge + '25');
    }
    c.restore();

    function branch(x, y, angle, depth, h, color) {
      const a = angle + (rand() - 0.5) * 0.51;
      const u = x + h * sin(a), v = y - h * cos(a);
      wire(c, [x, y, u, v], 0.6 + depth * 0.65, color);
      if (depth <= 0) {
        disk(c, u, v, 0.55 + rand() * 0.72, p.tip);
        return;
      }
      branch(u, v, a - 0.6 * rand() - 0.1, depth - 1, h * 0.8, color);
      branch(u, v, a + 0.6 * rand() + 0.1, depth - 1, h * 0.76, color);
    }
    function leaf(x, y, len, lean) {
      c.beginPath(); c.moveTo(x, y);
      c.bezierCurveTo(x + lean * 0.9 - 5, y - len * 0.5, x + lean * 0.5, y - len * 0.8, x + lean, y - len);
      c.bezierCurveTo(x + lean * 0.9 - 1, y - len * 0.5, x + lean * 0.7 + 7, y - len * 0.4, x, y);
      finish(c, vert(c, y - len, y, p.edge, p.ledge, p.face));
    }
    for (let i = n; i < n * 2; i++) {
      const [x, y] = outline[i], [u, v] = outline[(i + 1) % (2 * n)];
      const a = 0.5 * (x + u), b = 0.5 * (y + v);
      wire(c, [x, y, u, v], 2.6, p.ledge);
      if ((i + seed) % 4 === 1) {
        const color = vert(c, b - 27, b + 4, p.tip, p.twig, p.face);
        branch(a, b + 6, rand() - 0.5, 4, 7 + rand() * 4.1, color);
        branch(a, b + 5, 1.3 * rand() - 0.65, 3, 5 + rand() * 4.1, color);
      } else if (rand() > 0.35) {
        for (let j = -3; j < 4; j++) leaf(a, b + 5, 14 + rand() * 22, j * 5 + 2);
      }
      for (let j = 0; j < 9; j++) {
        const f = rand();
        const qx = x + (u - x) * f, qy = y + (v - y) * f + rand() * 6 - 1;
        const r = 1 + rand() * 4;
        oval(c, qx, qy, r * 1.36, r, vert(c, qy - r, qy + r, p.ledge, p.face));
        if (rand() < 0.4) {
          const h = 2 + rand() * 9;
          wire(c, [qx, qy, qx + 1, qy - h], 1.15, p.ledge);
          disk(c, qx + 1, qy - h, 0.6 + rand() * 1.45, p.sprout);
          glow(c, qx + 1, qy - h, 7 + rand() * 7, p.sprout, 0.18);
        }
      }
    }
    c.restore();
  }

  window.Art = Object.freeze({ sub, dock, beacon, jelly, mine, eel, rock });
})();
