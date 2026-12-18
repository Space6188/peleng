(() => {
  'use strict';
  const {sin, cos, abs, PI} = Math;
  const dark = '#04152c', ink = '#030c22';
  const coral = ['#fa3864','#ff7676','#ffd5a1'];
  const flame = ['#e42726','#ff7223','#ffe078'];
  const lilac = ['#6b3be5','#dc60fd','#fff1ff'];
  const green = ['#05668e','#17dcc8','#a2ffeb'];
  const vents = [[64,470,34],[163,532,20],[254,499,22],[585,596,21],[701,520,26],[823,582,34],[964,523,24],[1194,555,32]];
  let base, seed, motes;
  function rnd(a = 0, b = 1) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return a + (b - a) * seed / 4294967296;
  }
  function grad(g, x, y, u, v, ...colors) {
    const ramp = g.createLinearGradient(x,y,u,v);
    colors.forEach((value,i) => ramp.addColorStop(i / (colors.length - 1), value));
    return ramp;
  }
  function glow(g,x,y,w,h,color,opacity=1) {
    g.save();
    g.translate(x,y);
    g.scale(w,h);
    g.globalAlpha *= opacity;
    const c = g.createRadialGradient(0,0,0,0,0,1);
    c.addColorStop(0,color);
    c.addColorStop(.4,color+'72');
    c.addColorStop(1,color+'00');
    g.fillStyle = c;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function oval(g,x,y,w,h,color,angle=0) {
    g.beginPath();
    g.ellipse(x,y,w,h,angle,0,PI*2);
    g.fillStyle = color;
    g.fill();
  }
  function trace(g,points) {
    g.beginPath();
    for (const [x,y] of points) g.lineTo(x,y);
  }
  function fill(g,points,color) {
    trace(g,points);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  function line(g,points,color,w=1) {
    trace(g,points);
    g.lineWidth = w;
    g.strokeStyle = color;
    g.stroke();
  }
  function split(pts,grain,rough=.14) {
    const out = [pts[0]];
    function segment(x,y,u,v) {
      if (Math.hypot(u-x,v-y) < grain) {
        out.push([u,v]); return;
      }
      const t = rnd(.32,.68), d = rnd(-rough,rough);
      const px = x+(u-x)*t+(v-y)*d, py = y+(v-y)*t+(x-u)*d;
      segment(x,y,px,py);
      segment(px,py,u,v);
    }
    for (let i=1;i<pts.length;i++) segment(...pts[i-1],...pts[i]);
    return out;
  }
  function rock(g,points,base,light,hue,rough=.105) {
    const pts = split(points,6,rough);
    fill(g,pts,base);
    g.save();
    g.clip();
    for (let step of [14,6,2]) {
      for (let i=step;i<pts.length;i+=step) {
        const [x,y] = pts[i-step], [u,v] = pts[i];
        const d = step*rnd(3,10), dx = rnd(-.47,.47)*d;
        const tint = u-x+(v-y)*.34 > 0;
        g.globalAlpha = rnd(.09,.38);
        fill(g,[[x,y],[u,v],[u+dx*.6,v+d*.35],[x+dx,y+d]],tint?light:ink);
        g.globalAlpha = rnd(.13,.41);
        fill(g,[[x,y],[u,v],[x+dx*.5,y+d*.6]],tint?hue:dark);
      }
    }
    for (let i=1;i<pts.length;i++) {
      const [x,y] = pts[i-1], [u,v] = pts[i];
      if (u-x+(v-y)*.36 < 0) continue;
      g.globalAlpha = rnd(.29,.83);
      fill(g,[[x-2,y],[u+2,v],[u,v+rnd(2,7)],[x,y+1]],hue);
      g.globalAlpha = rnd(.12,.79);
      line(g,[[x,y],[u,v]],'#fffcd8',rnd(.45,2.4));
    }
    g.restore();
    return pts;
  }
  function water(g) {
    g.fillStyle = grad(g,0,0,0,720,'#047c9a','#078cba','#134682','#403782','#292753','#130d2d');
    g.fillRect(0,0,1280,720);
    glow(g,352,78,392,262,'#28fff4',.94);
    glow(g,1027,18,402,263,'#2bf7e1',.58);
    glow(g,655,383,336,231,'#b974ff',.94);
    glow(g,423,583,385,211,'#ff4323',.9);
    glow(g,892,660,640,220,'#ff2728',.8);
    g.save();
    g.globalCompositeOperation = 'screen';
    for (let i=0;i<235;i++) {
      const x = rnd(-65,1394), y = rnd()**2*65;
      const len = rnd(8,137), d = rnd(2,9);
      g.globalAlpha = rnd(.05,.35)*(1-y/65);
      fill(g,[[x,y],[x+len*.48,y-d],[x+len,y],[x+len*.39,y-d*.43]],'#a7fffb');
    }
    for (const [origin,tilt] of [[420,-160],[963,92]]) {
      glow(g,origin,0,170,87,'#a4fffb',.8);
      for (let i=0;i<37;i++) {
        const dx = rnd(-215,231), x = origin+dx, w = rnd(6,47);
        const y = rnd(173,403), u = x+(tilt+dx*.52)*y/320;
        g.globalAlpha = rnd(.048,.25);
        fill(g,[[x,0],[x+w,0],[u+w*1.35,y],[u,y]],grad(g,0,0,0,y,'#bfffee','#40f7ff00'));
      }
    }
    g.restore();
    for (let z=0;z<3;z++) {
      for (let x=0;x<1370;x+=rnd(64,157)) {
        const y = 124+z*119+rnd(-61,65)+95*cos((x-439)*.009);
        const w = rnd(35,90);
        const pts = [[x-w,715],[x-w*.89,y+197],[x-w*.48,y+35],[x-w*.4,y],
          [x+w*.21,y-10],[x+w*.35,y+7],[x+w*.42,y+75],[x+w,y+133],[x+w*1.22,733]];
        fill(g,split(pts,8,.084),['#074c8242','#102e635f','#101d4b8c'][z]);
      }
    }
    glow(g,411,266,326,222,'#10c6de',.57);
    glow(g,615,335,345,179,'#957eff',.62);
    glow(g,1009,462,290,233,'#613dc4',.8);
  }
  function fan(g,x,y,h,c,tilt=0,soft=false) {
    g.save();
    g.translate(x,y);
    g.scale(h/97,h/97);
    g.rotate(tilt);
    g.lineCap='round';
    g.lineJoin='round';
    const color = grad(g,0,0,0,-103,ink,c[0],c[1],c[2]);
    glow(g,0,-47,84,71,c[0],.3);
    const branches = Array.from({length:6},()=>new Path2D());
    const highlights = Array.from({length:4},()=>new Path2D());
    const tips = new Path2D();
    function branch(px,py,angle,len,rank) {
      const ex = px+sin(angle)*len, ey = py-cos(angle)*len;
      const mid = [(px+ex)*.5+rnd(-.19,.19)*len,(py+ey)*.5];
      const path=branches[rank];
      path.moveTo(px,py);
      path.lineTo(...mid);
      path.lineTo(ex,ey);
      if (soft) {
        const shine=highlights[rank];
        shine.moveTo(px+2,py);
        shine.lineTo(...mid);
        shine.lineTo(ex+1,ey-1);
      }
      if (rank>0) {
        branch(ex,ey,angle*.78+rnd(-.39,.39),len*rnd(.73,1),rank-1);
        const dir = rnd()<.5?1:-1;
        branch(ex,ey,angle*.7+rnd(.5,1.05)*dir,len*rnd(.52,.92),rank-1);
        if (!soft && rank>2) branch(ex,ey,angle*.82-rnd(.5,.91)*dir,len*.69,rank-2);
      } else {
        const radius = rnd(.8,2.1)*(soft?1.8:1);
        tips.moveTo(ex+radius,ey);
        tips.arc(ex,ey,radius,0,2*PI);
      }
    }
    for (let i=-2;i<=2;i++) branch(i*1.6,0,i*.53,rnd(21,34),soft?3:5);
    for(let i=soft?3:5;i>=0;i--) {
      g.lineWidth=(soft?5:1.55)+i**1.7*(soft?1.13:.46);
      g.strokeStyle=color;
      g.stroke(branches[i]);
      if(soft) {
        g.lineWidth*=.29;
        g.strokeStyle='#ffddbd56';
        g.stroke(highlights[i]);
      }
    }
    g.fillStyle=c[2];
    g.fill(tips);
    g.restore();
  }
  function leaf(g,x,y,h,c,tilt=0) {
    g.save();
    g.translate(x,y);
    g.scale(h,h);
    g.rotate(tilt);
    for (let i=0;i<9;i++) {
      const length = rnd(.38,1.19), dx = rnd(-.64,.64);
      const left = [], right = [], middle = [];
      const width = rnd(.025,.083), phase = rnd(0,7);
      for (let j=0;j<=15;j++) {
        const t = j/15;
        const u = t*(dx+.133*sin(t*8+phase)), v = -length*t;
        const r = sin(PI*t)*width*(1+.3*cos(t*12));
        left.push([u-r,v]);
        right.push([u+r,v]);
        middle.push([u,v]);
      }
      fill(g,[...left,...right.reverse()],grad(g,0,0,0,-length,ink,c[0],c[1]));
      fill(g,[...left,...middle.reverse()],grad(g,0,0,0,-length,ink,dark+'85',c[2]+'99'));
    }
    g.restore();
  }
  function petals(g,x,y,r,c) {
    glow(g,x,y,r*3.2,r*2.7,c[1],.72);
    for (let i=0;i<8;i++) {
      const a=i*PI/4;
      const dx=cos(a)*r, dy=sin(a)*r*.77;
      oval(g,x+dx*.6,y+dy*.6,r*.57,r*.224,grad(g,x,y,x+dx,y+dy,c[0],c[1],c[2]),a);
    }
    oval(g,x,y,r*.33,r*.27,c[2]);
    glow(g,x,y,r,r,'#ffffff',.62);
  }
  function garden(g,x,y,w,c,count) {
    for (let i=0;i<count;i++) {
      const u=x+rnd(-w,w), v=y+rnd(-4,7);
      const start=u+rnd(-11,11), end=v-rnd(9,43);
      line(g,[[u,v+8],[u,v-12],[start,end]],grad(g,u,v+7,start,end,ink+'00',c[0]),2.1);
      petals(g,start,end,rnd(3.2,9),c);
    }
  }
  function bulbs(g,x,y,size,c) {
    for (let i=-3;i<=3;i++) {
      const tx = x+i*size*.132, ty = y-rnd(.42,1.23)*size;
      const r = rnd(.059,.122)*size;
      fill(g,[[x+i*2-r*.55,y],[tx-r,ty],[tx+r,ty],[x+i*2+r*.55,y]],
        grad(g,x,y,tx,ty,ink,c[0],c[1],c[2]));
      oval(g,tx,ty,r,r*.49,c[2]);
      oval(g,tx,ty,r*.75,r*.32,c[0]);
      glow(g,tx,ty,r*3.5,r*2,c[1],.57);
    }
  }
  function stones(g,x,y,w,c,n) {
    for(let i=0;i<n;i++) {
      const px=x+rnd(-w,w), py=y+rnd(-7,6);
      const r=rnd(1.7,6.3);
      const pts=[[px-r,py],[px-r*.6,py-r*.48],[px+.31*r,py-r*.52],
        [px+r,py-.19*r],[px+r*.51,py+r*.72],[px-r*.73,py+r*.53]];
      fill(g,pts,grad(g,0,py-r*.6,0,py+r*.61,c[1],c[0],dark));
      line(g,pts.slice(0,3),c[2]+'bd',rnd(.2,.8));
    }
  }
  function shelf(g) {
    rock(g,[[-66,74],[31,80],[100,131],[147,159],[166,239],[236,245],
      [284,311],[359,324],[334,354],[255,367],[242,423],[163,448],[142,531],[-60,552]],
      grad(g,0,121,0,502,'#0e5e8d','#13235a','#1d1b51'),'#101957','#3589cb');
    glow(g,275,408,209,128,'#8047ef',.53);
    leaf(g,132,215,95,green,-.35);
    fan(g,143,186,95,coral,.25);
    leaf(g,235,229,85,green,-.21);
    fan(g,223,236,91,coral,.34,true);
    fan(g,89,158,71,coral,-.24,true);
    leaf(g,381,267,32,green,.24);
    fan(g,425,249,50,coral,.48);
    const rim = rock(g,[[-15,100],[65,135],[80,171],[152,184],[168,212],[215,210],
      [254,230],[278,220],[293,242],[374,249],[416,239],[451,259],[434,275],[407,280],
      [361,299],[288,293],[251,321],[207,334],[204,362],[131,379],[107,410],[-20,395]],
      grad(g,0,142,0,378,'#077e92','#08567f','#092e64','#0c1e49'),'#06697d','#2aecc4');
    for (let [x,y] of rim) {
      if (x>300 && y>278 || x<300 && y>247 || rnd()<.44) continue;
      const r = rnd(1,3.8);
      oval(g,x,y,r*1.35,r,green[2]);
      glow(g,x,y,r*7,r*7,green[1],.42);
    }
    leaf(g,72,233,108,green,.14);
    fan(g,96,267,94,coral,.07);
    fan(g,151,257,77,coral,.2,true);
    garden(g,237,237,30,coral,11);
    bulbs(g,274,247,32,coral);
    bulbs(g,411,264,27,green);
    fan(g,62,307,98,green,.47);
    rock(g,[[-10,168],[52,201],[55,263],[118,234],[176,260],[208,248],[276,252],
      [296,275],[232,305],[195,306],[159,345],[98,336],[112,378],[65,415],[-9,417]],
      grad(g,0,178,0,407,'#072e48','#03204a','#090f2f'),'#06648b','#1cb2b8');
    fan(g,34,297,100,coral,.12,true);
    leaf(g,102,307,63,green,.4);
    fan(g,138,308,46,coral,.74);
    bulbs(g,186,279,39,green);
    stones(g,137,307,29,green,12);
    stones(g,215,253,38,green,14);
    stones(g,278,250,27,green,9);
    stones(g,409,263,18,green,8);
    leaf(g,16,351,78,['#021239','#03456a','#0d898c'],.35);
    for (let i=0;i<27;i++) {
      const x=rnd(102,386),y=289+(386-x)*.27, h=rnd(14,86);
      const path=Array.from({length:16},(_,j)=>[x+sin(x+j*.5)*3,y+j*h/16]);
      line(g,path,grad(g,x,y,x,y+h,'#061a4b','#1445789c'),rnd(1.3,4));
      if (rnd()<.41) {
        glow(g,x,y+h,12,12,green[1],.66);
        oval(g,x,y+h,1.7,2.5,green[2]);
      }
    }
  }
  function arch(g) {
    rock(g,[[660,551],[738,456],[810,448],[900,323],[935,257],[953,161],
      [1032,190],[1088,122],[1184,131],[1213,60],[1310,37],[1314,557]],
      grad(g,0,81,0,553,'#184884','#182467','#372368'),'#113b72','#18568e');
    rock(g,[[947,539],[1043,472],[1036,278],[1118,266],[1142,193],[1237,138],
      [1272,104],[1310,97],[1298,532]],'#111843','#163966','#2495b1');
    glow(g,742,338,256,216,'#cd85ff',.92);
    glow(g,706,356,124,111,'#fff6f1',.53);
    glow(g,848,244,208,130,'#db3bf5',.44);
    const frame = [[357,625],[417,465],[470,427],[489,362],[519,341],[541,282],[589,250],[602,198],[670,187],[704,162],
      [768,179],[786,148],[827,169],[845,205],[926,235],[944,306],[983,327],[1017,444],
      [978,538],[886,548],[806,489],[780,446],[818,377],[804,281],[788,272],[737,238],
      [692,244],[653,261],[613,292],[576,359],[555,364],[539,423],[505,465],[499,516],[493,623]];
    const edge = rock(g,frame,
      grad(g,0,141,0,497,'#584092','#281d67','#23154e','#10123b'),'#693eae','#b06ae4');
    g.save();
    trace(g,edge);
    g.clip();
    glow(g,681,319,197,173,'#ef89ff',.89);
    glow(g,847,383,83,147,'#bc4ef5',.63);
    for (let j=0;j<20;j++) {
      const px=rnd(615,818),py=rnd(147,201);
      const pts=split([[px,py],[px+rnd(-14,12),py+37],[px+rnd(-18,10),py+92]],5,.13);
      line(g,pts,'#1b164c7d',rnd(1.6,6));
    }
    g.restore();
    glow(g,474,526,140,130,'#e84353',.85);
    for (let i=1;i<edge.length;i++) {
      const [x,y]=edge[i], [u,v]=edge[i-1];
      if (x>u||x<597||x>803||y>297) continue;
      line(g,[[u,v],[x,y]],'#f6bffe',rnd(.5,2));
      if (rnd()<.49) continue;
      const L=rnd(14,77)*(1-.29*cos((x-705)*.039)),dx=rnd(-.19,.28);
      const path=Array.from({length:14},(_,j)=>{
        const d=L*j/13;
        return [x+sin(j*.45)*2+d*dx,y+d];
      });
      const [tx,ty]=path.at(-1);
      line(g,path,grad(g,x,y,tx,ty,'#301862','#d557e9'),rnd(1,2.9));
      glow(g,tx,ty,13,16,lilac[1],.71);
      oval(g,tx,ty,1.9,3,lilac[2]);
    }
    fan(g,783,184,66,lilac,.23);
    fan(g,877,245,80,lilac,.4,true);
    leaf(g,821,207,80,['#362187','#ab56f1','#f4e3ff'],.18);
    leaf(g,626,213,50,['#4f2da1','#a28af9','#eedcfc'],-.52);
    garden(g,650,201,39,lilac,14);
    garden(g,767,170,41,lilac,14);
    garden(g,889,243,40,lilac,18);
    bulbs(g,733,179,34,lilac);
    stones(g,633,206,27,lilac,14);
    stones(g,779,186,35,lilac,14);
    stones(g,869,240,40,lilac,20);
    leaf(g,484,403,59,['#25185e','#6733b0','#d299ea'],-.59);
    garden(g,482,398,21,lilac,9);
    rock(g,[[370,620],[389,460],[432,435],[426,408],[459,377],[489,391],
      [525,372],[518,404],[506,455],[490,510],[499,608],[440,628]],
      grad(g,0,396,0,554,'#382369','#1e1643','#513050'),'#593494','#e085ee');
    stones(g,493,400,22,lilac,14);
    leaf(g,926,426,108,lilac,-.16);
    fan(g,801,419,72,lilac,.54);
    fan(g,845,403,99,lilac,-.14,true);
    rock(g,[[582,470],[630,430],[689,435],[739,424],[746,411],[808,415],[826,391],[909,370],
      [940,306],[1020,255],[1090,260],[1180,222],[1299,135],[1302,528],[1174,521],
      [1122,491],[1066,542],[981,505],[886,559],[867,516],[756,532],[751,502],[688,502],[655,468]],
      grad(g,0,206,0,537,'#193255','#2f206b','#241952','#100b31'),'#7447cf','#cc83fe');
    glow(g,724,423,162,28,'#bd8bff',.53);
    garden(g,632,439,20,lilac,8);
    garden(g,797,422,39,lilac,16);
    leaf(g,826,437,55,['#362187','#cf61ee','#fffffe'],.45);
    bulbs(g,863,390,34,lilac);
    garden(g,887,393,19,lilac,11);
    stones(g,637,440,13,lilac,11);
    stones(g,806,426,35,lilac,19);
    stones(g,875,397,19,lilac,9);
    for (let x=969;x<1310;x+=82) {
      const y=345-(x-969)*.33;
      fan(g,x,y,rnd(45,76),lilac,-.22);
      leaf(g,x+34,y+15,rnd(49,92),green,-.13);
      garden(g,x,y,rnd(15,35),lilac,7);
    }
    leaf(g,1201,162,90,green,-.42);
    fan(g,1262,192,103,coral,-.47,true);
    rock(g,[[1291,86],[1271,116],[1236,174],[1178,197],[1149,257],[1101,270],[1073,364],
      [981,390],[958,440],[883,464],[881,511],[978,564],[1050,545],[1108,586],[1300,603]],
      grad(g,0,140,0,573,'#071c44','#211549','#090e2b'),'#391d6f','#8745bf');
    leaf(g,1263,287,133,green,-.42);
    fan(g,1185,234,64,lilac,-.32);
    fan(g,1254,311,86,lilac,-.27,true);
    garden(g,1221,292,39,lilac,11);
  }
  function vent(g,x,y,w) {
    g.save();
    g.translate(x,y);
    glow(g,0,21,w*3.1,w*3.8,'#ff3142',.6);
    for (let i=0;i<20;i++) {
      const z=rnd(5,142), u=sin(z*.054)*5+z*.13+rnd(-.23,.23)*z, r=w*.56+z*.29;
      glow(g,u,-z,r,r*1.3,'#ec4429',.045);
    }
    for (let j of [-1,1,0]) {
      const tx=j*w*rnd(1.15,1.85),ty=j?rnd(46,114):0,r=j?w*rnd(.32,.68):w*.78;
      rock(g,[[tx-r*2.7,240],[tx-r*1.5,ty+89],[tx-r*.87,ty+62],[tx-r,ty+14],
          [tx-r*1.2,ty],[tx+r,ty],[tx+r*.85,ty+38],[tx+r*1.1,ty+72],[tx+r*3.5,295]],
        grad(g,0,ty,0,ty+117,'#eb3922','#5a1638','#1a1437','#0e0b29'),'#ab2030','#ff622c',.083);
      glow(g,tx,ty,r*3.5,r*2.2,'#ff3e1f',.82);
      oval(g,tx,ty,r*1.12,r*.31,'#ff612d');
      oval(g,tx,ty,r*.83,r*.19,'#ffda67');
      oval(g,tx,ty,r*.55,r*.09,'#fff6c1');
      glow(g,tx,ty-6,r*1.3,r*2,'#ffab40',.42);
      for (let k=0;k<4;k++) {
        const d=tx+rnd(-r,r),h=rnd(8,44);
        const pts=split([[d,ty+2],[d+rnd(-5,5),ty+h]],5,.12);
        line(g,pts,grad(g,0,ty,0,ty+h,'#ffd85d','#ff341400'),rnd(.8,2.4));
      }
    }
    g.restore();
  }
  function lava(g,pts,width) {
    const path = split(pts,5,.19);
    for (const [k,col] of [[5,'#ff301624'],[2.3,'#f52622a8'],[1,'#ff8626'],[.47,'#ffdc63']]) {
      line(g,path,col,k*width);
    }
    for(let i=3;i<path.length;i+=9) {
      const [x,y]=path[i];
      const branch=split([[x,y],[x+rnd(-27,27),y+rnd(11,46)]],5,.22);
      line(g,branch,'#ff5b22',width*.42);
      glow(g,x,y,width*8,width*9,'#ff5926',.63);
    }
  }
  function trench(g) {
    glow(g,402,564,372,206,'#ff4a33',.86);
    glow(g,437,553,143,96,'#ff9b24',.93);
    glow(g,430,537,103,41,'#fe4319',.61);
    glow(g,799,660,527,248,'#ed3026',.72);
    for (const [x,y,w] of vents) vent(g,x,y,w);
    const crest = [[-46,612],[106,556],[125,573],[207,568],[254,600],[292,592],[320,564],
      [359,554],[382,599],[427,613],[496,603],[505,581],[565,584],[597,627],
      [639,655],[682,637],[753,585],[795,609],[890,595],[943,619],[976,591],[1094,574],
      [1175,616],[1238,567],[1289,523]];
    const pts=rock(g,[...crest,[1296,960],[-73,972]],
      grad(g,0,558,0,730,'#8a2341','#461536','#1a122e','#080c24'),'#e04025','#ff963c');
    g.save();
    trace(g,pts);
    g.clip();
    for (let x=22;x<1262;x+=rnd(38,95)) {
      const o=rnd(-43,43);
      lava(g,[[x,541],[x+o,615],[x+2*o,671],[x+o,746]],rnd(.77,3.8));
    }
    g.restore();
    for (const [x,y] of crest) glow(g,x,y,53,32,'#ff4821',.37);
    fan(g,146,606,88,flame,.17,true);
    fan(g,273,600,72,coral,.25);
    fan(g,331,594,66,flame,-.16,true);
    fan(g,545,604,60,flame,.67);
    fan(g,763,620,74,coral,.47,true);
    fan(g,963,597,59,flame,.31);
    bulbs(g,281,619,44,flame);
    leaf(g,15,630,102,['#5c103b','#f0292b','#ffa142'],.22);
    leaf(g,840,657,85,['#6d0f44','#f04424','#ffc244'],.65);
    garden(g,544,607,23,flame,9);
    garden(g,362,605,18,flame,8);
    stones(g,539,605,29,flame,10);
    stones(g,337,600,29,flame,12);
    stones(g,281,619,23,flame,14);
    stones(g,758,613,30,flame,11);
    rock(g,[[-3,510],[44,521],[59,594],[118,606],[182,659],[222,650],[309,680],[382,654],
      [489,692],[642,682],[696,658],[745,682],[805,658],[998,649],[1043,600],[1138,629],
      [1177,582],[1258,537],[1291,541],[1355,986],[-32,982]],
      grad(g,0,539,0,721,'#271131','#080a22',ink),'#521236','#a31d30');
    for (let x of [25,172,659,941,1142,1269]) {
      const y=x===25||x===1269?651:723;
      fan(g,x,y,rnd(84,127),['#250d2b','#841839','#ee3833'],rnd(-.3,.3));
      leaf(g,x+24,y+12,rnd(77,114),['#03102c','#300e2f','#95253a'],rnd(-.4,.4));
    }
  }
  function paint() {
    seed=7768;
    base=document.createElement('canvas');
    base.width=1280;
    base.height=720;
    const g=base.getContext('2d',{alpha:false});
    g.lineJoin='round';
    g.lineCap='round';
    water(g);
    shelf(g);
    arch(g);
    trench(g);
    g.fillStyle=grad(g,0,0,0,148,'#011023e9','#021b4a81','#04133200');
    g.fillRect(0,0,1280,148);
    g.fillStyle=grad(g,0,631,0,720,'#070d2400','#060a21c6');
    g.fillRect(0,631,1280,89);
    const vignette=g.createRadialGradient(640,350,410,640,350,749);
    vignette.addColorStop(0,'#00092000');
    vignette.addColorStop(1,'#000920a8');
    g.fillStyle=vignette;
    g.fillRect(0,0,1280,720);
    motes=Array.from({length:214},()=>({
      x:rnd(0,1280),y:rnd(0,720),r:rnd(.43,1.98),speed:rnd(1,9),phase:rnd(0,6)
    }));
  }
  function shoal(g,x,y,d,t) {
    g.save();
    g.translate(x,y);
    g.scale(d*.94,abs(d));
    g.fillStyle='#061d43ad';
    for (let i=0;i<16;i++) {
      const px=sin(i*1.72)*84+cos(i*6.6)*27;
      const py=cos(3.43*i)*sin(i*.33)*28+sin(t*.72+i)*4;
      g.save();
      g.translate(px,py);
      g.scale(.83+cos(i*2.013)*.34,.73+sin(i)*.19);
      g.beginPath();
      g.moveTo(-6,0);
      g.quadraticCurveTo(2,-7,11,0);
      g.quadraticCurveTo(2,7,-6,0);
      const tail=-10+1.4*sin(t*4+i);
      g.lineTo(tail,-4);
      g.lineTo(tail,4);
      g.fill();
      g.restore();
    }
    g.restore();
  }
  function manta(g,t) {
    g.save();
    g.translate(486+52*cos(t*.29),131+8*sin(t*.71));
    g.rotate(-.08+.07*cos(t*.47));
    const a=sin(t*1.55);
    g.fillStyle='#09244fe6';
    g.beginPath();
    g.moveTo(-20,1);
    g.quadraticCurveTo(-3,-8,26,-21-a*11);
    g.quadraticCurveTo(6,-6,20,0);
    g.quadraticCurveTo(41,8+a*5,74,6-a*3);
    g.quadraticCurveTo(44,11+a*5,13,2);
    g.quadraticCurveTo(9,12,29,25+a*7);
    g.quadraticCurveTo(-2,22,-11,11);
    g.lineTo(-24,5);
    g.lineTo(-15,5);
    g.closePath();
    g.fill();
    g.restore();
  }
  function draw(g,t=0) {
    if (!base) paint();
    g.save();
    g.drawImage(base,0,0);
    manta(g,t);
    shoal(g,476+sin(t*.4)*53,177,1,t);
    shoal(g,963+sin(t*.35)*48,130,-1.27,t);
    shoal(g,341+sin(t*.41)*14,410,-.61,t);
    for (let [vx,vy,w] of vents) {
      g.globalAlpha=1;
      glow(g,vx,vy,w*1.44,w*.93,'#fff484',.38+.17*sin(t*2+vx));
      for (let j=0;j<20;j++) {
        const f=(t*(.13+.06*sin(j))+j*.67+vx)%1;
        const x=vx+cos(j*32+5*f)*w*.67+f*26,y=vy-103*f;
        g.globalAlpha=.9*(1-f);
        oval(g,x,y,.81,.62+.71*sin(j)**2,'#ffb544');
      }
    }
    for (const [px,py] of [[208,203],[397,199],[875,321],[976,262],[351,597],[777,581]]) {
      for (let i=0;i<7;i++) {
        const f=(t*(.09+.028*cos(i))+i*.618+px*.83)%1;
        const x=px+11*sin(f*6+py)+9*sin(i*3.4+f*10);
        const y=py-139*f, r=1.3+2.6*f+.61*cos(i*13.4);
        g.globalAlpha=sin(f*PI)*.5;
        g.beginPath();
        g.arc(x,y,r,0,2*PI);
        g.strokeStyle='#c9fbff89';
        g.lineWidth=.9;
        g.stroke();
        oval(g,x-r*.42,y-r*.53,.67,.91,'#dcffff');
      }
    }
    for (let f of motes) {
      const x=f.x+sin(t*.71+f.phase)*7, y=720-((t*f.speed+f.y)%720);
      g.globalAlpha=(.46+.33*sin(t+f.phase))*Math.min(1,y/117);
      const hue=y>481?'#ffcd72':y>259?'#ffeaff':'#bafff9';
      oval(g,x,y,f.r,f.r,hue);
      if(f.r>1.49) glow(g,x,y,10,10,hue,.45);
    }
    g.restore();
  }
  window.Atlas={draw};
})();
