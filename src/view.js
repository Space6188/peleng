window.createView = function (canvas) {
  'use strict';
  const c = canvas.getContext('2d', {alpha: false});
  const gold = '#ffcb53', ink = '#061d2e', milk = '#f1fcff', teal = '#64ffe0', soft = '#afd2dc';
  const mono = 'Menlo,Consolas,monospace', font = '"Avenir Next","Segoe UI",Arial,sans-serif';
  const tau = Math.PI * 2;
  let ui, time, hits = [], camera, rocks = new Map(), lastIndex = -1;
  function layer(x, y, fn, scale = 1, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    fn();
    c.restore();
  }
  function box(x, y, w, h, r, color, stroke, weight = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (color) { c.fillStyle = color; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(); }
  }
  function circle(x, y, r, color, w = 0, from = 0, to = tau) {
    c.beginPath();
    c.arc(x, y, r, from, to);
    if (!w) { c.fillStyle = color; c.fill(); }
    else { c.strokeStyle = color; c.lineWidth = w; c.stroke(); }
  }
  function line(points, color, w = 2, fill = false) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
    if (fill) { c.fillStyle = color; c.fill(); }
    else { c.strokeStyle = color; c.lineWidth = w; c.stroke(); }
  }
  function label(msg, x, y, px, color = milk, weight = 600, align = 'left', spacing = 0, type = font, width = 1260) {
    c.save();
    c.font = weight + ' ' + px + 'px ' + type;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.letterSpacing = spacing + 'px';
    c.fillStyle = color;
    c.fillText(msg, x, y, width);
    c.restore();
  }
  const center = (str,y,size,color,weight,space) => label(str,640,y,size,color,weight,'center',space);
  function icon(type,x,y,color,size = 1) {
    layer(x,y,()=>{
      const stroke = p=>line(p,color,2.1);
      const solid = p=>line(p,color,0,true);
      if (type === 'wave') {
        circle(0,0,2.9,color);
        for (const r of [7,12]) for (const a of [0,Math.PI]) circle(0,0,r,color,2,a-.86,a+.86);
      } else if (type === 'sound' || type === 'mute') {
        solid([-11,-4,-6,-4,0,-10,0,10,-6,4,-11,4]);
        if(type === 'sound') for (const r of [6,11]) circle(0,0,r,color,2,-.81,.81);
        else { stroke([5,-4,12,4]); stroke([5,4,12,-4]); }
      } else if (type === 'map') {
        stroke([-11,-8,-4,-11,4,-7,11,-10,11,8,4,11,-4,7,-11,10,-11,-8]);
        stroke([-4,-11,-4,7]); stroke([4,-7,4,11]);
      } else if (type === 'help') {
        circle(0,0,11,color,2); label('?',0,1,18,color,700,'center');
      } else if (type === 'play') solid([-7,-10,11,0,-7,10]);
      else if (type === 'back') stroke([6,-8,-4,0,6,8]);
      else if (type === 'arrow') stroke([-5,-8,4,0,-5,8]);
      else if (type === 'pause') { box(-8,-9,5,18,1,color); box(3,-9,5,18,1,color); }
      else if (type === 'bolt') solid([3,-13,-10,2,-1,2,-4,13,10,-3,1,-3]);
      else if (type === 'shield') stroke([0,-11,10,-7,9,3,6,8,0,12,-6,8,-9,3,-10,-7,0,-11]);
      else if (type === 'lock') { circle(0,-3,6,color,2,Math.PI,tau);box(-9,-3,18,14,3,color); }
      else if (type === 'star') {
        const points = [];
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5-Math.PI/2, d=i%2 ? 6.2:13;
          points.push(Math.cos(a)*d,Math.sin(a)*d);
        }
        solid(points);
      } else if (type === 'target') {
        circle(0,0,10,color,2);
        circle(0,0,4,color);
        for(let i=0;i<4;i++){stroke([0,8,0,14]);c.rotate(Math.PI/2);}
      } else if (type === 'expand') {
        for(let i=0;i<4;i++){stroke([-10,-4,-10,-10,-4,-10]);c.rotate(Math.PI/2);}
      }
    },size);
  }
  function area(id,x,y,w,h) {
    hits.push({id,x,y,w,h});
    return ui.active === id;
  }
  function button(id,str,x,y,w,h,primary = false,symbol = '') {
    const focus = area(id,x,y,w,h);
    const color = primary ? ink : focus ? gold : milk;
    if (primary) box(x,y+4,w,h,15,'#af691e');
    box(x,y,w,h,15,primary ? (focus ? '#ffda70':gold) : focus?'#113849fa':'#061c30de',
      primary ? '#ffedaf':focus?gold:'#aad4eb55',1.5);
    if(symbol)icon(symbol,x+33,y+h/2,color,.94);
    label(str,x+w/2+(symbol?13:0),y+h/2+1,primary?22:20,color,primary?800:650,'center',0,font,w-(symbol?76:24));
  }
  function round(id,x,y,symbol) {
    const focus = area(id,x-26,y-26,52,52);
    circle(x,y,24,'#02182ccf');
    circle(x,y,24,focus?gold:'#b4e5eb63',1.5);
    icon(symbol,x,y,focus?gold:milk);
  }
  function controls() {
    round('sound',1156,49,ui.audio?'sound':'mute');
    round('full',1222,49,'expand');
  }
  function shade(a = .7) {
    c.fillStyle='rgba(2,15,29,' + a + ')';
    c.fillRect(0,0,1280,720);
  }
  function home() {
    Ocean.draw(c,0,time,0,0,true);
    const tint = c.createLinearGradient(0,0,800,0);
    tint.addColorStop(0,'#0214307d'); tint.addColorStop(1,'#02143000');
    box(0,0,805,720,0,tint);
    const x = 891 + Math.sin(.42*time)*13, y = 339 + Math.sin(time)*12;
    layer(x,y,()=>Art.sub(c,time,.41,true),4.77,-.119+Math.sin(.57*time)*.052);
    layer(124,152,()=>{
      circle(0,0,4,gold);
      for(let k=0;k<2;k++){
        circle(0,0,10,gold,2.65,-.83,.83);
        circle(0,0,17,gold,2.65,-.83,.83);
        c.rotate(Math.PI);
      }
    });
    label('ПІДВОДНА ЕКСПЕДИЦІЯ',157,153,16,'#a4f6e8',700,'left',3.3);
    const title = c.createLinearGradient(0,193,0,282);
    title.addColorStop(0,'#ffffff'); title.addColorStop(.82,'#e7fcff'); title.addColorStop(1,'#b3ecf4');
    for (let d=6;d>=0;d-=3) label('ПЕЛЕНГ',97,244+d,119,d?'#115271':title,950,'left',0,'"Arial Black","Avenir Next",Arial,sans-serif',538);
    const done = ui.save.stars.every(Boolean);
    const cont = ui.save.stars.some(Boolean);
    button('start',done?'Грати знову':cont?'Продовжити':'Почати гру',108,340,315,65,true,'play');
    button('map','Карта глибин',108,425,315,59,false,'map');
    button('help','Як грати',108,497,315,59,false,'help');
    controls();
    if(cont){
      icon('star',124,631,gold);
      label(ui.save.stars.reduce((a,b)=>a+b,0)+' / 9',147,632,18,milk,700);
    }
    label('БАТИСКАФ   07',1172,654,14,'#dcf7ffbc',600,'right',2.4,mono);
  }
  function getCamera(s) {
    const {size} = s.level, p=s.player;
    return {
      x:Dive.clamp(p.x-640,0,size[0]-1280),
      y:Dive.clamp(p.y-360,0,size[1]-720)
    };
  }
  function reef(x,y,rx,ry,i,b) {
    if (x + rx < camera.x-52 || y + ry < camera.y-52 || x-rx > camera.x+1332 || y-ry > camera.y+772) return;
    if (!rocks.has(i)) {
      const buf = document.createElement('canvas');
      buf.width = 2*rx+108; buf.height = 2*ry+108;
      const ctx = buf.getContext('2d');
      ctx.translate(rx+54,ry+54);
      Art.rock(ctx,rx,ry,i+11,b);
      rocks.set(i,buf);
    }
    c.drawImage(rocks.get(i),x-rx-54,y-ry-54);
  }
  function current([x,y,w,h,fx,fy]) {
    c.save();
    c.beginPath(); c.rect(x,y,w,h); c.clip();
    for(let i=0;i<75;i++){
      const xx=x+((i*73+time*fx*.95)%w+w)%w, yy=y+((i*47+time*fy*.95)%h+h)%h;
      const alpha = Math.min(1,(xx-x)/40,(w+x-xx)/40,(yy-y)/40,(h+y-yy)/40);
      c.globalAlpha = alpha*.46;
      if (i%6) line([xx,yy,xx+fx*.16,yy+fy*.16],'#a2edff',1.5);
      else layer(xx,yy,()=>icon('arrow',0,0,'#daffff'),.88,Math.atan2(fy,fx));
    }
    c.restore();
  }
  function aid(t) {
    box(-18,-16,36,32,8,'#0e6263','#73fadd',2.4);
    box(-14,-13,28,5,3,'#27a49b');
    box(-10,-2,20,6,1,milk); box(-3,-9,6,20,1,milk);
    circle(0,0,25+Math.sin(t*3)*2,'#98ffe57a',1);
  }
  function world(s) {
    const b=s.index, p=s.player, t=s.elapsed;
    if(lastIndex !== b) { rocks.clear();lastIndex=b; }
    camera=getCamera(s);
    const {x,y}=camera;
    Ocean.draw(c,b,t,x,y,false);
    const ready=s.count===s.buoys.length;
    const visible=o=>o.x>x-180&&o.y>y-180&&o.x<x+1460&&o.y<y+900;
    layer(-x,-y,()=>{
      for(const flow of s.level.currents) current(flow);
      s.level.reefs.forEach((v,i)=>reef(...v,i,b));
      if(s.dock.x>x-180) layer(s.dock.x,s.dock.y,()=>Art.dock(c,t,ready));
      for(const kit of s.supplies) if(!kit.active&&visible(kit)) layer(kit.x,kit.y+Math.sin(t*2)*4,()=>aid(t));
      for(const o of s.buoys) if(visible(o)) {
        layer(o.x,o.y,()=>Art.beacon(c,t,o.active));
        if(!o.active) circle(o.x,o.y,47+Math.sin(3*t)*4,'#ffde705e',2);
      }
      if(s.wave) {
        const {x:wx,y:wy,radius:r}=s.wave;
        c.save(); c.globalAlpha=1-r/340;
        circle(wx,wy,r,'#60fff121');
        circle(wx,wy,r,'#96fff5',4);
        circle(wx,wy,r*.85,'#a5fff2a1',2);
        c.restore();
      }
      for(const e of s.foes) if(visible(e)) {
        layer(e.x,e.y,()=>{
          if(e.kind==='eel')c.scale(e.face,1);
          Art[e.kind](c,t,e.stun>0);
          if(e.stun>0){
            circle(0,0,54,'#87effc24');
            circle(0,0,54,'#92f3ff',2,-Math.PI*.5,tau*e.stun/2.5-Math.PI*.5);
          }
        });
      }
      layer(p.x,p.y+Math.sin(t*2)*2,()=>{
        c.scale(p.face,1);
        c.rotate(p.vy/1300);
        if(s.invulnerable>0 && Math.sin(t*25)>0) c.globalAlpha=.55;
        Art.sub(c,t,Math.min(1,Math.hypot(p.vx,p.vy)/240),true);
      });
      if(s.invulnerable>0) circle(p.x,p.y,57,'#ff917994',3);
    });
    if(s.invulnerable>1.65) shadeHit(s.invulnerable-1.65);
    const markers=[];
    const targets=ready?[s.dock]:s.buoys.filter(q=>!q.active);
    if(ready || s.scan>0) for(const q of targets) {
      const bx=q.x-x,by=q.y-y, color=ready?teal:gold;
      if(bx>61&&bx<1219&&by>94&&by<635) {
        const dy=by>(ready?229:165)?-(ready?136:76):82;
        layer(bx,by+dy+Math.sin(t*4)*4,()=>icon('arrow',0,0,color,1.35),1,dy<0?Math.PI/2:-Math.PI/2);
      } else {
        const ox=Dive.clamp(bx,57,1223),oy=Dive.clamp(by,128,580);
        let mx=ox,my=oy;
        const vertical=ox===57||ox===1223;
        for(let shift=1; markers.some(m=>Math.abs(mx-m.x)<54&&Math.abs(my-m.y)<72)&&shift<20; shift++){
          const step=(shift%2?1:-1)*Math.ceil(shift/2);
          if(vertical) my=Dive.clamp(oy+step*74,128,580);
          else mx=Dive.clamp(ox+step*59,57,1223);
        }
        markers.push({x:mx,y:my});
        circle(mx,my,23,'#03182edb');
        circle(mx,my,23,color,1.8);
        layer(mx,my,()=>icon('play',0,0,color,.82),1,Math.atan2(q.y-p.y,q.x-p.x));
        label(ready?'ШЛЮЗ':String(s.buoys.indexOf(q)+1),mx,my+38,15,color,750,'center');
      }
    }
    hud(s);
  }
  function shadeHit(alpha) {
    const g=c.createRadialGradient(640,360,120,640,360,640);
    g.addColorStop(0,'#ff212100'); g.addColorStop(1,'#ff341f');
    c.save();c.globalAlpha=alpha;box(0,0,1280,720,0,g);c.restore();
  }
  function hud(s) {
    const glass='#031629e0', edge='#b5e9ff40', safe=s.left>18?teal:'#ff7859';
    const px=s.player.x-camera.x, py=s.player.y-camera.y;
    const fade=(x,y,w,h)=>{
      const dx=Math.max(x-px,px-x-w,0),dy=Math.max(y-py,py-y-h,0);
      c.globalAlpha=Dive.clamp(Math.hypot(dx,dy)/68,.18,1);
    };
    fade(25,23,333,59);
    box(25,23,333,59,17,glass,edge);
    icon('shield',54,52,milk,.87);
    for(let i=0;i<s.maxHp;i++) box(77+i*26,44,21,16,5,i<s.hp?'#ff8b67':'#344655');
    line([185,38,185,66],edge,1);
    label('O₂',202,52,21,safe,750);
    label(Math.ceil(s.left-1e-9)+' с',238,52,21,milk,700);
    circle(326,52,14,'#335360',3);
    circle(326,52,14,safe,3,-Math.PI*.5,-Math.PI*.5+tau*Math.min(1,s.left/s.level.time));
    fade(471,23,338,59);
    box(471,23,338,59,17,glass,edge);
    icon('wave',501,52,s.count===s.buoys.length?teal:gold);
    label(s.count===s.buoys.length?'До шлюзу':'Маяки',531,53,21,milk,700);
    label(s.count+' / '+s.buoys.length,777,53,20,gold,750,'right',.4,mono);
    fade(979,23,270,59);
    box(979,23,138,59,17,glass,edge);
    label('↓ '+s.level.depth+' м',1048,53,19,milk,600,'center',0,mono);
    round('sound',1156,52,ui.audio?'sound':'mute');
    round('pause',1222,52,'pause');
    fade(26,619,255,76);
    const active=area('pulse',26,619,255,76), color=s.cooldown?soft:teal;
    box(26,619,255,76,19,glass,active?gold:edge,1.5);
    circle(68,657,25,'#2b4959',3);
    circle(68,657,25,color,3,-Math.PI*.5,-Math.PI*.5+tau*(1-s.cooldown/s.recharge));
    icon('wave',68,657,color,1.14);
    label(s.cooldown?'Готовий за '+Math.ceil(s.cooldown)+' с':'Сонар готовий',109,645,19,color,700);
    label('ПРОБІЛ',109,672,14,soft,600,'left',1.6);
    fade(400,630,480,53);
    let note=s.noticeTime>0?s.notice:'';
    if(!note && s.count===s.buoys.length) note='Повернися до станції';
    else if(!note && s.index===0 && s.count===0 && s.elapsed<15) note=s.scan>0?'Рухайся до жовтого маяка':'Рухайся стрілками  ·  Пробіл — пошук';
    else if(!note && s.left<18) note='Мало кисню! Шукай зелений контейнер';
    if(note) {
      box(400,630,480,53,16,glass,edge);
      label(note,640,657,20,milk,600,'center',0,font,450);
    }
    c.globalAlpha=1;
  }
  function stars(x,y,total,size=1) {
    for(let i=0;i<3;i++)icon('star',x+(i-1)*35*size,y,i<total?gold:'#426074',size);
  }
  function page(title,sub) {
    Ocean.draw(c,ui.index,time,0,0,true);
    shade(.63);
    center(sub,66,15,teal,700,3);
    center(title,122,46,milk,750);
    round('back',62,55,'back'); controls();
  }
  function chart() {
    page('Карта глибин','МАРШРУТ ЕКСПЕДИЦІЇ');
    for(let i=0;i<3;i++){
      const l=Dive.levels[i], x=83+380*i, locked=i>0&&!ui.save.stars[i-1];
      const focus=!locked&&area('level'+i,x,194,354,380);
      const detail=['#63eddb','#cf95ff','#ff9761'][i];
      box(x,194,354,380,23,'#04192bea',focus?gold:'#507087ae',focus?3:1.5);
      label('0'+(i+1),x+27,234,19,detail,700,'left',1,mono);
      label(l.depth+' м',x+325,234,19,detail,700,'right',1,mono);
      layer(x+177,326,()=>{
        circle(0,0,74,detail+'22',1.5);
        circle(0,0,56,detail+'33',1.5);
        line([-118,0,118,0],detail+'33');
        for(let j=0;j<20;j++){
          const a=j*tau/20; circle(86*Math.cos(a),86*Math.sin(a),1.6,detail+'66');
        }
        if(i===2)Art.eel(c,time,false);
        else if(i===1)Art.mine(c,time,false);
        else Art.jelly(c,time,false);
      },1.18);
      label(l.name,x+177,445,27,locked?soft:milk,750,'center');
      if(locked){
        icon('lock',x+177,494,soft,.88);
        label('Пройди сектор 0'+i,x+177,536,17,soft,600,'center');
      }else{
        stars(x+177,493,ui.save.stars[i]);
        label(ui.save.best[i]?'Рекорд  ·  '+ui.save.best[i].toFixed(1)+' с':l.buoys.length+(i===2?' маяків   /   ':' маяки   /   ')+l.time+' с',x+177,539,17,soft,600,'center');
      }
    }
    center('Зірки за повернення, цілий корпус і швидкість',637,19,soft,600);
  }
  function wrap(text,x,y,w,px,color=soft) {
    c.font='500 '+px+'px '+font;
    let str='';
    for(const word of text.split(' ')) {
      if(c.measureText(str+' '+word).width>w) {
        label(str,x,y,px,color,500); y+=px*1.41; str='';
      }
      str+=(str?' ':'')+word;
    }
    label(str,x,y,px,color,500);
  }
  function brief() {
    const l=Dive.levels[ui.index];
    page(l.name,'СЕКТОР   0'+(ui.index+1)+'    /    '+l.depth+' М');
    box(167,193,946,326,25,'#031526de','#83cde955',1.5);
    wrap(l.story,218,250,475,23,milk);
    label('МАЯКИ',219,385,15,teal,700,'left',2);
    label('КИСЕНЬ',379,385,15,teal,700,'left',2);
    label('НА ЧАС',541,385,15,teal,700,'left',2);
    label(String(l.buoys.length),218,431,36,milk,700);
    label(l.time+' с',378,431,36,milk,700);
    label(l.par+' с',540,431,36,milk,700);
    line([730,227,730,485],'#7aafc459',1.5);
    const x=918,y=340;
    for(const r of [42,78,114]) circle(x,y,r,'#82ead741',1.2);
    for(const a of [0,Math.PI*.5])layer(x,y,()=>line([-120,0,120,0],'#82ead741',1),1,a);
    layer(x,y,()=>line([0,0,113,0],teal,2),1,time*.87);
    for(const [bx,by] of l.buoys) {
      const px=x+(bx/l.size[0]-.5)*191,py=y+(by/l.size[1]-.5)*157;
      circle(px,py,12,gold+'66',1.5); circle(px,py,5,gold);
    }
    icon('target',x-86,y+(l.start[1]/l.size[1]-.5)*157,teal,.7);
    label('ШЛЮЗ  /  МАЯКИ',x,483,14,soft,700,'center',2);
    button('dive','Зануритися',478,560,324,62,true,'play');
    center('Стрілки або WASD — рух      ·      Пробіл — сонар      ·      Esc — пауза',665,18,soft,550);
  }
  function help() {
    page('Як грати','БОРТОВИЙ ДОВІДНИК');
    const rows=[
      ['Рух', 'Стрілки, WASD або утримуй вказівник у напрямку руху.'],
      ['Маяки', 'Підпливи до кожного жовтого маяка. Зелений уже працює.'],
      ['Сонар', 'Пробіл показує напрямки на 4 с і зупиняє ворогів поруч на 2,5 с.'],
      ['Небезпека', 'Медузи, міни та вугри псують корпус. Стрілки у воді позначають течію.'],
      ['Запаси', 'Зелений контейнер дає 8 с кисню та відновлює одну поділку міцності.'],
      ['Шлюз', 'Повернися до станції, коли всі маяки запрацюють. Стеж за киснем.']
    ];
    rows.forEach(([a,b],i)=>{
      const y=206+67*i;
      if(i) line([137,y-34,1143,y-34],'#98c2d531',1);
      layer(179,y,()=>[
        ()=>Art.sub(c,time,.4,false),()=>Art.beacon(c,time,false),()=>icon('wave',0,0,teal,2.4),
        ()=>Art.jelly(c,time,false),()=>aid(time),()=>Art.dock(c,time,true)
      ][i](),[.63,.65,.68,.5,.75,.24][i]);
      label(a,246,y,21,gold,700);
      label(b,428,y,19,milk,500,'left',0,font,712);
    });
    button('return','Зрозуміло',510,602,260,55,true);
    center('Esc — пауза     ·     M — звук     ·     F — на весь екран',692,16,soft);
  }
  function upgrade() {
    page('Обери модуль','МАЙСТЕРНЯ   /   БАТИСКАФ 07');
    Dive.modules.forEach(([name,desc,symbol],i)=>{
      const x=96+i*370, owned=ui.save.mods.slice(0,ui.index-1).includes(i);
      const focus=!owned&&area('mod'+i,x,220,348,287);
      box(x,220,348,287,19,'#051c2efa',focus?gold:'#40708b',focus?3:1);
      icon(symbol,x+174,297,owned?soft:gold,2.35);
      label(name,x+174,379,25,milk,700,'center');
      label(desc,x+174,421,18,soft,500,'center');
      label(owned?'УЖЕ ВСТАНОВЛЕНО':'ВСТАНОВИТИ',x+174,472,14,owned?soft:teal,700,'center',2);
    });
    center('Модуль працюватиме в наступному зануренні та в глибших секторах.',596,20,milk,550);
    center('Під час повторного проходження можна змінити оснащення.',638,18,soft,500);
  }
  function overlay(s) {
    shade(.64);
    box(343,65,594,589,30,'#04192bf2','#6998ae90',1.5);
    const mode=ui.screen, pause=mode==='pause', win=mode==='won', final=win&&s.index===2;
    center('СЕКТОР  0'+(s.index+1)+'   /   '+s.level.name.toUpperCase(),125,15,teal,750,2.6);
    center(pause?'Пауза':win?(final?'Мережу відновлено':'Сектор пройдено'):'Сигнал утрачено',186,42,milk,750);
    if(win){
      stars(640,265,s.stars,2.16);
      center('Маяки   '+s.count+' / '+s.count+'      ·      Час   '+s.elapsed.toFixed(1)+' с',334,23,milk,600);
      center('Удари   '+s.hits+'      ·      Ціль   ≤ '+s.level.par+' с',377,20,soft,550);
      if(final) center('Усі 12 маяків на зв’язку. Експедицію завершено.',425,19,teal,600);
      button(final?'home':'next',final?'Головне меню':'Далі',467,472,346,60,true,'play');
      button('chart','Карта глибин',467,553,346,56,false,'map');
    }else{
      center(pause?'Кисень   '+Math.ceil(s.left-1e-9)+' с      ·      Маяки   '+s.count+' / '+s.buoys.length:s.notice,264,24,pause?milk:gold,600);
      center(pause?'Час зупинено':s.hp?'Шукай зелені контейнери з киснем.':'Зупиняй небезпеки імпульсом сонара.',308,19,soft,550);
      button(pause?'resume':'retry',pause?'Продовжити':'Ще раз',467,377,346,62,true,'play');
      button(pause?'retry':'chart',pause?'Почати спочатку':'Карта глибин',467,464,346,57);
      button('home','Головне меню',467,535,346,57);
    }
    controls();
  }
  function draw(model,t){
    ui=model;time=t;hits=[];
    c.save(); c.lineJoin='round'; c.lineCap='round';
    if(ui.screen==='home') home();
    else if(ui.screen==='map') chart();
    else if(ui.screen==='help') help();
    else if(ui.screen==='brief') brief();
    else if(ui.screen==='upgrade') upgrade();
    else {
      world(ui.dive);
      if(ui.screen!=='play') { hits=[]; overlay(ui.dive); }
    }
    c.restore();
    return hits;
  }
  return {draw,getCamera};
};
