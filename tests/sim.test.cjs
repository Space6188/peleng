'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {levels, STEP, create, tick, dist} = require('../src/sim.js');

const idle = {x: 0, y: 0};
const pulse = {...idle, pulse: true};

function run(s, frames, input = idle) {
  for (let i = 0; i < frames; i++) tick(s, input);
}

function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 1e-8, `Очікували ${expected}, отримали ${value}`);
}

function place(s, point, offset = 0) {
  Object.assign(s.player, {x: point.x + offset, y: point.y, vx: 0, vy: 0});
}

function mineAt(s, offset) {
  const x = s.player.x + offset, y = s.player.y;
  return {kind: 'mine', x, y, a: x, b: y, dx: 0, dy: 0, phase: 0, rate: 0, stun: 0};
}

function eventNames(s) {
  return s.events.map(e => e.name);
}

test('Нове занурення не успадковує наслідків попереднього', () => {
  const mods = [0];
  const a = create(0, mods);
  mods.push(2);
  a.buoys[0].active = a.supplies[0].active = true;
  a.foes[0].stun = 2;
  tick(a, pulse);
  const b = create(0);
  assert.deepEqual(a.mods, [0]);
  assert.equal(b.buoys[0].active, false);
  assert.equal(b.supplies[0].active, false);
  assert.equal(b.foes[0].stun, 0);
  assert.equal(b.wave, null);
  assert.equal(b.status, 'playing');
  assert.equal(b.hp, 3);
  assert.equal(b.left, 90);
});

test('Шлюзи, маяки та запаси розміщені поза рифами', () => {
  for (const [index, level] of levels.entries()) {
    const s = create(index);
    assert.equal(s.buoys.length, index + 3);
    for (const pt of [s.dock, s.player, ...s.buoys, ...s.supplies]) {
      assert.ok(pt.x >= 52 && pt.x <= level.size[0] - 52);
      assert.ok(pt.y >= 65 && pt.y <= level.size[1] - 57);
      for (const [x, y, rx, ry] of level.reefs) {
        const d = Math.hypot((pt.x - x) / (rx + 34), (pt.y - y) / (ry + 24));
        assert.ok(d >= 1, `${level.name} • ${pt.x}, ${pt.y}`);
      }
    }
  }
});

test('Діагональне керування зберігає швидкість, турбіна додає 25 %', () => {
  const straight = create(0), diagonal = create(0), turbo = create(0, [2]);
  const start = {...straight.player};
  run(straight, 45, {x: 1, y: 0});
  run(diagonal, 45, {x: 1, y: -1});
  run(turbo, 45, {x: 1, y: 0});
  const d = dist(start, straight.player);
  assert.ok(d > 0);
  near(dist(start, diagonal.player), d);
  near(dist(start, turbo.player), 1.25 * d);
  const vx = straight.player.vx;
  tick(straight, idle);
  assert.ok(straight.player.vx > 0 && straight.player.vx < vx);
});

test('Корпус зупиняється на межах карти та не втрачає міцність', () => {
  const s = create(0);
  run(s, 260, {x: -1, y: -1});
  assert.equal(s.player.x, 52);
  assert.equal(s.player.y, 65);
  assert.equal(s.hp, s.maxHp);
});

test('Еліптичний риф блокує рух та коректно виштовхує з центра', () => {
  const s = create(0);
  s.foes = [];
  const [x, y, rx, ry] = s.level.reefs[0];
  place(s, {x: x - rx - 50, y});
  run(s, 60, {x: 1, y: 0});
  near(s.player.x, x - rx - 34);
  place(s, {x, y});
  tick(s, idle);
  near(s.player.x, x + rx + 34);
  near(s.player.y, y);
  place(s, {x, y: y - 10});
  tick(s, idle);
  near(s.player.y, y - ry - 24);
  assert.equal(s.hits, 0);
});

