(() => {
  "use strict";
  const T = THREE;
  const { PI, sin, cos } = Math;
  const TAU = 2 * PI;
  const mix = T.MathUtils.lerp;

  // Combine the fixed parts so the two animated ends, wrap and bell
  // each need only a single draw.
  function join(parts, specular, shininess) {
    const points = [],
      normals = [],
      colors = [],
      indices = [];
    for (const [geo, color] of parts) {
      const offset = points.length / 3;
      points.push(...geo.attributes.position.array);
      normals.push(...geo.attributes.normal.array);
      const c = new T.Color(color);
      if (geo.attributes.color) colors.push(...geo.attributes.color.array);
      else
        for (let i = 0; i < geo.attributes.position.count; i++)
          colors.push(c.r, c.g, c.b);
      for (const index of geo.index.array) indices.push(index + offset);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    return new T.Mesh(
      geometry,
      new T.MeshPhongMaterial({ vertexColors: true, specular, shininess }),
    );
  }

  function bell() {
    const gold = 0xffb325;
    const parts = [
      [new T.SphereGeometry(0.057, 24, 18).translate(0, -0.069, 0), gold],
      [
        new T.TorusGeometry(0.055, 0.005, 8, 28)
          .rotateX(PI / 2)
          .translate(0, -0.069, 0),
        0xffde60,
      ],
      [
        new T.TorusGeometry(0.014, 0.0055, 8, 16)
          .rotateY(0.6)
          .translate(0, -0.008, 0),
        0xffcb32,
      ],
    ];
    const cut = new T.SphereGeometry(1, 12, 8);
    for (const side of [-1, 1]) {
      const a = 0.58 + side * 0.51;
      parts.push([
        cut
          .clone()
          .scale(0.009, 0.011, 0.004)
          .rotateY(a)
          .translate(0.05 * sin(a), -0.095, 0.05 * cos(a)),
        0x5c2811,
      ]);
    }
    parts.push([
      cut
        .scale(0.028, 0.003, 0.007)
        .rotateY(0.58)
        .translate(0.044 * sin(0.58), -0.095, 0.044 * cos(0.58)),
      0x5c2811,
    ]);
    return join(parts, 0xffe490, 20);
  }

  function wrap(tint, shadow, light) {
    // A loosely rolled cross section: a pair of rounded folds, with
    // varying depths and a broad overlap running around the throat.
    const profile = [
      [-0.064, 0.126, shadow],
      [-0.079, 0.166, shadow],
      [-0.072, 0.196, tint],
      [-0.055, 0.212, tint],
      [-0.029, 0.215, tint],
      [-0.008, 0.207, shadow],
      [-0.001, 0.198, shadow],
      [0.008, 0.208, tint],
      [0.029, 0.211, light],
      [0.052, 0.199, tint],
      [0.066, 0.177, tint],
      [0.056, 0.129, shadow],
    ];
    const positions = [],
      colors = [],
      indices = [];
    const segments = 48;
    profile.forEach(([x, r, tone], i) => {
      const c = new T.Color(tone);
      for (let j = 0; j < segments; j++) {
        const a = (TAU * j) / segments;
        const radius = r + 0.016 + 0.006 * sin(3 * a + 0.4 * i);
        positions.push(
          x + 0.019 * cos(a * 2 + i * 0.23),
          radius * cos(a),
          radius * sin(a),
        );
        colors.push(c.r, c.g, c.b);
        const p = i * segments + j,
          q = i * segments + ((j + 1) % segments);
        if (i > 0)
          indices.push(p - segments, q - segments, p, p, q - segments, q);
      }
    });
    const roll = new T.BufferGeometry();
    roll.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    roll.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    roll.setIndex(indices);
    roll.computeVertexNormals();
    const knot = new T.SphereGeometry(1, 16, 12);
    return join(
      [
        [roll, tint],
        [
          knot.clone().scale(0.067, 0.063, 0.07).translate(-0.024, 0.138, 0.18),
          shadow,
        ],
        [
          knot
            .scale(0.043, 0.075, 0.073)
            .rotateZ(-0.62)
            .translate(-0.025, 0.14, 0.182),
          light,
        ],
      ],
      0x160f15,
      9,
    );
  }

  function streamers(root, tint, shadow) {
    const geometry = new T.BufferGeometry();
    const count = 40,
      sides = 10;
    const section = Array.from({ length: sides }, (_, j) => {
      const angle = (j * TAU) / sides;
      return { w: sin(angle), h: cos(angle) };
    });
    const position = new T.BufferAttribute(
      new Float32Array(2 * (count + 1) * sides * 3),
      3,
    );
    position.setUsage(T.DynamicDrawUsage);
    const colors = [],
      indices = [];
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i <= count; i++) {
        const stripe = i === 30 || i === 33 || i === 34;
        const c = new T.Color(stripe ? 0xffecad : k ? shadow : tint);
        for (let j = 0; j < sides; j++) {
          const p = (k * (count + 1) + i) * sides + j;
          const q = p - j + ((j + 1) % sides);
          if (i < count) indices.push(p, p + sides, q, q, p + sides, q + sides);
          const stitch = (j === 2 || j === 8) && i % 3 !== 0 && i > 4 && i < 29;
          if (stitch)
            colors.push(
              mix(c.r, 1, 0.51),
              mix(c.g, 0.81, 0.51),
              mix(c.b, 0.41, 0.51),
            );
          else colors.push(c.r, c.g, c.b);
        }
      }
    }
    geometry.setIndex(indices);
    geometry.setAttribute("position", position);
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.Mesh(
      geometry,
      new T.MeshPhongMaterial({
        vertexColors: true,
        specular: 0x160f15,
        shininess: 9,
      }),
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    const points = Array.from({ length: count + 1 }, () => new T.Vector3());
    const along = new T.Vector3(),
      up = new T.Vector3(),
      across = new T.Vector3();
    return (
      start,
      {
        beat,
        breeze,
        rest = 0,
        bow = 0,
        sit = 0,
        rear = 0,
        tuck = 0,
        startle = 0,
        sneeze = 0,
      },
    ) => {
      for (let k = 0; k < 2; k++) {
        const length =
          mix(0.57, 0.432 - 0.138 * sit - 0.201 * rear - 0.086 * tuck, rest) *
          (1 - 0.36 * k);
        for (let i = 0; i <= count; i++) {
          const u = i / count;
          const wave = sin(beat - u * 6 + 0.8 * k);
          const breezeWave = sin(34 * breeze - 4 * u + 0.8 * k);
          const lift = mix(
            0.079 + 0.073 * wave,
            -0.171 -
              0.117 * rear +
              0.218 * bow +
              0.13 * startle +
              0.092 * sneeze +
              0.032 * breezeWave,
            rest,
          );
          const x = start.x - length * u;
          const y =
            start.y +
            0.084 * sin(PI * u) * (1 - 0.82 * tuck) +
            lift * u -
            0.114 * k * u;
          const z =
            start.z +
            u *
              (0.065 +
                0.026 * k +
                0.033 * breezeWave +
                0.031 * wave * (1 - rest));
          points[i].set(x, Math.max(0.052, y), z);
        }
        for (let i = 0; i <= count; i++) {
          const u = i / count;
          const p = points[i];
          along
            .subVectors(
              points[Math.min(i + 1, count)],
              points[Math.max(0, i - 1)],
            )
            .normalize();
          const twist = 0.78 + 0.28 * sin(24 * breeze + 4 * u) + 0.22 * k;
          across.set(0, -sin(twist), cos(twist));
          up.crossVectors(along, across).normalize();
          across.crossVectors(up, along);
          const taper = 1 - 0.98 * T.MathUtils.smoothstep(u, 0.895, 1);
          const width =
            (0.041 + 0.024 * sin(PI * 0.75 * u)) * (1 - 0.24 * k) * taper;
          for (let j = 0; j < sides; j++) {
            const w = section[j].w * width,
              h = 0.015 * taper * section[j].h;
            position.setXYZ(
              (k * (count + 1) + i) * sides + j,
              p.x + up.x * h + across.x * w,
              p.y + up.y * h + across.y * w,
              p.z + up.z * h + across.z * w,
            );
          }
        }
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    };
  }

  window.createKittenScarf = (root, dark) => {
    const tint = dark ? 0x07c9ae : 0xe82e29;
    const shadow = dark ? 0x069e92 : 0xc11c27;
    const cloth = wrap(tint, shadow, dark ? 0x21d9c5 : 0xf74731);
    const chime = bell();
    root.add(cloth, chime);
    const flutter = streamers(root, tint, shadow);
    const knot = new T.Vector3();
    return (pose) => {
      const { neckX, neckY, neckAngle, rest = 0, beat, breeze } = pose;
      cloth.position.set(
        neckX - 0.026 * cos(neckAngle),
        neckY - 0.026 * sin(neckAngle),
        0,
      );
      cloth.rotation.z = neckAngle;
      cloth.scale.y = T.MathUtils.clamp(
        (cloth.position.y - 0.061) / 0.185,
        0.52,
        1,
      );
      cloth.updateMatrix();
      knot.set(-0.025, 0.14, 0.182).applyMatrix4(cloth.matrix);
      flutter(knot, pose);
      const swing =
        0.23 * sin(beat - 0.9) * (1 - rest) + 0.11 * sin(breeze * 23);
      chime.position.set(0.006, -0.126, 0.183).applyMatrix4(cloth.matrix);
      chime.position.y = Math.max(0.129, chime.position.y);
      chime.rotation.set(-0.29 + 0.07 * cos(breeze * 27), 0, swing);
    };
  };
})();
