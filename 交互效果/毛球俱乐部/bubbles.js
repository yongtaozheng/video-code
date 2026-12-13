// 泡泡派对。共用一张透明皂膜贴图，毛球在膜内独立滚动。
window.makeBubbles = function makeBubbles(env) {
  const { ctx, colors } = env;
  const TAU = 2 * Math.PI;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const air = new Map();
  let time, unit, bubbles, bursts, look, serial;

  function soapFilm() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 544;
    const g = canvas.getContext("2d");
    g.translate(272, 272);
    g.scale(256, 256);
    const radial = (stops) => {
      const gradient = g.createRadialGradient(0, 0, 0, 0, 0, 1.06);
      for (const [r, color] of stops) gradient.addColorStop(r / 1.06, color);
      g.fillStyle = gradient;
      g.fillRect(-1.06, -1.06, 2.12, 2.12);
    };

    // 皂膜色带离边缘越近越密，外缘留一道极细的白线。
    function band(angle, stops) {
      const gradient = g.createConicGradient(angle, 0, 0);
      const spectrum = [
        "#72ddff",
        "#9d81ff",
        "#ff8ee9",
        "#ffd588",
        "#98ffe1",
        "#82baff",
        "#ec89f8",
        "#ffadbe",
        "#76f3d6",
        "#72ddff",
      ];
      spectrum.forEach((color, i) =>
        gradient.addColorStop(i / (spectrum.length - 1), color),
      );
      g.fillStyle = gradient;
      g.fillRect(-1, -1, 2, 2);
      g.globalCompositeOperation = "destination-in";
      radial(stops);
      g.globalCompositeOperation = "source-over";
    }
    band(0.65, [
      [0, "#0000"],
      [0.63, "#0000"],
      [0.81, "#0003"],
      [0.92, "#0009"],
      [0.956, "#0004"],
      [0.983, "#000c"],
      [1, "#0000"],
    ]);
    radial([
      [0, "#ffffff05"],
      [0.58, "#fff0"],
      [0.82, "#fff1"],
      [0.948, "#fff7"],
      [0.98, "#fff1"],
      [0.987, "#fffe"],
      [0.994, "#fff5"],
      [1, "#8163dd60"],
      [1.05, "#8662e900"],
    ]);
    const arc = (angle, span, r, width, color) => {
      g.beginPath();
      g.arc(0, 0, r, angle - span, angle + span);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.lineCap = "round";
      g.stroke();
    };
    const gleam = (x, y, rx, ry, angle, color) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, angle, 0, TAU);
      g.fillStyle = color;
      g.fill();
    };
    arc(3.98, 0.57, 0.947, 0.023, "#ffffffdb");
    arc(1.56, 0.62, 0.926, 0.038, "#ffffff88");
    arc(2.38, 0.24, 0.88, 0.055, "#fff9");
    arc(0.19, 0.32, 0.948, 0.024, "#fffc");
    gleam(-0.54, -0.638, 0.28, 0.088, -0.65, "#ffffff83");
    gleam(-0.57, -0.653, 0.211, 0.057, -0.69, "#fffffff2");
    gleam(-0.259, -0.837, 0.069, 0.031, -0.32, "#fff");
    gleam(-0.787, -0.367, 0.05, 0.031, -1, "#fffe");
    gleam(0.603, 0.61, 0.18, 0.046, -0.77, "#fffc");
    gleam(0.738, 0.422, 0.039, 0.037, 0, "#fff");
    return canvas;
  }
  const film = soapFilm();

  // 主泡泡的固定停靠点，空泡在较大的间隙中漂移。
  function reset() {
    time = serial = 0;
    air.clear();
    bursts = [];
    look = null;
    const w = Math.max(1, env.w),
      h = Math.max(1, env.h);
    const wide = w / h > 1.78;
    const tall = w / h < 1.14;
    const span = Math.min(w * 0.96, h * 2.75);
    const height = Math.min(h * 0.96, w * 1.52);
    unit = wide
      ? Math.min(span / 8.3, height / 2.96)
      : tall
        ? Math.min(span / 4.5, height / 5.15)
        : Math.min(span / 5.95, height / 4.16);
    const layout = wide
      ? [
          [0.105, 0.41, 0.81],
          [0.296, 0.704, 0.7],
          [0.5, 0.394, 1],
          [0.717, 0.64, 0.86],
          [0.902, 0.326, 0.66],
          [0.052, 0.836, 0.21],
          [0.229, 0.161, 0.34],
          [0.323, 0.295, 0.14],
          [0.432, 0.855, 0.23],
          [0.652, 0.172, 0.2],
          [0.875, 0.837, 0.31],
          [0.96, 0.65, 0.16],
        ]
      : tall
        ? [
            [0.25, 0.169, 0.76],
            [0.744, 0.204, 0.8],
            [0.479, 0.506, 1],
            [0.243, 0.812, 0.8],
            [0.748, 0.829, 0.72],
            [0.086, 0.399, 0.21],
            [0.522, 0.092, 0.18],
            [0.856, 0.41, 0.31],
            [0.109, 0.559, 0.13],
            [0.902, 0.604, 0.17],
            [0.524, 0.905, 0.24],
          ]
        : [
            [0.168, 0.348, 0.85],
            [0.342, 0.765, 0.72],
            [0.515, 0.322, 1],
            [0.724, 0.762, 0.86],
            [0.864, 0.277, 0.66],
            [0.066, 0.78, 0.25],
            [0.295, 0.11, 0.18],
            [0.526, 0.868, 0.14],
            [0.724, 0.436, 0.19],
            [0.93, 0.539, 0.18],
          ];
    bubbles = layout.map(([x, y, size], n) => ({
      home: true,
      i: n < 5 ? n : -1,
      seed: n * 4.3,
      r: size * unit,
      x: w / 2 + (x - 0.5) * span,
      y: h / 2 + (y - 0.5) * height,
      hover: 0,
    }));
    for (const b of bubbles) {
      b.cx = b.x;
      b.cy = b.y;
    }
    bubbles.sort((a, b) => a.r - b.r);
  }

  function radius(b) {
    if (env.reduced) return b.r;
    const r = b.r * (1 + b.hover * 0.06);
    if (!b.reborn) return r;
    const age = time - b.reborn;
    return r * (1 - Math.exp(-10 * age) * Math.cos(11 * age));
  }

  function hit(p) {
    return bubbles.findLast(
      (b) =>
        !b.hidden &&
        !b.holding &&
        Math.hypot(b.x - p.x, b.y - p.y) <= Math.max(13, radius(b)),
    );
  }

  function pop(b) {
    if (b.hidden || b.holding) return;
    b.hidden = true;
    b.returnAt = time + (env.reduced ? 0.5 : 1.45);
    b.popAt = 0;
    bursts.push({
      x: b.x,
      y: b.y,
      r: radius(b),
      i: b.i,
      born: time,
      dir: b.x < env.w / 2 ? 1 : -1,
      seed: time * 8,
    });
    if (bursts.length > 24) bursts.shift();
    env.fx("pop", b.i >= 0 ? b.i : serial % 5, Math.min(1, b.r / unit));
    for (const next of bubbles) {
      if (next.hidden || next.holding || next.popAt) continue;
      const gap =
        Math.hypot(next.x - b.x, next.y - b.y) - radius(next) - radius(b);
      if (gap < unit * 0.12) next.popAt = time + 0.09;
    }
  }

  function blow(p) {
    if (air.has(p.id) || air.size >= 6) return;
    const i = serial++ % 5;
    const b = {
      i,
      seed: serial * 2,
      r: 0.15 * unit,
      x: p.x,
      y: p.y,
      born: time,
      holding: true,
      hover: 0,
    };
    if (bubbles.length > 23)
      bubbles.splice(
        bubbles.findIndex((v) => !v.home && !v.holding),
        1,
      );
    air.set(p.id, b);
    bubbles.push(b);
    env.fx("blow", i, 0.55);
  }

  function down(p) {
    look = p;
    const target = hit(p);
    if (target) pop(target);
    else blow(p);
  }

  function move(p) {
    look = p.outside ? null : p;
    const b = air.get(p.id);
    if (!b) return;
    b.x = clamp(p.x, 0, env.w);
    b.y = clamp(p.y, 0, env.h);
  }

  function up(p) {
    if (p.id === look?.id) look = null;
    const b = air.get(p.id);
    if (!b) return;
    air.delete(p.id);
    b.holding = false;
    b.hidden = p.cancelled;
    b.released = time;
    b.cx = b.x;
    b.cy = b.y;
    b.r = Math.max(b.r, 0.285 * unit);
    if (b.r <= 0.45 * unit) b.i = -1;
  }

  function key(k, pressed) {
    if (k === " ") {
      const p = { id: "space", x: env.w * 0.5, y: env.h * 0.71 };
      if (pressed) blow(p);
      else up(p);
    } else if (pressed) {
      const b = bubbles.find((v) => v.home && v.i === Number(k) - 1);
      if (b) pop(b);
    }
  }

  function update(dt) {
    time += dt;
    const hover = look && hit(look);
    for (const b of bubbles) {
      if (b.hidden && b.home && time >= b.returnAt) {
        b.hidden = false;
        b.reborn = time;
      }
      if (b.hidden) continue;
      if (b.popAt && time >= b.popAt) {
        pop(b);
        continue;
      }
      b.hover += ((hover === b ? 1 : 0) - b.hover) * (1 - Math.exp(-dt * 15));
      if (b.home) {
        if (env.reduced) continue;
        b.x = b.cx + unit * 0.043 * Math.sin(0.79 * time + b.seed);
        b.y = b.cy + unit * 0.068 * Math.sin(1.14 * time + b.seed);
      } else if (b.holding) {
        b.r = unit * (0.15 + 1.04 * (1 - Math.exp(-1.65 * (time - b.born))));
      } else {
        const age = time - b.released;
        if (env.reduced) {
          if (age > 4) b.hidden = true;
          continue;
        }
        b.x = b.cx + unit * 0.23 * Math.sin(age * 2.3) * Math.cos(b.seed);
        b.y = b.cy - age * unit * 0.65;
        if (b.y < -b.r) b.hidden = true;
      }
    }
    bubbles = bubbles.filter((b) => b.home || !b.hidden);
    bursts = bursts.filter((s) => time - s.born < (env.reduced ? 0.18 : 0.96));
  }

  function drawBubble(b) {
    const t = env.reduced ? 0 : time;
    const r = radius(b);
    if (r < 1) return;
    const swing = Math.sin(t * 1.27 + b.seed);
    const released = b.home || b.holding ? 0 : time - b.released;
    const wobble = env.reduced
      ? 0
      : Math.sin(23 * released) * 0.1 * Math.exp(-5 * released);

    const size = r * (film.width / 512);
    const visible = b.home
      ? 1
      : clamp((r / unit - 0.45) * 4 + released * 6, 0, 1);
    if (b.i >= 0 && visible) {
      const diameter = r * 1.3 * visible;
      const x = r * 0.05 * swing;
      const y = r * (0.097 + Math.cos(t * 2 + b.seed) * 0.031);
      const phase = (t + b.seed) % (3.42 + b.i * 0.26);
      const face = {
        angle: swing * 0.17,
        blink: env.reduced ? 0 : Math.max(0, 1 - Math.abs(phase - 0.85) * 12),
        lookX: look ? clamp((look.x - b.x) / unit, -1, 1) : swing * 0.48,
        lookY: look ? clamp((look.y - b.y) / unit, -1, 1) : -0.35,
        open: b.hover * 0.54 + (b.holding ? 0.38 : 0),
      };
      if (b.home) {
        env.member(b.i, b.x + x, b.y + y, diameter, diameter, face);
      } else {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(1 + wobble, 1 - wobble);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.967, 0, TAU);
        ctx.clip();
        env.ball(b.i, x, y, diameter, diameter, face);
        ctx.restore();
      }
    }
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(1 + wobble, 1 - wobble);
    ctx.rotate(swing * 0.1 + Math.sin(b.seed) * 0.12);
    if (r < 48) ctx.imageSmoothingQuality = "medium";
    ctx.drawImage(film, -size, -size, 2 * size, 2 * size);
    // 转到光源时，边缘偶尔泛起一颗四角星。
    if (b.i >= 0) {
      const flare = Math.max(0, Math.cos(t * 1.8 + b.seed)) ** 8;
      if (flare > 0.02) glint(-0.78 * r, -0.58 * r, r * 0.115 * flare);
    }
    ctx.restore();
  }

  function glint(x, y, r) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - 1.25 * r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + 1.25 * r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.fill();
  }

  function burst(s) {
    const age = time - s.born;
    const a = Math.min(1, age / (env.reduced ? 0.18 : 0.48));
    ctx.save();
    ctx.translate(s.x, s.y);
    if (a < 1) {
      ctx.globalAlpha *= 1 - a;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(2, s.r * 0.07) * (1 - a);
      ctx.beginPath();
      ctx.arc(0, 0, s.r * (env.reduced ? 1 : 1 + a * 0.52), 0, TAU);
      ctx.stroke();
      if (!env.reduced) {
        const rim = s.r * (1 + a * 0.52);
        ctx.lineCap = "round";
        for (let j = 0; j < 8; j++) {
          const start = s.seed + (j * TAU) / 8;
          ctx.beginPath();
          ctx.strokeStyle = colors[j % 5];
          ctx.arc(0, 0, rim, start, start + 0.57 * (1 - a));
          ctx.stroke();
        }
        for (let j = 0; j < 19; j++) {
          const theta = (j * TAU) / 19 + s.seed;
          const distance = s.r * (1 + a * (1.2 + 0.45 * Math.sin(j * 13)));
          const x = Math.cos(theta) * distance,
            y = Math.sin(theta) * distance + unit * a * a * 0.42;
          const scale = Math.min(unit * 0.054, s.r * 0.14) * (1 - a * 0.61);
          if (j % 4 === 0) {
            glint(x, y, scale * 2.7);
            continue;
          }
          ctx.fillStyle = j % 2 ? "#fff" : colors[j % 5];
          ctx.beginPath();
          ctx.ellipse(
            x,
            y,
            scale * (1.1 + Math.cos(j) * 0.63),
            scale * 0.54,
            theta,
            0,
            TAU,
          );
          ctx.fill();
        }
      }
    }
    ctx.restore();
    if (s.i >= 0 && !env.reduced) {
      const t = age / 0.96;
      const size =
        s.r *
        1.38 *
        (1 + 0.31 * Math.sin(Math.min(1, t * 2.1) * Math.PI)) *
        Math.min(1, (1 - t) * 4);
      const lift = clamp(((s.y - s.r) / unit) * 6, 0.35, 2.95);
      env.ball(
        s.i,
        s.x + unit * 1.17 * t * s.dir,
        s.y + unit * (5.4 * t - lift) * t,
        size,
        size,
        {
          angle: s.dir * t * TAU,
          happy: 1,
          open: 0.98,
        },
      );
    }
  }

  function draw() {
    for (const b of bubbles) if (!b.hidden) drawBubble(b);
    for (const s of bursts) burst(s);
  }
  return {
    resize: reset,
    reset,
    update,
    draw,
    down,
    move,
    up,
    key,
    cursor: (p) => (hit(p) ? "pointer" : "crosshair"),
  };
};