test('Течія діє всередині зони, на її межі не діє, рух проти неї можливий', () => {
  const s = create(1);
  s.foes = [];
  const [x, y, w, h, fx, fy] = s.level.currents[0];
  const center = {x: x + w / 2, y: y + h / 2};
  place(s, {x, y: center.y});
  tick(s, idle);
  assert.equal(s.player.vy, 0);
  place(s, center);
  tick(s, idle);
  near(s.player.vx, fx * (1 - Math.exp(-7 * STEP)));
  near(s.player.vy, fy * (1 - Math.exp(-7 * STEP)));
  assert.ok(s.player.y > center.y);
  run(s, 20, {x: 0, y: -1});
  assert.ok(s.player.y < center.y);
});

test('Хвиля сонара досягає рівно 300 пікселів за пів секунди', () => {
  const s = create(0);
  s.foes = [mineAt(s, 300), mineAt(s, 300.01)];
  const origin = {...s.player};
  tick(s, pulse);
  assert.deepEqual(eventNames(s), ['pulse']);
  run(s, 28, {x: -1, y: 0});
  assert.equal(s.wave.radius, 290);
  assert.equal(s.foes[0].stun, 0);
  tick(s, idle);
  assert.equal(s.wave.radius, 300);
  assert.equal(dist(s.wave, origin), 0);
  assert.ok(s.foes[0].stun > 0);
  assert.equal(s.foes[1].stun, 0);
  tick(s, idle);
  assert.equal(s.wave, null);
});

test('Імпульс на 2,5 с вимикає міну до перевірки зіткнення', () => {
  const s = create(0);
  s.foes = [mineAt(s, 0)];
  tick(s, pulse);
  run(s, 149);
  assert.equal(s.hits, 0);
  assert.equal(s.foes[0].stun, 0);
  tick(s, idle);
  assert.equal(s.hits, 1);
});

for (const seconds of [6, 4]) {
  test(`Перезаряджання сонара триває ${seconds} с, підсвітка триває 4 с`, () => {
    const s = create(0, seconds === 4 ? [1] : []);
    tick(s, pulse);
    assert.equal(s.cooldown, seconds);
    run(s, 239, pulse);
    near(s.scan, STEP);
    tick(s, idle);
    assert.equal(s.scan, 0);
    if (seconds === 6) {
      run(s, 119, pulse);
      near(s.cooldown, STEP);
      assert.deepEqual(eventNames(s), []);
      tick(s, idle);
    }
    assert.equal(s.cooldown, 0);
    tick(s, pulse);
    assert.deepEqual(eventNames(s), ['pulse']);
  });
}

test('Одночасні зіткнення та повторний контакт до двох секунд забирають одну поділку', () => {
  const s = create(0);
  s.foes = [mineAt(s, 56.01)];
  tick(s, idle);
  assert.equal(s.hits, 0);
  s.foes = [mineAt(s, 56), mineAt(s, 0)];
  tick(s, idle);
  assert.deepEqual(eventNames(s), ['hit']);
  assert.equal(s.hp, 2);
  run(s, 119);
  assert.equal(s.hits, 1);
  tick(s, idle);
  assert.equal(s.hp, 1);
  assert.equal(s.hits, 2);
});

test('Посилений корпус витримує третій удар, четвертий завершує занурення', () => {
  const s = create(0, [0]);
  assert.equal(s.maxHp, 4);
  s.foes = [mineAt(s, 0)];
  run(s, 241);
  assert.equal(s.hp, 1);
  assert.equal(s.status, 'playing');
  run(s, 120);
  assert.equal(s.hp, 0);
  assert.equal(s.status, 'lost');
  assert.deepEqual(eventNames(s), ['hit', 'loss']);
});

test('Запас додає 8 с і одну поділку міцності лише один раз', () => {
  const s = create(0);
  s.foes = [];
  s.hp = 1;
  place(s, s.supplies[0], 54.01);
  tick(s, idle);
  assert.equal(s.supplies[0].active, false);
  place(s, s.supplies[0], 54);
  tick(s, idle);
  assert.deepEqual(eventNames(s), ['supply']);
  assert.equal(s.hp, 2);
  assert.equal(s.supplies[0].active, true);
  run(s, 59);
  near(s.left, s.level.time + 8 - s.elapsed);
  assert.equal(s.hp, 2);
  assert.deepEqual(eventNames(s), []);
});

