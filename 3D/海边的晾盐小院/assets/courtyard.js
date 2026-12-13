/* Original painted courtyard. Every motion is owned by one simulation clock. */
"use strict";
(async () => {
  const $ = (id) => document.getElementById(id),
    T = window.THREE,
    clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
    lerp = (a, b, t) => a + (b - a) * t,
    W = 16,
    H = 9;
  const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches,
    errors = [];
  let time = 0,
    last = 0,
    paused = reduced,
    hidden = document.hidden,
    wind = 0,
    windOn = false,
    gustStart = -30,
    ready = false,
    soundOn = false,
    audio = null,
    drag = null,
    lastWater = -1,
    nextRipple = 0,
    totalRipples = 0,
    collisions = 0,
    lastCollision = -10,
    clothMotion = 0,
    pokeIndex = 0,
    cameraCenter = 0.5,
    cameraHold = -10,
    manualCenter = 0.5,
    hover = null;
  addEventListener("error", (e) => errors.push(e.message));
  const pools = [
    [
      [0.359, 0.638],
      [0.553, 0.631],
      [0.769, 0.637],
      [0.848, 0.852],
      [0.516, 0.889],
      [0.211, 0.887],
    ],
    [
      [0.708, 0.533],
      [0.874, 0.529],
      [0.93, 0.6],
      [0.726, 0.603],
    ],
  ];
  const sea = [
    [0.394, 0.326],
    [0.947, 0.326],
    [0.948, 0.502],
    [0.678, 0.5],
    [0.67, 0.482],
    [0.62, 0.484],
    [0.609, 0.454],
    [0.6, 0.442],
    [0.571, 0.443],
    [0.565, 0.472],
    [0.531, 0.479],
    [0.51, 0.47],
    [0.494, 0.479],
    [0.481, 0.463],
    [0.462, 0.475],
    [0.445, 0.455],
    [0.413, 0.452],
    [0.407, 0.428],
    [0.379, 0.417],
    [0.386, 0.365],
  ];
  function inside(p, poly) {
    let yes = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i],
        b = poly[j];
      if (
        a[1] > p.y !== b[1] > p.y &&
        p.x < ((b[0] - a[0]) * (p.y - a[1])) / (b[1] - a[1]) + a[0]
      )
        yes = !yes;
    }
    return yes;
  }
  const poolAt = (p) => pools.findIndex((poly) => inside(p, poly));
  const world = (u, v, z = 0) => new T.Vector3((u - 0.5) * W, (0.5 - v) * H, z);
  const load = (src) =>
    new Promise((resolve, reject) => {
      const image = new Image(),
        timer = setTimeout(
          () => reject(Error("画面加载超时，请刷新重试。")),
          20000,
        );
      image.onload = () => {
        clearTimeout(timer);
        resolve(image);
      };
      image.onerror = () => {
        clearTimeout(timer);
        reject(Error("画面未能载入，请刷新重试。"));
      };
      image.src = src;
    });
  try {
    $("fallback").src = SALT_ART.courtyard;
    const results = await Promise.allSettled([
      load(SALT_ART.courtyard),
      load(SALT_ART["glass-float"]),
      load(SALT_ART.linen),
      load(SALT_ART["sailboat-v2"]),
      document.fonts.ready,
    ]);
    if (results.slice(0, 4).some((r) => r.status !== "fulfilled"))
      throw Error("画面素材未能载入，请刷新重试。");
    if (!T) throw Error("绘画引擎未载入，请刷新重试。");
    const renderer = new T.WebGLRenderer({
      canvas: $("scene"),
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 100);
    camera.position.z = 20;
    const texture = (image) => {
      const tx = new T.Texture(image);
      tx.colorSpace = T.SRGBColorSpace;
      tx.needsUpdate = true;
      return tx;
    };
    // Vector water masks leave every stone rim and the house completely still.
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = 1672;
    maskCanvas.height = 941;
    const mc = maskCanvas.getContext("2d");
    mc.fillStyle = "#000";
    mc.fillRect(0, 0, 1672, 941);
    function polygon(poly, color) {
      mc.fillStyle = color;
      mc.beginPath();
      poly.forEach(([x, y], i) =>
        i ? mc.lineTo(x * 1672, y * 941) : mc.moveTo(x * 1672, y * 941),
      );
      mc.closePath();
      mc.fill();
    }
    polygon(pools[0], "#ff0000");
    polygon(pools[1], "#00ff00");
    polygon(sea, "#0000ff");
    const mask = new T.CanvasTexture(maskCanvas);
    mask.colorSpace = T.NoColorSpace;
    const rings = Array.from(
      { length: 32 },
      () => new T.Vector4(0, 0, -100, 0),
    );
    const uniforms = {
      imageMap: { value: texture(results[0].value) },
      waterMask: { value: mask },
      clock: { value: 0 },
      breeze: { value: 0 },
      rings: { value: rings },
      boat: { value: new T.Vector2(-3, -3) },
    };
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        `precision highp float;varying vec2 vUv;uniform sampler2D imageMap;uniform sampler2D waterMask;uniform float clock;uniform float breeze;uniform vec4 rings[32];uniform vec2 boat;
 void main(){vec2 p=vec2(vUv.x,1.-vUv.y);vec3 mask=texture2D(waterMask,vUv).rgb;float pool=max(mask.r,mask.g);float ocean=mask.b;float water=max(pool,ocean);float t=clock;
 float flow=sin(p.x*93.+p.y*51.-t*.67+sin(p.y*106.+t*.3))*sin(p.y*109.-t*.55+sin(p.x*65.-t*.21));
 float caustic=smoothstep(.58,.99,flow)*.026*pool;float soft=sin(p.y*790.-t*.9+sin(p.x*54.+t*.16))*sin(p.x*41.-t*.22);float light=caustic+soft*.007*ocean;float ripple=0.;
 for(int i=0;i<32;i++){vec4 r=rings[i];float age=t-r.z;if(age>0.&&age<6.){float local=r.w>0.?mask.r:mask.g;float dist=length(vec2(p.x-r.x,(p.y-r.y)*2.85));float edge=dist-age*.038;float envelope=exp(-abs(edge)*125.)*exp(-age*.64);ripple+=sin(edge*660.)*envelope*abs(r.w)*local*.11;}}
 vec2 shift=vec2(sin(p.y*91.-t*.65),cos(p.x*81.+t*.45))*.00048*water;shift+=vec2(ripple*.026,-ripple*.019);vec3 col=texture2D(imageMap,vUv+shift).rgb;col+=vec3(.67,.85,.74)*(light+ripple);
 float tail=p.x-boat.x-.014;float wake=0.;if(tail>0.&&tail<.075){float lateral=p.y-boat.y;float spread=tail*.034;float shoulders=exp(-abs(lateral-spread)*1400.)+exp(-abs(lateral+spread)*1400.);wake=shoulders*exp(-tail*42.)*smoothstep(0.,.008,tail)*(1.-smoothstep(.05,.075,tail));}col+=vec3(.20,.25,.22)*wake*ocean*.026;
 float sunshine=.5+.5*sin(t*.052);col*=1.+sunshine*.008;gl_FragColor=vec4(col,1.);#include <colorspace_fragment>
 }`.replace(";#include", ";\n#include"),
    });
    scene.add(new T.Mesh(new T.PlaneGeometry(W, H), material));
    // Three painted floats with pinned ropes; sprites rotate around their top attachment.
    const floatTexture = texture(results[1].value),
      anchors = [
        [0.205, 0.078],
        [0.3, 0.06],
        [0.411, 0.041],
      ],
      widths = [1.4, 1.2, 1.5];
    const floats = anchors.map(([u, v], i) => {
      const h = widths[i] * 1.5,
        g = new T.Group(),
        geo = new T.PlaneGeometry(widths[i], h);
      geo.translate(0, -h / 2, 0);
      const m = new T.MeshBasicMaterial({
          map: floatTexture,
          transparent: true,
          depthWrite: false,
          alphaTest: 0.018,
          color: i === 1 ? "#d5e3c7" : i === 2 ? "#e8f1ec" : "#ffffff",
        }),
        mesh = new T.Mesh(geo, m);
      g.add(mesh);
      g.position.copy(world(u, v, 0.65 + i * 0.02));
      g.renderOrder = 3;
      scene.add(g);
      return {
        g,
        theta: 0,
        velocity: 0,
        length: h * 0.724,
        radius: widths[i] * 0.28,
        anchor: world(u, v, 0.7),
        width: widths[i],
      };
    });
    function floatCenter(f) {
      return {
        x: f.anchor.x + Math.sin(f.theta) * f.length,
        y: f.anchor.y - Math.cos(f.theta) * f.length,
      };
    }
    // The top row stays fixed. Lower rows bend and lift with the shared wind field.
    const cw = 2.65,
      ch = 3.55,
      clothGeo = new T.PlaneGeometry(cw, ch, 24, 32);
    clothGeo.translate(0, -ch / 2, 0);
    const original = clothGeo.attributes.position.array.slice();
    const cloth = new T.Mesh(
      clothGeo,
      new T.MeshBasicMaterial({
        map: texture(results[2].value),
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        alphaTest: 0.018,
      }),
    );
    cloth.position.copy(world(0.838, 0.041, 0.85));
    cloth.renderOrder = 5;
    scene.add(cloth);
    const rod = new T.Mesh(
      new T.BoxGeometry(cw * 0.93, 0.026, 0.025),
      new T.MeshBasicMaterial({ color: "#9c835e" }),
    );
    rod.position.copy(cloth.position).add(new T.Vector3(0, -0.085, 0.01));
    scene.add(rod);
    // The artwork, reflection and wake all meet at this boat's waterline.
    const sailingBoat = window.createSaltBoat(
      T,
      results[3].value,
      scene,
      world,
    );
    let boatUV = sailingBoat.update(0);
    function resize() {
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, innerWidth < 700 ? 1 : 1.5),
      );
      const r = $("stage").getBoundingClientRect();
      renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
      renderer.render(scene, camera);
    }
    addEventListener("resize", resize);
    resize();
    function announce(text) {
      $("announcement").textContent = text;
    }
    function ripple(p, strength = 0.65) {
      const pool = poolAt(p);
      if (pool < 0) return false;
      rings[nextRipple].set(p.x, p.y, time, (pool === 0 ? 1 : -1) * strength);
      nextRipple = (nextRipple + 1) % rings.length;
      totalRipples++;
      return true;
    }
    function focusAt(center) {
      if (innerWidth < 700) {
        manualCenter = center;
        cameraHold = time + 9;
      }
    }
    function poke(i) {
      if (paused) return;
      const f = floats[i];
      f.velocity = clamp(f.velocity + (i % 2 ? -1.35 : 1.55), -2.2, 2.2);
      focusAt(anchors[i][0]);
      announce("玻璃浮球轻轻摆起来，随后慢慢停下。");
    }
    function splash() {
      if (paused) return;
      const p = {
        x: 0.49 + Math.random() * 0.17,
        y: 0.73 + Math.random() * 0.06,
      };
      ripple(p, 0.85);
      focusAt(0.53);
      announce("一圈涟漪慢慢散开。");
    }
    function breeze() {
      windOn = !windOn;
      $("wind").setAttribute("aria-pressed", String(windOn));
      if (windOn) gustStart = time;
      focusAt(0.76);
      announce(windOn ? "海风吹进了小院。" : "风势慢慢回落。");
    }
    function syncPause() {
      $("pause").setAttribute("aria-pressed", String(paused));
      $("pause").setAttribute("aria-label", paused ? "继续小院" : "暂停小院");
      $("pause-icon").setAttribute(
        "d",
        paused ? "m8 5 11 7-11 7Z" : "M8 5v14M16 5v14",
      );
    }
    function togglePause() {
      paused = !paused;
      last = 0;
      drag = null;
      syncPause();
      updateSound();
    }
    function makeAudio() {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      const ctx = new C(),
        master = ctx.createGain(),
        filter = ctx.createBiquadFilter(),
        b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
        a = b.getChannelData(0);
      let brown = 0;
      for (let i = 0; i < a.length; i++) {
        brown = (brown + Math.random() * 0.04 - 0.02) / 1.017;
        a[i] = brown;
      }
      const n = ctx.createBufferSource();
      n.buffer = b;
      n.loop = true;
      filter.type = "lowpass";
      filter.frequency.value = 850;
      master.gain.value = 0;
      n.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);
      n.start();
      return { ctx, master, filter };
    }
    async function toggleSound() {
      try {
        if (!audio) audio = makeAudio();
        if (!audio) {
          announce("浏览器暂不支持环境音。");
          return;
        }
        await audio.ctx.resume();
        soundOn = !soundOn;
        $("sound").setAttribute("aria-pressed", String(soundOn));
        $("sound").setAttribute(
          "aria-label",
          soundOn ? "关闭海浪与玻璃轻响" : "开启海浪与玻璃轻响",
        );
        updateSound();
      } catch (e) {
        announce("声音未能开启，请再试一次。");
      }
    }
    function updateSound() {
      if (!audio) return;
      audio.master.gain.setTargetAtTime(
        soundOn && !paused && !hidden
          ? 0.09 + wind * 0.035 + Math.sin(time * 0.36) ** 2 * 0.018
          : 0,
        audio.ctx.currentTime,
        0.22,
      );
    }
    function chime(i, force) {
      if (!audio || !soundOn || paused || hidden) return;
      const ctx = audio.ctx;
      for (const [f, level, decay] of [
        [690 + i * 130, 0.1, 1.3],
        [1201 + i * 113, 0.024, 0.6],
      ]) {
        const o = ctx.createOscillator(),
          g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f;
        o.connect(g);
        g.connect(audio.master);
        g.gain.setValueAtTime(0, ctx.currentTime);
        g.gain.linearRampToValueAtTime(
          level * Math.min(force, 1.5),
          ctx.currentTime + 0.007,
        );
        g.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + decay);
        o.start();
        o.stop(ctx.currentTime + decay + 0.01);
      }
    }
    function point(e) {
      const r = $("stage").getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
      };
    }
    function nearest(p) {
      const a = world(p.x, p.y);
      let best = -1,
        distance = 1e9;
      floats.forEach((f, i) => {
        const q = floatCenter(f),
          d = Math.hypot(a.x - q.x, a.y - q.y);
        if (d < f.radius * 1.35 && d < distance) {
          best = i;
          distance = d;
        }
      });
      return best;
    }
    const surface = $("courtyard");
    surface.addEventListener("pointerdown", (e) => {
      if (paused || e.button !== 0) return;
      const p = point(e),
        i = nearest(p);
      surface.setPointerCapture(e.pointerId);
      if (i >= 0) {
        drag = {
          kind: "float",
          id: e.pointerId,
          index: i,
          last: floats[i].theta,
          at: time,
        };
      } else if (poolAt(p) >= 0) {
        ripple(p, 0.8);
        drag = { kind: "water", id: e.pointerId };
      } else if (p.x > 0.74 && p.x < 0.96 && p.y > 0.05 && p.y < 0.46) {
        gustStart = time;
        drag = { kind: "cloth", id: e.pointerId };
      } else {
        drag = {
          kind: "pan",
          id: e.pointerId,
          x: e.clientX,
          center: cameraCenter,
        };
      }
      cameraHold = time + 3;
      manualCenter = cameraCenter;
      e.preventDefault();
    });
    surface.addEventListener("pointermove", (e) => {
      const p = point(e);
      hover = p;
      if (paused) return;
      if (drag?.kind === "float") {
        const f = floats[drag.index],
          q = world(p.x, p.y),
          angle = clamp(
            Math.atan2(q.x - f.anchor.x, f.anchor.y - q.y),
            -0.75,
            0.75,
          );
        f.velocity = clamp(
          (angle - drag.last) / Math.max(0.016, time - drag.at),
          -2,
          2,
        );
        f.theta = angle;
        drag.last = angle;
        drag.at = time;
      } else if (drag?.kind === "pan" && innerWidth < 700) {
        manualCenter = clamp(
          drag.center -
            (e.clientX - drag.x) / $("stage").getBoundingClientRect().width,
          0.14,
          0.86,
        );
        cameraHold = time + 14;
        cameraCenter = manualCenter;
      } else if (
        poolAt(p) >= 0 &&
        time - lastWater > (drag?.kind === "water" ? 0.065 : 0.13)
      ) {
        ripple(p, drag?.kind === "water" ? 0.65 : 0.32);
        lastWater = time;
      } else if (drag?.kind === "cloth") gustStart = time;
      const hit = nearest(p);
      $("scene").style.cursor =
        hit >= 0
          ? "grab"
          : poolAt(p) >= 0
            ? "crosshair"
            : p.x > 0.74 && p.y < 0.46
              ? "pointer"
              : "default";
    });
    function release(e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (drag.kind === "float") {
        const f = floats[drag.index];
        if (Math.abs(f.velocity) < 0.08)
          f.velocity = f.theta > 0.02 ? -0.12 : 0.2;
        chime(drag.index, 0.7);
      }
      drag = null;
      cameraHold = time + 3;
      manualCenter = cameraCenter;
    }
    surface.addEventListener("pointerup", release);
    surface.addEventListener("pointercancel", (e) => {
      if (drag?.id === e.pointerId) drag = null;
    });
    surface.addEventListener("lostpointercapture", (e) => {
      if (drag?.id === e.pointerId) drag = null;
    });
    surface.addEventListener("pointerleave", () => {
      hover = null;
    });
    $("water").onclick = splash;
    $("float").onclick = () => poke(innerWidth < 700 ? 2 : pokeIndex++ % 3);
    $("wind").onclick = breeze;
    $("sound").onclick = toggleSound;
    $("pause").onclick = togglePause;
    addEventListener("keydown", (e) => {
      if (
        e.code === "Space" &&
        !["BUTTON", "INPUT", "TEXTAREA", "SELECT"].includes(
          document.activeElement.tagName,
        )
      ) {
        e.preventDefault();
        togglePause();
      }
    });
    document.addEventListener("visibilitychange", () => {
      hidden = document.hidden;
      last = 0;
      drag = null;
      updateSound();
    });
    $("scene").addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      paused = true;
      syncPause();
      updateSound();
      errors.push("WebGL context lost");
      $("scene").style.display = "none";
      announce("画面暂时休息了，请刷新重新展开小院。");
    });
    function frame(dt) {
      time += dt;
      const gust = Math.max(0, 1 - (time - gustStart) / 7),
        target =
          0.19 +
          Math.sin(time * 0.17) ** 2 * 0.13 +
          (windOn ? 0.43 : 0) +
          gust * 0.58;
      wind = lerp(wind, target, 1 - Math.exp(-dt * 1.8));
      for (let step = 0; step < 2; step++) {
        const d = dt / 2;
        floats.forEach((f, i) => {
          if (drag?.kind === "float" && drag.index === i) return;
          const force =
            -5.5 * Math.sin(f.theta) -
            0.57 * f.velocity +
            Math.sin(time * 0.93 + i * 1.7) * wind * 0.13;
          f.velocity = clamp(f.velocity + force * d, -3, 3);
          f.theta = clamp(f.theta + f.velocity * d, -0.85, 0.85);
        });
        for (let i = 0; i < floats.length - 1; i++) {
          const a = floats[i],
            b = floats[i + 1],
            pa = floatCenter(a),
            pb = floatCenter(b),
            distance = Math.hypot(pb.x - pa.x, pb.y - pa.y),
            limit = (a.radius + b.radius) * 0.91;
          if (distance < limit) {
            const relative = a.velocity - b.velocity;
            if (relative > 0.04) {
              const va = a.velocity;
              a.velocity = b.velocity * 0.78;
              b.velocity = va * 0.78;
              if (time - lastCollision > 0.22) {
                collisions++;
                chime(i, Math.abs(relative));
                lastCollision = time;
              }
            }
            const push = (limit - distance) * 0.15;
            if (drag?.index !== i) a.theta -= push;
            if (drag?.index !== i + 1) b.theta += push;
          }
        }
      }
      floats.forEach((f) => (f.g.rotation.z = f.theta));
      const pos = clothGeo.attributes.position,
        uv = clothGeo.attributes.uv;
      clothMotion = 0;
      for (let i = 0; i < pos.count; i++) {
        const v = 1 - uv.getY(i),
          u = uv.getX(i),
          loose = Math.pow(v, 1.7),
          fold = Math.sin(time * 1.2 - u * 7 + v * 4),
          x = original[i * 3] + loose * wind * (0.42 + fold * 0.18),
          y =
            original[i * 3 + 1] +
            loose * wind * (0.23 + Math.sin(time * 0.83 + u * 4) * 0.07),
          z = Math.sin(u * 15 - time * 1.4 + v * 3) * loose * wind * 0.16;
        pos.setXYZ(i, x, y, z);
        clothMotion = Math.max(clothMotion, Math.abs(x - original[i * 3]));
      }
      pos.needsUpdate = true;
      boatUV = sailingBoat.update(time);
      uniforms.boat.value.set(boatUV.visible ? boatUV.x : -3, boatUV.y);
      uniforms.clock.value = time;
      uniforms.breeze.value = wind;
      if (innerWidth < 700) {
        const auto = 0.5 - 0.24 * Math.cos((time * Math.PI * 2) / 120),
          target = time < cameraHold || drag ? manualCenter : auto;
        cameraCenter = lerp(cameraCenter, target, 1 - Math.exp(-dt * 0.75));
        const width = $("stage").getBoundingClientRect().width,
          shift = (0.5 - cameraCenter) * width,
          max = (width - innerWidth) / 2;
        $("stage").style.marginLeft = clamp(shift, -max, max) + "px";
      } else {
        $("stage").style.marginLeft = "0px";
        cameraCenter = 0.5;
      }
      $("hint").style.opacity = clamp(1 - (time - 10) / 3);
      $("weather").textContent = windOn
        ? "海风渐起"
        : Math.sin(time * 0.052) > 0.4
          ? "日光晒暖"
          : "海风轻轻";
      updateSound();
      renderer.render(scene, camera);
    }
    syncPause();
    frame(0);
    ready = true;
    $("loading").style.opacity = 0;
    $("loading").style.pointerEvents = "none";
    setTimeout(() => ($("loading").style.display = "none"), 850);
    Object.defineProperty(window, "saltStatus", {
      get: () => ({
        ready,
        time,
        paused,
        hidden,
        wind,
        windOn,
        soundOn,
        totalRipples,
        activeRipples: rings.filter((r) => time - r.z < 6 && time >= r.z)
          .length,
        collisions,
        angles: floats.map((f) => f.theta),
        velocities: floats.map((f) => f.velocity),
        floatCenters: floats.map((f) => {
          const q = floatCenter(f);
          return { x: q.x / W + 0.5, y: 0.5 - q.y / H };
        }),
        clothMotion,
        clothPinned: Math.abs(posTop()),
        boat: sailingBoat.status,
        cameraCenter,
        drawCalls: renderer.info.render.calls,
        errors: errors.slice(),
        reducedMotion: reduced,
      }),
    });
    function posTop() {
      let delta = 0;
      for (let i = 0; i < clothGeo.attributes.position.count; i++)
        if (clothGeo.attributes.uv.getY(i) === 1)
          delta = Math.max(
            delta,
            Math.abs(clothGeo.attributes.position.getX(i) - original[i * 3]),
            Math.abs(
              clothGeo.attributes.position.getY(i) - original[i * 3 + 1],
            ),
          );
      return delta;
    }
    function loop(now) {
      requestAnimationFrame(loop);
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (!paused && !hidden) frame(dt);
    }
    requestAnimationFrame(loop);
  } catch (e) {
    errors.push(String(e));
    $("load-note").textContent = e.message || "小院暂未载入，请刷新重试。";
    console.error("Courtyard initialization:", e.message);
  }
})();
