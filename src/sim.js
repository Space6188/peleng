(function (root) {
  'use strict';
  const levels = [
    {
      name: 'Сонячний шельф', depth: 80, size: [2320, 1120], time: 90, par: 45,
      story: 'Після шторму на шельфі замовкли три маяки. Віднови зв’язок і повернися до шлюзу.',
      start: [178, 556],
      buoys: [[755, 395], [1960, 320], [1650, 890]],
      reefs: [[430, 890, 190, 130], [1090, 220, 107, 184], [1200, 679, 198, 104], [2130, 614, 112, 78]],
      foes: [
        ['jelly', 900, 555, 0, 198, 0.9], ['jelly', 1530, 361, 80, 120, 1.1],
        ['jelly', 1910, 700, 103, 70, 1], ['jelly', 818, 865, 148, 32, 1.3]
      ],
      supplies: [[1330, 447], [890, 970]], currents: []
    },
    {
      name: 'Сутінкова арка', depth: 360, size: [2860, 1380], time: 100, par: 60,
      story: 'Течія затягнула міни під арку. Імпульс на мить вимкне їхні датчики.',
      start: [183, 524],
      buoys: [[720, 1090], [1480, 225], [2570, 435], [2250, 1130]],
      reefs: [[487, 451, 115, 218], [1090, 960, 132, 212], [930, 190, 157, 125],
        [1610, 665, 218, 147], [2045, 335, 98, 167], [2520, 794, 182, 112], [1540, 1300, 202, 108]],
      foes: [
        ['mine', 600, 894], ['jelly', 867, 585, 85, 200, 1.1], ['mine', 1245, 412],
        ['mine', 1530, 937], ['jelly', 1870, 540, 30, 180, 1.55], ['mine', 2310, 385],
        ['jelly', 2130, 855, 154, 90, 1.2], ['mine', 2450, 1090], ['jelly', 850, 1240, 264, 0, 1]
      ],
      supplies: [[835, 394], [1880, 1110], [2680, 700]],
      currents: [[1110, 490, 260, 258, 0, 112], [1710, 898, 430, 165, 94, 0]]
    },
    {
      name: 'Вогняний розлом', depth: 920, size: [3500, 1580], time: 110, par: 75,
      story: 'На дні розлому полюють вугри. Поверни в мережу останні п’ять маяків і виведи станцію на зв’язок.',
      start: [175, 784],
      buoys: [[731, 280], [1255, 1325], [1910, 721], [3060, 248], [3190, 1260]],
      reefs: [[472, 452, 105, 212], [600, 1125, 192, 100], [1060, 240, 150, 195],
        [1025, 821, 96, 182], [1540, 505, 171, 126], [1582, 1108, 217, 115], [1930, 212, 107, 117],
        [2140, 990, 92, 175], [2530, 655, 218, 118], [2670, 1330, 142, 149], [3030, 865, 154, 196]],
      foes: [
        ['eel', 640, 710, 255, 21, 1.1], ['mine', 852, 432], ['jelly', 890, 1170, 53, 179, 1.2],
        ['eel', 1370, 863, 145, 110, 1.53], ['mine', 1360, 684], ['mine', 1758, 321], ['mine', 1900, 910],
        ['eel', 2210, 460, 266, 55, 1.37], ['mine', 2478, 245], ['jelly', 2870, 367, 124, 208, 1.5],
        ['eel', 3300, 754, 68, 238, 1.3], ['mine', 3040, 1244], ['jelly', 2435, 1040, 150, 128, 1.6],
        ['mine', 2190, 1330], ['eel', 1707, 1363, 280, 20, 1.05]
      ],
      supplies: [[670, 895], [1248, 540], [2089, 333], [2802, 897]],
      currents: [[890, 441, 340, 220, -119, 0], [1730, 523, 291, 347, 0, 96],
        [2300, 820, 438, 245, 114, 0], [2830, 161, 206, 470, 0, 130]]
    }
  ];
  const modules = [
    ['Посилений корпус', 'Четверта поділка міцності', 'shield'],
    ['Швидкий сонар', 'Імпульс кожні 4 с замість 6 с', 'wave'],
    ['Турбіна', 'Швидкість зростає на 25 %', 'bolt']
  ];
  const STEP = 1 / 60;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const point = ([x, y]) => ({x, y, active: false});
  function create(index, mods = []) {
    const level = levels[index];
    const hp = mods.includes(0) ? 4 : 3;
    return {
      index, level, mods: [...mods], status: 'playing', ticks: 0, elapsed: 0,
      left: level.time, hp, maxHp: hp, invulnerable: 0, hits: 0, count: 0,
      speed: mods.includes(2) ? 300 : 240, recharge: mods.includes(1) ? 4 : 6,
      player: {...point(level.start), x: level.start[0] + 117, vx: 0, vy: 0, face: 1},
      dock: point(level.start), buoys: level.buoys.map(point), supplies: level.supplies.map(point),
      foes: level.foes.map(([kind, x, y, dx = 0, dy = 0, rate = 0], i) =>
        ({kind, x, y, dx, dy, rate, a: x, b: y, phase: 2.4 * i, stun: 0, face: 1})),
      cooldown: 0, wave: null, scan: 0, events: [], notice: '', noticeTime: 0
    };
  }
  function notify(s, name, message, obj = s.player) {
    s.events.push({name, x: obj.x, y: obj.y});
    s.notice = message;
    s.noticeTime = 2.2;
  }
  function sonar(s) {
    if (s.cooldown > 0) return;
    s.wave = {x: s.player.x, y: s.player.y, radius: 0};
    s.cooldown = s.recharge;
    s.scan = 4;
    s.events.push({name: 'pulse'});
  }
  function move(s, input, dt) {
    const p = s.player, {size, reefs, currents} = s.level;
    const length = Math.max(1, Math.hypot(input.x, input.y));
    let vx = s.speed * input.x / length;
    let vy = s.speed * input.y / length;
    for (const [x, y, w, h, fx, fy] of currents) {
      if (p.x > x && p.x < x + w && p.y > y && p.y < y + h) {
        vx += fx;
        vy += fy;
      }
    }
    const blend = 1 - Math.exp(-7 * dt);
    p.vx += (vx - p.vx) * blend;
    p.vy += (vy - p.vy) * blend;
    if (Math.abs(p.vx) > 12) p.face = Math.sign(p.vx);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    for (const [x, y, rx, ry] of reefs) {
      const dx = (p.x - x) / (rx + 34), dy = (p.y - y) / (ry + 24);
      const r = Math.hypot(dx, dy);
      if (r >= 1) continue;
      p.x = x + (rx + 34) * (r ? dx / r : 1);
      p.y = y + (ry + 24) * (r ? dy / r : 0);
    }
    p.x = clamp(p.x, 52, size[0] - 52);
    p.y = clamp(p.y, 65, size[1] - 57);
  }
  function patrol(s, enemy, dt) {
    if (enemy.stun > 0) {
      enemy.stun = enemy.stun <= dt + 1e-9 ? 0 : enemy.stun - dt;
      return;
    }
    enemy.phase += enemy.rate * dt;
    enemy.x = enemy.a + enemy.dx * Math.sin(enemy.phase);
    enemy.y = enemy.b + enemy.dy * Math.sin(enemy.phase * 1.2);
    enemy.face = Math.cos(enemy.phase) < 0 ? -1 : 1;
    const radius = enemy.kind === 'mine' ? 56 : 63;
    if (s.invulnerable > 0 || dist(enemy, s.player) > radius) return;
    s.hp--;
    s.hits++;
    s.invulnerable = 2;
    notify(s, 'hit', 'Пошкодження корпусу');
  }
  function collect(s) {
    for (const b of s.buoys) {
      if (b.active || dist(b, s.player) > 68) continue;
      b.active = true;
      s.count++;
      const last = s.count === s.buoys.length;
      notify(s, 'beacon', last ? 'Мережа працює. До шлюзу!' : 'Маяк у мережі  ·  ' + s.count + ' / ' + s.buoys.length, b);
    }
    for (const kit of s.supplies) {
      if (kit.active || dist(kit, s.player) > 54) continue;
      kit.active = true;
      const repair = s.hp < s.maxHp;
      if (repair) s.hp++;
      s.left += 8;
      notify(s, 'supply', repair ? 'Ремонт +1   ·   Кисень +8 с' : 'Кисень +8 с', kit);
    }
    if (s.count === s.buoys.length && dist(s.dock, s.player) <= 94) {
      s.status = 'won';
      s.stars = 1 + Number(s.hits === 0) + Number(s.elapsed <= s.level.par);
      notify(s, 'win', 'Шлюз відкрито');
    }
  }
  function tick(s, input) {
    s.events.length = 0;
    if (s.status !== 'playing') return;
    s.elapsed = ++s.ticks * STEP;
    s.left = s.left <= STEP + 1e-9 ? 0 : s.left - STEP;
    for (const k of ['cooldown', 'scan', 'invulnerable', 'noticeTime']) {
      s[k] = s[k] <= STEP + 1e-9 ? 0 : s[k] - STEP;
    }
    if (input.pulse) sonar(s);
    move(s, input, STEP);
    if (s.wave) {
      s.wave.radius += 600 * STEP;
      if (s.wave.radius > 300) s.wave = null;
    }
    for (const e of s.foes) {
      if (s.wave && dist(s.wave, e) <= s.wave.radius && !e.stun) e.stun = 2.5;
      patrol(s, e, STEP);
    }
    if (s.hp <= 0 || s.left < 1e-8) {
      s.status = 'lost';
      notify(s, 'loss', s.hp <= 0 ? 'Корпус зруйновано' : 'Кисень вичерпано');
      return;
    }
    collect(s);
  }
  const api = {levels, modules, STEP, clamp, dist, create, tick};
  if (typeof module !== 'undefined') module.exports = api;
  else root.Dive = api;
})(globalThis);