test('За повної міцності запас поповнює тільки кисень', () => {
  const s = create(0, [0]);
  place(s, s.supplies[1]);
  tick(s, idle);
  assert.equal(s.hp, 4);
  near(s.left, s.level.time + 8 - STEP);
});

test('На кожній глибині останній такт без кисню завершує гру', () => {
  for (const [i, seconds] of [90, 100, 110].entries()) {
    const s = create(i);
    run(s, seconds * 60 - 1);
    assert.equal(s.status, 'playing');
    near(s.left, STEP);
    tick(s, idle);
    assert.equal(s.left, 0);
    assert.equal(s.status, 'lost');
    assert.equal(s.elapsed, seconds);
    assert.deepEqual(eventNames(s), ['loss']);
    tick(s, pulse);
    assert.equal(s.elapsed, seconds);
    assert.deepEqual(eventNames(s), []);
  }
});

test('Вичерпання кисню має пріоритет над поповненням запасу', () => {
  const s = create(0);
  s.left = STEP;
  place(s, s.supplies[0]);
  tick(s, idle);
  assert.equal(s.status, 'lost');
  assert.equal(s.supplies[0].active, false);
});

test('Шлюз приймає батискаф лише після активації кожного маяка', () => {
  const s = create(0);
  s.foes = [];
  place(s, s.dock);
  tick(s, idle);
  assert.equal(s.status, 'playing');
  place(s, s.buoys[0], 68.01);
  tick(s, idle);
  assert.equal(s.count, 0);
  for (let i = 0; i < s.buoys.length; i++) {
    place(s, s.buoys[i], 68);
    tick(s, idle);
    assert.deepEqual(eventNames(s), ['beacon']);
    tick(s, idle);
    assert.equal(s.count, i + 1);
    assert.equal(s.status, 'playing');
  }
  place(s, s.dock, 94.01);
  tick(s, idle);
  assert.equal(s.status, 'playing');
  place(s, s.dock, 94);
  tick(s, idle);
  assert.equal(s.status, 'won');
  assert.deepEqual(eventNames(s), ['win']);
  assert.equal(s.stars, 3);
  const finish = s.elapsed;
  run(s, 60, {x: 1, y: 1});
  assert.equal(s.elapsed, finish);
  assert.equal(dist(s.player, s.dock), 94);
});

test('Зірки за час і відсутність пошкоджень нараховуються незалежно', () => {
  for (const [hits, overtime, stars] of [[0, 0, 3], [1, 0, 2], [0, 1, 2], [1, 1, 1]]) {
    const s = create(0);
    s.foes = [];
    s.hits = hits;
    s.ticks = s.level.par * 60 - 1 + overtime;
    s.buoys.forEach(b => { b.active = true; });
    s.count = s.buoys.length;
    place(s, s.dock);
    tick(s, idle);
    assert.equal(s.status, 'won');
    near(s.elapsed, s.level.par + overtime * STEP);
    assert.equal(s.stars, stars);
  }
});

test('Після імпульсу медуза та вугор продовжують патрулювання з тієї самої точки', () => {
  for (const index of [0, 2]) {
    const s = create(index);
    const enemy = s.foes[0];
    s.foes = [enemy];
    place(s, enemy);
    const before = {...enemy};
    tick(s, pulse);
    run(s, 149);
    assert.equal(dist(before, enemy), 0);
    assert.equal(enemy.phase, before.phase);
    assert.equal(s.hits, 0);
    tick(s, idle);
    assert.ok(dist(before, enemy) > 0);
    near(enemy.phase, before.phase + STEP * before.rate);
    assert.equal(s.hits, 1);
  }
});

test('Руйнування корпусу в мить повернення до шлюзу завершується поразкою', () => {
  const s = create(0);
  place(s, s.dock);
  s.foes = [mineAt(s, 0)];
  s.buoys.forEach(b => { b.active = true; });
  s.count = s.buoys.length;
  s.hp = 1;
  tick(s, idle);
  assert.equal(s.status, 'lost');
  assert.equal(s.stars, undefined);
  assert.deepEqual(eventNames(s), ['hit', 'loss']);
});
