(() => {
  "use strict";
  const T = THREE,
    { sin, cos, PI } = Math;
  const ball = new T.SphereGeometry(1, 16, 12);
  const bead = new T.SphereGeometry(1, 10, 7);
  const tip = new T.ConeGeometry(1, 2, 16);
  const dome = new T.SphereGeometry(1, 28, 10, 0, PI * 2, 0, PI / 2);
  const wool = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: 12,
    specular: 0x141424,
  });
  const cream = 0xfff5db,
    red = 0xea3230,
    coal = 0x19152b;

  // Bake each guest into a single draw, keeping its pivot at the ground.
  function model(draw) {
    const pos = [],
      normal = [],
      tint = [],
      indices = [];
    const stamp = new T.Object3D();
    function put(color, x, y, z, rx, ry, rz, roll = 0, tilt = 0, shape = bead) {
      stamp.position.set(x, y, z);
      stamp.rotation.set(tilt, 0, roll);
      stamp.scale.set(rx, ry, rz);
      stamp.updateMatrix();
      const g = shape.clone().applyMatrix4(stamp.matrix);
      const offset = pos.length / 3;
      const c = new T.Color(color);
      pos.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++)
        tint.push(c.r, c.g, c.b);
      for (const index of g.index.array) indices.push(index + offset);
    }
    draw(put);
    const g = new T.BufferGeometry();
    for (const [name, data] of Object.entries({
      position: pos,
      normal,
      color: tint,
    })) {
      g.setAttribute(name, new T.Float32BufferAttribute(data, 3));
    }
    g.setIndex(indices);
    return new T.Mesh(g, wool);
  }

  function snowCat(put) {
    const ice = 0xdef2ff;
    put(ice, 0, 0.29, 0, 0.31, 0.31, 0.29, 0, 0, ball);
    put(0xfff9f5, 0, 0.72, 0, 0.295, 0.254, 0.27, 0, 0, ball);
    for (const s of [-1, 1]) {
      put(ice, 0.175 * s, 0.122, 0.175, 0.105, 0.083, 0.108);
      put(0xf3fbff, 0.27 * s, 0.382, 0.105, 0.08, 0.14, 0.09, -s * 0.89);
      put(ice, 0.198 * s, 0.934, 0, 0.113, 0.145, 0.084, -s * 0.24, 0, tip);
      put(
        0xff9c9f,
        0.203 * s,
        0.95,
        0.046,
        0.064,
        0.087,
        0.044,
        -s * 0.24,
        0,
        tip,
      );
      put(coal, 0.115 * s, 0.791, 0.241, 0.034, 0.044, 0.029);
      put(0xffffff, 0.115 * s - 0.006, 0.812, 0.263, 0.01, 0.012, 0.011);
      put(0xff9892, 0.169 * s, 0.716, 0.22, 0.052, 0.026, 0.016);
      for (const k of [-1, 1]) {
        put(
          0x3a344c,
          0.223 * s,
          0.699 + 0.022 * k,
          0.227,
          0.096,
          0.005,
          0.005,
          s * k * 0.105,
        );
      }
    }
    put(0xff7023, 0.01, 0.752, 0.337, 0.04, 0.087, 0.042, -0.13, 1.55, tip);
    for (const y of [0.244, 0.349]) put(coal, 0, y, 0.286, 0.028, 0.028, 0.025);
    // Cherry-red scarf and an off-center pom-pom cap.
    put(red, 0, 0.522, 0, 0.271, 0.08, 0.257, -0.07, 0, ball);
    put(0xd51a37, -0.172, 0.411, 0.223, 0.062, 0.167, 0.037, -0.3, -0.15);
    put(0xfbc361, -0.199, 0.327, 0.233, 0.062, 0.016, 0.037, -0.3);
    put(red, -0.054, 0.995, 0.038, 0.139, 0.129, 0.137, 0.37, 0, ball);
    put(red, -0.042, 0.963, 0.045, 0.17, 0.053, 0.158, 0.37, 0, ball);
    put(cream, -0.123, 1.114, 0.018, 0.065, 0.066, 0.066);
  }

  function sunflower(put) {
    put(0x4a8a1d, 0, 0.43, 0, 0.024, 0.46, 0.026);
    for (const s of [-1, 1]) {
      put(
        s < 0 ? 0x81bb27 : 0x62a824,
        0.078 * s,
        0.43 + 0.068 * s,
        0.011,
        0.145,
        0.034,
        0.062,
        0.57 * s,
        -0.11,
      );
    }
    const tilt = -0.46;
    for (let i = 0; i < 15; i++) {
      const a = (2 * PI * i) / 15;
      const y = 0.145 * cos(a);
      put(
        i % 2 === 0 ? 0xffd323 : 0xffae13,
        0.145 * sin(a),
        0.825 + y * cos(tilt),
        y * sin(tilt),
        0.045,
        0.093,
        0.026,
        -a,
        tilt,
      );
    }
    put(0x844324, 0, 0.845, 0.036, 0.122, 0.122, 0.054, 0, tilt, ball);
    for (let i = 0; i < 13; i++) {
      const a = (2 * PI * i) / 13;
      put(
        0xc5761b,
        0.09 * sin(a),
        0.858 + 0.079 * cos(a),
        0.066 - 0.039 * cos(a),
        0.011,
        0.011,
        0.011,
      );
    }
  }

  function mushroom(put) {
    put(cream, 0, 0.228, 0, 0.102, 0.249, 0.105, 0, 0, ball);
    put(0xffdfab, 0, 0.394, 0, 0.223, 0.043, 0.223, 0, 0, ball);
    put(0xe93720, 0, 0.391, 0, 0.228, 0.232, 0.228, 0, 0, dome);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      const y = 0.13 + i * 0.078;
      const r = 0.229 * Math.sqrt(1 - y * y);
      const size = 0.03 + 0.008 * cos(a * 1.5);
      put(cream, r * sin(a), 0.391 + 0.233 * y, r * cos(a), size, size, size);
    }
  }

  window.createGuests = (world, groundHeight) => {
    const x = -1.94,
      z = 1.25;
    // The meadow shader shades the ground and grass at this same spot.
    const guests = [];
    const models = [null, model(sunflower), model(mushroom), model(snowCat)];
    function add(season, dx, dz, size, angle, yaw) {
      const mesh = models[season].clone();
      mesh.position.set(x + dx, groundHeight(x + dx, z + dz) - 0.015, z + dz);
      mesh.rotation.y = yaw;
      world.add(mesh);
      guests.push({ mesh, season, size, angle });
    }
    add(1, -0.025, -0.16, 1, 0.005, 0.08);
    add(1, 0.183, 0.11, 0.82, -0.144, 0.43);
    add(1, -0.174, 0.17, 0.72, 0.198, -0.34);
    add(2, 0.015, -0.129, 1, -0.08, 0);
    add(2, -0.206, 0.121, 0.74, 0.22, 0);
    add(2, 0.206, 0.176, 0.602, -0.14, 0);
    add(3, 0, 0, 1, 0, 0.26);
    return (time, weights) => {
      const theta = (time * PI) / 16;
      for (const { mesh, season, size, angle } of guests) {
        const growth = T.MathUtils.smoothstep(
          weights[season],
          0.24 + 0.2 * (1 - size),
          0.96,
        );
        mesh.visible = growth > 0.001;
        if (!mesh.visible) continue;
        mesh.scale.setScalar(size * growth);
        mesh.rotation.z =
          angle + (season === 1 ? 0.055 * sin(12 * theta + angle * 5) : 0);
      }
    };
  };
})();
