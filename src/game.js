(() => {
  'use strict';
  const canvas = document.querySelector('canvas'), view = createView(canvas);
  const keys = new Set(), slot = 'peleng-v1';
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(slot));
      if (data.stars.length === 3 && data.stars.every(n => [0,1,2,3].includes(n)) &&
          data.best.length === 3 && data.best.every(Number.isFinite) &&
          data.mods.length <= 2 && data.mods.every(n => [0,1,2].includes(n))) return data;
    } catch {}
    return {stars: [0,0,0], best: [0,0,0], mods: [], audio: true};
  }
  const save = load();
  const ui = {screen:'home', save, index:0, audio:save.audio, active:'start', dive:null};
  let buttons = [], aim = null, pulse = false, previous = 0, lag = 0, t = 0;
  function persist() {
    try { localStorage.setItem(slot, JSON.stringify(save)); } catch {}
  }
  function draw() { buttons = view.draw(ui,t); }
  function show(screen, active = '') {
    keys.clear();
    aim = null; pulse = false; lag = 0;
    ui.screen = screen;
    ui.active = active;
    if(screen==='map') ui.mapIndex=Number(active.slice(-1));
    canvas.style.cursor='default';
    draw();
  }
  function chart() {
    show('map','level'+Math.max(0,save.stars.indexOf(0)));
  }
  function prologue(destination) {
    Object.assign(ui,{destination,chapter:0,elapsed:0,hold:false});
    show('intro','scene');
  }
  function page(step) {
    if(ui.chapter+step>=3) {
      save.storySeen=true;
      persist();
      if(ui.destination==='home') return show('home','start');
      if(ui.destination==='map') return chart();
      return sector(ui.mapIndex);
    }
    ui.chapter=Math.max(0,ui.chapter+step);
    ui.elapsed=ui.hold ? .46 : 0;
    show('intro','scene');
  }
  function focusLevel(i) {
    ui.mapIndex=i;
    ui.active='level'+i;
  }
  function sector(i) {
    ui.index = i;
    if (i === 0) return show('brief','dive');
    const prior = save.mods.slice(0,i-1);
    show('upgrade','mod'+[0,1,2].find(k=>!prior.includes(k)));
  }
  function start() {
    ui.dive = Dive.create(ui.index,save.mods.slice(0,ui.index));
    show('play');
  }
  function finish(s) {
    if (s.status==='lost') return show('lost','retry');
    const i = s.index;
    save.stars[i] = Math.max(save.stars[i],s.stars);
    save.best[i] = Math.min(save.best[i] || Infinity, s.elapsed);
    persist();
    show('won',i===2?'home':'next');
  }
  function fullscreen() {
    if(document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(()=>{});
  }
  function choose(action) {
    if(!action) return;
    if(action === 'full') return fullscreen();
    if(action === 'pulse') { pulse=true; return; }
    if(action === 'sound') {
      ui.audio = save.audio = !ui.audio;
      persist(); Sound.start(ui.audio); Sound.play('click');
      return;
    }
    Sound.play('click');
    if(action === 'start') return save.storySeen ? chart() : prologue('map');
    if(action === 'story') return prologue('home');
    if(action === 'scene') return page(1);
    if(action === 'prevScene') return page(-1);
    if(action === 'skip') return page(3);
    if(action === 'hold') { ui.hold=!ui.hold; return; }
    if(action === 'map' || action === 'chart') return chart();
    if(action === 'return' || action === 'home') { ui.index=0;show('home','start'); }
    if(action === 'help') show('help','return');
    if(action === 'back') {
      if(['upgrade','brief'].includes(ui.screen)) show('map','level'+ui.index);
      else choose('home');
    }
    if(action.startsWith('level') || action==='launch') {
      if(action!=='launch') focusLevel(+action.slice(-1));
      if(ui.mapIndex>0&&!save.stars[ui.mapIndex-1]) return;
      return save.storySeen ? sector(ui.mapIndex) : prologue('sector');
    }
    if(action === 'dive' || action === 'retry') start();
    if(action === 'pause') show('pause','resume');
    if(action === 'resume') show('play');
    if(action === 'next') sector(ui.index+1);
    if(action.startsWith('mod')) {
      save.mods[ui.index-1] = +action.slice(-1);
      persist();
      show('brief','dive');
    }
  }
  function select(step) {
    if(ui.screen==='map') return focusLevel((ui.mapIndex+step+3)%3);
    const ids=buttons.map(b=>b.id).filter(k=>!['sound','full','back'].includes(k));
    let i = ids.indexOf(ui.active);
    ui.active = ids[i<0?0:(i+step+ids.length)%ids.length];
  }
  const up = ['ArrowUp','KeyW'], down = ['ArrowDown','KeyS'];
  const right = ['ArrowRight','KeyD'], left = ['ArrowLeft','KeyA'];
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey) return;
    const k=e.code;
    if(![...up,...down,...left,...right,'Space','Enter','Escape','KeyP','KeyM','KeyF'].includes(k))return;
    e.preventDefault();
    if(e.repeat)return;
    Sound.start(ui.audio);
    keys.add(k);
    if(k==='KeyM') return choose('sound');
    if(k==='KeyF') return fullscreen();
    if(ui.screen==='intro') {
      if(k==='Escape') return choose('skip');
      if(k==='KeyP') return choose('hold');
      return choose([...left,...up].includes(k)?'prevScene':'scene');
    }
    if(k==='Escape'||k==='KeyP') {
      if(ui.screen==='play') choose('pause');
      else if(ui.screen==='pause') choose('resume');
      else if(k==='Escape') choose('back');
    } else if(ui.screen==='play') {
      if(k==='Space') pulse=true;
    } else if([...right,...down].includes(k)) select(1);
    else if([...left,...up].includes(k)) select(-1);
    else if(k==='Enter'||k==='Space') choose(ui.screen==='map'?'launch':ui.active || buttons.find(b=>!['back','sound','full'].includes(b.id))?.id);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{ if (ui.screen==='play') show('pause','resume'); });
  function locate(e) {
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left)*1280/rect.width,y=(e.clientY-rect.top)*720/rect.height;
    const id=buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.id;
    return {id,x,y,pointer:e.pointerId};
  }
  canvas.onpointermove=e=>{
    const pos=locate(e);
    canvas.style.cursor=pos.id?'pointer':ui.screen==='play'?'crosshair':'default';
    if(aim && aim.pointer===e.pointerId) aim=pos;
    else if(pos.id?.startsWith('level')) focusLevel(+pos.id.slice(-1));
    else if(pos.id) ui.active=pos.id;
  };
  canvas.onpointerdown=e=>{
    e.preventDefault();
    Sound.start(ui.audio);
    const pos=locate(e);
    if(pos.id?.startsWith('level')&&e.pointerType==='touch') {
      focusLevel(+pos.id.slice(-1));
      return draw();
    }
    if(pos.id) choose(pos.id);
    else if(ui.screen==='play') { aim=pos;canvas.setPointerCapture(e.pointerId); }
  };
  canvas.onpointerup=canvas.onpointercancel=e=>{ if(aim?.pointer===e.pointerId) aim=null; };
  canvas.oncontextmenu=e=>e.preventDefault();
  function input() {
    const held = group=>Number(group.some(k=>keys.has(k)));
    let x=held(right)-held(left),y=held(down)-held(up);
    if(aim) {
      const cam=view.getCamera(ui.dive);
      x=(aim.x+cam.x-ui.dive.player.x)/75;
      y=(aim.y+cam.y-ui.dive.player.y)/75;
    }
    const value={x,y,pulse};
    pulse=false;
    return value;
  }
  function frame(now) {
    const delta = Math.min(.12,(now-previous)/1000);
    previous=now;
    t+=delta;
    if(ui.screen==='intro'&&!ui.hold&&!document.hidden) {
      const before=ui.elapsed;
      ui.elapsed+=delta;
      const cue=(at,name)=>{ if(before<at&&ui.elapsed>=at) Sound.play(name); };
      if(ui.chapter===0) { cue(1.59,'thunder'); cue(4.96,'thunder'); }
      if(ui.chapter===1) cue(2.55,'outage');
      if(ui.chapter===2) cue(4.85,'pulse');
      if(ui.elapsed>=9) page(1);
    }
    if(ui.screen==='play') {
      lag+=delta;
      while(lag>=Dive.STEP){
        lag-=Dive.STEP;
        Dive.tick(ui.dive,input());
        for(const e of ui.dive.events) Sound.play(e.name);
        if(ui.dive.status!=='playing') { finish(ui.dive); break; }
      }
    }
    draw();
    requestAnimationFrame(frame);
  }
  draw();
  requestAnimationFrame(frame);
})();
