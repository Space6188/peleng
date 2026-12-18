(() => {
  'use strict';
  const w = 1280, h = 720;
  const {sin, cos, PI, abs} = Math;
  const palettes = [
    {water: ['#036584', '#095373', '#03375b', '#022345', '#020f24'],
     sky: '#1fefec', sun: '#bffff6', shaft: '#60fbff', haze: '#078bb1', floor: '#078484',
     far: '#022d52', reef: '#021d3a', deep: '#020e23', rim: '#15747e',
     coral: '#ff705b', tip: '#ffda96', fern: '#108988', lights: '#67fff6'},
    {water: ['#334b94', '#2c367e', '#242663', '#17184a', '#0d0b2a'],
     sky: '#21c9ff', sun: '#b8eeff', shaft: '#9a8cff', haze: '#665fe1', floor: '#bd3da4',
     far: '#1d1b56', reef: '#14133f', deep: '#090727', rim: '#664eae',
     coral: '#ec4dca', tip: '#ffc1fb', fern: '#6c56c7', lights: '#68e9ff'},
    {water: ['#093956', '#113955', '#142b4b', '#18223d', '#180f29'],
     sky: '#128ca5', sun: '#cbe9ff', shaft: '#5bc6ec', haze: '#465878', floor: '#fa5020',
     far: '#151b37', reef: '#131530', deep: '#090c1e', rim: '#bc4328',
     coral: '#ff4813', tip: '#ffdb57', fern: '#9d3c36', lights: '#ff9632'}
  ];

  let seed;
  function rand(a = 0, b = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return a + (b-a)*seed/4294967296;
  }
  function layer(width, height, paint, zoom = 1) {
    const c = document.createElement('canvas');
    c.width = width*zoom;
    c.height = height*zoom;
    const g = c.getContext('2d');
    g.scale(zoom, zoom);
    paint(g);
    return c;
  }
  function ramp(gradient, colors) {
    colors.forEach((v, i) => gradient.addColorStop(i/(colors.length-1), v));
    return gradient;
  }
  const linear = (g, x, y, u, v, ...colors) => ramp(g.createLinearGradient(x, y, u, v), colors);
  function polygon(g, pts, color) {
    g.beginPath();
    g.moveTo(...pts[0]);
    for (let i = 1; i<pts.length; i++) g.lineTo(...pts[i]);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function glow(g, x, y, rx, ry, color) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    g.fillStyle = ramp(g.createRadialGradient(0, 0, 0, 0, 0, 1), [color, color.slice(0, 7)+'00']);
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function dot(g, x, y, r, color) {
    g.beginPath();
    g.arc(x, y, r, 0, 2*PI);
    g.fillStyle = color;
    g.fill();
  }

  function ceiling(g, p, X) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i<650; i++) {
      const d = rand()**1.85;
      const x = rand(-80, w+280), y = d*140-7, q = rand(12, 155)*(1-d*.8);
      const power = .07+.93*Math.exp(-((x-X)**2)/105000);
      const a = rand(.08, .51)*(1-d)**2.5*power;
      if (a<.009) continue;
      const dy = rand(2, 13)*(1-d);
      g.beginPath();
      g.moveTo(x-q*.6, y+dy*.5);
      g.bezierCurveTo(x-q*.19, y+dy, x-q*.26, y-dy, x, y);
      g.quadraticCurveTo(x+q*.17, y+dy, x+q*.44, y-dy*.3);
      g.quadraticCurveTo(x+q*.08, y+dy*1.25, x, y+dy*rand(.12, .6));
      g.quadraticCurveTo(x-q*.22, y-dy*.55, x-q*.6, y+dy*.5);
      g.globalAlpha = a;
      g.fillStyle = rand()<.4 ? p.sun : p.shaft;
      g.fill();
    }
    g.restore();
  }

  function rays(g, p, X, count) {
    for (let i = 0; i<count; i++) {
      const u = rand(-470, 410), from = X+u, to = from+u*.36-rand(238, 270);
      const s = rand(5, 60), length = rand(260, 860);
      const cone = linear(g, 0, 0, 0, length, p.shaft, p.shaft+'35', p.shaft+'00');
      g.globalAlpha = rand(.028, .198)*(1-abs(u)/510);
      polygon(g, [[from, 0], [from+s, 0], [to+1.5*s, length], [to, length]], cone);
    }
    g.globalAlpha = 1;
  }
  function water(g, p, X, width, b) {
    g.fillStyle = linear(g, 0, 0, 0, h, ...p.water);
    g.fillRect(0, 0, width, h+50);
    glow(g, X-206, 360, 560, 465, p.haze+'b0');
    glow(g, X-90, 65, 620, 470, p.sky+'82');
    glow(g, X, 0, 375, 235, p.sky+'ce');
    glow(g, X, -10, 152, 87, p.sun+'de');
    glow(g, 800, h, 870, 242, p.floor+'ae');
    glow(g, 180, h, 420, 187, p.floor+'64');
    if (b === 0) ceiling(g, p, X);
    if (b === 2) {
      g.fillStyle = linear(g, 0, 0, 0, 381, p.deep+'e6', p.deep+'80', p.deep+'00');
      g.fillRect(0, 0, width, 381);
    }
    g.globalCompositeOperation = 'screen';
    rays(g, p, X, b === 2 ? 9 : 58);
    g.globalCompositeOperation = 'source-over';
  }

  function fracture(pts, grain) {
    const line = [pts[0]];
    function split(x, y, u, v) {
      const l = Math.hypot(u-x, v-y);
      if (l<grain) {
        line.push([u, v]); return;
      }
      const q = rand(.31, .67), stretch = rand(-.154, .154);
      const nx = x+(u-x)*q+(v-y)*stretch, ny = y+(v-y)*q+(x-u)*stretch;
      split(x, y, nx, ny);
      split(nx, ny, u, v);
    }
    for (let i = 1; i<pts.length; i++) split(...pts[i-1], ...pts[i]);
    return line;
  }
  function crag(g, pts, base, edge, detail = 0, solid = false) {
    const line = fracture(solid ? pts.slice(0, -2) : pts, detail ? 6 : 11);
    polygon(g, solid ? line.concat(pts.slice(-2)) : line, base);
    if (!edge) return line;
    g.save();
    g.clip();
    for (let i = 1; i<line.length; i++) {
      const [x, y] = line[i-1], [u, v] = line[i];
      if (u-x+(v-y)*.4 < 0) continue;
      const l = rand(1, detail ? 28 : 12), lean = rand(-.35, .20);
      g.globalAlpha = rand(.08, .61);
      polygon(g, [[x-3, y], [u+2, v], [u+l*lean, v+l*.36], [x+l*lean, y+l]], edge);
      g.globalAlpha = rand(.24, .91);
      polygon(g, [[x-1, y], [u+1, v], [u, v+rand(.5, 3)], [x, y+1]], edge);
    }
    g.restore();
    return line;
  }
  function spire(g, x, y, width, height, base, edge) {
    const pts = [[x-width, 900]];
    let a = rand(-.3, .3);
    for (let side of [-1, 1]) {
      const points = [];
      for (let f of [0, .03, .35, .48, .65, .82, 1]) {
        const d = rand(.28, .65)+f*.48-(f === 0 ? .19 : 0);
        points.push([x+(d*side+a*f)*width, y+height*f]);
      }
      pts.push(...(side<0 ? points.reverse() : points));
    }
    pts.push([x+width, 900]);
    crag(g, pts, base, edge);
  }
  function skyline(g, p, width, cover) {
    for (let z = 0; z<2; z++) {
      const base = z ? p.far+'ae' : p.far+'6a';
      const edge = p.haze+'31';
      for (let x = -35; x<width+80; x += rand(65, 153)) {
        const y = rand(317, 520)+z*60+sin(x*.013)*47-(cover ? 80 : 0);
        spire(g, x, y, rand(44, 118), rand(140, 383), base, edge);
      }
    }
    glow(g, 760, 485, 580, 358, p.haze+'99');
    glow(g, 450, 710, 710, 321, p.floor+'38');
    glow(g, 1254, 714, 637, 278, p.floor+'49');
  }
  function arch(g, p, x, y, k) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    const line = crag(g, [
      [-350, 680], [-308, 294], [-259, 225], [-246, 182], [-191, 145], [-172, 99], [-109, 67],
      [-66, 33], [-21, 30], [4, 0], [19, 12], [23, -69], [40, -71], [48, -35], [96, -41], [107, -52],
      [140, -39], [160, -83], [191, -91], [218, -122], [263, -127], [270, -181], [319, -204], [346, -172],
      [358, -97], [407, -13], [410, 524], [187, 520], [160, 288], [141, 215], [111, 128], [55, 95],
      [29, 86], [15, 64], [-46, 86], [-68, 112], [-119, 141], [-157, 199], [-178, 271], [-189, 409], [-161, 595]
    ], linear(g, 0, -80, 0, 298, p.reef, p.far), p.haze+'69');
    brush(g, line, 9, p.far, .67);
    if (k>1.1) {
      for (let j = 1; j<line.length; j++) {
        const [u, v] = line[j];
        if (u>119 || u<-146 || v<66 || line[j-1][0]<u || rand()>.62) continue;
        const L = rand(16, 87)*(1-.68*cos(.024*u));
        const lean = rand(-.14, .11);
        const lum = rand()<.52;
        g.beginPath();
        g.moveTo(u, v-5);
        for (let i = 1; i <= 13; i++) {
          const s = L*i/13;
          g.lineTo(u+sin(s*.18)*1.6+s*lean, v+s);
        }
        g.lineWidth = rand(.65, 2.4);
        g.strokeStyle = linear(g, u, v, u, v+L, p.far, lum ? p.coral+'ae' : p.reef+'b9');
        g.stroke();
        if (lum) {
          const tip = u+sin(L*.18)*1.6+L*lean;
          glow(g, tip, v+L, 10, 10, p.coral+'67');
          dot(g, tip, v+L, 1.2, p.tip+'b8');
        }
      }
    }
    g.restore();
  }

  function brush(g, line, s, color, density) {
    g.fillStyle = color;
    for (let i = 1; i<line.length; i++) {
      const [x, y] = line[i];
      if (line[i-1][0]>x || rand()>density) continue;
      for (let j = 0; j<4; j++) {
        const d = rand(-5, 5), lean = rand(-.3, .7);
        const size = s*rand(.26, 1.9);
        g.beginPath();
        g.moveTo(x+d-2, y+2);
        g.quadraticCurveTo(x+d-2, y-size*.63, x+d+size*lean, y-size);
        g.quadraticCurveTo(x+d+4, y-size*.63, x+d+1, y+2);
        g.fill();
      }
    }
  }
  const vents = [[153, 412], [575, 512], [883, 369], [1325, 490], [1598, 415], [1820, 483]];
  function vent(g, p, x, y) {
    g.save();
    g.translate(x, y);
    glow(g, 0, 65, 194, 249, p.coral+'60');
    g.rotate(.16);
    for (let i = 0; i<22; i++) {
      const wy = rand(-263, -13), wx = rand(-.34, .34)*wy;
      const r = rand(22, 59)+abs(wy)*.11;
      glow(g, wx, wy, r, r*1.35, p.rim+'18');
    }
    g.rotate(-.16);
    for (let i = -1; i <= 1; i++) {
      const offset = rand(39, 77)*i, a = i ? rand(46, 125) : 0, s = rand(17, 34);
      const pts = [[-136+offset, 420], [offset-s*1.5, a+133], [offset-s, a+39], [offset-s*1.1, a+8],
        [offset-s*.79, a], [offset+s*.75, a], [offset+s, a+17], [offset+s*.87, a+49],
        [offset+s*1.3, a+101], [offset+143, 387], [offset+146, 445]];
      crag(g, pts, linear(g, 0, a, 0, a+101, p.rim, p.far, p.reef), p.rim+'aa');
      glow(g, offset, a, s*3, 98, p.coral+'49');
      glow(g, offset, a, s*1.7, 23, p.coral+'98');
      glow(g, offset, a, s*.92, 4, p.tip+'b5');
    }
    g.restore();
  }
  function embers(g, t, x, y, p) {
    for (let [vx, vy] of vents) {
      vx -= x*.253;
      vy -= y*.106;
      if (vx < -100 || vx > w+100) continue;
      for (let i = 0; i<23; i++) {
        const d = mod(t*(.14+.06*sin(i))+i*.3123, 1);
        const u = vx+sin(i+5*d)*(12+d*32)+d*41, v = vy-d*142;
        g.globalAlpha = .72*(1-d);
        dot(g, u, v, .5+.9*sin(i)**2, p.tip);
      }
    }
    g.globalAlpha = 1;
  }
  function cliffs(g, p, width, cover, b) {
    const base = linear(g, 0, 320, 0, 745, p.reef, p.far);
    if (cover) {
      arch(g, p, 950, 476, 1.07);
      const wall = crag(g, [[-10, 110], [128, 226], [178, 284], [201, 259], [255, 317], [300, 318],
        [318, 370], [360, 371], [380, 448], [485, 418], [495, 474], [565, 480], [606, 558], [676, 560],
        [711, 666], [794, 735], [799, 910], [-10, 910]], base, p.haze+'45');
      brush(g, wall, 14, p.reef, .54);
      crag(g, [[1220, -9], [1240, 127], [1286, 175], [1430, 202], [1450, -10]], p.reef, p.haze+'58');
    } else if (b === 1) {
      glow(g, 620, 470, 380, 328, p.floor+'b4');
      for (const [x, y, s] of [[443, 481, 46], [562, 530, 48], [633, 478, 54], [805, 422, 92]]) {
        spire(g, x, y, s, 207, p.far+'77', p.haze+'48');
      }
      arch(g, p, 680, 262, 1.52);
      arch(g, p, 1447, 402, 1.13);
      spire(g, 138, 402, 108, 235, base, p.haze+'72');
      glow(g, 617, 197, 712, 500, p.haze+'61');
      glow(g, 646, 466, 291, 233, p.floor+'46');
      glow(g, 1026, 400, 341, 443, p.haze+'47');
    } else {
      for (let x = 10; x<width+100; x += rand(205, 320)) {
        spire(g, x, rand(390, 578), rand(72, 138), rand(120, 250), base, p.haze+'60');
      }
      if (b === 0) arch(g, p, 872, 464, .95);
      if (b === 2) for (const [x, y] of vents) vent(g, p, x, y);
    }
    glow(g, cover ? 790 : 501, 678, 451, 280, p.floor+'86');
    glow(g, width-280, 673, 422, 238, p.floor+'76');
    const ridge = [[-30, 639]];
    for (let x = 0; x<width+154; x += rand(42, 89)) ridge.push([x, 636+cos(x*.012)*47+rand(-43, 47)]);
    ridge.push([width+154, 883], [-43, 883]);
    const line = crag(g, ridge, p.reef, p.rim+'61', 1, true);
    brush(g, line, 14, p.reef, .65);
  }

  function kelp(g, p, x, y, size, lean, dark = false) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    const col = dark ? p.deep : p.reef;
    for (let i = 0; i<8; i++) {
      const len = rand(.45, 1.14), span = rand(.031, .085), phase = rand(0, 6);
      const dx = lean*rand(.66, 1.35)+rand(-.53, .53);
      const turns = rand(5, 14);
      const left = [], right = [], middle = [];
      for (let j = 0; j <= 32; j++) {
        const f = j/32;
        const u = f*dx+.102*f*sin(turns*f+phase)+.066*sin(turns*f);
        const v = -f*len+.046*f*cos(turns*f+phase);
        const d = span*(.14+sin(f*PI))*(.73+.27*cos(21*f+phase))*(1-f**12);
        left.push([u-d, v]);
        right.push([u+d, v]);
        middle.push([u, v]);
      }
      polygon(g, [...left, ...right.reverse()], linear(g, 0, 0, 0, -len, col, dark ? p.deep : p.fern, col));
      polygon(g, [...left, ...middle.reverse()], linear(g, 0, 0, 0, -len, col, p.deep+'77', p.fern+'4c'));
    }
    g.restore();
  }

  function fan(g, p, x, y, size, angle, dim = false) {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(size/100, size/100);
    const hue = dim ? p.fern : p.coral;
    const gradient = linear(g, 0, 0, 0, -100, p.reef, hue, dim ? p.fern : p.tip);
    if (!dim) glow(g, 0, -51, 87, 68, hue+'28');
    g.lineCap = 'round';
    g.lineJoin = 'round';
    function limb(u, v, a, len, depth) {
      const ex = u+sin(a)*len, ey = v-cos(a)*len;
      g.beginPath();
      g.moveTo(u, v);
      g.quadraticCurveTo((ex+u)*.5+rand(-len, len)*.16, (ey+v)*.5, ex, ey);
      g.strokeStyle = gradient;
      g.lineWidth = .85+depth**2*.133;
      g.stroke();
      if (depth === 0) {
        if (!dim && rand()<.4) dot(g, ex, ey, rand(.63, 1.45), p.tip);
        return;
      }
      limb(ex, ey, a*.83+rand(-.3, .3), len*rand(.66, .93), depth-1);
      const side = rand()<.5 ? 1 : -1;
      limb(ex, ey, a*.88+side*rand(.39, 1.01), len*rand(.66, .91), depth-1);
      if (depth>2 && rand()<.4)
        limb(ex, ey, a*.84-side*rand(.46, .79), len*rand(.48, .83), depth-2);
    }
    for (let j = -2; j <= 2; j++) {
      limb(j, 0, j*.57+rand(-.2, .2), rand(18, 30), 5);
    }
    g.restore();
  }
  function sponges(g, p, x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    for (let i = -3; i <= 3; i++) {
      const height = rand(.45, 1.05), ex = i*rand(.107, .193), r = rand(.067, .122), base = ex*.27;
      const tint = i%2 ? p.fern : p.rim;
      const gradient = linear(g, base, 0, ex, -height, p.deep, tint, p.lights);
      g.fillStyle = gradient;
      g.beginPath();
      g.moveTo(base-r*.43, 0);
      g.quadraticCurveTo(ex-r*1.13, -height*.4, ex-r, -height);
      g.lineTo(ex+r, -height);
      g.quadraticCurveTo(ex+r*.83, -height*.37, base+r*.54, 0);
      g.fill();
      g.beginPath();
      g.ellipse(ex, -height, r, r*.44, ex, 0, 2*PI);
      g.fillStyle = p.deep;
      g.fill();
      g.lineWidth = .018;
      g.strokeStyle = p.lights;
      g.stroke();
      glow(g, ex, -height, r*2, r*1.6, p.lights+'60');
    }
    g.restore();
  }
  function crystal(g, p, x, y, size) {
    for (let i = -3; i <= 3; i++) {
      const l = size*rand(.45, 1.05), a = i*rand(.1, .32), u = x+sin(a)*l, v = y-cos(a)*l;
      const width = l*rand(.09, .23);
      polygon(g, [[x-width, y], [u-width, v+width], [u, v], [u+width, v+width], [x+width, y]],
        linear(g, x, y, u, v, p.deep, p.reef, p.coral));
      polygon(g, [[x-width, y], [u-width, v+width], [u, v], [x, y]],
        linear(g, x, y, u, v, p.deep, p.rim, p.tip));
    }
    glow(g, x, y-size*.67, size, size*.8, p.coral+'51');
  }
  function front(g, p, width, cover, volcano) {
    if (cover) {
      const ledge = crag(g, [[1146, -7], [1178, 29], [1220, 42], [1224, 100], [1259, 127], [1286, 195],
        [1310, -7]], p.deep, p.rim, 1);
      g.save();
      g.translate(0, -5);
      g.scale(1, -1);
      brush(g, ledge.map(([x, y]) => [x, -y]), 21, p.deep, .93);
      g.restore();
      g.save();
      g.translate(0, 38);
      g.scale(1, -1);
      kelp(g, p, 1237, 3, 155, -.22, true);
      kelp(g, p, 1188, 29, 79, -.56, true);
      g.restore();
      crag(g, [[-3, 237], [31, 267], [43, 380], [91, 410], [98, 482], [194, 550], [223, 620], [269, 653],
        [346, 655], [406, 667], [471, 727], [-3, 745]], p.reef, p.rim, 1);
      crag(g, [[930, 735], [1018, 660], [1082, 633], [1099, 553], [1179, 545], [1186, 452], [1235, 430],
        [1260, 355], [1300, 337], [1318, 758]], p.reef, p.rim, 1);
      kelp(g, p, 1260, 450, 189, -.16);
      kelp(g, p, 1192, 542, 131, -.19);
      fan(g, p, 1192, 551, 109, -.66, true);
      fan(g, p, 1239, 461, 100, -.46);
      fan(g, p, 1100, 621, 107, -.76);
      fan(g, p, 1070, 635, 85, -.45, true);
      sponges(g, p, 1160, 562, 40);
      fan(g, p, 210, 599, 110, .43, true);
      kelp(g, p, 53, 513, 173, -.26);
      fan(g, p, 99, 517, 89, .19);
      glow(g, 1205, 543, 245, 219, p.haze+'42');
    }
    const ridge = cover ? [
      [-10, 373], [40, 397], [36, 484], [73, 505], [102, 570], [204, 580], [216, 626], [278, 636],
      [293, 665], [346, 647], [406, 669], [455, 676], [468, 709], [552, 692], [627, 725],
      [734, 740], [874, 707], [921, 692], [971, 681], [982, 648], [1052, 625], [1099, 627],
      [1137, 585], [1201, 570], [1231, 491], [1292, 451]
    ]: [[-10, 135]];
    if (!cover) for (let x = 0; x<width+100; x += rand(29, 82)) {
      ridge.push([x, 159+sin(x*.029)*16+cos(x*.008)*33+rand(-16, 17)]);
    }
    const yBottom = cover ? 775 : 253;
    ridge.push([width+36, yBottom], [-15, yBottom]);
    if (!cover) for (let i = 1; i<ridge.length-2; i++) {
      const [x, y] = ridge[i];
      if (rand()<.4) kelp(g, p, x, y+11, rand(45, 99), rand(-.5, .5));
      if (rand()<.41) fan(g, p, x, y+9, rand(41, 88), rand(-.76, .76), true);
      if (volcano && rand()<.3) crystal(g, p, x, y+7, rand(51, 110));
    }
    const line = crag(g, ridge, linear(g, 0, cover ? 536 : 60, 0, yBottom, p.reef, p.deep, p.deep), p.rim, 1, true);
    brush(g, line, 9, p.deep, .27);
    for (let i = 1; i<line.length; i++) {
      const [x, y] = line[i];
      if (yBottom-y<15 || line[i-1][0]>x || x >= width || rand()>.42)continue;
      const s = rand(.5, 2);
      if (rand()<.38) {
        glow(g, x, y, 23*s, 16*s, p.lights+'29');
        dot(g, x, y, s, p.lights);
        for (let j = 0; j<4; j++)dot(g, x+rand(-12, 12), y+rand(-8, 8), s*.5, p.lights+'aa');
      }else{
        dot(g, x, y+rand(2, 12), s*2, p.fern+'80');
      }
    }
    if (cover) {
      kelp(g, p, 1254, 606, 202, -.24, true);
      kelp(g, p, 1103, 707, 107, -.18, true);
      kelp(g, p, 49, 644, 192, .01, true);
      fan(g, p, 1196, 638, 118, -.18);
      fan(g, p, 1210, 676, 95, .65, true);
      fan(g, p, 1028, 665, 49, -.41);
      fan(g, p, 233, 657, 87, .47);
      fan(g, p, 445, 707, 54, -.58, true);
      sponges(g, p, 940, 696, 44);
      sponges(g, p, 274, 667, 42);
      sponges(g, p, 1266, 694, 83);
      kelp(g, p, 338, 739, 92, -.1, true);
      kelp(g, p, 1183, 745, 92, -.47, true);
    }else{
      for (let i = 1; i<ridge.length-2; i++) {
        const [x, y] = ridge[i];
        if (rand()<.24) fan(g, p, x, y+10, rand(37, 76), rand(-.6, .6));
        else if (rand()<.21) { sponges(g, p, x, y+13, rand(26, 59)); glow(g, x, y+14, 21, 11, p.deep); }
        else if (rand()<.48) kelp(g, p, x, y+44, rand(46, 102), rand(-.62, .62), true);
        if (volcano && rand()<.33) { crystal(g, p, x, y+12, rand(30, 72)); glow(g, x, y+13, 29, 17, p.deep); }
      }
    }
  }

  function fish(g, x, y, size, dir, t) {
    g.save();
    g.translate(x, y);
    g.scale(size*dir, size);
    g.beginPath();
    g.moveTo(.52, 0);
    g.quadraticCurveTo(.33, -.17, .1, -.15);
    g.lineTo(-.12, -.23);
    g.lineTo(-.1, -.121);
    g.quadraticCurveTo(-.25, -.11, -.36, -.03);
    const length = -.52+.06*sin(t*5.2);
    g.lineTo(length, -.14);
    g.lineTo(-.47, 0);
    g.lineTo(length, .14);
    g.lineTo(-.36, .02);
    g.quadraticCurveTo(-.12, .11, -.13, .185);
    g.lineTo(.04, .12);
    g.quadraticCurveTo(.29, .16, .52, 0);
    g.fill();
    g.restore();
  }
  function shoal(g, p, x, y, k, count, dir, t, alpha) {
    g.fillStyle = p.reef;
    g.globalAlpha = alpha;
    for (let i = 0; i<count; i++) {
      const u = sin(13.487*i+6.46)*93+cos(i*9.38)*66;
      const v = cos(i*1.655)*sin(i*.331)*46+sin(i*4.3+t*.72)*5;
      fish(g, x+u*k+sin(i+t)*k*4, y+k*(v-u*.14),
           k*(16+sin(i*5.301)*6), dir, t+i);
    }
    g.globalAlpha = 1;
  }
  function manta(g, p, x, y, size, t) {
    g.save();
    g.translate(x, y+sin(t*.72)*8);
    g.scale(size, size);
    g.rotate(-.08);
    g.globalAlpha = .74;
    const flutter = sin(t*1.31);
    g.fillStyle = linear(g, 0, -32, 0, 42, p.far, p.reef);
    g.beginPath();
    g.moveTo(-24, 1);
    g.bezierCurveTo(-2, 3, 4, -33, 55, -38-flutter*15);
    g.quadraticCurveTo(27, -17, 31, 0);
    g.lineTo(42, 4);
    g.bezierCurveTo(68, 11, 101, 21+flutter*6, 135, 13+flutter*3);
    g.quadraticCurveTo(105, 23+flutter*6, 37, 5);
    g.quadraticCurveTo(20, 7, 23, 17);
    g.quadraticCurveTo(35, 33+flutter*11, 66, 34+flutter*18);
    g.quadraticCurveTo(11, 45+flutter*3, -12, 16);
    g.lineTo(-28, 9);
    g.quadraticCurveTo(-36, 10, -40, 4);
    g.lineTo(-30, 6);
    g.lineTo(-34, 1);
    g.lineTo(-38, -2);
    g.closePath();
    g.fill();
    g.restore();
  }

  const mod = (a, n) => ((a%n)+n)%n;
  function particulate(g, bank, p, t, x, y) {
    for (const f of bank.dust) {
      const px = mod(f.x+t*f.v-x*f.z+8*sin(f.y+t*.36), w+20)-10;
      const py = mod(f.y-t*f.r*5-y*f.z, h+20)-10;
      const fade = bank.cover ? Math.min(1, Math.max(.5, (px-290)/358)) : 1;
      g.globalAlpha = f.a*(.76+.24*sin(t*.71+f.x))*fade;
      if (f.r>1.3) {
        const d = f.r*19;
        g.drawImage(bank.spark, px-d*.5, py-d*.5, d, d);
      }else{
        dot(g, px, py, f.r, p.sun);
      }
    }
    g.globalAlpha = 1;
  }
  function prepare(b, cover) {
    seed = 4975+73*b;
    const p = palettes[b];
    const X = cover ? 975 : [808, 509, 900][b];
    const bg = cover ? w : 1490, mid = cover ? w : 1940, near = cover ? w : 3020;
    const waterLayer = layer(bg, h+48, g => water(g, p, X, bg, b));
    const mountain = layer(bg, h+48, g => skyline(g, p, bg, cover));
    const reef = layer(mid, 835, g => cliffs(g, p, mid, cover, b));
    const edge = layer(near, cover ? h : 250, g => front(g, p, near, cover, b === 2), cover ? 1.5 : 1);
    const beams = layer(w, h, g => rays(g, p, X, 20));
    const spark = layer(58, 58, g => {
      glow(g, 29, 29, 29, 29, p.lights+'31');
      glow(g, 29, 29, 12, 12, p.lights+'55');
      dot(g, 29, 29, 3.3, p.sun);
    });
    const dust = Array.from({length: cover ? 252 : 168}, () => ({
      x: rand(-10, w+10), y: rand(-10, h+10), r: .34+rand()**3*1.72,
      v: rand(-2, 7), a: rand(.16, .88), z: rand(.23, .89)
    }));
    const shade = layer(w, h, g => {
      if (cover) {
        g.fillStyle = linear(g, 0, 0, 842, 14, '#011324c4', '#021830ac', '#02153180', '#011c3200');
        g.fillRect(0, 0, w, h);
      }
      g.fillStyle = ramp(g.createRadialGradient(642, 330, 281, 640, 351, 774), [
        p.deep+'00', p.deep+'08', p.deep+(cover ? '40' : '81')
      ]);
      g.fillRect(0, 0, w, h);
      if (!cover) {
        g.fillStyle = linear(g, 0, 0, 0, h, p.deep+'57', p.deep+'24', p.deep+'37');
        g.fillRect(0, 0, w, h);
      }
    });
    return {b, cover, waterLayer, mountain, reef, beams, edge, spark, dust, shade};
  }

  let scene;
  function draw(g, b, t, x = 0, y = 0, cover = false) {
    if (!scene || scene.b !== b || scene.cover !== cover) {
      if (scene) {
        for (const canvas of [scene.waterLayer, scene.mountain, scene.reef, scene.beams,
          scene.edge, scene.spark, scene.shade]) canvas.width = 0;
      }
      scene = prepare(b, cover);
    }

    const p = palettes[b];
    x = cover ? 0 : Math.max(0, Math.min(x, 2480));
    y = cover ? 0 : Math.max(0, Math.min(y, 863));
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();

    g.drawImage(scene.waterLayer, -x * .017, -y * .028);
    g.drawImage(scene.mountain, -x * .071, -y * .042);
    g.globalAlpha = (b === 2 ? .29 : .6) + .19 * cos(t * .5);
    g.drawImage(scene.beams, sin(t * .361) * 36 - x * .029, 0);
    g.globalAlpha = 1;

    const swimX = (u, speed) => mod(u + 300 - t * speed - x * .18, 1880) - 300;
    manta(g, p, swimX(cover ? 666 : 953, 14), 159 + sin(t * .19) * 23 - y * .049, cover ? .88 : .69, t);
    shoal(g, p, swimX(cover ? 702 : 818, 8), 206 + sin(t * .33) * 17 - y * .051, .52, 16, -1, t, .49);
    shoal(g, p, swimX(cover ? 1137 : 367, -10), 147 + cos(t * .42) * 6 - y * .042, .72, 17, 1, t, .54);

    g.drawImage(scene.reef, -x * .253, -y * .106);
    if (b === 2) embers(g, t, x, y, p);
    shoal(g, p, swimX(cover ? 716 : 1277, -17), 502 + cos(t * .39) * 13 - y * .095, .93, 21, 1, t, .77);
    shoal(g, p, swimX(cover ? 94 : 427, 11), 396 + sin(t * .31) * 18 - y * .056, .55, 10, -1, t, .63);

    if (cover) g.drawImage(scene.edge, 0, 0, w, h);
    else g.drawImage(scene.edge, -x * .682, h - 250 + 51 - y * .059);
    g.drawImage(scene.shade, 0, 0);
    particulate(g, scene, p, t, x, y);
    g.restore();
  }
  window.Ocean = {draw};
})();
