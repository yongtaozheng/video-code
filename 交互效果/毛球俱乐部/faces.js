// 绒毛是按角色单独渲染的透明贴图。眼睛、嘴和视线保留在局部坐标里，
// 因此身体被拉长时，眼球仍保持球形，表情也能独立运动。
window.makeCast = function makeCast(ctx, concert = false) {
  const colors = ["#409aff", "#ff663f", "#a7d12d", "#a171fa", "#ffb30a", "#ff63a5", "#27d3b0"];
  const heights = [0.85, 1.32, 1.08, 0.94, 1.15, 0.98, 0.94];
  const order = concert ? [0, 1, 2, 5, 3, 4, 6] : [0, 1, 2, 3, 4];
  const textures = colors.slice(0, order.length).map((_, i) => {
    const image = new Image();
    image.src = "fur/" + i + ".webp";
    return image;
  });
  const TAU = 2 * Math.PI;
  const pupils = [0.47, 0.43, 0.52, 0.54, 0.45, 0.48, 0.49];
  const eyeSize = [0.109, 0.128, 0.114, 0.118, 0.115, 0.117, 0.123];
  const eyeGap = [0.129, 0.134, 0.114, 0.149, 0.128, 0.135, 0.134];

  function oval(x, y, rx, ry, fill, angle = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fill();
  }
  function shade(x, y, r, stops) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (let i = 0; i < stops.length; i += 2) gradient.addColorStop(stops[i], stops[i + 1]);
    return gradient;
  }

  function eye(i, side, size, dx, dy, close) {
    ctx.save();
    ctx.translate(side * eyeGap[i], 0);
    ctx.scale(size, size);
    if (close > 0.71) {
      ctx.strokeStyle = "#201824";
      ctx.lineWidth = 0.245;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-0.66, 0.16);
      ctx.quadraticCurveTo(0, -0.58, 0.66, 0.16);
      ctx.stroke();
    } else {
      ctx.scale(1, 1 - close);
      oval(
        0.05,
        0.22,
        1.7,
        1.7,
        shade(0.05, 0.22, 1.7, [
          0,
          "#2c1128c4",
          0.44,
          "#30102970",
          0.7,
          "#33082928",
          1,
          "#38103000",
        ]),
      );
      oval(
        0,
        0,
        1,
        1,
        shade(-0.32, -0.42, 1.49, [
          0,
          "#fff",
          0.5,
          "#fffefa",
          0.73,
          "#f4f1ea",
          0.9,
          "#dbd7d5",
          1,
          "#bcb6b8",
        ]),
      );
      const x = dx * 0.32 - side * 0.087,
        y = dy * 0.32 + 0.04,
        r = pupils[i];
      oval(
        x,
        y,
        r,
        r,
        shade(x + 0.09, y + 0.1, r * 1.48, [0, "#100f17", 0.6, "#19171e", 1, "#433944"]),
      );
      oval(x - 0.31 * r, y - 0.39 * r, r * 0.19, r * 0.19, "#fff");
    }
    ctx.restore();
  }

  function mouth(i, v) {
    // 每个声部的休止口型不同，发声时逐渐收成元音。
    const dark = "#261821";
    ctx.save();
    ctx.translate(0, [0.147, 0.176, 0.146, 0.114, 0.148, 0.143, 0.154][i]);
    if (i === 1) {
      oval(
        0,
        0.047,
        0.055 + v * 0.037,
        0.063 + 0.095 * v,
        shade(0, 0.026, 0.16, [0, "#160f1a", 1, "#532835"]),
      );
    } else {
      if ((i === 0 || i === 3) && v < 0.09) {
        ctx.beginPath();
        ctx.lineCap = "round";
        ctx.lineWidth = 0.019;
        ctx.strokeStyle = dark;
        if (i === 0) {
          ctx.moveTo(-0.069, 0);
          ctx.bezierCurveTo(-0.054, 0.076, 0.05, 0.079, 0.07, 0);
        } else {
          ctx.moveTo(-0.078, 0);
          ctx.bezierCurveTo(-0.057, 0.057, -0.013, 0.04, 0, 0.01);
          ctx.bezierCurveTo(0.012, 0.04, 0.058, 0.057, 0.078, 0);
        }
        ctx.stroke();
      } else {
        const w =
          [0.072, 0.09, 0.132, 0.066, 0.101, 0.064, 0.088][i] +
          v * [0.032, 0, -0.012, 0.022, -0.013, 0.03, 0.012][i];
        const h =
          [0.043, 0.072, 0.137, 0.034, 0.091, 0.08, 0.065][i] +
          v * [0.154, 0.1, 0.106, 0.153, 0.134, 0.134, 0.161][i];
        ctx.translate(0, -0.034 * v);
        ctx.fillStyle = shade(0, 0, h * 1.1, [0, "#130f19", 0.66, "#311827", 1, "#582537"]);
        ctx.beginPath();
        ctx.moveTo(-w, 0.013);
        ctx.bezierCurveTo(-w, -0.035 * v, -0.8 * w, 0.02 - v * 0.082, 0, 0.013 - v * 0.07);
        ctx.bezierCurveTo(0.8 * w, 0.02 - v * 0.082, w, -0.035 * v, w, 0.013);
        ctx.bezierCurveTo(w * 0.94, h * 1.29, -w * 0.94, h * 1.4, -w, 0.013);
        ctx.fill();
        ctx.clip();
        oval(
          -0.014,
          0.96 * h,
          0.79 * w,
          0.364 * h,
          shade(-0.012, h, 0.094, [0, "#ff888a", 1, "#ea4a63"]),
          -0.16,
        );
        if (i === 4) {
          ctx.fillStyle = "#fffbee";
          ctx.beginPath();
          ctx.roundRect(-0.057, -0.03 - v * 0.07, 0.055, 0.077, 0.012);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
  function ball(
    i,
    x,
    y,
    w,
    h,
    { angle = 0, lookX = 0, lookY = 0, open = 0, happy = 0, blink = 0, lean = 0 } = {},
  ) {
    if (w <= 0 || h <= 0) return;
    const tex = textures[i];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.transform(1, 0, lean, 1, 0, 0);
    if (tex.naturalWidth) {
      const scale = h / (2 * heights[i] + 0.33);
      ctx.drawImage(
        tex,
        -w * 0.6,
        -(heights[i] + 0.51) * scale,
        w * 1.2,
        (heights[i] + 0.46) * 2 * scale,
      );
    } else {
      oval(0, 0, w * 0.47, h * 0.49, colors[i]);
    }
    ctx.translate(
      w * 0.052 * lookX,
      h * ([-0.043, -0.067, -0.045, -0.008, -0.07, -0.041, -0.054][i] + 0.048 * lookY),
    );
    ctx.transform(1, 0, -lean * 0.76, 1, 0, 0);
    const size = Math.min(w, h * 1.16);
    ctx.scale(size, size);
    const aspect = Math.max(-1, Math.min(1, (i - 2) * 0.55));
    const squash = Math.max(happy, blink);
    for (const side of [-1, 1]) {
      eye(i, side, eyeSize[i] * (1 + side * aspect * 0.066), lookX, lookY, squash);
    }
    mouth(i, Math.min(1, Math.max(0, open)));
    ctx.restore();
  }
  return {
    portraits: order.map((i) => textures[i].src),
    colors: order.map((i) => colors[i]),
    ball: (index, ...args) => ball(order[index], ...args),
  };
};
