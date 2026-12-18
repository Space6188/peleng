window.Sound = (() => {
  let ac, master, loop, beat = 0, enabled = true;
  function tone(hz, seconds, gain, delay = 0, end = hz, shape = 'sine', attack = 0.012) {
    if (!ac || !enabled) return;
    const oscillator = ac.createOscillator(), envelope = ac.createGain();
    const t = ac.currentTime + delay;
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(hz, t);
    oscillator.frequency.exponentialRampToValueAtTime(end, t + seconds);
    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(gain, t + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    oscillator.connect(envelope).connect(master);
    oscillator.start(t);
    oscillator.stop(t + seconds + 0.02);
  }
  function score() {
    if (!enabled || document.hidden) return;
    const root = [110, 82.41, 98, 73.416][Math.floor(beat / 8) % 4];
    if (beat % 8 === 0) {
      tone(root, 7, .122, 0, root * .997, 'sine', 1.25);
      tone(root * 1.5, 6, .07, .3, root * 1.503, 'sine', .7);
    }
    const note = [0, 0, 4, 6, 9, 0, 6, 0, 4, 6, 0, 8, 0, 4, 0, 0][beat++ % 16];
    if (note) tone(note * root, 3.8, .041, 0, note * root, 'sine', .1);
  }
  function start(on) {
    enabled = on;
    if (enabled && !ac) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ac = new Context();
      master = ac.createGain();
      master.connect(ac.destination);
      score();
      loop = setInterval(score, 680);
    }
    if (ac) {
      master.gain.setTargetAtTime(enabled ? .48 : 0, ac.currentTime, .02);
      if (enabled && ac.state === 'suspended') ac.resume().catch(() => {});
    }
  }
  function play(name) {
    if (name === 'pulse') {
      tone(860, 1.2, .22, 0, 810);
      tone(815, 1.6, .08, .3);
    }
    if (name === 'hit') tone(136, .45, .29, 0, 25, 'triangle');
    if (name === 'thunder') {
      tone(121, 1.65, .15, 0, 32, 'triangle', .025);
      tone(81, 2.45, .2, .08, 39, 'sine', .13);
      tone(90, 1.6, .08, .38, 46, 'triangle', .23);
    }
    if (name === 'outage') {
      tone(440, .6, .09, 0, 220);
      tone(330, .75, .1, .24, 165);
    }
    if (name === 'click') tone(470, .15, .12, 0, 660);
    const notes = {supply: [523, 784], beacon: [440, 659, 880], win: [330, 440, 659, 880, 988, 1318], loss: [247, 196, 165, 110]};
    notes[name]?.forEach((hz, i) => tone(hz, .9, .16, i * .135));
  }
  return {start, play};
})();
