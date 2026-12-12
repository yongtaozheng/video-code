(() => {
  "use strict";
  const T = THREE,
    { sin, cos, PI } = Math;
  const { halo, random, starShape } = ClockArt;

  function blueMorpho(group) {
    // A shared wing pattern, mirrored around two independent thoracic hinges.
    const map = ClockArt.texture(512, (ctx, n) => {
      ctx.scale(n / 248, n / 320);
      const contour = new Path2D(
        "M3 127 C38 63 137 3 206 6 Q246 4 234 53 C224 107 211 139 151 159 " +
          "C204 174 197 232 173 262 Q162 286 138 284 C110 319 64 308 42 274 Q5 233 3 127Z",
      );
      ctx.clip(contour);
      const glow = ctx.createRadialGradient(40, 143, 5, 44, 148, 205);
      glow.addColorStop(0, "#1341c7");
      glow.addColorStop(0.27, "#00c6f8");
      glow.addColorStop(0.53, "#55ffed");
      glow.addColorStop(0.82, "#008aff");
      glow.addColorStop(1, "#10154c");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 248, 320);
      ctx.strokeStyle = "#0d29698a";
      ctx.lineWidth = 3.5;
      for (const [x, y] of [
        [118, 20],
        [188, 10],
        [224, 68],
        [212, 122],
        [145, 158],
        [192, 212],
        [152, 273],
        [103, 294],
      ]) {
        ctx.beginPath();
        ctx.moveTo(3, 134);
        ctx.quadraticCurveTo(70, 122, x, y);
        ctx.stroke();
      }
      ctx.lineWidth = 28;
      ctx.strokeStyle = "#0c1c4e";
      ctx.stroke(contour);
      ctx.fillStyle = "#0c1c4e";
      ctx.fill(new Path2D("M139 14 Q197 28 197 109 L242 122 L248 0 L139 0 Z"));
      ctx.fillStyle = "#fff6cb";
      for (const [x, y, r] of [
        [192, 24, 9],
        [213, 48, 8],
        [211, 75, 6],
        [202, 97, 4],
        [180, 218, 5],
        [160, 263, 5],
        [107, 294, 5],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, PI * 2);
        ctx.fill();
      }
    });
    const pattern = new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      alphaTest: 0.36,
    });
    const wing = new T.PlaneGeometry(0.248, 0.32, 8, 8);
    wing.rotateX(PI / 2);
    wing.translate(0.124, 0, -0.022);
    const pos = wing.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        z = pos.getZ(i);
      pos.setY(i, x * (0.34 * z - 0.34 * x));
    }
    const hinges = [];
    const body = new T.InstancedMesh(
      new T.SphereGeometry(1, 12, 8),
      new T.MeshPhongMaterial({ shininess: 17 }),
      13,
    );
    const stamp = new T.Object3D();
    let count = 0;
    function part(color, x, y, z, rx, ry, rz, pitch = 0, yaw = 0, roll = 0) {
      stamp.position.set(x, y, z);
      stamp.rotation.set(pitch, yaw, roll);
      stamp.scale.set(rx, ry, rz);
      stamp.updateMatrix();
      body.setMatrixAt(count, stamp.matrix);
      body.setColorAt(count++, new T.Color(color));
    }
    const navy = 0x0b163c;
    part(navy, 0, 0.04, -0.041, 0.014, 0.015, 0.073);
    part(0x15446a, 0, 0.041, 0.023, 0.021, 0.022, 0.043);
    part(navy, 0, 0.045, 0.067, 0.025, 0.023, 0.024);
    for (const side of [-1, 1]) {
      part(0x38e0ff, 0.017 * side, 0.052, 0.077, 0.009, 0.01, 0.01);
      part(
        navy,
        0.031 * side,
        0.063,
        0.102,
        0.0035,
        0.0035,
        0.049,
        -0.45,
        0.52 * side,
      );
      part(navy, 0.055 * side, 0.082, 0.14, 0.008, 0.008, 0.009);
      for (const z of [-0.014, 0.034]) {
        part(
          navy,
          0.015 * side,
          0.018,
          z,
          0.003,
          0.023,
          0.003,
          0,
          0,
          0.66 * side,
        );
      }
      const hinge = new T.Mesh(wing, pattern);
      hinge.position.set(0.009 * side, 0.043, 0);
      hinge.scale.x = side;
      hinges.push(hinge);
      group.add(hinge);
    }
    group.add(body);
    return (time, perched = 0) => {
      const beat = PI * 2 * time;
      const flight = 0.46 + 0.61 * sin(6.5 * beat);
      const rest = 0.38 + 0.115 * cos(1.5 * beat);
      const angle = T.MathUtils.lerp(flight, rest, perched);
      hinges[0].rotation.z = -angle;
      hinges[1].rotation.z = angle;
    };
  }

  function glowBug(group) {
    const sphere = new T.SphereGeometry(1, 16, 10);
    const eyes = new T.InstancedMesh(
      sphere,
      new T.MeshPhongMaterial({ shininess: 18 }),
      11,
    );
    const stamp = new T.Object3D();
    let i = 0;
    function bead(color, x, y, z, rx, ry, rz, a = 0) {
      stamp.position.set(x, y, z);
      stamp.scale.set(rx, ry, rz);
      stamp.rotation.z = a;
      stamp.updateMatrix();
      eyes.setColorAt(i, new T.Color(color));
      eyes.setMatrixAt(i++, stamp.matrix);
    }
    bead(0x302040, 0, 0.056, 0.028, 0.089, 0.073, 0.079);
    const wings = [];
    const glass = new T.MeshPhongMaterial({
      transparent: true,
      opacity: 0.79,
      depthWrite: false,
      color: 0xe1fbff,
      emissive: 0x456676,
      specular: 0xffffff,
      shininess: 15,
    });
    for (const s of [-1, 1]) {
      bead(0xfff7c6, 0.037 * s, 0.066, 0.095, 0.023, 0.028, 0.013);
      bead(0x170e2c, 0.033 * s, 0.067, 0.104, 0.012, 0.017, 0.009);
      bead(0xffac89, 0.062 * s, 0.044, 0.077, 0.013, 0.008, 0.01);
      bead(0x351f35, 0.052 * s, 0.14, 0, 0.006, 0.046, 0.007, -0.45 * s);
      bead(0xffcf4c, 0.071 * s, 0.18, 0, 0.014, 0.014, 0.014);
      const pivot = new T.Group();
      pivot.position.set(0.042 * s, 0.007, -0.025);
      const wing = new T.Mesh(sphere, glass);
      wing.scale.set(0.121, 0.055, 0.018);
      wing.position.set(0.1 * s, 0.059, 0);
      wing.rotation.z = s * 0.58;
      pivot.add(wing);
      group.add(pivot);
      wings.push(pivot);
    }
    const abdomen = new T.Mesh(
      sphere,
      new T.MeshPhongMaterial({
        color: 0xffbf11,
        emissive: 0xffbd16,
        shininess: 20,
      }),
    );
    abdomen.position.y = -0.051;
    abdomen.scale.set(0.099, 0.104, 0.096);
    const glow = halo(0xffb517, 1.14, 0.92);
    glow.position.set(0, -0.074, -0.035);
    group.add(eyes, abdomen, glow);
    return (time) => {
      const t = (time * PI) / 16;
      const beat = sin(160 * t);
      wings[0].rotation.y = 0.25 + 0.73 * beat;
      wings[1].rotation.y = -wings[0].rotation.y;
      glow.material.opacity = 0.83 + 0.16 * sin(52 * t);
    };
  }

  function foliage(maple, pile) {
    // A folded fan of seven pointed lobes; the center stripe is the midrib.
    const points = [],
      colors = [];
    function vertex(x, y, z, r, g, b) {
      points.push(x, y - 0.071, z);
      colors.push(r, g, b);
    }
    for (let i = -3; i <= 3; i++) {
      const k = Math.abs(i);
      const a = [0, 0.785, 1.49, 2.11][k] * Math.sign(i);
      const len = [0.283, 0.253, 0.202, 0.094][k];
      function point(x, y, vein = 0) {
        const depth = 0.018 * y - 0.063 * x * x - 0.011 * k * y + vein;
        vertex(
          len * (sin(a) * y + cos(a) * x),
          len * (cos(a) * y - sin(a) * x),
          depth,
          vein ? 1.3 : 0.72 + 0.34 * y,
          vein ? 5.8 : 0.38 + 1.09 * y,
          vein ? 1.8 : 0.82 + 0.36 * y,
        );
      }
      for (const s of [-1, 1]) {
        const outline = [
          [0, 0],
          [0.24, 0.46],
          [0.161, 0.47],
          [0.186, 0.72],
          [0.086, 0.676],
          [0, 1],
        ];
        for (let j = 1; j < outline.length; j++) {
          const [x, y] = outline[j],
            [u, v] = outline[j - 1];
          point(s * u, v);
          point(s * x, y);
          point(0, 0.49);
        }
        for (const face of [-0.001, 0.001]) {
          point(s * 0.018, 0, face);
          point(0, 0.884, face);
          point(0, 0, face);
        }
      }
    }
    for (const [x, y] of [
      [-0.006, 0.008],
      [0.009, 0.008],
      [0.041, -0.125],
      [-0.006, 0.008],
      [0.041, -0.125],
      [0.029, -0.125],
    ]) {
      vertex(x, y, -0.001, 0.76, 0.62, 0.32);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const options = { side: T.DoubleSide, vertexColors: true };
    maple.add(
      new T.Mesh(g, new T.MeshBasicMaterial({ ...options, color: 0xfa1b27 })),
    );
    const leaves = new T.InstancedMesh(g, new T.MeshBasicMaterial(options), 90);
    const stamp = new T.Object3D();
    const rand = random(7881);
    const palette = [0xd63b13, 0xfa6d0d, 0xffbb2a, 0xff4515, 0xe02619];
    for (let i = 0; i < leaves.count; i++) {
      const a = i * 2.4;
      const r = Math.sqrt(rand());
      const h = 1 - r * r;
      const size = 0.49 + 0.33 * rand();
      stamp.position.set(
        0.45 * r * cos(a),
        0.045 + h * (0.09 + 0.134 * rand()),
        0.216 * r * sin(a),
      );
      stamp.rotation.set(
        -PI / 2 + 0.54 * r * sin(a) + rand() * 0.45 - 0.22,
        -0.54 * r * cos(a),
        rand() * 2 * PI,
        "YXZ",
      );
      stamp.scale.setScalar(size);
      stamp.updateMatrix();
      leaves.setMatrixAt(i, stamp.matrix);
      leaves.setColorAt(
        i,
        new T.Color(palette[i % palette.length]).multiplyScalar(
          0.61 + 0.49 * h,
        ),
      );
    }
    pile.add(leaves);
  }

  function snowBall(group) {
    const snow = new T.SphereGeometry(1, 48, 32);
    const pos = snow.attributes.position;
    const colors = [];
    const normal = new T.Vector3();
    const white = new T.Color(0xf5fdff),
      ice = new T.Color(0x87bbec),
      color = new T.Color();
    for (let i = 0; i < pos.count; i++) {
      const { x, y, z } = normal.fromBufferAttribute(pos, i);
      const drift =
        sin(5 * x + 2 * z) * cos(6 * y) +
        0.62 * sin(5 * z - 4 * y) * cos(7 * x) +
        0.2 * cos(17 * z + 19 * y);
      normal.multiplyScalar(0.26 + 0.006 * drift + 0.003 * cos(10 * z - 6 * x));
      pos.setXYZ(i, normal.x, normal.y, normal.z);
      color.copy(white).lerp(ice, T.MathUtils.smoothstep(drift, 0.1, 1.55));
      colors.push(color.r, color.g, color.b);
    }
    snow.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    snow.computeVertexNormals();
    group.add(
      new T.Mesh(
        snow,
        new T.MeshPhongMaterial({
          vertexColors: true,
          shininess: 8,
          specular: 0x1f2031,
        }),
      ),
    );
    const flakes = new T.InstancedMesh(
      new T.ShapeGeometry(starShape(4, 0.31)),
      new T.MeshBasicMaterial({ color: 0xb8eeff }),
      12,
    );
    const stamp = new T.Object3D();
    for (let i = 0; i < flakes.count; i++) {
      stamp.position.setFromSphericalCoords(
        0.269,
        Math.acos((i + 0.5) / 6 - 1),
        i * 2.4,
      );
      stamp.lookAt(normal.copy(stamp.position).multiplyScalar(2));
      stamp.scale.setScalar(i % 2 ? 0.026 : 0.039);
      stamp.updateMatrix();
      flakes.setMatrixAt(i, stamp.matrix);
    }
    group.add(flakes);
  }

  ClockArt.createPlaythings = (world) => {
    const butterfly = new T.Group(),
      firefly = new T.Group(),
      maple = new T.Group(),
      pile = new T.Group(),
      ball = new T.Group();
    const flutter = blueMorpho(butterfly);
    const flap = glowBug(firefly);
    foliage(maple, pile);
    snowBall(ball);
    world.add(butterfly, firefly, maple, pile, ball);
    return { butterfly, flutter, firefly, maple, pile, ball, flap };
  };
})();
