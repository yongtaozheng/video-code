(() => {
  "use strict";
  const { sin, cos, PI, hypot, max, min, abs } = Math;
  const { lerp, smoothstep } = THREE.MathUtils;

  // A loft shares its ring edges, including the join at the back.
  // Colours and topology never change, only the centreline and contours.
  function skin(root, material) {
    const indices = [],
      colors = [];
    function loft(steps, sides, tint) {
      const start = colors.length / 3;
      const points = [];
      for (let i = 0; i <= steps; i++) {
        for (let j = 0; j < sides; j++) {
          const u = i / steps,
            angle = (j * 2 * PI) / sides;
          const a = colors.length / 3,
            b = start + i * sides + ((j + 1) % sides);
          const point = { u, c: cos(angle), s: sin(angle), index: a };
          points.push(point);
          tint(point).toArray(colors, 3 * a);
          if (i < steps) indices.push(a, b, a + sides, b, b + sides, a + sides);
        }
      }
      return points;
    }
    function build() {
      const geometry = new THREE.BufferGeometry();
      const xyz = new THREE.BufferAttribute(
        new Float32Array(colors.length),
        3,
      ).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute("position", xyz);
      geometry.setAttribute(
        "color",
        new THREE.Float32BufferAttribute(colors, 3),
      );
      geometry.setIndex(indices);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      root.add(mesh);
      return { xyz, geometry, mesh };
    }
    return { loft, build };
  }

  window.createKittenBody = function createKittenBody(root, dark, fur) {
    const coat = new THREE.Color(dark ? 0x302f42 : 0xffedcf);
    const back = new THREE.Color(dark ? 0x3c3c53 : 0xf8cd98);
    const belly = new THREE.Color(dark ? 0x575973 : 0xfff8eb);
    const mitten = new THREE.Color(dark ? 0xffebd9 : 0xfff8e8);
    const beans = new THREE.Color(dark ? 0xc4757e : 0xf2989a);
    const { loft, build } = skin(root, fur);

    // Each contour gives distance along the spine, rise, depth, and
    // half-width. Negative positions and those past 1 cap the rump and bib.
    const profile = [
      [-0.189, 0.016, 0.001, 0.001],
      [-0.181, 0.016, 0.061, 0.059],
      [-0.158, 0.015, 0.109, 0.107],
      [-0.122, 0.014, 0.147, 0.145],
      [-0.081, 0.012, 0.172, 0.17],
      [-0.038, 0.009, 0.186, 0.188],
      [0, 0.006, 0.192, 0.195],
      [0.104, 0.002, 0.193, 0.196],
      [0.215, 0.003, 0.187, 0.185],
      [0.331, 0, 0.178, 0.17],
      [0.445, -0.002, 0.172, 0.162],
      [0.547, -0.004, 0.171, 0.161],
      [0.661, -0.002, 0.176, 0.168],
      [0.775, 0.002, 0.181, 0.176],
      [0.882, 0.008, 0.179, 0.183],
      [1, 0.015, 0.169, 0.174],
      [1.041, 0.019, 0.154, 0.16],
      [1.082, 0.025, 0.135, 0.142],
      [1.111, 0.031, 0.111, 0.116],
      [1.134, 0.035, 0.083, 0.088],
      [1.15, 0.038, 0.051, 0.055],
      [1.158, 0.04, 0.001, 0.001],
    ];
    const torso = loft(profile.length - 1, 28, (p) => {
      p.profile = profile[Math.round(p.u * (profile.length - 1))];
      return coat
        .clone()
        .lerp(back, 0.58 * smoothstep(p.c, 0.28, 1))
        .lerp(
          belly,
          smoothstep(-p.c, 0.36, 0.95) * smoothstep(p.u, 0.12, 0.57),
        );
    });
    const legs = Array.from({ length: 4 }, () => {
      const limb = loft(18, 18, (p) => {
        p.arc = sin(p.u * PI);
        p.hock = sin(p.u * 2 * PI);
        p.cap = Math.sqrt(
          1 - max(0, 1 - p.u / 0.27, 1 - (1 - p.u) / 0.11) ** 2,
        );
        p.taper = smoothstep(p.u, 0.196, 0.75);
        p.offset = -0.124 * (1 - p.u) ** 2.3 + 0.026 * p.u ** 5;
        p.spread = smoothstep(p.u, 0.21, 0.71);
        return coat
          .clone()
          .lerp(back, 0.25 * p.arc)
          .lerp(mitten, smoothstep(p.u, 0.69, 0.87));
      });
      const paw = loft(22, 32, (p) => {
        // Sculpt two shallow clefts in the tip of the mitten. The toes
        // merge into a single palm along the instep.
        const a = -cos(PI * p.u),
          r = sin(PI * p.u);
        const z = 0.079 * r * p.s;
        const crease =
          Math.exp(-(((abs(z) - 0.023) / 0.0065) ** 2)) *
          smoothstep(a, 0.34, 0.93);
        p.x = 0.096 * a - 0.012 * crease;
        p.y = 0.062 * r * p.c * (1 - 0.16 * crease);
        if (p.y < -0.042) p.y = -0.042 + 0.7 * (p.y + 0.042);
        p.z = z;
        return mitten.clone().multiplyScalar(1 - 0.2 * crease);
      });
      const pads = [];
      for (let i = -2; i <= 1; i++) {
        const main = i === -2;
        pads.push(
          ...loft(6, 10, (p) => {
            const r = sin(p.u * PI);
            p.x =
              (main ? -0.014 : 0.044 - 0.009 * abs(i)) -
              (main ? 0.029 : 0.015) * cos(p.u * PI);
            p.y = (main ? -0.053 : -0.046 + 0.005 * abs(i)) + 0.011 * r * p.c;
            p.z = (main ? 0 : i * 0.033) + (main ? 0.033 : 0.014) * r * p.s;
            return beans;
          }),
        );
      }
      return { limb, paw, pads, palm: new THREE.Vector3() };
    });
    const { geometry, xyz, mesh } = build();
    const trunk = new THREE.Line3();
    const point = new THREE.Vector3(),
      center = new THREE.Vector3();
    const normal = new THREE.Vector3(),
      smooth = new THREE.Vector3();
    let baseZ = 0;
    function spine({
      hipX,
      hipY,
      hipZ,
      chestX,
      chestY,
      neckX,
      neckY,
      rest,
      beat,
      bow,
      sit,
      tuck,
    }) {
      baseZ = hipZ;
      trunk.start.set(hipX, hipY, hipZ);
      trunk.end.set(chestX, chestY, 0);
      const dx = chestX - hipX,
        dy = chestY - hipY;
      const span = hypot(dx, dy),
        tx = dx / span,
        ty = dy / span;
      const arch =
        0.005 +
        (0.011 - 0.014 * cos(beat)) * (1 - rest) +
        0.018 * rest * (sit + tuck - 0.65 * bow);
      const lift = (neckY - chestY) * tx - (neckX - chestX) * ty;
      for (const p of torso) {
        const [u, rise, height, width] = p.profile;
        const t = max(0, min(1, u));
        const along = u < 0 ? u : u > 1 ? span + u - 1 : span * u;
        const up =
          rise +
          height * p.c +
          arch * sin(t * PI) +
          0.26 * lift * smoothstep(u, 0.6, 1.11);
        xyz.setXYZ(
          p.index,
          hipX + tx * along - ty * up,
          hipY + ty * along + tx * up,
          hipZ * (1 - t) + width * p.s,
        );
      }
    }

    function leg({
      front,
      s,
      joint,
      jointY,
      kneeX,
      kneeY,
      px,
      py,
      z,
      roll,
      swing,
      rest,
      tuck,
    }) {
      const part = legs[(front ? 2 : 0) + (s > 0 ? 1 : 0)];
      const { limb, paw, pads } = part;
      part.palm.set(px, py, z);
      part.roll = roll;
      const c = cos(roll),
        sn = sin(roll);
      const dx = px - joint - 0.018 * c - 0.012 * sn;
      const dy = py - jointY - 0.018 * sn + 0.012 * c;
      const length = max(0.0001, hypot(dx, dy)),
        tx = dx / length,
        ty = dy / length;
      const bend = THREE.MathUtils.clamp(
        (kneeY - jointY) * tx - (kneeX - joint) * ty,
        -0.065,
        0.073,
      );
      const depth = front ? 0.095 : 0.112;
      // A folded limb sinks into the flank on a gathered stride.
      const fold = 1 - smoothstep(length, 0.075, 0.225);
      for (const p of limb) {
        const cap = p.cap * (1 - 0.21 * fold * (1 - p.taper));
        const radius = lerp(front ? 0.102 : 0.137, 0.061, p.taper) * cap;
        const hock = front ? 0 : 0.014 * p.hock * min(1, length / 0.19);
        const across = bend * p.arc + hock + radius * p.c;
        const along = p.u * length + p.offset;
        const outside =
          lerp(
            s * ((front ? 0.095 : 0.118) - 0.026 * fold) + (front ? 0 : baseZ),
            z,
            p.spread,
          ) +
          s * (front ? 0.014 : 0.018) * p.arc;
        const width = lerp(depth, 0.062, p.taper) * cap;
        xyz.setXYZ(
          p.index,
          joint + tx * along - ty * across,
          jointY + ty * along + tx * across,
          outside + width * p.s,
        );
      }

      const reveal = max(swing, rest * tuck);
      for (const p of paw)
        xyz.setXYZ(
          p.index,
          px + p.x * c - p.y * sn,
          py + p.x * sn + p.y * c,
          z + p.z,
        );
      for (const p of pads) {
        const y = p.y + 0.018 * (1 - reveal);
        xyz.setXYZ(
          p.index,
          px + p.x * c - y * sn,
          py + p.x * sn + y * c,
          z + p.z,
        );
      }
    }
    function finish() {
      xyz.needsUpdate = true;
      geometry.computeVertexNormals();
      const normals = geometry.getAttribute("normal");
      // Feather the fur direction where the haunch enters the flank and
      // where the tapered wrist nestles into the top of a paw.
      for (const { limb, palm, roll } of legs) {
        const c = cos(roll),
          s = sin(roll);
        for (const p of limb) {
          if (p.u > 0.52 && p.u < 0.64) continue;
          point.fromBufferAttribute(xyz, p.index);
          let weight;
          if (p.u < 0.53) {
            trunk.closestPointToPoint(point, true, center);
            smooth.subVectors(point, center);
            weight =
              (1 - smoothstep(smooth.length(), 0.156, 0.231)) *
              (1 - smoothstep(p.u, 0.24, 0.52));
          } else {
            smooth.subVectors(point, palm);
            const x = (smooth.x * c + smooth.y * s) / 0.096;
            const y = (-smooth.x * s + smooth.y * c) / 0.062;
            const z = smooth.z / 0.079;
            weight =
              (1 - smoothstep(x * x + y * y + z * z, 0.83, 2.04)) *
              smoothstep(p.u, 0.64, 0.78);
            smooth.set(
              (x / 0.096) * c - (y / 0.062) * s,
              (x / 0.096) * s + (y / 0.062) * c,
              z / 0.079,
            );
          }
          if (weight > 0)
            normal
              .fromBufferAttribute(normals, p.index)
              .lerp(smooth.normalize(), weight)
              .normalize()
              .toArray(normals.array, p.index * 3);
        }
      }
    }
    return { spine, leg, finish, mesh };
  };
})();
