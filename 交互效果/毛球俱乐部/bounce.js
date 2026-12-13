// 每只毛球有一根常驻琴弦。新画的弦会接住最近的毛球，和原来的弦轮流把它弹起。
window.makeBounce = function makeBounce(env) {
  const { ctx, colors } = env;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const tau = Math.PI * 2;
  const drafts = new Map();
  let w,
    h,
    radius,
    gauge,
    balls,
    strings,
    extras,
    bursts,
    noteCooldown,
    ringTime;

  // 端点压在两颗珠子下。击弦时用同一条二次曲线计算显示和落脚位置。
  function wire(i, x1, y1, x2, y2) {
    return { i, x1, y1, x2, y2, bend: 0, age: 1, power: 0 };
  }

  function surface(s, t) {
    return s.y1 + (s.y2 - s.y1) * t + 4 * t * (1 - t) * s.bend;
  }

  function userWire(a, b, i) {
    const minSpan = radius * 2.3;
    const inset = gauge * 1.9;
    const span = clamp(Math.abs(b.x - a.x), minSpan, w - inset * 2);
    const cx = clamp((a.x + b.x) * 0.5, span / 2 + inset, w - span / 2 - inset);
    const tilt = clamp(
      (b.y - a.y) * Math.sign(b.x - a.x),
      -span * 0.58,
      span * 0.58,
    );
    const safe = (y) => clamp(y, radius * 2.5, h - radius * 0.55);
    const cy = (a.y + b.y) * 0.5;
    if (i == null) {
      const distance = (s) =>
        Math.hypot(cx - (s.x1 + s.x2) / 2, (cy - surface(s, 0.5)) * 0.75);
      i = strings.reduce((a, b) => (distance(a) < distance(b) ? a : b)).i;
    }
    return wire(
      i,
      cx - span / 2,
      safe(cy - tilt / 2),
      cx + span / 2,
      safe(cy + tilt / 2),
    );
  }

  function reset(saved = []) {
    w = Math.max(env.w, 1);
    h = Math.max(env.h, 1);
    const wide = w > h * 1.38;
    radius = wide
      ? Math.min(w * 0.068, h * 0.132)
      : Math.min(w * 0.101, h * 0.093);
    gauge = radius * 0.18;
    const layout = wide
      ? [
          [0.13, 0.68, 0.11],
          [0.31, 0.89, -0.08],
          [0.5, 0.6, 0.03],
          [0.69, 0.88, 0.09],
          [0.87, 0.68, -0.12],
        ]
      : [
          [0.18, 0.9, 0.11],
          [0.32, 0.43, -0.1],
          [0.5, 0.81, 0.05],
          [0.68, 0.47, 0.12],
          [0.82, 0.9, -0.11],
        ];
    const length = Math.min(w * (wide ? 0.17 : 0.27), radius * 3.9);
    strings = layout.map(([x, y, slope], i) =>
      wire(
        i,
        x * w - length / 2,
        y * h - (slope * length) / 2,
        x * w + length / 2,
        y * h + (slope * length) / 2,
      ),
    );
    drafts.clear();
    noteCooldown = 0;
    ringTime = 2.8;
    bursts = [];
    extras = saved.map(({ i, x1, y1, x2, y2 }) =>
      userWire({ x: x1 * w, y: y1 * h }, { x: x2 * w, y: y2 * h }, i),
    );
    balls = strings.map((s, i) => {
      const r = radius * [0.97, 0.9, 1.04, 0.94, 0.96][i];
      const b = {
        i,
        r,
        target: s,
        x: (s.x1 + s.x2) / 2,
        y: surface(s, 0.5) - r - gauge * 0.18,
        t: 0.5,
        hits: 0,
        age: 1,
        held: false,
      };
      if (!env.reduced) {
        leap(b, extras.find((e) => e.i === i) || s);
        stepBall(b, b.arc.duration * [0.67, 0.89, 0.46, 0.07, 0.27][i]);
      }
      return b;
    });
  }

  function resize() {
    const saved = (extras || []).map((s) => ({
      i: s.i,
      x1: s.x1 / w,
      y1: s.y1 / h,
      x2: s.x2 / w,
      y2: s.y2 / h,
    }));
    reset(saved);
  }

  function strike(s, power) {
    s.age = 0;
    s.power = power;
    // 初次切换和每次操作只响一小段，闲置时让琴声自然隐去。
    if (power >= 0.85) ringTime = 3.9;
    if (ringTime > 0 && (noteCooldown <= 0 || power >= 0.85)) {
      env.fx("bounce", s.i, power * Math.min(1, ringTime / 1.4));
      noteCooldown = 0.12;
    }
    if (!env.reduced) bursts.push({ s, age: 0, power });
  }

  // 从两端到抛物线顶点的时间比是高度差的平方根之比，换弦时仍可准确落到新弦。
  function leap(b, target, boost = false) {
    const side = b.hits++ % 2 ? 1 : -1;
    const t = 0.5 + side * (env.reduced ? 0 : 0.075);
    const x = target.x1 + (target.x2 - target.x1) * t;
    const y = target.y1 + (target.y2 - target.y1) * t - b.r - gauge * 0.18;
    const lift = env.reduced ? b.r * 0.48 : boost ? h * 0.53 : radius * 1.95;
    // 半空中画弦时，沿用毛球的上升或下落速度，避免突然折返。
    const catchInAir = !boost && b.arc && y > b.y && !env.reduced;
    const crest = catchInAir
      ? b.arc.crest
      : Math.max(b.r * 1.28, Math.min(b.y, y) - lift);
    const rise = catchInAir
      ? b.arc.rise - ((b.arc.rise + b.arc.fall) * b.age) / b.arc.duration
      : Math.sqrt(Math.max(0, b.y - crest));
    const fall = Math.sqrt(Math.max(0, y - crest));
    const duration = env.reduced
      ? 0.35
      : clamp(
          (rise + fall) / Math.sqrt(radius * (5.6 + b.i * 0.12)),
          catchInAir ? 0.24 : 0.65,
          1.48,
        );
    const slope = (b.target.y2 - b.target.y1) / (b.target.x2 - b.target.x1);
    b.target = target;
    b.t = t;
    b.age = 0;
    b.arc = {
      x0: b.x,
      x,
      crest,
      rise,
      fall,
      duration,
      drift: env.reduced ? 0 : radius * slope * 1.4,
      boost,
    };
  }

  function stepBall(b, dt) {
    if (b.held) return;
    b.age += dt;
    if (b.arc) {
      const a = b.arc;
      const p = Math.min(1, b.age / a.duration);
      b.x = clamp(
        a.x0 + (a.x - a.x0) * p + a.drift * 4 * p * (1 - p),
        b.r * 1.24,
        w - b.r * 1.24,
      );
      b.y = a.crest + ((a.rise + a.fall) * p - a.rise) ** 2;
      if (p < 1) return;
      b.arc = null;
      b.age = 0;
      strike(b.target, a.boost ? 0.83 : 0.46);
    }
    b.y = surface(b.target, b.t) - b.r - gauge * 0.18;
    if (b.age > 0.14 && !env.reduced) {
      const extra = extras.find((e) => e.i === b.i);
      leap(b, extra && b.target !== extra ? extra : strings[b.i]);
    }
  }

  function update(dt) {
    noteCooldown -= dt;
    ringTime -= dt;
    for (const s of [...strings, ...extras]) {
      s.age += dt;
      s.bend =
        s.age > (env.reduced ? 0.14 : 0.7)
          ? 0
          : radius *
            (env.reduced ? 0.09 : 0.41 + s.power * 0.21) *
            Math.sin((Math.PI * s.age) / 0.14) *
            Math.exp(-7.7 * s.age);
    }
    for (const b of balls) stepBall(b, dt);
    bursts = bursts.filter((f) => (f.age += dt) < 0.39);
  }

  function bead(x, y, color, r) {
    const fill = ctx.createRadialGradient(
      x - r * 0.4,
      y - r * 0.49,
      0,
      x - r * 0.28,
      y - r * 0.36,
      r * 1.43,
    );
    fill.addColorStop(0, "#ffffffe0");
    fill.addColorStop(0.27, "#ffffff3a");
    fill.addColorStop(0.53, "#ffffff00");
    fill.addColorStop(0.91, "#2510494a");
    fill.addColorStop(1, "#ffffff66");
    const shadow = ctx.createRadialGradient(
      x,
      y + r * 0.57,
      r * 0.32,
      x,
      y + r * 0.57,
      r * 1.43,
    );
    shadow.addColorStop(0, "#3348574a");
    shadow.addColorStop(1, "#33485700");
    ctx.fillStyle = shadow;
    ctx.fillRect(x - r * 1.5, y - r, r * 3, r * 3);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function rope(s) {
    const color = colors[s.i];
    const x = (s.x1 + s.x2) / 2;
    const y = (s.y1 + s.y2) / 2;
    const kick = Math.max(0, 1 - s.age * 6);
    const path = new Path2D();
    path.moveTo(s.x1, s.y1);
    path.quadraticCurveTo(x, y + 2 * s.bend, s.x2, s.y2);
    function stroke(tint, size, dy) {
      ctx.save();
      ctx.translate(0, gauge * dy);
      ctx.strokeStyle = tint;
      ctx.lineWidth = gauge * size;
      ctx.stroke(path);
      ctx.restore();
    }
    stroke("rgba(43,69,85,.025)", 2.4, 0.9);
    stroke("rgba(43,69,85,.035)", 1.9, 0.73);
    stroke("rgba(43,69,85,.06)", 1.35, 0.58);
    stroke(color, 1.05, 0.12);
    stroke("#3a135745", 1, 0.17);
    stroke(color, 0.87, -0.05);
    stroke("#ffffff55", 0.27, -0.28);
    if (kick) stroke(`rgba(255,255,255,${kick * 0.44})`, 0.91, 0);
    const b = balls[s.i];
    const weight = clamp(
      1 - Math.abs(b.y + b.r - surface(s, b.t)) / (radius * 2.3),
      0,
      1,
    );
    if (b.target === s && weight > 0 && !b.held) {
      const width = b.r * (1.4 - weight * 0.25);
      const shade = ctx.createLinearGradient(b.x - width, 0, b.x + width, 0);
      shade.addColorStop(0, "#260c4000");
      shade.addColorStop(0.5, `rgba(38,12,64,${0.5 * weight})`);
      shade.addColorStop(1, "#260c4000");
      stroke(shade, 1.13, 0.06);
    }
    const r = gauge * (1.37 + kick * 0.16);
    bead(s.x1, s.y1, color, r);
    bead(s.x2, s.y2, color, r);
  }

  function glints({ s, age, power }) {
    const t = age / 0.39;
    const x = (s.x1 + s.x2) / 2;
    const y = (s.y1 + s.y2) / 2 - radius * 0.36;
    ctx.save();
    ctx.globalAlpha *= 1 - t * t;
    ctx.strokeStyle = colors[s.i];
    ctx.lineWidth = gauge * 0.45 * (1 - t * 0.7);
    for (let sign of [-1, 1]) {
      for (let n = 0; n < 3; n++) {
        const dx = sign * (1 - Math.abs(n - 1) * 0.09);
        const dy = 0.36 - n * 0.37;
        const spread = radius * (1.24 + (0.53 + power * 0.48) * t);
        const len = radius * Math.sin(Math.PI * t) * (n === 1 ? 0.27 : 0.16);
        ctx.beginPath();
        ctx.moveTo(x + dx * spread, y + dy * spread);
        ctx.lineTo(x + dx * (spread + len), y + dy * (spread + len));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBall(b) {
    const a = b.arc;
    const phase = a ? b.age / a.duration : 0;
    const squish = b.held
      ? 0.14
      : a
        ? -0.1 * Math.sin(Math.PI * Math.min(1, phase * 2.7))
        : (env.reduced ? 0.06 : 0.24) *
          Math.sin(Math.PI * Math.min(1, b.age / 0.14));
    const tilt = a ? (a.x - a.x0) / w + Math.cos(phase * Math.PI) * 0.11 : 0;
    const lookY = a ? (phase - 0.43) * 1.48 : -0.42;
    env.member(
      b.i,
      b.x,
      b.y + b.r * Math.max(0, squish),
      b.r * 2 * (1 + squish),
      b.r * 2 * (1 - squish),
      {
        angle: env.reduced ? 0 : clamp(tilt, -0.4, 0.4),
        lookX: clamp(tilt * 3, -1, 1),
        lookY,
        open: b.held
          ? 0.97
          : a
            ? (a.boost ? 0.9 : 0.28) * (1 - phase)
            : Math.min(1, 7 * squish),
        happy: b.held ? 0.1 : squish > 0.12 ? 1 : Math.max(0, squish),
      },
    );
  }

  function draw() {
    ctx.save();
    ctx.lineCap = "round";
    strings.forEach(rope);
    extras.forEach(rope);
    bursts.forEach(glints);
    balls.filter((b) => !b.held).forEach(drawBall);
    balls.filter((b) => b.held).forEach(drawBall);
    ctx.globalAlpha *= 0.72;
    for (const d of drafts.values()) if (d.wire) rope(d.wire);
    ctx.restore();
  }

  function hitBall(p) {
    return balls.find(
      (b) => !b.held && Math.hypot(b.x - p.x, b.y - p.y) < b.r * 1.07,
    );
  }

  function down(p) {
    const ball = hitBall(p);
    if (ball) {
      ball.held = true;
      ball.arc = null;
      drafts.set(p.id, { ball, dx: ball.x - p.x, dy: ball.y - p.y });
    } else {
      drafts.set(p.id, { start: { x: p.x, y: p.y }, wire: userWire(p, p) });
    }
  }

  function move(p) {
    const d = drafts.get(p.id);
    if (!d) return;
    if (d.ball) {
      const b = d.ball;
      b.x = clamp(p.x + d.dx, b.r * 1.24, w - b.r * 1.24);
      b.y = clamp(p.y + d.dy, b.r * 1.28, h - b.r * 1.15);
    } else {
      d.wire = userWire(d.start, p);
    }
  }

  function launch(b) {
    strike(b.target, 0.9);
    leap(b, b.target, true);
  }

  function up(p) {
    const d = drafts.get(p.id);
    if (!d) return;
    if (!p.cancelled) move(p);
    drafts.delete(p.id);
    if (d.ball) {
      d.ball.held = false;
      if (p.cancelled) leap(d.ball, d.ball.target);
      else launch(d.ball);
      return;
    }
    if (p.cancelled) return;
    const s = d.wire;
    extras = extras.filter((e) => e.i !== s.i);
    extras.push(s);
    if (extras.length > 3) {
      const old = extras.shift();
      const prev = balls[old.i];
      if (prev.target === old) leap(prev, strings[old.i]);
    }
    strike(s, 0.86);
    const b = balls[s.i];
    if (b.held) b.target = s;
    else leap(b, s);
  }

  function key(k, pressed) {
    if (!pressed) return;
    const chosen = k === " " ? balls : [balls[Number(k) - 1]];
    for (const b of chosen) if (b && !b.held) launch(b);
  }

  function cursor(p) {
    if (drafts.get(p.id)?.ball) return "grabbing";
    return hitBall(p) ? "grab" : "crosshair";
  }
  return {
    resize,
    reset: () => reset(),
    draw,
    update,
    key,
    cursor,
    down,
    move,
    up,
  };
};
