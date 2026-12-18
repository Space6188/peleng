const test = require('node:test');
const assert = require('node:assert/strict');
const Dive = require('../src/sim.js');
const {pilot,gear} = require('./routes.js');

for (const [index,level] of Dive.levels.entries()) {
  test('Маршрут до всіх маяків і назад · ' + level.name, () => {
    const s = Dive.create(index,gear[index]), route = {i:0};
    const log = [];
    while (s.status==='playing' && s.ticks < 12000) {
      Dive.tick(s,pilot(s,route));
      for (const e of s.events) log.push(e.name);
    }
    assert.equal(s.status,'won');
    assert.equal(log.filter(v=>v==='beacon').length,level.buoys.length);
    assert.ok(s.buoys.every(b=>b.active));
    assert.ok(Dive.dist(s.player,s.dock)<=94);
    assert.equal(log.at(-1),'win');
    assert.equal(s.stars,[2,2,3][index]);
    assert.equal(s.hits,[1,1,0][index]);
    assert.ok(s.left>0);
  });
}
