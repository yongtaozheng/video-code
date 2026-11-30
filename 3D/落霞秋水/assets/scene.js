(() => {
  const canvas = document.querySelector('#scene');
  const error = document.querySelector('#error');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let renderer;

  try {
    if (!window.THREE) throw new Error('Three.js failed to load');
    const context = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
    });
    if (!context) throw new Error('WebGL 2 is unavailable');
    renderer = new THREE.WebGLRenderer({ canvas, context });
  } catch (failure) {
    error.hidden = false;
    console.error(failure);
    return;
  }

  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(43, 1, 0.08, 650);
  camera.position.set(0, 1.62, 12);
  camera.rotation.order = 'YXZ';
  const ripples = Array.from(
    { length: 8 },
    () => new THREE.Vector3(0, 0, -100)
  );
  const uniforms = {
    cameraWorld: { value: camera.matrixWorld },
    inverseProjection: { value: camera.projectionMatrixInverse },
    ripples: { value: ripples },
    time: { value: 0 },
    dusk: { value: 0.24 },
  };
  const landscape = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: landscapeVertex,
      fragmentShader: landscapeFragment,
      depthTest: false,
      depthWrite: false,
    })
  );
  landscape.frustumCulled = false;
  landscape.renderOrder = -10;
  world.add(landscape);

  world.add(new THREE.HemisphereLight('#ffd9bf', '#4c465e', 1.35));
  const sunlight = new THREE.DirectionalLight('#ffc4a0', 1.6);
  sunlight.position.set(5, 3, -10);
  world.add(sunlight);

  function makeDuck(isReflection) {
    const duck = new THREE.Group();
    const reflectionInk = new THREE.MeshBasicMaterial({
      color: '#3f3747',
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    function material(color) {
      return isReflection
        ? reflectionInk
        : new THREE.MeshStandardMaterial({
            color,
            roughness: 0.87,
            side: THREE.DoubleSide,
          });
    }
    const brown = material('#453442');
    const feather = material('#3c303e');
    const flightFeather = material('#2e2734');
    const highlight = material('#9c796f');
    const bill = material('#ac7356');
    const sphere = new THREE.SphereGeometry(1, 20, 12);
    function oval(pivot, paint, position, size, tilt = 0) {
      const mesh = new THREE.Mesh(sphere, paint);
      mesh.position.set(...position);
      mesh.scale.set(...size);
      mesh.rotation.z = tilt;
      pivot.add(mesh);
    }
    // The local X axis points along the flight path.
    oval(duck, brown, [0, 0, 0], [0.52, 0.19, 0.2], 0.06);
    oval(duck, highlight, [0.09, -0.08, 0], [0.36, 0.11, 0.17]);
    oval(duck, brown, [0.39, 0.095, 0], [0.24, 0.12, 0.12], 0.35);
    oval(duck, feather, [0.59, 0.19, 0], [0.17, 0.126, 0.126]);
    oval(duck, bill, [0.735, 0.16, 0], [0.145, 0.038, 0.079], -0.13);
    oval(duck, feather, [-0.49, 0.027, 0], [0.28, 0.061, 0.13], -0.12);
    for (const side of [-1, 1]) {
      oval(
        duck,
        flightFeather,
        [0.64, 0.217, 0.111 * side],
        [0.025, 0.025, 0.018]
      );
    }

    function makeWing(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(0.13, 0.065, side * 0.1);
      duck.add(shoulder);
      const wrist = new THREE.Group();
      wrist.position.set(-0.12, 0.012, side * 0.7);
      shoulder.add(wrist);

      function panel(parent, paint, outline, crown) {
        const points = [crown, ...outline]
          .map(([x, y, z]) => [x, y, z * side])
          .flat();
        const triangles = outline.flatMap((_, i) => [
          0,
          i + 1,
          ((i + 1) % outline.length) + 1,
        ]);
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(points, 3)
        );
        geometry.setIndex(triangles);
        geometry.computeVertexNormals();
        parent.add(new THREE.Mesh(geometry, paint));
      }

      panel(
        shoulder,
        feather,
        [
          [0.12, 0, 0],
          [0.19, 0.022, 0.28],
          [-0.03, 0.01, 0.71],
          [-0.49, -0.038, 0.61],
          [-0.59, -0.04, 0.2],
          [-0.43, 0, 0],
        ],
        [-0.15, 0.1, 0.32]
      );
      panel(
        shoulder,
        brown,
        [
          [0.12, 0.012, 0.02],
          [0.19, 0.027, 0.28],
          [-0.03, 0.017, 0.71],
          [-0.24, 0.064, 0.48],
          [-0.32, 0.055, 0.15],
        ],
        [-0.05, 0.12, 0.3]
      );
      panel(
        wrist,
        flightFeather,
        [
          [0.1, 0, -0.025],
          [-0.03, 0.018, 0.28],
          [-0.28, 0.039, 0.57],
          [-0.49, 0, 0.74],
          [-0.58, -0.03, 0.73],
          [-0.51, -0.027, 0.61],
          [-0.64, -0.038, 0.62],
          [-0.57, -0.035, 0.49],
          [-0.69, -0.045, 0.48],
          [-0.6, -0.035, 0.33],
          [-0.67, -0.045, 0.32],
          [-0.57, -0.037, 0.15],
          [-0.49, -0.044, -0.1],
        ],
        [-0.23, 0.075, 0.23]
      );
      return { shoulder, wrist, side };
    }
    const wings = [-1, 1].map(makeWing);
    return { duck, wings };
  }

  const bird = makeDuck(false);
  const reflection = makeDuck(true);
  world.add(bird.duck, reflection.duck);
  reflection.duck.renderOrder = 1;

  function makeReeds(seed, direction) {
    const reeds = new THREE.Group();
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < 25; i++) {
      const reed = new THREE.Group();
      reed.position.set(
        direction * (random() - 0.18) * 1.25,
        -0.2,
        (random() - 0.5) * 1.85
      );
      const height = 0.34 + Math.pow(random(), 1.7) * 1.39;
      const lean = direction * (random() - 0.68) * 0.56;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.009, height, 4),
        new THREE.MeshBasicMaterial({
          color: random() > 0.6 ? '#685047' : '#3e3540',
        })
      );
      stem.position.y = height * 0.5;
      reed.add(stem);
      for (let leaf = 0; leaf < 3; leaf++) {
        const y = height * (0.18 + random() * 0.49);
        const side = random() > 0.5 ? 1 : -1;
        const reach = side * (0.1 + random() * 0.38);
        const vertices = [
          0,
          y,
          0,
          reach * 0.36,
          y + height * 0.26,
          0.02,
          reach,
          y + height * 0.36,
          0.025,
          reach * 0.43,
          y + height * 0.19,
          0,
        ];
        const shape = new THREE.BufferGeometry();
        shape.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(vertices, 3)
        );
        shape.setIndex([0, 1, 3, 1, 2, 3]);
        reed.add(
          new THREE.Mesh(
            shape,
            new THREE.MeshBasicMaterial({
              color: random() > 0.7 ? '#845d48' : '#433644',
              side: THREE.DoubleSide,
            })
          )
        );
      }
      if (i % 3 === 0 && height > 0.65) {
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(1, 7, 7),
          new THREE.MeshBasicMaterial({ color: '#a37459' })
        );
        head.position.y = height;
        head.scale.set(0.031, height * 0.085, 0.028);
        reed.add(head);
      }
      reed.userData.lean = lean;
      reeds.add(reed);
    }
    world.add(reeds);
    return reeds;
  }

  const banks = [makeReeds(672, -1), makeReeds(531, 1)];
  let paused = motionPreference.matches;
  let needsRender = true;
  let contextLost = false;
  let previousTime = 0;
  let clock = 0;
  let rippleIndex = 0;
  let yaw = 0;
  let pitch = -0.013;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let pointer = null;
  const raycaster = new THREE.Raycaster();
  const water = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const waterHit = new THREE.Vector3();

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.65, Math.sqrt(2400000 / (width * height)))
    );
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Open up the horizontal field on phones so the sun and flight still fit.
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(Math.max(0.393, 0.37 / camera.aspect))
    );
    camera.updateProjectionMatrix();
    banks.forEach((bank, i) => {
      bank.position.set(
        (i === 0 ? -1 : 1) *
          Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) *
          camera.aspect *
          4.1,
        0,
        7.55
      );
    });
    needsRender = true;
  }

  function poseFlight() {
    const flightTime = 15.25 + clock;
    const progress = (flightTime % 36) / 36;
    const x = THREE.MathUtils.lerp(-76, 87, progress);
    const z = -32 - 11 * progress + 1.7 * Math.sin(progress * 6.0);
    const y =
      3.35 +
      0.48 * Math.sin(progress * 8.0) +
      0.12 * Math.sin(flightTime * 7.8);
    const phase = flightTime % 3.7;
    const glide =
      THREE.MathUtils.smoothstep(phase, 1.65, 2.25) *
      (1 - THREE.MathUtils.smoothstep(phase, 3.17, 3.7));
    const flap = Math.sin(flightTime * 14.1);
    const roll = 0.16 * Math.sin(progress * 9) + 0.18 * flap * (1 - glide);
    for (const pose of [bird, reflection]) {
      const reflected = pose === reflection;
      pose.duck.position.set(
        x + (reflected ? 0.1 * Math.sin(clock * 2.4) : 0),
        y * (reflected ? -1 : 1),
        z
      );
      pose.duck.scale.set(1, reflected ? -0.8 : 1, 1);
      pose.duck.rotation.set(roll, 0.23, 0.06 * Math.sin(progress * 12));
      for (const { shoulder, wrist, side } of pose.wings) {
        shoulder.rotation.x = side * (-0.18 - flap * 0.85 * (1 - glide));
        wrist.rotation.x =
          side * 0.54 * Math.sin(flightTime * 14.1 - 0.63) * (1 - glide);
        wrist.rotation.y = side * (0.12 + 0.16 * glide);
      }
    }
  }

  function addRipple(clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((clientY - bounds.top) / bounds.height) * 2
    );
    raycaster.setFromCamera(point, camera);
    if (
      !raycaster.ray.intersectPlane(water, waterHit) ||
      waterHit.distanceTo(camera.position) > 130
    )
      return;
    // A paused scene shows the ring where it was touched and plays it on resume.
    ripples[rippleIndex].set(
      waterHit.x,
      waterHit.z,
      clock - (paused ? 0.19 : 0)
    );
    rippleIndex = (rippleIndex + 1) % ripples.length;
    needsRender = true;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (pointer || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      yaw: targetYaw,
      pitch: targetPitch,
      dragged: false,
    };
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.dragged && Math.hypot(dx, dy) < 6) return;
    pointer.dragged = true;
    canvas.dataset.dragging = '';
    targetYaw = clamp(pointer.yaw + dx * 0.0019, -0.24, 0.24);
    targetPitch = clamp(pointer.pitch + dy * 0.0017, -0.135, 0.135);
    needsRender = true;
  });
  function releasePointer(event) {
    if (event.pointerId !== pointer?.id) return;
    if (event.type === 'pointerup' && !pointer.dragged)
      addRipple(event.clientX, event.clientY);
    pointer = null;
    delete canvas.dataset.dragging;
  }
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, releasePointer);
  }

  canvas.addEventListener('keydown', (event) => {
    const turns = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const turn = turns[event.key];
    if (turn) {
      event.preventDefault();
      targetYaw = clamp(targetYaw + turn[0] * 0.035, -0.24, 0.24);
      targetPitch = clamp(targetPitch + turn[1] * 0.035, -0.135, 0.135);
      needsRender = true;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      addRipple(
        bounds.left + bounds.width * 0.5,
        bounds.top + bounds.height * 0.72
      );
    }
  });

  motionPreference.addEventListener('change', (event) => {
    paused = event.matches;
    needsRender = true;
  });
  window.addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextLost = true;
    error.hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    error.hidden = true;
    needsRender = true;
  });

  resize();
  function animate(timestamp) {
    requestAnimationFrame(animate);
    const delta = previousTime
      ? Math.min((timestamp - previousTime) / 1000, 0.05)
      : 0;
    previousTime = timestamp;
    if (contextLost) return;
    const cameraMoving =
      Math.abs(yaw - targetYaw) + Math.abs(pitch - targetPitch) > 0.0001;
    if (paused && !cameraMoving && !needsRender) return;
    if (!paused) clock += delta;
    uniforms.time.value = clock;
    const easing = motionPreference.matches ? 1 : 1 - Math.exp(-delta * 11);
    yaw += (targetYaw - yaw) * easing;
    pitch += (targetPitch - pitch) * easing;
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    for (const bank of banks) {
      bank.children.forEach((reed, i) => {
        reed.rotation.z =
          reed.userData.lean + 0.047 * Math.sin(clock * 1.55 + i * 0.43);
      });
    }
    const dusk = uniforms.dusk.value;
    sunlight.intensity = 1.55 - dusk * 1.18;
    poseFlight();
    renderer.render(world, camera);
    needsRender = false;
  }
  requestAnimationFrame(animate);
})();
