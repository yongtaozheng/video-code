window.makeChoir = function makeChoir(env) {
  const { ctx, sound, colors, keys } = env;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const members = colors.map((color, i) => ({ color, i, button: keys[i] }));
  const concert = Boolean(env.score);
  const center = (members.length - 1) / 2;
  const playing = new Map();
  let time = 0,
    notes = [],
    pointer = null,
    hover = null;
  let stacked,
    lifted = false;
  const intro = document.querySelector(".intro");

  function resize() {
    const { w, h } = env;
    stacked = w / h < (concert ? 1.98 : 1.51);
    const indices = members.map((m) => m.i);
    const rows = stacked ? [indices.slice(0, 3), indices.slice(3)] : [indices];
    const widthScale = concert
      ? [1.05, 0.89, 1.07, 0.92, 0.885, 0.97, 0.94]
      : [1.04, 0.906, 1.12, 0.86, 0.98];
    const heightScale = concert
      ? [0.9, 1.34, 1.16, 0.94, 0.81, 1.22, 0.95]
      : [0.89, 1.29, 1.15, 0.775, 1.076];
    const row = h / rows.length;
    const maxHeight = row / (stacked ? (concert ? 1.96 : 1.79) : 2.09);
    for (const [j, items] of rows.entries()) {
      // 窄屏分成三只和四只两排，各排按自己的宽度限制缩放。
      const across = stacked ? (items.length === 4 ? 4.16 : 3.39) : concert ? 7.65 : 5.76;
      const unit = Math.min(w / across, maxHeight, 385);
      const gap = unit * (stacked ? 0.052 : 0.079);
      const keySize = concert ? clamp(unit * 0.21, 28, 50) : clamp(unit * 0.167, 28, 44);
      const keyDrop = clamp(unit * 0.28, keySize * 0.8, keySize * 2);
      const used =
        items.reduce((sum, i) => sum + widthScale[i] * unit, 0) + gap * (items.length - 1);
      let left = (w - used) / 2;
      const baseline = concert
        ? stacked
          ? 0.415
          : 0.435
        : stacked
          ? j === 1
            ? 0.34
            : 0.476
          : 0.46;
      const ground = row * (j + 0.5) + unit * baseline;
      for (const i of items) {
        const m = members[i];
        m.w = widthScale[i] * unit;
        m.h = heightScale[i] * unit;
        m.x = left + m.w / 2;
        m.y = ground;
        m.keyY = ground + keyDrop;
        // 给上下两排留出距离。上排可以借用标题的空间，下面一排避开键帽。
        const limit = j === 0 ? -env.top * 0.76 : members[1].keyY + keySize * 0.55;
        m.maxLift = clamp((m.y - limit) / m.h - 1.065, 0.159, 0.76);
        left += m.w + gap;
        m.button.style.setProperty("--hue", m.color);
        Object.assign(m.button.style, {
          left: m.x + "px",
          top: m.keyY + "px",
          width: keySize + "px",
          height: keySize + "px",
          fontSize: keySize * 0.44 + "px",
        });
      }
    }
    reset();
  }
  function reset() {
    time = 0;
    lifted = false;
    intro.classList.remove("lifted");
    playing.clear();
    notes = [];
    pointer = hover = null;
    for (const m of members) {
      Object.assign(m, {
        pressed: 0,
        start: -1,
        drag: 0,
        slide: 0,
        stretch: 0,
        v: 0,
        lean: 0,
        auto: null,
        gazeX: (center - m.i) * 0.22,
        gazeY: -0.05,
        open: 0,
        focus: 0,
        blinkAt: [2.36, 4, 3.13, 1.5, 5.12, 2.87, 3.64][m.i],
        nextNote: 0,
      });
      m.button.classList.remove("on", "lead");
    }
  }
  // 键帽与毛球共用命中范围。实际高度随拉伸变化，让相邻键的滑奏手感连续。
  function hit(p) {
    if (p?.index != null) return members[p.index];
    if (!p) return null;
    return members.find((m) => {
      const h = m.h * (1 + m.stretch),
        y = p.y - m.y;
      const dx = p.x - m.x;
      return (
        Math.hypot((dx + m.lean * y * 0.5) / m.w, (y + h * 0.5) / h) < 0.54 ||
        Math.hypot(dx, p.y - m.keyY) < clamp(m.w * 0.135, 20, 36)
      );
    });
  }
  function emit(m) {
    if (env.reduced) return;
    const dir = Math.random() < 0.5 ? -1 : 1;
    notes.push({
      t: 0,
      i: m.i,
      dir,
      x: m.x + (dir * 0.32 - m.lean * 0.6) * m.w,
      y: m.y - m.h * (1 + m.stretch) * 0.71,
      size: m.w * (0.11 + Math.random() * 0.077),
      double: Math.random() < 0.46,
      speed: 0.77 + Math.random() * 0.42,
    });
    if (notes.length > 32) notes.shift();
    m.nextNote = time + 0.31;
  }
  function press(m, p) {
    playing.set(p.id, { m, x: p.x, y: p.y });
    m.pressed++;
    m.drag = m.slide = 0;
    m.start = time;
    m.v = env.reduced ? 0 : -3.4;
    m.button.classList.add("on");
    // 跟弹当前主旋律时自动匹配八度，自由演奏仍使用原来的音域。
    const lead = env.performing && env.guide?.i === m.i;
    sound.start(m.i, lead ? env.guide.octave : 0);
    emit(m);
  }
  function up(p) {
    const held = playing.get(p.id);
    if (!held) return;
    playing.delete(p.id);
    const m = held.m;
    if (--m.pressed === 0) {
      if (!m.auto) m.button.classList.remove("on");
      m.drag = m.slide = 0;
      sound.end(m.i);
    }
  }
  function down(p) {
    const m = hit(p);
    if (m) press(m, p);
  }
  function move(p) {
    pointer = p.outside ? null : p;
    hover = hit(pointer);
    const held = playing.get(p.id);
    if (!held) return;
    const { m, x, y } = held;
    if (
      hover &&
      hover !== m &&
      Math.abs(p.x - x) > m.w * 0.49 &&
      Math.abs(p.x - hover.x) < hover.w * 0.38
    ) {
      up(p);
      press(hover, p);
      return;
    }
    const pitch = clamp(((y - p.y) / m.h) * 16, -7, 12);
    m.drag = pitch / 12;
    m.slide = clamp((x - p.x) / m.w, -0.7, 0.7);
    sound.bend(m.i, pitch);
  }
  function key(k, pressed) {
    const targets = k === " " ? members : [members[+k - 1]];
    for (const m of targets) {
      const p = { id: k + "-" + m.i, x: m.x, y: m.y - m.h * 0.5 };
      if (pressed) press(m, p);
      else up(p);
    }
  }

  function update(dt) {
    time += dt;
    const ease = env.reduced ? 1 : 1 - Math.exp(-dt * 14);
    let clearTitle = false;
    // 乐谱和真实按键可以同时占用同一声部，各自松开时检查另一边的状态。
    const solo = env.score?.findIndex((event) => event?.lead);
    for (const m of members) {
      const event = env.score?.[m.i] ?? null;
      if (m.auto !== event) {
        m.auto = event;
        m.button.classList.toggle("on", Boolean(event || m.pressed));
        m.button.classList.toggle("lead", Boolean(event?.lead));
        if (event) {
          m.start = time;
          if (!env.reduced) m.v = event.lead ? -4 : -2.3;
          emit(m);
        }
      }
      const since = time - m.start,
        phase = m.i * 3.7;
      const singing = m.pressed > 0 || event || since < 0.205;
      const harmony = event && !event.lead && !m.pressed;
      const mouth = singing ? 0.91 + (env.reduced ? 0 : 0.09 * Math.sin(32 * time)) : 0;
      m.open +=
        (mouth * (harmony ? 0.62 : 1) - m.open) * (env.reduced ? 1 : 1 - Math.exp(-dt * 27));
      m.focus += ((hover === m ? 1 : 0) - m.focus) * ease;
      const height = singing
        ? (harmony ? 0.055 : 0.113) +
          (m.drag > 0 ? m.drag * (m.maxLift - 0.113) : m.drag * 0.628) +
          0.021 * Math.cos(38 * since)
        : 0.049 * m.focus;
      if (
        !env.reduced &&
        Math.abs(m.x - env.w * 0.5) < env.w * 0.27 &&
        m.y - m.h * (1 + Math.max(height, m.stretch)) < (lifted ? 0.095 : 0.048) * m.h &&
        (m.drag > 0 || m.stretch > 0.18)
      ) {
        clearTitle = true;
      }
      if (!env.reduced) {
        // 半隐式积分。释放时保持原速度，允许在回弹尚未结束时再次按下。
        const step = dt / 3;
        for (let i = 0; i < 3; i++) {
          m.v += ((height - m.stretch) * 541 - m.v * (m.pressed ? 31 : 17)) * step;
          m.stretch += m.v * step;
        }
        m.lean += (m.slide * 0.5 - m.lean) * ease;
        if (m.pressed && m.nextNote < time) emit(m);
        if (time > m.blinkAt + 0.17) m.blinkAt = time + 1.9 + Math.random() * 3.72;
      } else {
        m.stretch = m.drag * 0.18;
      }
      const other = playing.values().next().value?.m ?? members[solo];
      const gaze = pointer || (other && { x: other.x, y: other.y - other.h * 0.66 });
      const dx = gaze ? (gaze.x - m.x) / m.w : (center - m.i) * 0.27;
      const dy = gaze
        ? (gaze.y - m.y + m.h * 0.57) / m.h
        : [-0.18, -0.36, 0, -0.36, -0.1, -0.2, -0.16][m.i];
      const dist = Math.max(1, Math.hypot(dx, dy));
      const idle = env.reduced ? 0 : Math.sin(time * 0.94 + phase) * 0.13;
      m.gazeX += ((singing && !harmony ? m.slide : dx / dist + idle) - m.gazeX) * ease;
      m.gazeY += ((singing ? (harmony ? -0.21 : -0.56) : dy / dist + idle * 0.6) - m.gazeY) * ease;
    }
    if (lifted !== clearTitle) {
      intro.classList.toggle("lifted", clearTitle);
      lifted = clearTitle;
    }
    for (const note of notes) note.t += dt * note.speed;
    notes = notes.filter((n) => n.t < 1);
  }

  function shadow(m) {
    const s = 1 - m.stretch * 0.19;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(m.w * s, m.w * s);
    for (const [x, y, w, h, c] of [
      [0.05, 0.015, 0.75, 0.14, "#77432336"],
      [0, 0.014, 0.48, 0.08, m.color + "66"],
      [0, -0.003, 0.429, 0.052, "#48220a77"],
    ]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(w, h);
      const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, c);
      shade.addColorStop(1, c.slice(0, 7) + "00");
      ctx.fillStyle = shade;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    ctx.restore();
  }
  function drawSinger(m) {
    const { x, y, i } = m;
    const wave = env.reduced ? 0 : Math.sin(time * 2.54 + i * 5.45);
    const lift = env.reduced ? 0 : Math.sin(time * 1.62 + i * 4.6);
    const rhythm = env.reduced || !env.performing ? 0 : Math.sin(env.beat * Math.PI + i * 0.42);
    const height = m.h * (1 + wave * 0.017 + m.stretch + 0.021 * rhythm);
    const width = m.w * (1 - wave * 0.008 - m.stretch * 0.24);
    const blink = env.reduced ? 0 : Math.max(0, 1 - Math.abs(time - m.blinkAt - 0.075) / 0.07);
    const lean = m.lean + lift * 0.018 - m.gazeX * 0.032 + rhythm * 0.05;
    if (m.auto?.lead) {
      ctx.save();
      ctx.translate(x, y - 0.46 * height);
      ctx.scale(m.w, m.h);
      const glow = ctx.createRadialGradient(0, 0, 0.28, 0, 0, 0.93);
      glow.addColorStop(0, m.color + "99");
      glow.addColorStop(1, m.color + "00");
      ctx.fillStyle = glow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    env.member(i, x - lean * height * 0.5, y - height * 0.5, width, height, {
      lean,
      lookX: m.gazeX,
      lookY: m.gazeY,
      open: m.open,
      blink,
      happy: env.reduced || (m.auto && !m.auto.lead && !m.pressed) ? 0 : Math.min(1, m.open * 1.24),
    });
  }
  function drawNote({ t, i, x, y, size, dir, double }) {
    const s = size * Math.min(1, t * 7);
    ctx.save();
    const nx = x + dir * size * (t * 1.75 + 0.66 * Math.sin(t * 4.9)),
      ny = y - size * (0.59 + 3.85 * t);
    const start = stacked && i >= 3 ? members[1].keyY + size * 0.8 : lifted ? -env.top * 0.78 : 0;
    ctx.globalAlpha *= clamp((1 - t) * 1.9, 0, 1) * clamp((ny - start) / size, 0, 1);
    ctx.translate(nx, ny);
    ctx.scale(s, s);
    ctx.rotate(dir * (0.32 + 0.24 * Math.sin(t * 8)));
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.ellipse(-0.18, 0.32, 0.26, 0.19, -0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(0, -0.55, 0.135, 0.87, 0.06);
    ctx.fill();
    if (double) {
      ctx.transform(1, -0.24, 0, 1, 0, 0);
      ctx.fillRect(0.055, -0.53, 0.61, 0.218);
      ctx.fillRect(0.598, -0.53, 0.14, 0.83);
      ctx.beginPath();
      ctx.ellipse(0.45, 0.3, 0.26, 0.19, -0.27, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0.049, -0.55);
      ctx.bezierCurveTo(0.48, -0.44, 0.54, -0.23, 0.49, 0.015);
      ctx.quadraticCurveTo(0.36, -0.16, 0.08, -0.17);
      ctx.fill();
    }
    ctx.restore();
  }
  function draw() {
    members.forEach(shadow);
    members.forEach(drawSinger);
    notes.forEach(drawNote);
  }
  return {
    resize,
    reset,
    update,
    draw,
    down,
    move,
    up,
    key,
    cursor: (p) => (playing.has(p.id) ? "grabbing" : hit(p) ? "grab" : "default"),
  };
};
