(() => {
  const pitch = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88];

  // 简谱用 1–7 表示 Do–Si，负数低一个八度，[音级, 时值] 延长或缩短一个音。
  // 每行是一次跟弹提示。和声与低音各占一行数字，默认每格两拍，用 span 可改为三拍，0 表示休止。
  const starA = [1, 1, 5, 5, 6, 6, [5, 2]];
  const starB = [4, 4, 3, 3, 2, 2, [1, 2]];
  const starC = [5, 5, 4, 4, 3, 3, [2, 2]];
  const tigerRun = [[5, 0.5], [6, 0.5], [5, 0.5], [4, 0.5], 3, 1];
  const joyA = [3, 3, 4, 5, 5, 4, 3, 2];
  const joyB = [1, 1, 2, 3, [2, 1.5], [1, 0.5], [1, 2]];
  const bellsA = [3, 3, [3, 2], 3, 3, [3, 2]];
  const bellsB = [3, 5, 1, 2, [3, 4]];
  const bellsC = [4, 3, 3, [3, 0.5], [3, 0.5]];
  const pickup = [
    [-5, 0.75],
    [-5, 0.25],
  ];

  const scores = [
    {
      id: "star",
      title: "小星星",
      duration: 28,
      tempo: [
        [0, 0.56],
        [44, 0.64],
        [46, 0.72],
      ],
      lines: [starA, starB, starC, starC, starA, starB],
      harmony: "0301 6573 7604 3215 3147 6543",
      bass: "1341 4351 1435 1435 1341 4351",
    },
    {
      id: "tiger",
      title: "两只老虎",
      duration: 17,
      tempo: [
        [0, 0.49],
        [30, 0.585],
      ],
      lines: [
        [1, 2, 3, 1],
        [1, 2, 3, 1],
        [3, 4, [5, 2]],
        [3, 4, [5, 2]],
        tigerRun,
        tigerRun,
        [1, -5, [1, 2]],
        [1, -5, [1, 2]],
      ],
      harmony: "0735 6713 0505 3523",
      bass: "1111 4541 1111 1151",
    },
    {
      id: "joy",
      title: "欢乐颂",
      duration: 33,
      tempo: [
        [0, 0.49],
        [60, 0.54],
        [62, 0.66],
      ],
      lines: [
        joyA,
        [1, 1, 2, 3, [3, 1.5], [2, 0.5], [2, 2]],
        joyA,
        joyB,
        [2, 2, 3, 1],
        [2, [3, 0.5], [4, 0.5], 3, 1],
        [2, [3, 0.5], [4, 0.5], 3, 2],
        [1, 2, [-5, 2]],
        joyA,
        joyB,
      ],
      harmony: "5770 3557 1775 3503 7505 7567 5775 3553",
      bass: "1551 1155 1551 1151 5121 5545 1551 1151",
    },
    {
      id: "bells",
      title: "铃儿响叮当",
      duration: 22,
      tempo: [
        [0, 0.65],
        [30, 0.72],
      ],
      unit: 0.5,
      lines: [
        bellsA,
        bellsB,
        [4, 4, 4, 4],
        bellsC,
        [3, 2, 2, 3, [2, 2], [5, 2]],
        bellsA,
        bellsB,
        [4, 4, 4, 4],
        bellsC,
        [5, 5, 4, 2, [1, 4]],
      ],
      harmony: "1501 6157 5105 6173",
      bass: "1111 4155 1111 4151",
    },
    {
      id: "lamb",
      title: "玛丽有只小羊羔",
      duration: 17,
      tempo: [
        [0, 0.49],
        [28, 0.55],
      ],
      lines: [
        [3, 2, 1, 2, 3, 3, [3, 2]],
        [2, 2, [2, 2], 3, 5, [5, 2]],
        [3, 2, 1, 2, 3, 3, 3, 3],
        [2, 2, 3, 2, [1, 4]],
      ],
      harmony: "0515 7701 0515 7503",
      bass: "1111 5511 1111 5511",
    },
    {
      id: "birthday",
      title: "生日快乐",
      duration: 18,
      tempo: [
        [0, 0.655],
        [22, 0.78],
      ],
      pickup: 1,
      span: 3,
      lines: [
        [...pickup, -6, -5, 1, [-7, 2]],
        [...pickup, -6, -5, 2, [1, 2]],
        [...pickup, 5, 3, 1, -7, -6],
        [[4, 0.75], [4, 0.25], 3, 1, 2, [1, 3]],
      ],
      harmony: "3203 0253",
      bass: "1551 1451",
    },
  ];

  // tempo 中每一项为 [开始拍数, 每拍秒数]。正反两次换算都包含结尾渐慢。
  function compile(score) {
    const { id, title, duration, unit = 1, span = 2, pickup = 0 } = score;
    let offset = 0;
    const tempo = score.tempo.map(([beat, length], i) => {
      if (i) {
        const [prev, step] = score.tempo[i - 1];
        offset += (beat - prev) * step;
      }
      return { beat, length, offset };
    });
    const seconds = (n) => {
      const t = tempo.findLast((t) => n >= t.beat);
      return t.offset + (n - t.beat) * t.length;
    };
    const beatAt = (s) => {
      const t = tempo.findLast((t) => s >= t.offset) || tempo[0];
      return t.beat + (s - t.offset) / t.length;
    };
    const events = [];
    function add(note, start, end, line, lead) {
      events.push({ i: Math.abs(note) - 1, start, end, lead, line, octave: note < 0 ? -1 : 0 });
    }
    const bass = [...score.bass.replaceAll(" ", "")].map(Number);
    const harmony = [...score.harmony.replaceAll(" ", "")].map(Number);
    const total = pickup + bass.length * span;
    let beat = 0;
    score.lines.forEach((line, i) => {
      for (const item of line) {
        const [note, count] = Array.isArray(item) ? item : [item, 1];
        const start = seconds(beat);
        beat += count * unit;
        const end = seconds(beat);
        const breath = count * unit > 1 ? 0.11 : 0.075;
        add(
          note,
          start,
          beat === total ? end : end - Math.min(breath, (end - start) * 0.2),
          i,
          true,
        );
      }
    });
    const bars = bass.map((root, index) => {
      const n = pickup + span * index;
      const start = seconds(n);
      const end = seconds(n + span);
      const lead = events.findLast((e) => e.lead && e.start <= start);
      const last = n + span === total;
      if (harmony[index])
        add(harmony[index], start + 0.05, last ? end : end - 0.11, lead.line, false);
      if (last) add(5, start + 0.085, end, lead.line, false);
      return { root, n, last, lead };
    });
    events.sort((a, b) => a.start - b.start);
    return { id, title, duration, events, beatAt, bars, seconds };
  }

  window.recitalTracks = scores.map(compile);
  window.makeRecital = function makeRecital(ctx, output, track = window.recitalTracks[0]) {
    const { id, duration, events, bars, seconds } = track;
    // 首次演唱时合成一次。拖动进度时直接定位到采样点，保留半个音符的口型和余韵。
    function render() {
      const rate = 24000;
      const buffer = ctx.createBuffer(2, duration * rate, rate);
      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);
      const size = 4096;
      const sine = Float32Array.from({ length: size }, (_, j) =>
        Math.sin((j * 2 * Math.PI) / size),
      );
      const sample = (wave, phase) => wave[Math.floor(phase) & (size - 1)];

      // 用每个元音的两个共振峰分配泛音强度。起音先闭口哼唱，再打开元音。
      const formants = [
        [540, 930],
        [825, 1480],
        [645, 2020],
        [730, 1120],
        [440, 890],
        [490, 2460],
        [555, 1990],
      ];
      const vowels = formants.map(([first, second], i) => {
        const wave = new Float32Array(size);
        let energy = 0;
        for (let k = 1; k <= 12; k++) {
          const hz = k * pitch[i];
          const resonance = (center, width) => 1 / (1 + ((hz - center) / width) ** 2);
          const weight =
            (k === 1 ? 0.92 : 0) +
            (0.16 + 2.2 * resonance(first, 142) + 1.75 * resonance(second, 205)) / k;
          for (let j = 0; j < size; j++) wave[j] += weight * sample(sine, k * j);
          energy += weight * weight;
        }
        return wave.map((v) => v / Math.sqrt(energy));
      });

      for (const { i, start, end, lead, octave } of events) {
        const gain = lead ? 0.173 : 0.067;
        const pan = (i - 3) * 0.072;
        const step = (pitch[i] * 2 ** octave * size) / rate;
        let phase = 0;
        for (let j = Math.round(start * rate); j < end * rate; j++) {
          const t = j / rate - start;
          const open = Math.min(1, t / Math.min(0.084, (end - start) * 0.25));
          const wobble = sample(sine, t * size * (4.95 + i * 0.13));
          const scoop = 0.127 * (1 - open) ** 3;
          phase += step * (1 - scoop + 0.005 * wobble * Math.min(t * 4, 1));
          const envelope = Math.min(
            1,
            t / 0.025,
            (end - j / rate) / Math.min(0.086, (end - start) * 0.34),
          );
          const voice = sample(sine, phase) * (1 - open) + sample(vowels[i], phase) * open;
          const value = gain * voice * envelope * (1 - open * 0.1 + 0.032 * wobble);
          left[j] += value * (1 - pan);
          right[j] += value * (1 + pan);
        }
      }

      function pluck(time, hz, level, decay, pan = 0, partial = 2.003, attack = 0.007) {
        const step = (size * hz) / rate;
        const damp = Math.exp(-1 / (rate * decay));
        const start = Math.round(time * rate);
        const end = Math.min(left.length, start + decay * rate * 6);
        let amplitude = 1;
        for (let j = start; j < end; j++) {
          const phase = (j - start) * step;
          const tone = sample(sine, phase) + 0.34 * amplitude * sample(sine, partial * phase);
          const value = level * tone * amplitude * Math.min(1, (j - start) / (attack * rate));
          left[j] += value * (1 - pan);
          right[j] += value * (1 + pan);
          amplitude *= damp;
        }
      }
      // 主和弦与转位。强拍托住低音，各曲用不同的弱拍节奏和泛音。
      const voicing = { 1: [3, 5], 2: [4, 6], 3: [5, 1], 4: [6, 1], 5: [7, 2] };
      for (const { root, n, last, lead } of bars) {
        const at = (beat) => seconds(n + beat);
        const bass = pitch[root - 1] / (root === 5 ? 4 : 2);
        const [third, fifth] = voicing[root].map((note) => pitch[note - 1]);
        const high = pitch[lead.i] * 2;
        switch (id) {
          case "star":
            pluck(at(0), bass, 0.102, 0.36);
            if (!last) pluck(at(1.5), high, 0.037, 0.117, n % 4 ? -0.35 : 0.35);
            if (!last && n >= 24) pluck(at(0.5), pitch[root - 1] * 2, 0.028, 0.145, -0.26);
            break;
          case "tiger":
            // 一高一低两下木琴，第二只老虎从另一侧应答。
            pluck(at(0), bass, 0.12, 0.19, -0.14);
            if (!last) {
              pluck(at(0.75), third * 2, 0.041, 0.082, n % 8 < 4 ? -0.38 : 0.38, 3.9);
              pluck(at(1), fifth / 2, 0.073, 0.13, 0.16);
            }
            break;
          case "joy":
            // 平缓起音的持续和弦铺在颂歌下面。
            pluck(at(0), bass, 0.096, 0.52, 0, 2, 0.043);
            pluck(at(0), third / 2, 0.047, 0.45, -0.28, 3, 0.09);
            pluck(at(0), fifth, 0.034, 0.46, 0.28, 2, 0.09);
            break;
          case "bells":
            // 非整数倍泛音给短铃增加金属质感。
            pluck(at(0), bass, 0.11, 0.194);
            for (const t of [0.5, 1.5]) {
              pluck(at(t), high * 2, 0.025, 0.069, 0.36, 3.47);
              if (!last) pluck(at(t), fifth, 0.047, 0.088, -0.32);
            }
            if (!last) pluck(at(1), third / 2, 0.078, 0.157);
            break;
          case "lamb":
            // 前后半拍交替拨弦。
            pluck(at(0), bass, 0.098, 0.29);
            pluck(at(0.5), fifth, 0.049, 0.174, 0.26);
            pluck(at(1), third, 0.041, 0.157, -0.28);
            if (!last) pluck(at(1.5), fifth, 0.033, 0.13, 0.22);
            break;
          case "birthday":
            // 弱起后三拍圆舞曲，两次和弦轻轻错开。
            pluck(at(0), bass, 0.11, 0.445);
            if (!last)
              for (const t of [1, 2]) {
                pluck(at(t), third, 0.053, 0.169, -0.28);
                pluck(at(t) + 0.031, fifth, 0.048, 0.166, 0.26);
              }
            break;
        }
      }
      const close = seconds(bars.at(-1).n);
      // 落在同一主和弦上，木琴跳进、颂歌齐奏、铃声下行，保留各曲的节奏特点。
      const [notes, spacing, tail] = {
        star: [[523.25, 659.26, 783.99, 1046.5], 0.26, 0.28],
        tiger: [[392, 523.25, 1046.5], 0.293, 0.154],
        joy: [[261.63, 392, 523.25], 0.026, 0.45],
        bells: [[1046.5, 783.99, 659.26, 523.25], 0.18, 0.225],
        lamb: [[329.63, 392, 523.25], 0.275, 0.245],
        birthday: [[523.25, 659.26, 783.99, 1046.5], 0.42, 0.28],
      }[id];
      notes.forEach((hz, i) => pluck(close + spacing * i, hz, 0.054, tail, (i - 1.5) * 0.18));
      // 统一收掉极弱的铃声尾音。
      for (let j = 0; j < rate * 0.03; j++) {
        left[left.length - 1 - j] *= j / (rate * 0.03);
        right[right.length - 1 - j] *= j / (rate * 0.03);
      }
      return buffer;
    }
    let buffer, current;
    function stop() {
      if (!current) return;
      const now = ctx.currentTime;
      current.gate.gain.setTargetAtTime(0, now, 0.003);
      current.source.stop(now + 0.022);
      current = null;
    }
    function play(offset = 0) {
      stop();
      if (offset >= duration) return ctx.currentTime;
      buffer ??= render();
      const source = ctx.createBufferSource();
      const gate = ctx.createGain();
      source.buffer = buffer;
      source.connect(gate).connect(output);
      source.onended = () => {
        source.disconnect();
        gate.disconnect();
        if (current?.source === source) current = null;
      };
      current = { source, gate };
      const now = ctx.currentTime;
      gate.gain.setValueAtTime(0, now);
      gate.gain.setTargetAtTime(1, now, 0.002);
      source.start(now, Math.max(0, offset));
      return now;
    }
    return { duration, events, play, stop };
  };
})();
