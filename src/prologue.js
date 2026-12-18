(() => {
  'use strict';
  const {sin, cos, PI, exp, pow, abs, min, max} = Math;
  const tau = PI * 2;
  const dark = '#041226', ice = '#bdf7ff', amber = '#ffcb67';
  const cache = new Map();
  const unit = u => min(1, max(0, u));
  const smooth = v => { const u = unit(v); return u*u*(3 - 2*u); };
  const mod = (x, n) => ((x % n) + n) % n;
  function noise(seed) {
    return (a = 0, b = 1) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return a + (b - a) * seed / 4294967296;
    };
  }
  function plate(id, w, h, draw) {
    if (!cache.has(id)) {
      const buf = document.createElement('canvas');
      buf.width = w; buf.height = h;
      const c = buf.getContext('2d');
      c.lineCap = c.lineJoin = 'round';
      draw(c);
      cache.set(id, buf);
    }
    return cache.get(id);
  }
  function place(c, x, y, s, a, paint) {
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(a);
    paint(c);
    c.restore();
  }
  function ramp(gr, colors) {
    colors.forEach((v, i) => gr.addColorStop(i / (colors.length - 1), v));
    return gr;
  }
  const linear = (c, x, y, u, v, ...colors) => ramp(c.createLinearGradient(x, y, u, v), colors);
  const vert = (c, a, b, ...colors) => linear(c, 0, a, 0, b, ...colors);
  const grad = (c, x, y, r, ...colors) => ramp(c.createRadialGradient(x, y, 0, x, y, r), colors);
  function paint(c, fill, line, width = 1) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(); }
  }
  function box(c, x, y, w, h, fill) {
    c.fillStyle = fill; c.fillRect(x, y, w, h);
  }
  function circle(c, x, y, r, ...colors) {
    c.beginPath(); c.arc(x, y, r, 0, tau);
    paint(c, ...colors);
  }
  function polygon(c, pts, ...colors) {
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, y);
    c.closePath(); paint(c, ...colors);
  }
  function line(c, pts, color, width = 1) {
    c.beginPath();
    for (let k = 0; k < pts.length; k += 2) c.lineTo(pts[k], pts[k+1]);
    paint(c, null, color, width);
  }
  function path(c, data, fill, stroke, w = 1) {
    const p = new Path2D(data);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(p); }
    return p;
  }
  function glow(c, x, y, w, h, rgb, a = 1) {
    if (a <= 0) return;
    c.save(); c.translate(x, y); c.scale(w, h);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a;
    box(c, -1, -1, 2, 2, grad(c, 0, 0, 1, rgb, rgb + '5d', rgb + '0e', rgb + '00'));
    c.restore();
  }
  function speck(c, x, y, r, color, intensity) {
    circle(c, x, y, r, color);
    glow(c, x, y, 8*r, 8*r, color, intensity);
    circle(c, x, y, 0.6*r, '#fffefa');
  }

  function clouds(c) {
    const rand = noise(1258);
    box(c, 0, 0, 1472, 470, vert(c, 0, 370, '#071330', '#1d3056', '#47698d', '#86acae'));
    glow(c, 465, 256, 485, 282, '#86b6fe', 0.55);
    glow(c, 937, 329, 637, 131, '#ed9865', 0.34);
    for (const [y, color, density] of [[225,'#1f3a5b',0.25],[160,'#15274b',0.48],[77,'#0c1937',0.8],[5,'#07132a',1]]) {
      for (let i = 0; i < 104; i++) {
        const x = rand(-80,1552), height = rand(19,86);
        const cy = y + 34*sin(x * 0.009 + y) + 0.04*abs(x-455) - 0.4*height;
        c.save(); c.translate(x, cy); c.scale(rand(70, 260), height);
        c.globalAlpha = rand(0.39, 0.93)*density;
        const tint = grad(c, 0, -0.5, 1.5, color, color, color+'ed', color+'00');
        box(c, -1.5,-2,3,3,tint);
        c.restore();
      }
    }
    const bank = noise(707);
    for(let i=0;i<64;i++){
      const x=bank(20,1440),y=108+41*cos(x/93)+28*sin(x/179)+bank(-36,27);
      c.save(); c.translate(x,y); c.scale(bank(64,232),bank(28,92));
      box(c,-1,-1.62,2,2.4,grad(c,0,-0.43,1,'#0c173155','#12213d69','#314c7039','#47678900'));
      c.restore();
    }
    for (let i = 0; i < 70; i++) {
      const x = rand(0,1600), y = rand(41,259), height = rand(80, 320);
      const tint = vert(c, y, y+height, '#28446a00', '#15335b22', '#19305100');
      polygon(c, [[x,y],[x+rand(8,160),y],[x-height*0.32,y+height],[x-height*0.45,y+height]], tint);
    }
    for (let j = 0; j < 3; j++) {
      const ridge = [[-20,420]];
      let h = 0;
      for (let x = -20; x < 1500; x += 8) {
        const d = unit(abs(x-535)/450);
        h = h*0.875 + rand(-9,9);
        ridge.push([x, 347 + 14*j - d*(43 + 18*sin(x*0.021 + j)) + h*d]);
      }
      ridge.push([1500,420]);
      polygon(c, ridge, ['#253d6085','#183359c2','#102848'][j]);
    }
    for (let i = 0; i < 240; i++) {
      const x = rand(0,1440), y = rand(113,325);
      const w = rand(8,122);
      polygon(c, [[x,y],[x+w*0.7,y-rand(0,6)],[x+w,y-2],[x+w*0.25,y+1]], '#b6daff0d');
    }
    box(c, 0, 311, 1472, 68, vert(c, 311, 379, '#688ead00', '#a8d7e241', '#5486a5a0'));
  }

  function discharge(c) {
    const rand = noise(5019);
    function branch(x, y, u, v, depth) {
      const points = [x, y];
      const n = Math.round(Math.hypot(u-x, v-y) / 6);
      let swing = 0;
      for (let k = 1; k < n; k++) {
        const d = k / n;
        swing = swing*0.83 + rand(-8,8);
        const px = x+(u-x)*d + swing * sin(PI*d);
        const py = y+(v-y)*d + rand(-3,3);
        points.push(px, py);
        if (depth && k % 9 === 0 && k < n-2) branch(px,py,px+rand(-130,100),py+rand(32,105),depth-1);
      }
      points.push(u, v);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const [width, alpha] of [[31,0.07],[14,0.19],[5.5,0.44],[2,1]]) {
        c.globalAlpha = alpha*(depth === 2 ? 1 : depth === 1 ? 0.55 : 0.32);
        line(c, points, width > 2 ? '#5d96ff' : '#efffff', width*(0.29+depth*0.35));
      }
      c.restore();
    }
    branch(490,-15,352,160,2);
    branch(352,160,396,144,0);
    branch(396,144,269,339,2);
    glow(c,495,15,327,154,'#95c2ff',0.82);
    glow(c,273,334,239,68,'#b8e3ff',0.83);
    glow(c,345,181,429,277,'#6eb4ff',0.4);
  }

  function cliff(c, points, seed) {
    const rand = noise(seed);
    const edge = [];
    function step(x,y,u,v) {
      if (Math.hypot(x-u,y-v)<6) { edge.push([u,v]); return; }
      const q = rand(-0.2,0.2), mx=(x+u)/2+(v-y)*q, my=(y+v)/2+(x-u)*q;
      step(x,y,mx,my); step(mx,my,u,v);
    }
    edge.push(points[0]);
    for (let i=1;i<points.length;i++) step(...points[i-1],...points[i]);
    polygon(c, [...edge,[points.at(-1)[0],550],[points[0][0],550]], vert(c,285,485,'#163050','#091832','#051327'), dark, 2);
    c.save(); c.clip();
    for (let i=1;i<edge.length;i++) {
      const [x,y]=edge[i-1], [u,v]=edge[i];
      const h=rand(7,84);
      const tint=vert(c,y,y+h,v<y?'#517a9596':'#06162bda','#09244816');
      polygon(c, [[x,y],[u,v],[u-h*0.27,v+h],[x-rand(1,0.56*h),y+h*rand(0.4,1.3)]],tint);
      if (u>x) line(c,[x,y,u,v],'#7db1c3ac',rand(0.5,2));
    }
    c.restore();
  }

  function headland(c) {
    cliff(c, [[485,478],[595,405],[658,386],[694,326],[739,311],[815,306],[936,318],[980,376],[1041,375],[1080,415],[1233,494]],90);
    cliff(c, [[870,466],[923,366],[973,348],[1033,364],[1057,398],[1099,394],[1125,446],[1184,461],[1269,483]],911);
    const rng = noise(512);
    for (let i=0;i<4;i++) {
      const x=856 + 35*i, y=303+2*i;
      line(c,[x,y,x,y-31],dark,3);
      if(i) {
        c.beginPath();c.moveTo(x-35,y-30);c.quadraticCurveTo(x-19,y-22,x,y-32);
        paint(c,null,dark,1.5);
      }
    }
    path(c,'M806 306 L806 263 L880 263 L900 280 L900 311Z','#132b46',dark,2);
    path(c,'M814 262 L878 262 V307 H814Z','#375267');
    path(c,'M804 267 L823 245 L878 245 L900 267Z','#632d39',dark,3);
    line(c,[822,246,875,246],'#ae7763',2);
    for (let i=0;i<4;i++) {
      const x=828+16*i;
      box(c,x,274,11,17,dark);
      box(c,x+2,277,7,10,i===2?'#385870':amber);
      line(c,[x+5,275,x+5,290],dark,1);
      if(i!==2)glow(c,x+6,282,19,21,'#ffaa44',0.43);
    }
    path(c,'M809 307 L914 307 L928 321 L808 317Z',dark);
    for (let x=694;x<=820;x+=16) line(c,[x,318,x,295],dark,2);
    line(c,[693,296,821,296],dark,2);
    line(c,[693,305,821,305],dark,1.25);
    for (let i=0;i<55;i++){
      const x=rng(897,959),h=(x-897)*0.45;
      line(c,[x,317+h,x-rng(3,14),308+h-rng(0,14)],'#0b2035',2);
    }
    c.translate(776,0);
    path(c,'M-63 315 V298 H63 V315Z', '#213551', dark,2);
    path(c,'M-53 297 V287 H53 V297Z', '#496579', dark,2);
    const hull=path(c,'M-50 287 L-28 151 H28 L50 287Z', linear(c,-38,0,42,0,'#9cc5d2','#789ab1','#425878','#0e2441'),dark,2);
    c.save(); c.clip(hull);
    const stripe=linear(c,-42,0,39,0,'#ff8150','#e34932','#812636','#431a2c');
    for (const y of [142,219,279]) box(c,-60,y,126,y===142?44:31,stripe);
    for (let i=0;i<78;i++) {
      const x=rng(-44,44),y=rng(151,290);
      line(c,[x,y,x+rng(-6,11),y],'#07162f35',rng(0.6,2.4));
    }
    line(c,[-49,287,-27,154],'#c6f2ff86',3.3);
    line(c,[19,185,29,276],'#14283c',2);
    c.restore();
    path(c,'M-14 287 V265 A12 12 0 0 1 10 265 V287Z',dark,'#7794a7',1.5);
    box(c,-11,265,17,22,'#1e2e43');
    circle(c,2,276,1.5,amber);
    for(const y of [199,233]) {
      box(c,-11,y,12,19,dark);box(c,-9,y+3,8,12,amber);
      line(c,[-6,y,-6,y+18],dark,1.5);
      glow(c,-5,y+8,26,26,'#ff9742',0.42);
    }
    path(c,'M-40 145 L-28 161 L28 161 L40 145Z','#112040',dark,2);
    box(c,-46,139,92,9,dark);box(c,-46,138,92,3,'#628b9f');
    for(let i=0;i<12;i++)line(c,[-44+i*8,139,-44+i*8,122],dark,2);
    line(c,[-45,122,45,122],dark,3);
    box(c,-25,93,50,45,'#0e203a');
    box(c,-21,96,42,35,vert(c,96,132,'#f67926','#ffeaaa','#ff9623'));
    for (let i=-1;i<=1;i++)box(c,i*14-1.6,92,3.2,44,'#432933');
    box(c,-30,90,60,8,dark);
    path(c,'M-32 89 Q-26 72 -4 68 L0 60 L4 68 Q26 72 32 89Z',linear(c,-25,0,31,0,'#dd6635','#842938','#100d23'),dark,2);
    line(c,[-28,84,-20,75,-3,69],'#ffc78195',2);
    line(c,[0,68,0,49],dark,4);
    circle(c,0,49,4,'#532432');
    line(c,[0,48,0,38],dark,1.8);
    circle(c,-1,114,10,'#fffada');
    glow(c,-3,114,101,93,'#ffaf3e',0.57);
    glow(c,-3,114,47,37,'#ffe765',0.78);
  }


  function vessel(c) {
    c.translate(185,178);
    const gunmetal = '#182f47';
    for (const [x,y] of [[-124,-58],[121,-58]]) {
      line(c,[x,y,x,-10],dark,3);
      line(c,[x-9,y+8,x+9,y+8],dark,2);
    }
    line(c,[-125,-48,19,-125,121,-49],dark,1.3);
    line(c,[-125,-49,-56,-118,-3,-101],dark,1);
    line(c,[-54,-115,-43,-85,-65,-63],dark,2);
    line(c,[-127,-41,-102,-79,-39,-91],dark,6);
    line(c,[-120,-42,-95,-74,-33,-87],'#ce651c',4);
    line(c,[-94,-74,-34,-86],amber,1);
    line(c,[-114,-38,-102,-81,-32,-86],dark,1);
    box(c,-51,-79,19,43,dark);
    box(c,-48,-74,14,24,'#98352a');
    box(c,-49,-68,15,7,'#f3a955');
    path(c,'M-69 -20 L-62 -54 L5 -54 L6 -29Z',gunmetal,dark,2);
    box(c,-42,-55,21,21,'#c14722');
    box(c,-108,-43,27,19,'#485764');
    line(c,[-89,-45,-89,-23,-72,-23,-72,-47],dark,2);
    path(c,'M-21 -31 L-18 -62 L-1 -63 L-1 -77 L60 -77 L60 -42 L73 -29Z',
      linear(c,-8,-21,49,-75,'#344a66','#a6b0b4'),dark,2);
    line(c,[12,-85,17,-135],dark,4);
    line(c,[28,-81,17,-135,6,-85],dark,2);
    line(c,[3,-111,32,-111],dark,2.1);
    line(c,[-4,-105,39,-105],dark,3);
    line(c,[35,-87,38,-131],dark,1.6);
    line(c,[-7,-87,-7,-118],dark,2);
    circle(c,-7,-96,8,'#5e7d93',dark,2);
    line(c,[41,-80,47,-104],dark,3);
    line(c,[40,-103,57,-103],dark,3);
    line(c,[18,-139,18,-149],dark,1.7);
    speck(c,17,-136,2.4,'#ff5532',0.49);
    path(c,'M-12 -84 H72 L65 -62 H0Z','#607186',dark,2);
    box(c,-14,-89,89,6,dark);
    for(let i=0;i<6;i++) {
      const x=-4+11.7*i;
      polygon(c,[[x,-80],[x+10,-80],[x+8,-68],[x+2,-68]],i===1?'#8eb6bf':'#ffd78b',dark,1);
      if (i!==1) glow(c,x+3,-76,18,16,'#ffb355',0.34);
    }
    line(c,[-9,-61,71,-61],dark,4);
    line(c,[-22,-39,76,-39],dark,4);
    for(let i=0;i<6;i++) {
      box(c,-13+i*12,-55,8,10,dark);
      if(i!==3)box(c,-11+i*12,-53,4,6,amber);
    }
    line(c,[61,-43,78,-27,80,-13],dark,2);
    line(c,[67,-43,84,-27,86,-13],dark,2);
    for(let i=0;i<5;i++)line(c,[61+3*i,-43+3*i,68+3*i,-43+3*i],dark,1.5);
    for(let i=0;i<20;i++) {
      const x=-130+i*14,y=x>85?-25-(x-85)*0.3:-25;
      line(c,[x,y,x,y-13],dark,1.9);
    }
    line(c,[-132,-38,83,-38,142,-56],dark,1.9);
    path(c,'M-144 -26 L71 -26 Q114 -27 156 -47 L128 17 Q101 34 36 34 H-117Z',
      vert(c,-42,29,'#27536a','#132c42','#0a1c30'),dark,3);
    path(c,'M-143 -25 L74 -25 L119 -33 L151 -44 L149 -37 L82 -18 H-139Z','#9ba6a8');
    path(c,'M-138 -14 L77 -14 Q124 -20 143 -25 L129 9 L-118 13Z','#b0332b');
    path(c,'M-137 -13 L77 -13 Q124 -19 142 -24 L139 -18 L81 -6 L-132 -4Z','#e95929');
    for(let i=0;i<12;i++){
      const x=-117+i*18;
      circle(c,x,-11,3.8,dark);circle(c,x,-11,2,i%5===0?'#384d5f':'#ffc565');
      if(i%5!==0)glow(c,x,-11,12,10,'#fa9832',0.37);
    }
    circle(c,124,-26,5,dark,'#b4d7dc',1.2);
    speck(c,62,-57,2.5,'#5effff',0.47);
    speck(c,-126,-58,2.1,'#ff6738',0.54);
    speck(c,121,-58,2.5,'#ffcb71',0.5);
    speck(c,69,-87,3.8,'#ffdd9c',0.6);
  }

  function lamp(c, x, y, angle, strength) {
    c.save(); c.translate(x,y); c.rotate(angle); c.globalCompositeOperation='lighter';
    const cone=plate('beam',800,292,g=>{
      const pixels=g.createImageData(800,292);
      for(let x=0;x<800;x++) {
        const d=x/800, width=8+137*d;
        for(let y=0;y<292;y++) {
          const u=(y+0.5-146)/width;
          if(abs(u)>=1) continue;
          const i=4*(y*800+x);
          pixels.data[i]=255; pixels.data[i+1]=222; pixels.data[i+2]=148;
          pixels.data[i+3]=204*pow(1-d,1.35)*pow(1-u*u,1.65);
        }
      }
      g.putImageData(pixels,0,0);
    });
    c.globalAlpha=min(1,strength);
    c.drawImage(cone,0,-146);
    c.globalAlpha=0.25*strength;
    polygon(c,[[0,-3],[880,-5],[880,5],[0,3]],linear(c,0,0,800,0,'#fff38061','#ffe3aa00'));
    c.restore();
    glow(c,x,y,120,21,'#ffd680',0.68*strength);
    glow(c,x,y,135,125,'#ffc252',0.42*strength);
  }

  function swell(x,t,i) {
    const angle=x*(0.024-0.0025*i)+t*(1.68-0.19*i)+i*2.35;
    return (5+4*i)*(sin(angle)+0.35*sin(2*angle+0.74)+0.29*cos(x*0.058+2.55*t+i)
      +0.21*sin(x*0.125-t*1.7)+0.11*sin(x*0.213+t*2.9));
  }

  function sea(c,t,i,level,light) {
    const r=noise(882+62*i);
    const d=23+12*i,yAt=x=>level+swell(x,t,i);
    c.beginPath(); c.moveTo(-2,760);
    for(let x=-2;x<1291;x+=4)c.lineTo(x,yAt(x));
    c.lineTo(1290,760); c.closePath();
    paint(c,vert(c,level-d,level+d*2.25,['#537e97','#326884','#1e6586','#195677','#123859','#102843'][i],
      ['#234c71','#133959','#0f334f','#09294c','#061b31','#031324'][i],'#041325'));
    c.save(); c.clip();
    for(let j=0;j<110;j++) {
      const u=r(-15,1350),x=mod(u-t*(15+2*i),1340)-30;
      const y=yAt(x),h=r(6,23+14*i),len=r(25,145);
      c.beginPath(); c.moveTo(x,y-2);
      c.quadraticCurveTo(x+len*0.27,y+h*0.28,x+len,y+h);
      c.quadraticCurveTo(x+len*0.41,y+h*0.4,x-2,y+r(0,h*0.6));
      c.fillStyle=j%3===0?'#72c6e422':'#0017373d'; c.fill();
    }
    for(let j=0;j<310;j++) {
      const x=mod(r(-15,1340)+t*(3+7*i),1340)-30;
      const y=level+r(-d,2*d),len=r(2,34);
      const near=exp(-(((x-772)/(21+0.6*(y-330)))**2));
      const cold=exp(-(((x-270)/83)**2));
      const hue=near>0.29?'#fdc76c':cold>0.35?'#8acaff':'#74daf2';
      c.globalAlpha=r(0.06,0.22)+near*0.39+cold*light*0.42;
      const lift=2*sin(x*0.08+t*2.5);
      polygon(c,[[x,y],[x+len,y+lift],[x+len*0.3,y+r(0.5,2.8)]],hue);
    }
    c.restore();
    const l=2+0.5*i;
    c.beginPath();
    for(let x=-2;x<1291;x+=4)c.lineTo(x,yAt(x));
    paint(c,null,i<=2?'#a6d9fcaa':'#61b4d88b',l);
    const rnd=noise(9+i);
    for(let j=0;j<224;j++){
      const x=mod(rnd(-20,1360)-t*(31+i*4),1340)-30, y=yAt(x);
      const tip=unit((level-y)/(6+6*i));
      const a=mod(t*1.8+rnd(),1), r1=rnd(0.34,1.75);
      if(tip<0.24)continue;
      const h=tip*(2.5+1.25*i);
      c.globalAlpha=tip*0.72;
      line(c,[x,y-1,x+6,yAt(x+6)-1,x+13,yAt(x+13)],ice,h);
      c.globalAlpha=tip*(1-a)*0.8;
      circle(c,x-12*a,y-(3*a*(1-a)+0.27)*h*2.6,r1,ice);
    }
    c.globalAlpha=1;
  }
  function splash(c,x,y,t,n) {
    const r=noise(n);
    const a=unit(0.22+0.78*sin(1.6*t+n));
    for(let j=0;j<68;j++) {
      const p=mod(t*r(0.64,1.1)+r(),1);
      const u=x+r(-19,22)+p*r(-20,58);
      const v=y-p*(1-p)*r(38,235)*(0.35+0.65*a);
      c.globalAlpha=(1-p)*r(0.21,0.94);
      circle(c,u,v,r(0.6,3.1)*(1-p*0.6),'#d0f9ff');
    }
    c.globalAlpha=1;
  }

  function rain(c,t) {
    const r=noise(4256);
    for(let k=0;k<4;k++) {
      c.beginPath();
      for(let j=0;j<(k===3?40:140);j++){
        const dx=r(0.26,0.35), h=r(6,12)*(1+0.51*k);
        const speed=t*(340+171*k+r(0,200));
        const x=mod(r(0,1315)-dx*speed,1315)-5, y=mod(r(0,765)+speed,765)-43;
        c.moveTo(x,y);c.lineTo(x-dx*h,y+h);
      }
      paint(c,null,['#97d8fc2d','#9fdafe48','#abdcff66','#c8ebff79'][k],0.57+0.22*k);
    }
  }

  function storm(c,t) {
    const wind=4*t, flash=0.96*exp(-(((t-1.42)/0.42)**2))+0.79*exp(-(((t-4.74)/0.64)**2));
    c.drawImage(plate('sky',1472,470,clouds),-10-86*(1-exp(-wind/100)),0);
    c.save(); c.globalAlpha=flash;
    c.drawImage(plate('strike',890,382,discharge),0,0);
    c.restore();
    sea(c,t,0,345,flash);
    const x=408+28*smooth(t/6),y=371+6*sin(1.65*t+1);
    place(c,x,y,1.08,-0.047+0.07*sin(1.71*t),g=>{
      lamp(g,69,-87,0.36+0.1*sin(1.35*t),0.34);
      g.drawImage(plate('ship',370,270,vessel),-185,-178);
      speck(g,17,-136,1.7,'#ff4545',0.76+0.6*sin(t*4));
      splash(g,138,-10,t,8);
    });
    c.drawImage(plate('cliff',1280,550,headland),0,0);
    lamp(c,771,114,PI-(0.26+0.18*sin(t*0.78-1.45)),0.9+0.21*sin(0.67*t));
    speck(c,776,49,2.7,'#ff3e29',0.47+0.35*sin(t*4.4));
    sea(c,t,1,382,flash);
    splash(c,653,390,t,32);
    splash(c,999,388,t,11);
    sea(c,t,2,416,flash);
    sea(c,t,3,471,flash);
    sea(c,t,4,543,flash);
    sea(c,t,5,654,flash);
    rain(c,t);
    box(c,0,0,1280,720,grad(c,623,259,745,'#02112600','#0313290b','#010d2499'));
  }


  const nodes = [
    [154,154,2.14],[333,105,1.34],[452,219,0.93],[288,256,2.55],[177,363,3.37],[410,364,1.78],
    [822,142,3.02],[952,126,3.82],[1126,209,5.04],[959,258,4.24],[1090,363,5.46],[835,363,4.65]
  ];
  const network = [
    [0,1],[0,3],[0,4],[1,2],[1,3],[2,3],[2,5],[2,12],[3,4],[3,5],[4,5],[5,12],
    [6,12],[6,7],[6,9],[7,8],[7,9],[8,9],[8,10],[9,10],[9,11],[10,11],[11,12]
  ];

  function arclight(c,x,y,r,a,b,color,width) {
    c.beginPath(); c.arc(x,y,r,a,b); paint(c,null,color,width);
  }

  function link(c, a, b, t, j) {
    const [x,y,at]=a,[u,v,bt]=b, drop=min(at,bt);
    const dx=u-x, dy=v-y, h=Math.hypot(dx,dy);
    const bend=(0.059+0.026*sin(0.94*t+j*4.2))*h;
    const q=(x+u)*0.5,w=(y+v)*0.5+bend;
    const fade=smooth((t-drop+0.1)/0.31);
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(q,w,u,v);
    if(fade>0) {
      c.setLineDash([6,9]);
      c.globalAlpha=0.56*fade;
      paint(c,null,'#ffb460',1.45);
      c.setLineDash([]);
      c.globalAlpha=1;
    }
    if(fade<1) {
      c.save(); c.globalAlpha=1-fade;
      paint(c,null,'#0e8eaa61',8);
      paint(c,null,'#35fff972',4);
      paint(c,null,'#a4fff7',1.4);
      for(let k=0;k<2;k++){
        const f=mod(0.4*mod(j,3)+t*(95/h)+0.5*k,1);
        const px=x+dx*f, py=y+dy*f+2*f*(1-f)*bend;
        circle(c,px,py,2.7,'#f0ffff');
        glow(c,px,py,17,17,'#44ffe5',0.71);
      }
      c.restore();
    }
  }

  function networkLight(c, x,y, at, t, i) {
    const local=t-at, lost=local>=0;
    const color=lost?'#ff8e25':'#41ffdf';
    const pulse=0.5+0.5*sin(3.21*t+i*1.72);
    const shock=exp(-((local/0.22)**2));
    const r=39+3*pulse+shock*4;
    glow(c,x,y,102,102,color,0.17+0.09*pulse);
    circle(c,x,y,r-2,grad(c,x,y,r,lost?'#6c2d2a':'#0a6565','#061a36e8','#06112ace'),color+'ba',1.6);
    arclight(c,x,y,r+3,0.9*t+i,0.9*t+i+1.25,color+'e2',2);
    arclight(c,x,y,r+3,0.9*t+i+PI,0.9*t+i+PI+1.25,color+'e2',2);
    place(c,x,y+1,0.77+0.07*shock,0,g=>Art.beacon(g,t+0.3*i,!lost));
    if(lost) {
      glow(c,x,y-22,60,55,'#ff7014',0.34+0.2*pulse);
      if(local<0.92) {
        c.save(); c.globalAlpha=0.82*(1-local/0.92);
        circle(c,x,y,r+52*smooth(local/0.92),null,'#ffcf70',2.4);
        glow(c,x,y,116,98,'#ff8134',0.5*shock);
        c.restore();
      }
    }
  }

  function dropout(c,t) {
    Ocean.draw(c,1,t,860+90*smooth(t/6),470,false);
    box(c,0,0,1280,720,vert(c,0,610,'#0309266b','#020f29a6','#0c0c27bd'));
    const px=640,py=267;
    glow(c,px,py-160,423,376,'#2775c7',0.38);
    place(c,px,py,1+0.035*smooth(t/6),0,g=>{
      const alarm=smooth((t-0.8)/4.7);
      const positions=nodes.map(([x,y,a],i)=>[
        x-px+4.5*sin(0.56*t+i),
        y-py+6.6*cos(0.92*t+i*1.67),
        a
      ]);
      positions.push([0,0,9]);
      for(let i=0;i<4;i++) {
        const p=mod(t*0.15+0.25*i,1);
        g.save();
        g.globalAlpha=(1-p)*(0.43-0.22*alarm);
        circle(g,0,0,119+406*p,null,'#73f8ff',1.3);
        g.restore();
      }
      network.forEach(([a,b],i)=>link(g,positions[a],positions[b],t,i));
      for(let i=0;i<nodes.length;i++) networkLight(g,...positions[i],t,i);
      const pulse=0.54+0.46*sin(t*4.6);
      glow(g,0,0,244,221,'#29dcec',0.3*(1-alarm)+0.04);
      glow(g,0,0,236,227,'#ff6441',0.45*alarm*pulse);
      place(g,0,0,1.44,0,d=>Art.dock(d,t,t<2.55));
      if(t>2.55) {
        const t0=smooth((t-2.55)/0.35);
        g.save();g.globalAlpha=t0;
        circle(g,0,7,48,grad(g,0,7,48,'#602222','#281432','#041c35'),'#ff803d',3);
        for(let i=0;i<8;i++) {
          const a=i*PI/4+0.14;
          arclight(g,0,7,60,a,a+0.49,'#ff7b32',5.8);
        }
        polygon(g,[[0,-22],[27,25],[-27,25]],'#bb3e26','#ffc563',3.4);
        line(g,[0,-6,0,7],'#fff4c9',5.4);
        circle(g,0,16,2.9,'#fffada');
        glow(g,0,7,92,92,'#ff4924',0.29+0.31*pulse);
        for(const x of [-100,100]) glow(g,x,7,39,66,'#ff4517',0.39+0.43*pulse);
        glow(g,0,-147,61,40,'#ff4a26',0.37+0.52*pulse);
        g.restore();
      }
    });
    box(c,0,0,1280,720,grad(c,624,266,740,'#01051700','#01051700','#010722ab'));
  }

  function bubble(c,x,y,r,intensity) {
    c.save();c.globalAlpha*=intensity;
    circle(c,x,y,r,'#76eaff23','#b6fbffbc',max(0.6,r*0.1));
    circle(c,x-0.31*r,y-0.45*r,max(0.36,0.19*r),'#e1ffff');
    if(r>3) arclight(c,x,y,r*0.81,0.42,1.17,'#d7faffc4',r*0.094);
    c.restore();
  }

  function plume(c,x,y,t,s,load) {
    const rand=noise(338), v=0.6+0.4*load;
    for(let i=0;i<96;i++){
      const p=mod(t*rand(0.31,0.59)+rand(),1);
      const px=x-p*s*rand(112,185);
      const py=y+s*((rand(-5.2,5.3)+1.2*sin(4*t+i))*(1+4*p)-p*p*rand(9,53));
      const size=s*rand(0.26,1.56)*(0.83+0.17*p);
      bubble(c,px,py,size,0.75*pow(1-p,1.62)*v);
    }
  }

  function borderReef(c,x,y,rx,ry,seed) {
    const img=plate('reef'+seed,2*rx+112,2*ry+112,g=>{
      g.translate(rx+56,ry+56);
      Art.rock(g,rx,ry,seed,0);
    });
    c.drawImage(img,x-rx-56,y-ry-56);
  }

  function departure(c,t) {
    const p=smooth(t/5.65), approach=1-pow(1-unit(t/5.35),2);
    const thrust=smooth((t-0.3)/0.95)*(1-smooth((t-3.42)/2));
    Ocean.draw(c,0,t,32+1660*p,76+385*p,false);
    glow(c,791-53*p,98,470,246,'#42d9d4',0.18);
    const bx=469-291*p,by=292+4*p;
    const launch=1.94-0.51*p;
    borderReef(c,198-255*p,584,223,174,3);
    borderReef(c,1440-235*p,522,187,172,8);
    glow(c,bx,by,302,274,'#25e7d0',0.27*(1-0.6*p));
    place(c,bx,by,launch,0,g=>Art.dock(g,t,true));
    const opening=1-smooth((t-0.1)/2.8);
    if(opening>0) {
      c.save(); c.globalAlpha=opening;
      circle(c,bx,by+9,37*launch,grad(c,bx,by+9,37*launch,'#0e6471','#054454','#021725'));
      glow(c,bx,by+9,142,142,'#2bfdd1',0.61*thrust);
      c.restore();
    }
    for(let i=0;i<3;i++) {
      const k=(t-i*0.5)/2.13;
      if(k<0 || k>1)continue;
      c.save(); c.globalAlpha=(1-k)*0.55;
      circle(c,bx,by,launch*(49+104*k),null,'#89fff1',2.5);
      c.restore();
    }

    const destX=1460-405*approach,destY=244+11*sin(1.33*t);
    const w=mod(t*0.63,1);
    glow(c,destX,destY,199,184,'#ffb835',0.28);
    c.save();
    c.globalAlpha=0.67*(1-w);
    circle(c,destX,destY,72+91*w,null,'#ffe77b',2.1);
    c.restore();

    const sx=bx+18+395*p+102*approach+8*sin(1.19*t);
    const sy=by-13+6*p+10*sin(t*1.25+0.82)+6*sin(PI*p);
    const size=1.58+2.42*approach;
    const pitch=-0.14+0.04*cos(1.38*t)-0.055*thrust;
    const exhaustX=sx-44*size*cos(pitch),exhaustY=sy-44*size*sin(pitch);
    const echo=(t-4.85)/1.07;
    if(echo>0 && echo<1) {
      const radius=60+535*echo;
      c.save();
      c.globalAlpha=sin(PI*echo);
      circle(c,sx,sy,radius,grad(c,sx,sy,radius,'#57fbff00','#57fbff04','#57fbff0d','#57fbff33'),'#85fff4',3.3);
      circle(c,sx,sy,radius*0.89,null,'#b1fdff93',1.8);
      if(radius>326) glow(c,destX,destY,178,152,'#ffe681',0.66*exp(-(((radius-399)/54)**2)));
      c.restore();
    }
    plume(c,exhaustX,exhaustY,t,size,thrust);
    c.save();
    c.globalAlpha*=0.23+thrust*0.44;
    for(let i=0;i<3;i++)glow(c,exhaustX-19*i,exhaustY-3*i,52+36*i,26,'#2ffaff',0.51-0.14*i);
    c.restore();
    place(c,sx,sy,size,pitch,g=>Art.sub(g,t,0.4+0.6*thrust,true));

    place(c,destX,destY,1.93+0.06*cos(2*t),0.042*sin(1.55*t),g=>Art.beacon(g,t,false));
    const rng=noise(4507);
    for(let i=0;i<40;i++) {
      const x=mod(rng(0,1480)-610*p-t*14,1480)-110;
      const y=mod(rng(0,840)-t*27,840)-66;
      const r=rng(0.65,5.3);
      if(x<256 || x>1024 || y<131 || y>417) bubble(c,x,y,r,rng(0.18,0.66));
    }
    box(c,0,0,1280,720,grad(c,654,270,730,'#01091c00','#01091c00','#00172a7b'));
  }
  const scenes=[storm,dropout,departure];
  function draw(c,scene,elapsed) {
    c.save();
    c.lineJoin=c.lineCap='round';
    c.beginPath();c.rect(0,0,1280,720);c.clip();
    scenes[scene](c,elapsed);
    c.restore();
  }
  window.Prologue=Object.freeze({draw});
})();
