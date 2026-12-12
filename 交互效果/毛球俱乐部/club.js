(() => {
  const stage = document.querySelector("#stage");
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const nav = document.querySelector("nav");
  const modes = [...document.querySelectorAll("nav button")];
  const concert = document.body.classList.contains("recital");
  const sound = makeSound(concert);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const keyBar = stage.querySelector(".keys");
  const keys = [...keyBar.children];
  const env = {
    ctx,
    ...makeCast(ctx, concert),
    keys,
    sound,
    fx: sound.fx,
    reduced: motion.matches,
    member: drawMember,
  };
  const intro = document.querySelector(".intro");
  let poses = [],
    departure = [],
    elapsed = 1;
  const scenes = concert
    ? [["choir", "毛球合唱团", "按键或点击毛球唱歌，上下拖动改变音高", makeChoir]]
    : [
        ["choir", "毛球合唱团", "点击毛球唱歌，上下拖动改变音高", makeChoir],
        ["bounce", "弹跳乐园", "画条弹力绳接住毛球，轻点让它跳得更高", makeBounce],
        ["bubbles", "泡泡派对", "长按空白处吹泡泡，松手放飞，轻点戳破", makeBubbles],
      ];
  const held = new Map();
  const keyboard = new Set();
  let scene,
    current = -1,
    rect,
    last = 0,
    raf = 0,
    awakeUntil = 0;

  const recital = concert ? prepareConcert(env, { wake, release }) : null;

  // 三个场景共用五个角色的舞台坐标。转场途中换玩法也从这一帧的位置起跳。
  function drawMember(i, x, y, w, h, face) {
    const from = departure[i];
    if (from && elapsed < 0.52) {
      const t = Math.min(1, Math.max(0, (elapsed - i * 0.022) / 0.43));
      const u = t * t * (3 - 2 * t);
      const arc = Math.sin(t * Math.PI);
      const blend = (a, b) => a + (b - a) * u;
      x = blend(from.x, x);
      y = blend(from.y, y);
      const lift = Math.min(env.h * 0.145, Math.max(0, y - Math.max(h, from.h) * 0.54));
      y -= lift * arc;
      w = blend(from.w, w) * (1 - 0.085 * arc);
      h = blend(from.h, h) * (1 + 0.082 * arc);
      face = { ...face };
      for (const key of ["lookX", "lookY", "angle", "lean", "open", "happy", "blink"]) {
        face[key] = blend(from.face[key] || 0, face[key] || 0);
      }
      face.angle += arc * (i % 2 ? 0.24 : -0.24);
      face.open = Math.max(face.open, arc * 0.72);
    }
    poses[i] = { x, y, w, h, face };
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = 1;
    env.ball(i, x, y, w, h, face);
    ctx.globalAlpha = alpha;
  }
  function wake() {
    awakeUntil = performance.now() + 4600;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function release() {
    for (const p of held.values()) scene.up({ ...p, cancelled: true });
    for (const k of keyboard) scene.key(k, false);
    keyboard.clear();
    held.clear();
    sound.stop();
  }
  function resize() {
    wake();
    rect = stage.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    env.w = rect.width;
    env.h = rect.height;
    const offset = current === 0 ? Math.min(rect.top, env.h * 0.38) : 0;
    env.top = offset;
    canvas.style.top = -offset + "px";
    canvas.style.height = env.h + offset + "px";
    canvas.width = Math.round(dpr * env.w);
    canvas.height = Math.round(dpr * (env.h + offset));
    ctx.setTransform(dpr, 0, 0, dpr, 0, dpr * offset);
    scene.resize();
  }
  function restart() {
    release();
    wake();
    elapsed = 1;
    scene.reset();
    if (recital) recital.rewind();
    else sound.fx("reset");
    if (!env.reduced)
      document
        .querySelector("#reset svg")
        .animate([{ transform: "rotate(0)" }, { transform: "rotate(-360deg)" }], {
          duration: 500,
          easing: "ease-out",
        });
  }
  function select(i) {
    if (i === current) return;
    const first = current === -1;
    departure = poses;
    elapsed = first || env.reduced ? 1 : 0;
    current = i;
    stage.style.cursor = "default";
    intro.classList.remove("lifted");
    const [id, title, hint, factory] = scenes[i];
    document.body.dataset.scene = id;
    drawTitle(document.querySelector("h1"), title);
    document.querySelector("#hint").textContent = hint;
    keyBar.hidden = i !== 0;
    nav?.style.setProperty("--selected", i);
    modes.forEach((btn, k) => btn.setAttribute("aria-pressed", i === k));
    release();
    scene = factory(env);
    resize();
    if (!env.reduced) {
      if (first)
        stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
      if (!i)
        keyBar.animate([{ opacity: 0 }, { opacity: 1 }], {
          delay: 190,
          duration: 300,
          fill: "backwards",
        });
      document.querySelector(".intro").animate(
        [
          { opacity: 0, transform: "translateY(-9px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 290, easing: "ease-out" },
      );
    }
  }
  modes.forEach(
    (button, i) =>
      (button.onclick = () => {
        if (current === i) return;
        sound.unlock();
        select(i);
        sound.fx("switch", i);
      }),
  );

  function coords(e) {
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, id: e.pointerId };
  }
  stage.onpointerdown = (e) => {
    if (e.button !== 0) return;
    wake();
    elapsed = 1;
    sound.unlock();
    stage.setPointerCapture(e.pointerId);
    const p = coords(e);
    const index = keys.indexOf(e.target);
    if (index >= 0) p.index = index;
    held.set(p.id, p);
    scene.down(p);
    stage.style.cursor = scene.cursor(p);
  };
  stage.onpointermove = (e) => {
    wake();
    const p = coords(e);
    if (held.has(p.id)) held.set(p.id, p);
    scene.move(p);
    const cursor = scene.cursor(p);
    if (cursor !== stage.style.cursor) stage.style.cursor = cursor;
  };
  stage.onpointerleave = (e) => {
    if (!held.has(e.pointerId)) scene.move({ ...coords(e), outside: true });
  };
  function lift(e) {
    const p = coords(e);
    if (!held.delete(p.id)) return;
    wake();
    p.cancelled = e.type !== "pointerup";
    if (!p.cancelled && e.pointerType !== "mouse") sound.unlock();
    scene.up(p);
    if (e.pointerType !== "mouse") scene.move({ ...p, outside: true });
    stage.style.cursor = scene.cursor(p);
  }
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = lift;
  stage.oncontextmenu = (e) => e.preventDefault();
  keys.forEach(
    (button, i) =>
      (button.onclick = (e) => {
        if (e.detail !== 0) return;
        wake();
        sound.unlock();
        scene.key(String(i + 1), true);
        scene.key(String(i + 1), false);
      }),
  );
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.defaultPrevented) return;
    if (e.key === " " && e.target.matches("button,input")) return;
    const k = recital ? recital.resolve(e) : e.key;
    if (!k || (k !== " " && !keys.some((_, i) => String(i + 1) === k))) return;
    e.preventDefault();
    if (e.repeat || keyboard.has(k)) return;
    sound.unlock();
    wake();
    keyboard.add(k);
    scene.key(k, true);
  });
  window.addEventListener("keyup", (e) => {
    const k = recital ? recital.resolve(e) : e.key;
    if (keyboard.delete(k)) {
      wake();
      scene.key(k, false);
    }
  });
  function changeTool(button, icon, label) {
    button.querySelector("use").setAttribute("href", "#i-" + icon);
    button.title = label;
    button.setAttribute("aria-label", label);
  }
  const volume = document.querySelector("#sound");
  volume.onclick = () => {
    const muted = volume.getAttribute("aria-pressed") !== "true";
    sound.unlock();
    sound.mute(muted);
    volume.setAttribute("aria-pressed", muted);
    changeTool(volume, muted ? "quiet" : "volume", muted ? "开启声音" : "静音");
    if (!muted) sound.fx("switch");
  };
  document.querySelector("#reset").onclick = () => {
    sound.unlock();
    restart();
  };
  const full = document.querySelector("#full");
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      if (!document.fullscreenElement) full.hidden = true;
    }
  };
  document.onfullscreenchange = () =>
    changeTool(
      full,
      document.fullscreenElement ? "exit" : "full",
      document.fullscreenElement ? "退出全屏" : "全屏",
    );
  // 鼠标切换模式后空格仍可演奏，Tab 聚焦按钮时保留原生按键行为。
  document.addEventListener("click", (e) => {
    if (
      e.detail &&
      !e.target.closest("dialog") &&
      e.target.closest("button") === document.activeElement
    )
      document.activeElement.blur();
  });
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      release();
      recital?.pause();
    } else wake();
    last = 0;
  });
  motion.addEventListener("change", () => {
    release();
    env.reduced = motion.matches;
    elapsed = 1;
    resize();
  });
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 1 / 60;
    last = now;
    elapsed += dt;
    poses = [];
    ctx.clearRect(0, -env.top, env.w, env.h + env.top);
    ctx.globalAlpha = Math.min(1, elapsed / 0.32);
    recital?.update();
    scene.update(dt);
    scene.draw();
    ctx.globalAlpha = 1;
    if (
      !document.hidden &&
      (!env.reduced || env.performing || held.size || keyboard.size || now < awakeUntil)
    ) {
      raf = requestAnimationFrame(frame);
    } else last = 0;
  }
  select(0);
  new ResizeObserver(() => {
    const box = stage.getBoundingClientRect();
    if (box.width === rect.width && box.height === rect.height && box.top === rect.top) return;
    elapsed = 1;
    release();
    resize();
  }).observe(stage);
})();
