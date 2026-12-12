(() => {
  "use strict";
  const T = THREE,
    Art = ClockArt;
  const canvas = document.getElementById("world");
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  if (!context) {
    document.getElementById("unsupported").hidden = false;
    return;
  }
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 60);
  const world = new T.Group();
  scene.add(world);
  const skyLight = new T.HemisphereLight(0xfffbff, 0xb196c0, 1.64);
  const sun = new T.DirectionalLight(0xffedd2, 2.1);
  sun.position.set(-5, 8, 4);
  const rim = new T.DirectionalLight(0xabdeff, 2.6);
  rim.position.set(2, 4, -6);
  scene.add(skyLight, sun, rim);

  const uniforms = {
    time: { value: 0 },
    season: { value: new T.Vector4(1, 0, 0, 0) },
    transition: { value: 0 },
    current: { value: new T.Vector4() },
    nextSeason: { value: new T.Vector4() },
    catA: { value: new T.Vector3() },
    catB: { value: new T.Vector3() },
    catDirections: { value: new T.Vector4() },
    snowball: { value: new T.Vector3() },
    comet: { value: new T.Vector3() },
    view: { value: new T.Vector2() },
    projectScale: { value: 1 },
  };
  Art.createSky(scene, uniforms);
  const dial = Art.createDial(world);
  Art.createMeadow(world, uniforms);
  const tree = createTree();
  tree.root.position.set(0, Art.height(0, -0.32) - 0.126, -0.32);
  tree.root.scale.setScalar(0.968);
  world.add(tree.root);
  const guests = createGuests(world, Art.height);
  const chase = Art.createChase(world, uniforms);
  Art.motes(world, uniforms);

  const lap = 8,
    year = lap * 4;
  const wrap = (t) => T.MathUtils.euclideanModulo(t, year);
  // Start in spring as the butterfly approaches the kittens.
  let time = year - 0.5;
  let frameHeight;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 2, Math.sqrt(3400000 / (w * h))),
    );
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(uniforms.view.value);
    const width = 12.3 + 0.6 * T.MathUtils.smoothstep(w / h, 0.55, 1.1);
    frameHeight = Math.max(10.22, (width * h) / w);
    camera.aspect = w / h;
    draw();
  }

  const seasons = Array.from({ length: 4 }, (_, i) =>
    [0, 1, 2, 3].map((j) => Number(j === i)),
  );
  const blend = (i, t) =>
    seasons[i].map((v, j) => T.MathUtils.lerp(v, seasons[(i + 1) % 4][j], t));

  function draw() {
    const a = (time * Math.PI * 2) / year;
    const i = Math.floor(time / lap);
    const wave = ((time % lap) - 4.84) * 3.45;
    const weights = blend(i, T.MathUtils.smoothstep(wave, 1.65, 5.6));
    uniforms.time.value = time;
    uniforms.season.value.fromArray(weights);
    uniforms.current.value.fromArray(seasons[i]);
    uniforms.nextSeason.value.fromArray(seasons[(i + 1) % 4]);
    uniforms.transition.value = wave;
    // Lower the viewpoint while they play, keeping the tree framed.
    const focus = T.MathUtils.smoothstep(
      Math.cos(((time - 0.58) * Math.PI) / 4),
      -0.68,
      0.84,
    );
    const distance = 22 - 7.4 * focus;
    const tilt = 0.492 + 0.024 * Math.sin(a * 2 - 0.52) - 0.091 * focus;
    const center = 0.475 + 0.127 * focus;
    const span = frameHeight - 0.18 * focus;
    camera.fov = (2 * Math.atan(span / (distance * 2)) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    uniforms.projectScale.value = (distance * uniforms.view.value.y) / span;
    const yaw = 0.091 * Math.sin(a);
    camera.position.set(
      distance * Math.cos(tilt) * Math.sin(yaw),
      center + distance * Math.sin(tilt),
      distance * Math.cos(tilt) * Math.cos(yaw),
    );
    camera.lookAt(0, center, 0);
    world.position.y = 0.046 * Math.sin(a * 4);
    tree.update(time, weights);
    guests(time, blend(i, T.MathUtils.smoothstep(wave, 0.35, 4)));
    chase(time);
    dial(time, camera.aspect);
    renderer.render(scene, camera);
  }

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !motion.matches,
    drag = null,
    frame = 0,
    last = 0;
  function update(now) {
    frame = 0;
    if (last) time = wrap(time + Math.min((now - last) * 0.001, 0.1));
    last = now;
    draw();
    frame = requestAnimationFrame(update);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    canvas.setAttribute("aria-pressed", String(playing));
    if (!document.hidden && !drag && playing)
      frame = requestAnimationFrame(update);
  }
  function toggle() {
    playing = !playing;
    sync();
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, time, moved: false };
    sync();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.hypot(dx, e.clientY - drag.y) < 5) return;
    drag.moved = true;
    time = wrap(drag.time + (dx * year) / innerWidth);
    draw();
  });
  function endDrag(e) {
    if (drag?.id !== e.pointerId) return;
    if (!drag.moved && e.type === "pointerup") playing = !playing;
    drag = null;
    sync();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, endDrag);
  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || drag) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!e.repeat) toggle();
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      time = wrap(time + (e.key === "ArrowRight" ? lap : -lap));
      draw();
    }
  });
  motion.addEventListener("change", () => {
    playing = !motion.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextrestored", resize);
  resize();
  sync();
})();
