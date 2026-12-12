(() => {
  "use strict";
  const T = THREE;
  const { sin, cos, sqrt, exp, PI, abs } = Math;
  const { smoothstep: smooth, lerp: mix } = T.MathUtils;
  const sq = (x) => x * x;
  const spot = (x, y) => exp(-sq(x) - sq(y));
  const tint = (hex) => new T.Color(hex);

  // Cross sections of the skull widen below the eyes. The whisker pads
  // rise out of the same surface, so the muzzle has no visible join.
  function width(y) {
    return (
      0.298 +
      0.027 * exp(-sq((y + 0.067) / 0.077)) -
      0.022 * smooth(y, 0.03, 0.24)
    );
  }
  function depth(y, z) {
    return 0.251 * sqrt(Math.max(0, 1 - sq(y / 0.247) - sq(z / width(y))));
  }
  function muzzle(y, z) {
    return (
      0.043 * spot((y + 0.059) / 0.069, (abs(z) - 0.038) / 0.057) +
      0.022 * spot((y + 0.031) / 0.087, z / 0.044) +
      0.011 * spot((y + 0.076) / 0.085, (abs(z) - 0.17) / 0.082) -
      0.006 * spot((y - 0.001) / 0.081, (abs(z) - 0.133) / 0.069)
    );
  }
  const surface = (y, z) => depth(y, z) + muzzle(y, z);

  // Vertex colours follow the fur, including the soft mask, eyelid
  // shadows and the tapered markings along the brow and cheek.
  function coatPattern(dark) {
    const base = tint(dark ? 0x302f42 : 0xffedcf);
    const milk = tint(dark ? 0xf9e5c7 : 0xfffcf2);
    const blush = tint(dark ? 0xc77880 : 0xff9282);
    const crown = tint(dark ? 0x414156 : 0xffcf96);
    const stripe = tint(dark ? 0x1c192d : 0xe89a60);
    const c = new T.Color();
    return (x, y, z) => {
      const u = abs(z),
        front = smooth(x, 0.025, 0.148);
      const cap = smooth(y, 0.03, 0.24) * 0.7 + 0.24 * smooth(-x, 0.0, 0.22);
      c.copy(base).lerp(crown, cap);
      const mark =
        exp(-sq(z / 0.021)) * smooth(y, 0.059, 0.133) +
        exp(-sq((u - 0.062 - 0.14 * y) / 0.019)) * smooth(y, 0.083, 0.148);
      const cheek =
        spot((x - 0.083) / 0.087, (y + 0.056 - 0.164 * x) / 0.017) +
        0.85 * spot((x - 0.062) / 0.094, (y + 0.003 - 0.124 * x) / 0.015);
      c.lerp(
        stripe,
        Math.min(1, mark * 0.82 * front + cheek * smooth(u, 0.186, 0.27)),
      );
      const bib =
        1 -
        smooth(
          Math.hypot((y + 0.102) / 0.093, z / 0.136) -
            0.11 * spot((u - 0.073) / 0.052, (y + 0.068) / 0.04),
          0.7,
          1.11,
        );
      const bridge =
        (1 - smooth(u, 0.006, 0.026 - 0.115 * y)) *
        (1 - smooth(y, -0.024, 0.045)) *
        (1 - smooth(-y, 0.115, 0.17));
      c.lerp(milk, Math.max(bib, bridge * 0.61) * front);
      c.lerp(
        blush,
        spot((u - 0.207) / 0.055, (y + 0.075) / 0.031) *
          smooth(x, 0.023, 0.104) *
          (dark ? 0.31 : 0.69),
      );
      const eyelid = spot((u - 0.137) / 0.079, (y - 0.021) / 0.076);
      return c.multiplyScalar(
        1 - 0.41 * eyelid * front - 0.22 * smooth(-y, 0.138, 0.238),
      );
    };
  }

  function coloredMesh(parent, material, points, colors, indices) {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, material);
    parent.add(mesh);
    return mesh;
  }

  // Short strands are sampled once over the skull and ear surfaces.
  // Each one inherits its root's colour and normal, with a slight lift at
  // the tip. The grain follows the cheeks outwards and the forehead back.
  function down(mesh, isEar = false) {
    const rand = ClockArt.random(isEar ? 472 : 1833);
    const { position, normal, color } = mesh.geometry.attributes;
    const indices = mesh.geometry.index.array;
    const points = [],
      normals = [],
      tones = [],
      ids = [];
    const base = new T.Vector3(),
      n = new T.Vector3(),
      pigment = new T.Vector3();
    const scratch = new T.Vector3(),
      flow = new T.Vector3(),
      side = new T.Vector3();
    const limit = isEar ? 540 : 13700;
    for (let k = 0; k < limit; k++) {
      const start = Math.floor((rand() * indices.length) / 3) * 3;
      const h = sqrt(rand()),
        w = h * rand();
      function at(attr, out) {
        out.fromBufferAttribute(attr, indices[start]).multiplyScalar(1 - h);
        for (let j = 1; j <= 2; j++)
          out.addScaledVector(
            scratch.fromBufferAttribute(attr, indices[start + j]),
            j === 1 ? w : h - w,
          );
      }
      at(position, base);
      at(normal, n);
      at(color, pigment);
      n.normalize();
      const { x, y, z } = base;
      if (!isEar) {
        if (x > 0.15 && y < 0.086 && abs(z) < 0.186) continue;
        if (y < -0.19 || rand() > 0.36 + 0.83 * Math.cos(y * 5.8)) continue;
      }
      const cheek = isEar
        ? 0
        : spot((abs(z) - 0.3) / 0.07, (y + 0.055) / 0.103);
      const crown = isEar ? 0 : spot(z / 0.153, (y - 0.237) / 0.042);
      flow.set(
        isEar ? -0.2 : -0.77,
        isEar ? 0.97 : y * 0.98 - 0.26 + cheek * 0.36,
        isEar ? z : z * 1.7,
      );
      flow.addScaledVector(n, -flow.dot(n)).normalize();
      side.crossVectors(n, flow).normalize();
      const a = 0.0015 + 0.0019 * rand();
      const len =
        (isEar ? 0.006 : 0.009 + 0.022 * cheek + 0.01 * crown) *
        (0.45 + rand());
      const index = points.length / 3;
      base.addScaledVector(n, -0.0015);
      const jitter = (rand() - 0.5) * 0.37;
      for (let i = -1; i <= 1; i++) {
        scratch.copy(base);
        if (i) scratch.addScaledVector(side, i * a);
        else
          scratch
            .addScaledVector(n, len * 0.71)
            .addScaledVector(flow, len * 1.24)
            .addScaledVector(side, jitter * len);
        points.push(scratch.x, scratch.y, scratch.z);
        normals.push(n.x, n.y, n.z);
        const value = (i ? 0.93 : 1.14) + jitter * 0.61;
        tones.push(pigment.x * value, pigment.y * value, pigment.z * value);
      }
      ids.push(index, index + 1, index + 2, index, index + 2, index + 1);
    }
    const strands = new T.BufferGeometry();
    strands.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    strands.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
    strands.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
    strands.setIndex(ids);
    mesh.add(new T.Mesh(strands, mesh.material));
  }

  function skull(head, fur, dark) {
    const pigment = coatPattern(dark);
    const points = [],
      colors = [],
      ids = [];
    const sides = 112,
      rings = 72;
    for (let i = 0; i <= rings; i++) {
      const lat = PI * (i / rings - 0.5);
      const y = 0.247 * sin(lat),
        r = cos(lat);
      for (let j = 0; j < sides; j++) {
        const a = (2 * PI * j) / sides;
        const z = width(y) * r * sin(a);
        const x =
          0.251 * r * cos(a) + muzzle(y, z) * smooth(cos(a), 0.02, 0.32);
        points.push(x, y, z);
        const c = pigment(x, y, z);
        colors.push(c.r, c.g, c.b);
        if (i === rings) continue;
        const k = i * sides + j,
          l = i * sides + ((j + 1) % sides);
        ids.push(k, k + sides, l, l, k + sides, l + sides);
      }
    }
    down(coloredMesh(head, fur, points, colors, ids));
  }

  function ear(head, fur, dark, s) {
    const rim = new T.Shape();
    rim.moveTo(0.073, 0.157);
    rim.bezierCurveTo(0.042, 0.164, -0.102, 0.005, -0.124, -0.065);
    rim.bezierCurveTo(-0.137, -0.135, 0.107, -0.144, 0.119, -0.066);
    rim.bezierCurveTo(0.131, 0.01, 0.106, 0.15, 0.073, 0.157);
    const contour = rim.getSpacedPoints(72).slice(0, -1);
    const points = [],
      colors = [],
      ids = [];
    const outer = dark ? 0x2c2a40 : 0xf4c28a;
    // From the convex back through the rounded lip to the hollow pink cup.
    const rows = [
      [0.002, -0.075, outer],
      [0.55, -0.056, outer],
      [0.9, -0.025, outer],
      [1, 0.007, outer],
      [0.985, 0.03, dark ? 0x444256 : 0xffdda5],
      [0.88, 0.048, dark ? 0x47475d : 0xffefcc],
      [0.76, 0.048, dark ? 0x393248 : 0xffe4c4],
      [0.7, 0.041, dark ? 0xd59299 : 0xffb4a6],
      [0.61, 0.023, dark ? 0xb85e75 : 0xfb8f88],
      [0.32, 0.002, dark ? 0x933e60 : 0xe97477],
      [0.001, -0.004, dark ? 0x793a52 : 0xcf6274],
    ];
    for (let j = 0; j < rows.length; j++) {
      const [r, d, color] = rows[j];
      const tone = tint(color);
      for (let i = 0; i < contour.length; i++) {
        const p = contour[i],
          u = p.x * r,
          y = p.y * r;
        points.push(
          0.86 * d - 0.51 * u - y * 0.25,
          y,
          s * (0.86 * u + 0.51 * d),
        );
        const ambient = 0.72 + smooth(y, -0.119, 0.112) * 0.31;
        colors.push(tone.r * ambient, tone.g * ambient, tone.b * ambient);
        if (!j) continue;
        const n = contour.length,
          a = j * n + i,
          b = j * n + ((i + 1) % n);
        if (s > 0) ids.push(a - n, a, b, b, b - n, a - n);
        else ids.push(a - n, b, a, b, a - n, b - n);
      }
    }
    const mesh = coloredMesh(head, fur, points, colors, ids);
    mesh.position.set(-0.023, 0.198, 0.19 * s);
    down(mesh, true);
    return mesh;
  }

  function eyes(head, dark) {
    // Convex corneas are fitted to the cheeks. Morph their lids to two
    // smiling arcs while keeping both eye corners on the surface.
    const pos = [],
      closed = [],
      uv = [],
      indices = [];
    for (const side of [-1, 1]) {
      const cols = 24,
        rows = 16;
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const u = (2 * i) / cols - 1,
            v = (2 * j) / rows - 1,
            w = sqrt(Math.max(0, 1 - u * u));
          const z = side * 0.138 + 0.074 * u;
          const y = 0.011 + 0.078 * v * w + side * 0.004 * u;
          const eyelid = 0.004 + 0.018 * (1 - u * u) + 0.009 * v * w;
          const k = pos.length / 3;
          pos.push(surface(y, z) + 0.002 + 0.029 * w * w * (1 - v * v), y, z);
          closed.push(surface(eyelid, z) + 0.006, eyelid, z);
          uv.push(u, v * w);
          if (j < rows && i < cols)
            indices.push(
              k,
              k + cols + 1,
              k + 1,
              k + 1,
              k + cols + 1,
              k + cols + 2,
            );
        }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.morphAttributes.position = [new T.Float32BufferAttribute(closed, 3)];
    geo.setIndex(indices);
    const uniforms = {
      blink: { value: 0 },
      gold: { value: dark ? 1 : 0 },
      glance: { value: new T.Vector2() },
    };
    const mat = new T.ShaderMaterial({
      uniforms,
      vertexShader: `
        #include <common>
        #include <morphtarget_pars_vertex>
        varying vec2 p;
        void main() {
          #include <begin_vertex>
          #include <morphtarget_vertex>
          p=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
        }`,
      fragmentShader: `
        uniform float blink, gold;
        uniform vec2 glance;
        varying vec2 p;
        float disc(vec2 q,float r) {
          float aa=max(.011, fwidth(length(q))*.54);
          return 1.-smoothstep(r-aa,r+aa,length(q));
        }
        void main() {
          float r=length(p);
          vec2 q=p-glance;
          vec3 iris=mix(vec3(.13,.68,.707),vec3(.972,.595,.112),gold);
          vec3 c=iris*(.34+.76*(1.-smoothstep(-.75,.65,p.y)));
          c+=vec3(.10,.09,.043)*disc(p+vec2(0.,.54),.32);
          vec3 ink=vec3(.083,.059,.12);
          c=mix(ink,c,disc(p,.91));
          vec3 pupil=mix(vec3(.044,.032,.078),vec3(.17,.155,.25),smoothstep(-.25,.78,q.y));
          c=mix(c,pupil,disc(q*vec2(1.04,.91),.70));
          c+=vec3(.38,.49,.57)*exp(-14.*dot(q-vec2(.13,.45),q-vec2(.13,.45)));
          c=mix(c,vec3(1.),disc(q-vec2(.266,.357),.204));
          c+=vec3(.76,.95,1.)*disc(q+vec2(.314,.31),.103);
          c=mix(c,mix(ink,vec3(.95,.76,.48),gold),smoothstep(.50,.86,blink));
          gl_FragColor=vec4(c,1.);
        }`,
    });
    const mesh = new T.Mesh(geo, mat);
    head.add(mesh);
    return (blink, yaw, pitch) => {
      mesh.morphTargetInfluences[0] = blink;
      uniforms.blink.value = blink;
      uniforms.glance.value.set(-0.17 * yaw, 0.095 * pitch);
    };
  }

  // One batched mesh for the nose, the smile and fine tapering whiskers.
  function features(head, dark) {
    const pos = [],
      colors = [],
      ids = [];
    const cocoa = 0x683e43;
    function add(geo, color) {
      const first = pos.length / 3,
        c = tint(color);
      const points = geo.attributes.position;
      for (let i = 0; i < points.count; i++) {
        pos.push(points.getX(i), points.getY(i), points.getZ(i));
        colors.push(c.r, c.g, c.b);
      }
      for (const i of geo.index.array) ids.push(first + i);
      geo.dispose();
    }
    const nose = new T.SphereGeometry(1, 24, 16);
    const v = nose.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const y = v.getY(i);
      v.setXYZ(
        i,
        0.306 + v.getX(i) * 0.017,
        -0.035 + y * 0.022,
        v.getZ(i) * 0.032 * (1 + 0.46 * y),
      );
    }
    add(nose, dark ? 0xd87978 : 0xb2535b);
    for (const side of [-1, 1]) {
      function curve(fn, radius, color, taper = false) {
        const path = new T.CatmullRomCurve3(
          Array.from({ length: 11 }, (_, i) => new T.Vector3(...fn(i / 10))),
        );
        const tube = new T.TubeGeometry(path, 14, radius, 6, false);
        if (taper) {
          const verts = tube.attributes.position;
          for (let i = 0; i <= 14; i++) {
            const p = path.getPointAt(i / 14);
            for (let j = 0; j <= 6; j++) {
              const k = i * 7 + j,
                f = 1 - (0.94 * i) / 14;
              verts.setXYZ(
                k,
                mix(p.x, verts.getX(k), f),
                mix(p.y, verts.getY(k), f),
                mix(p.z, verts.getZ(k), f),
              );
            }
          }
        }
        add(tube, color);
      }
      curve(
        (t) => {
          const y = -0.053 - 0.023 * t - 0.013 * sin(t * PI),
            z = 0.059 * side * t;
          return [surface(y, z) + 0.003, y, z];
        },
        0.0046,
        cocoa,
      );
      for (let i = -1; i <= 1; i++) {
        const y = -0.103 + 0.015 * i,
          z = 0.115 * side;
        const start = surface(y, z);
        curve(
          (t) => [
            start - 0.081 * t - 0.023 * t * t,
            y + i * 0.048 * t - 0.026 * t * t,
            side * (0.115 + 0.259 * t),
          ],
          0.0044,
          dark ? 0xffe7cb : 0xa26c51,
          true,
        );
      }
    }
    const detail = coloredMesh(
      head,
      new T.MeshPhongMaterial({
        vertexColors: true,
        shininess: 9,
        specular: 0x121020,
      }),
      pos,
      colors,
      ids,
    );
    // Brush the lower whiskers back against the cheek in a side roll.
    const targets = [-1, 1].map((side) => {
      const folded = pos.slice();
      for (let i = 0; i < pos.length; i += 3) {
        const u = smooth(side * pos[i + 2], 0.121, 0.37);
        folded[i] += 0.061 * u;
        folded[i + 1] += 0.108 * u;
        folded[i + 2] -= 0.119 * side * u;
      }
      return new T.Float32BufferAttribute(folded, 3);
    });
    detail.geometry.morphAttributes.position = targets;
    detail.updateMorphTargets();
    return (tumble) => {
      detail.morphTargetInfluences[0] = smooth(-sin(tumble), 0.06, 0.8);
      detail.morphTargetInfluences[1] = smooth(sin(tumble), 0.06, 0.8);
    };
  }
  window.createKittenFace = (head, dark, fur) => {
    skull(head, fur, dark);
    const ears = [ear(head, fur, dark, -1), ear(head, fur, dark, 1)];
    const whiskers = features(head, dark);
    const blinkEyes = eyes(head, dark);
    return (breeze, blink, yaw, pitch, sneeze, startle, tumble) => {
      blinkEyes(blink, yaw, pitch);
      whiskers(tumble);
      ears.forEach((ear, i) => {
        const flick = Math.pow(
          Math.max(0, cos(13 * breeze + 2.5 * i + (dark ? 2 : 0))),
          14,
        );
        // A kitten folds the ear nearest the ground while rolling.
        const s = i ? 1 : -1;
        const flat = smooth(s * sin(tumble) - cos(tumble), -0.18, 0.95);
        ear.rotation.z =
          0.14 * flick + 0.31 * sneeze + 0.43 * startle + 0.47 * flat;
        ear.rotation.x =
          (i ? 1 : -1) *
            (0.048 * sin(11 * breeze + i) + 0.088 * flick + 0.14 * startle) -
          s * (0.17 + 0.5 * abs(sin(tumble))) * flat;
      });
    };
  };
})();
