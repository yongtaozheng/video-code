(() => {
  // 五声音阶。基频、元音的前两个共振峰、起音相对音高。
  const original = [
    [261.63, 540, 930, 0.8], // 哦
    [293.66, 825, 1480, 0.93], // 啊
    [329.63, 645, 2020, 0.73], // 欸
    [392, 440, 890, 0.86], // 呜
    [440, 490, 2460, 0.78], // 咿
  ];

  window.makeSound = function makeSound(concert = false) {
    const singers = [...original];
    if (concert) {
      singers.splice(3, 0, [349.23, 720, 1240, 0.9]); // Fa
      singers.push([493.88, 555, 1990, 0.88]); // Si (B4)
    }
    let ctx, mix, limiter, master, air;
    let muted = false;
    const voices = new Map();
    const nextHit = new Map();

    // 部分触屏浏览器要等首次抬手才会激活音频。只保留仍按着的声部和最近的触发音。
    const waiting = new Map();
    let firstFx;

    function gain(value, output) {
      const node = ctx.createGain();
      node.gain.value = value;
      node.connect(output);
      return node;
    }

    function unlock() {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio || (!ctx && navigator.userActivation?.hasBeenActive === false)) return;
      if (!ctx) {
        try {
          ctx = new Audio();
        } catch {
          // 浏览器禁用音频时保留画面交互。
          return;
        }
        limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 6;
        limiter.ratio.value = 8;
        limiter.attack.value = 0.003;
        limiter.release.value = 0.12;
        master = gain(muted ? 0 : 0.75, ctx.destination);
        limiter.connect(master);
        mix = gain(1, limiter);
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      for (const [i, pitch] of waiting) {
        start(i);
        bend(i, pitch);
      }
      waiting.clear();
      if (firstFx) fx(...firstFx);
      firstFx = null;
      return ctx;
    }

    function stop() {
      waiting.clear();
      firstFx = null;
      if (!ctx) return;
      const t = ctx.currentTime;
      // 换一条总线，让已排程的尾音也随旧场景消失。
      mix.gain.setTargetAtTime(0, t, 0.002);
      for (const { source, vibrato } of voices.values()) {
        source.stop(t + 0.016);
        vibrato.stop(t + 0.016);
      }
      voices.clear();
      nextHit.clear();
      mix = gain(1, limiter);
    }

    function mute(value) {
      muted = value;
      if (muted) stop();
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.75, ctx.currentTime, 0.008);
    }

    function start(i, octave = 0) {
      if (muted || !singers[i]) return;
      if (!ctx) {
        waiting.set(i, 0);
        return;
      }
      const t = ctx.currentTime;
      const [baseHz, first, second, onset] = singers[i];
      const hz = baseHz * 2 ** octave;
      const last = voices.get(i);
      if (last) {
        last.gate.gain.setTargetAtTime(0, t, 0.004);
        last.source.stop(t + 0.024);
        last.vibrato.stop(t + 0.024);
      }

      const gate = gain(1, mix);
      const env = gain(0, gate);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.25, t + 0.017);
      env.gain.setTargetAtTime(0.19, t + 0.06, 0.055);
      const source = ctx.createOscillator();
      source.type = "sawtooth";
      source.frequency.setValueAtTime(hz * onset, t);
      source.frequency.exponentialRampToValueAtTime(hz * 1.025, t + 0.055);
      source.frequency.setTargetAtTime(hz, t + 0.055, 0.025);

      // 发声时口型由合到开。共振峰独立于拖动的音高，保留各自的元音。
      function resonance(frequency, q, weight, initial) {
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = q;
        filter.frequency.setValueAtTime(initial, t);
        filter.frequency.exponentialRampToValueAtTime(frequency, t + 0.075);
        source.connect(filter).connect(gain(weight, env));
      }
      resonance(first, 3, first < 1.2 * hz ? 0.94 : 1.28, hz * 0.98);
      resonance(second, 4, 1.06, 1110);
      resonance(3100, 5, 0.34, 2750);

      const vibrato = ctx.createOscillator();
      vibrato.frequency.value = 4.6 + i * 0.28;
      const depth = gain(0, source.detune);
      depth.gain.setTargetAtTime(16, t + 0.11, 0.09);
      vibrato.connect(depth);
      source.start(t);
      vibrato.start(t);
      voices.set(i, { source, vibrato, gate, t, hz });
    }

    function bend(i, semitones) {
      if (waiting.has(i)) waiting.set(i, semitones);
      const voice = voices.get(i);
      if (!voice) return;
      const cents = Math.max(-7, Math.min(12, semitones)) * 100;
      voice.source.detune.setTargetAtTime(cents, ctx.currentTime, 0.018);
    }

    function end(i) {
      waiting.delete(i);
      const voice = voices.get(i);
      if (!voice) return;
      const { source, vibrato, gate, t } = voice;
      const release = Math.max(ctx.currentTime, t + 0.125);
      source.frequency.setTargetAtTime(voice.hz * 0.85, release, 0.09);
      gate.gain.setTargetAtTime(0, release, 0.027);
      source.stop(release + 0.17);
      vibrato.stop(release + 0.17);
      voices.delete(i);
    }

    // 弹簧拨弦、水滴和界面提示共用带滑音的正弦包络。
    function chime(t, from, to, slide, volume, duration) {
      const osc = ctx.createOscillator();
      const env = gain(0, mix);
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + slide);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(env);
      osc.start(t);
      osc.stop(t + duration);
    }

    function puff(t, volume) {
      if (!air) {
        air = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.35), ctx.sampleRate);
        const data = air.getChannelData(0);
        for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = air;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 2.6;
      band.frequency.setValueAtTime(750, t);
      band.frequency.exponentialRampToValueAtTime(1770, t + 0.29);
      const env = gain(0, mix);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.065);
      env.gain.linearRampToValueAtTime(0, t + 0.32);
      noise.connect(band).connect(env);
      noise.start(t);
    }

    function fx(kind, i = 0, power = 1) {
      if (muted || power <= 0) return;
      if (!ctx) {
        firstFx = [kind, i, power];
        return;
      }
      const t = ctx.currentTime;
      const key = kind + i;
      if (t < nextHit.get(key) || t < nextHit.get(kind)) return;
      nextHit.set(key, t + 0.07);
      nextHit.set(kind, t + 0.025);

      const f = (singers[i] || singers[0])[0];
      const v = Math.min(1, power) * 0.13;
      switch (kind) {
        case "bounce":
          chime(t, f * 1.18, f, 0.025, v, 0.48);
          chime(t, f * 2.07, f * 2.001, 0.03, v * 0.42, 0.25);
          chime(t, f * 3.1, f * 3, 0.035, v * 0.18, 0.095);
          break;
        case "blow":
          puff(t, v * 1.7);
          chime(t, f, f * 2, 0.19, v * 0.42, 0.32);
          break;
        case "pop":
          chime(t, f * 1.2, f * 3.6, 0.055, v * 1.2, 0.15);
          chime(t + 0.036, f * 2, f * 5, 0.045, v * 0.26, 0.12);
          break;
        case "switch":
          chime(t, 391, 523, 0.045, v * 0.6, 0.16);
          break;
        case "reset":
          chime(t, 784, 659, 0.035, v * 0.5, 0.18);
          chime(t + 0.07, 470, 523, 0.04, v * 0.55, 0.23);
          break;
      }
    }

    return {
      unlock,
      mute,
      start,
      bend,
      end,
      stop,
      fx,
      get output() {
        return limiter;
      },
    };
  };
})();
