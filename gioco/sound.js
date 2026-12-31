// Suoni creati al volo dal browser: ronzio della macchinetta, monete, corno da nebbia, mare.
const Sound = (() => {
  let ac, buzz, master, muted = false;
  function noise(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * .97 + (Math.random() * 2 - 1) * .12; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; }
  function start() {
    if (ac) { if (ac.state === "suspended") ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
      const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 520; f.Q.value = .7; buzz = ac.createGain(); buzz.gain.value = 0;
      for (const [hz, type, g] of [[108, "sawtooth", .5], [216.7, "square", .16]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.value = hz; a.gain.value = g; o.connect(a).connect(f); o.start(); }
      f.connect(buzz).connect(master);
      const sea = noise(4), sf = ac.createBiquadFilter(), sg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); sf.type = "lowpass"; sf.frequency.value = 420; sg.gain.value = .05; lfo.frequency.value = .11; lg.gain.value = .03; lfo.connect(lg).connect(sg.gain); lfo.start(); sea.connect(sf).connect(sg).connect(master); sea.start();
    } catch { ac = null; }
  }
  function tone(hz, at, len, vol, type = "sine") { if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + .05); }
  return { start,
    mute(m) { muted = m; if (master) master.gain.value = m ? 0 : 1; },
    buzz(on) { if (buzz) buzz.gain.setTargetAtTime(on ? .1 : 0, ac.currentTime, on ? .02 : .05); },
    buy() { tone(330, 0, .12, .08, "triangle"); tone(495, .05, .16, .07, "triangle"); },
    pay() { [523, 659, 784, 1047].forEach((h, i) => tone(h, i * .07, .5, .07)); },
    unlock() { [392, 523, 659, 784].forEach((h, i) => tone(h, i * .1, .9, .08, "triangle")); },
    horn() { if (!ac || muted) return; tone(98, 0, 2.2, .22, "triangle"); tone(147, 0, 2.2, .1, "sawtooth"); } };
})();
