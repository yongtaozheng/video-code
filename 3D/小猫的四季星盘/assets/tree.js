(() => {
  "use strict";
  const T = THREE;
  const tau = 2 * Math.PI;
  const v = (x, y, z) => new T.Vector3(x, y, z);

  // A single wind field moves the smaller twigs, their snow caps and the flowers together.
  const wind = `
    uniform float clock;
    uniform vec4 season;
    float accumulation(float x) {
      float drift=.17*x*(season.x>0.?-1.:1.);
      return smoothstep(.14,.98,season.w-drift*season.w*(1.-season.w)*3.);
    }
    vec3 breeze(vec3 p) {
      float f = smoothstep(1.1, 4.1, p.y) * (1.0 - season.w * .48);
      return f * vec3(.067*sin(clock*5.+p.z+p.y*.7)+.043*sin(clock*9.+p.x*.85+p.z*2.),
               .033*sin(clock*7.+p.x*1.4+p.z*2.4),
               .032*sin(clock*5.+p.y+p.x*.7));
    }
  `;

  window.createTree = function () {
    const root = new T.Group();
    root.name = "星愿树";
    const rand = ClockArt.random(24753);
    const uniforms = {
      clock: { value: 0 },
      season: { value: new T.Vector4(1, 0, 0, 0) },
    };
    const bark = [],
      indices = [],
      snow = [],
      snowBase = [],
      barkColor = [];
    const canopies = [];
    const clamp = T.MathUtils.clamp;
    const { cos, sin } = Math;

    // Each control point records position and radius. Parallel transport keeps
    // the ridges of the tapered trunk continuous through its bends.
    function branch(points, sides = 7) {
      const path = new T.CatmullRomCurve3(points.map((p) => v(...p)));
      const steps = (points.length - 1) * (sides > 8 ? 5 : 3);
      const first = bark.length / 3;
      const frames = path.computeFrenetFrames(steps, false);
      const angle = rand() * tau;
      const wood = new T.Color(0x8a5247);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          frac = path.getUtoTmapping(t) * (points.length - 1),
          a = Math.min(points.length - 2, Math.floor(frac));
        const r = T.MathUtils.lerp(points[a][3], points[a + 1][3], frac - a);
        const p = path.getPointAt(t);
        const tangent = frames.tangents[i];
        const ice =
          (1 - Math.pow(Math.abs(tangent.y), 3)) *
          Math.min(1, r * 42) *
          (0.4 + 0.6 * T.MathUtils.smoothstep(p.y, 0.05, 0.55));
        const lifted = p.clone();
        lifted.y += ice * (r * 0.8 + 0.015);
        for (let j = 0; j < sides; j++) {
          const h = (j * tau) / sides;
          const radial = frames.normals[i]
            .clone()
            .multiplyScalar(cos(h))
            .addScaledVector(frames.binormals[i], sin(h));
          const ridge =
            cos(5 * h + angle + t * 3.4) * 0.076 +
            sin(9 * h + angle + t * 5) * 0.043;
          bark.push(
            ...p
              .clone()
              .addScaledVector(radial, r * (1 + ridge))
              .toArray(),
          );
          const brightness =
            (0.9 + ridge * 2.5) *
            (0.62 + 0.38 * clamp(2 * p.y, 0, 1)) *
            (0.78 + 0.22 * cos(t * 8 + h * 2));
          barkColor.push(...wood.clone().multiplyScalar(brightness).toArray());
          const width =
            ice *
            (r * 0.74 +
              0.023 +
              0.009 * sin(5 * p.x + 3 * p.y + 7 * p.z + h * 2));
          radial.y *= 0.84;
          snow.push(...lifted.clone().addScaledVector(radial, width).toArray());
          snowBase.push(...p.toArray());
          if (i === 0) continue;
          const l = first + (i - 1) * sides,
            n = l + j,
            m = l + ((j + 1) % sides);
          indices.push(n, m, n + sides, n + sides, m, m + sides);
        }
      }
      return path;
    }

    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      const f = (d, y, r, b = 0) => [
        -0.08 + d * cos(a + b),
        y,
        0.01 + d * sin(a + b),
        r,
      ];
      branch([
        f(0.06, 0.45, 0.134),
        f(0.24, 0.12, 0.096),
        f(0.4, 0.022, 0.061, 0.19),
        f(0.59 + rand() * 0.13, -0.068, 0.013, 0.14),
      ]);
    }
    branch(
      [
        [-0.07, -0.18, 0, 0.38],
        [-0.105, 0.15, 0, 0.266],
        [-0.075, 0.44, 0.02, 0.211],
        [0.038, 0.83, 0.04, 0.191],
        [0.016, 1.16, 0.01, 0.172],
        [-0.218, 1.56, -0.035, 0.148],
        [-0.34, 1.94, -0.08, 0.124],
        [-0.19, 2.29, -0.1, 0.105],
        [0.07, 2.47, -0.1, 0.085],
        [0.13, 2.89, -0.27, 0.069],
        [0.34, 3.18, -0.34, 0.043],
        [0.25, 3.64, -0.44, 0.009],
      ],
      18,
    );

    // Split the crown into staggered layers. Each tuft gets a real supporting twig.
    function crown(points, size) {
      const path = branch(points, points[0][3] > 0.085 ? 11 : 7);
      const c = path.getPoint(1);
      canopies.push({ c, size });
      return path;
    }
    const west = crown(
      [
        [-0.01, 1.06, 0, 0.141],
        [-0.38, 1.43, 0.016, 0.121],
        [-0.82, 1.56, 0.075, 0.089],
        [-1.12, 1.83, 0.06, 0.064],
        [-1.55, 1.89, 0.018, 0.055],
        [-1.94, 2.12, 0.09, 0.032],
        [-2.18, 2.32, 0.15, 0.011],
      ],
      0.59,
    );
    crown(
      [
        [-0.83, 1.55, 0.07, 0.071],
        [-1.06, 1.97, -0.07, 0.048],
        [-1.21, 2.4, -0.23, 0.04],
        [-1.55, 2.65, -0.16, 0.024],
        [-1.63, 2.99, -0.16, 0.008],
      ],
      0.7,
    );
    crown(
      [
        [-1.13, 1.82, 0.06, 0.056],
        [-1.22, 2.04, 0.41, 0.041],
        [-1.1, 2.21, 0.65, 0.03],
        [-1.21, 2.55, 0.84, 0.009],
      ],
      0.49,
    );
    crown(
      [
        [-0.32, 1.81, -0.08, 0.092],
        [-0.71, 2.28, -0.43, 0.064],
        [-0.74, 2.66, -0.44, 0.049],
        [-0.64, 2.9, -0.58, 0.036],
        [-0.83, 3.34, -0.59, 0.01],
      ],
      0.76,
    );
    crown(
      [
        [-0.72, 2.36, -0.43, 0.064],
        [-1.13, 2.43, -0.9, 0.044],
        [-1.36, 2.77, -1.18, 0.024],
        [-1.68, 2.83, -1.35, 0.01],
      ],
      0.55,
    );
    crown(
      [
        [-0.22, 2.2, -0.1, 0.075],
        [-0.12, 2.53, 0.25, 0.062],
        [-0.46, 2.75, 0.62, 0.045],
        [-0.49, 3.16, 0.91, 0.013],
      ],
      0.71,
    );
    crown(
      [
        [0.12, 2.89, -0.27, 0.055],
        [0.19, 3.08, -0.63, 0.049],
        [-0.09, 3.18, -0.97, 0.032],
        [-0.12, 3.39, -1.31, 0.009],
      ],
      0.62,
    );
    canopies.push({ c: v(0.25, 3.64, -0.44), size: 0.79 });

    const east = crown(
      [
        [0.025, 0.89, 0.03, 0.133],
        [0.275, 1.25, 0.07, 0.112],
        [0.61, 1.49, 0.12, 0.099],
        [0.81, 1.79, 0.055, 0.088],
        [1.07, 1.94, 0.005, 0.072],
        [1.51, 2.03, 0.035, 0.058],
        [1.83, 2.28, -0.035, 0.047],
        [2.02, 2.63, 0.02, 0.026],
        [2.19, 2.79, 0.036, 0.01],
      ],
      0.63,
    );
    crown(
      [
        [0.66, 1.53, 0.106, 0.071],
        [0.71, 1.96, 0.36, 0.053],
        [0.93, 2.24, 0.52, 0.041],
        [0.97, 2.51, 0.91, 0.028],
        [1.18, 2.8, 0.94, 0.009],
      ],
      0.56,
    );
    crown(
      [
        [1.06, 1.94, 0.005, 0.058],
        [1.37, 2.23, -0.28, 0.041],
        [1.31, 2.54, -0.57, 0.025],
        [1.46, 2.9, -0.83, 0.009],
      ],
      0.72,
    );
    crown(
      [
        [1.69, 2.14, 0.005, 0.041],
        [1.88, 2.34, 0.35, 0.034],
        [2.17, 2.43, 0.51, 0.019],
        [2.27, 2.55, 0.73, 0.008],
      ],
      0.43,
    );
    crown(
      [
        [0.01, 2.44, -0.1, 0.076],
        [0.41, 2.54, -0.03, 0.063],
        [0.74, 2.92, 0.01, 0.048],
        [1.07, 3.03, 0.22, 0.033],
        [1.31, 3.33, 0.26, 0.011],
      ],
      0.72,
    );
    crown(
      [
        [0.07, 2.46, -0.1, 0.068],
        [0.12, 2.69, 0.44, 0.044],
        [0.44, 3.08, 0.75, 0.035],
        [0.31, 3.29, 1.09, 0.01],
      ],
      0.58,
    );
    crown(
      [
        [0.1, 2.67, -0.21, 0.062],
        [0.39, 2.87, -0.79, 0.041],
        [0.63, 3.04, -1.14, 0.028],
        [0.91, 3.31, -1.28, 0.01],
      ],
      0.64,
    );

    const tufts = [];
    for (const { c, size } of canopies) {
      tufts.push({ pos: c, r: size * 0.74 });
      const offset = rand() * tau;
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4 + offset,
          h = i / 6 - 0.48,
          rad = Math.sqrt(1 - h * h);
        const delta = v(cos(a) * rad, 0.76 * h, sin(a) * rad).multiplyScalar(
          size * (0.49 + 0.23 * rand()),
        );
        const d = c.clone().add(delta);
        const bend = c.clone().addScaledVector(delta, 0.55);
        bend.y -= 0.028 + 0.07 * rand();
        bend.z += rand() * 0.13 - 0.065;
        branch(
          [
            [...c.toArray(), 0.027],
            [...bend.toArray(), 0.017],
            [...d.toArray(), 0.004],
          ],
          5,
        );
        tufts.push({ pos: d, r: size * (0.34 + 0.22 * rand()), base: bend });
      }
    }
    function limbs(vertices, ice = false) {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      if (ice)
        geo.setAttribute("base", new T.Float32BufferAttribute(snowBase, 3));
      else
        geo.setAttribute("color", new T.Float32BufferAttribute(barkColor, 3));
      const mat = new T.MeshLambertMaterial({
        vertexColors: !ice,
        color: ice ? 0xe3efff : 0xffffff,
      });
      mat.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader =
          wind +
          (ice ? "attribute vec3 base;\n" : "") +
          s.vertexShader.replace(
            "#include <begin_vertex>",
            `
          vec3 transformed=${ice ? "mix(base,position,accumulation(base.x))" : "position"};
          transformed+=breeze(transformed);`,
          );
      };
      mat.customProgramCacheKey = () => (ice ? "treeSnow" : "treeBark");
      const mesh = new T.Mesh(geo, mat);
      root.add(mesh);
      return mesh;
    }
    limbs(bark);
    const snowCover = limbs(snow, true);

    // Cushions of snow gather along the forks and most horizontal twigs.
    const cushion = new T.IcosahedronGeometry(1, 2);
    const positions = cushion.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const p = v().fromBufferAttribute(positions, i);
      p.multiplyScalar(1 + 0.058 * cos(7 * p.x + 2 * p.y) * cos(p.z * 6));
      positions.setXYZ(i, p.x, p.y, p.z);
    }
    const powder = new T.MeshLambertMaterial({ color: 0xcbdbfa });
    powder.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader =
        wind +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `
          float snow=accumulation(instanceMatrix[3].x);
          vec3 p=(instanceMatrix*vec4(transformed*snow,1.)).xyz;
          p.y+=.048*snow;
          vec4 mvPosition=modelViewMatrix*vec4(p+breeze(p),1.);
          gl_Position=projectionMatrix*mvPosition;
        `,
        );
    };
    const pillows = new T.InstancedMesh(cushion, powder, tufts.length);
    let count = 0;
    for (const { pos, base, r } of tufts) {
      if (base && pos.y - base.y > 0.22) continue;
      const p = base ? base.clone().lerp(pos, 0.21) : pos.clone();
      const size = r * (0.44 + rand() * 0.37);
      const m = new T.Matrix4().makeScale(size, size * 0.58, size * 0.92);
      m.setPosition(p.x, p.y, p.z);
      pillows.setMatrixAt(count++, m);
    }
    pillows.count = count;
    root.add(pillows);

    // Store the petal mask and the leaf mask in two channels of the same atlas.
    const atlas = document.createElement("canvas");
    atlas.width = atlas.height = 128;
    const ctx = atlas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 128, 128);
    ctx.globalCompositeOperation = "lighter";
    ctx.translate(64, 64);
    ctx.fillStyle = "#f00";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.bezierCurveTo(-25, -13, -32, -66, -7, -60);
      ctx.lineTo(0, -54);
      ctx.lineTo(7, -60);
      ctx.bezierCurveTo(32, -66, 25, -13, 0, 1);
      ctx.fill();
      ctx.rotate(tau / 5);
    }
    ctx.fillStyle = "#0f0";
    ctx.beginPath();
    ctx.moveTo(0, -64);
    ctx.bezierCurveTo(-41, -29, -48, 26, 0, 64);
    ctx.bezierCurveTo(48, 26, 41, -29, 0, -64);
    ctx.fill();

    // Bake canopy occlusion once. For each leaf, sample the volume facing
    // the key light so the lower, sheltered blossoms keep a deeper colour.
    const leafBase = [],
      leafAttr = [],
      leafShade = [];
    const light = v(-0.76, 0.8, 0.11).normalize();
    for (const { pos, r } of tufts) {
      const fall = rand();
      for (let i = 0; i < r * r * 920; i++) {
        const a = rand() * tau,
          b = rand() * 2 - 1,
          l = Math.sqrt(1 - b * b);
        const n = v(cos(a) * l, b, sin(a) * l);
        const radial = Math.pow(rand(), 0.245);
        const p = pos
          .clone()
          .addScaledVector(v(n.x, n.y * 0.81, n.z), r * radial);
        const offset = p.clone().addScaledVector(light, 0.31);
        let shade = 1;
        for (const { c, size } of canopies) {
          const distance = offset.distanceToSquared(c) / (size * size);
          shade -= Math.max(0, 1.33 - distance) * 0.32;
        }
        const lambert = 0.59 + 0.34 * n.dot(light) + 0.32 * (radial - 0.74);
        const ambient = clamp(0.23 + 0.83 * shade, 0.24, 1);
        leafBase.push(...p.toArray());
        leafAttr.push(
          rand() * tau,
          rand(),
          rand(),
          fall * 0.72 + rand() * 0.28,
        );
        leafShade.push(clamp(0.13 + lambert * ambient, 0, 1), rand());
      }
    }
    const leafGeo = new T.InstancedBufferGeometry().copy(
      new T.PlaneGeometry(1, 1),
    );
    leafGeo.instanceCount = leafBase.length / 3;
    leafGeo.setAttribute(
      "origin",
      new T.InstancedBufferAttribute(new Float32Array(leafBase), 3),
    );
    leafGeo.setAttribute(
      "leaf",
      new T.InstancedBufferAttribute(new Float32Array(leafAttr), 4),
    );
    leafGeo.setAttribute(
      "shade",
      new T.InstancedBufferAttribute(new Float32Array(leafShade), 2),
    );
    const leaves = new T.Mesh(
      leafGeo,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, atlas: { value: new T.CanvasTexture(atlas) } },
        vertexShader:
          wind +
          `
        attribute vec3 origin; attribute vec2 shade;
        attribute vec4 leaf;
        varying vec3 hue; varying vec2 st; varying float petal;
        void main() {
          float phase=clock*13.+origin.x*2.+origin.z*3.+leaf.x;
          float shift=clamp(.16*leaf.w+.14*leaf.z+.54*(origin.x*.18+.5)+.08,.14,.86);
          float foliage=max(.001,1.-season.w);
          float size=season.x>0. ? smoothstep(shift-.11,shift+.11,foliage) : 1.-smoothstep(shift-.11,shift+.11,season.w);
          petal=season.x>0. ? 1.-smoothstep(shift-.08,shift+.08,season.y/foliage) : 0.;
          float red=smoothstep(shift-.14,shift+.14,season.z/foliage);
          float gradient=clamp(shade.x+(shade.y-.5)*.28,0.,1.);
          vec3 spring=mix(vec3(.58,.084,.354),vec3(1.,.612,.742),smoothstep(.13,.81,gradient));
          spring=mix(spring,vec3(1.,.923,.897),smoothstep(.77,1.,gradient));
          vec3 summer=mix(vec3(.015,.224,.225),vec3(.452,.761,.242),gradient);
          summer=mix(summer,vec3(.834,.972,.474),smoothstep(.73,1.,gradient));
          vec3 autumn=mix(vec3(.61,.042,.081),vec3(1.,.34,.067),smoothstep(.17,.75,gradient));
          autumn=mix(autumn,vec3(1.,.844,.227),smoothstep(.62,1.,gradient+.26*(leaf.w-.5)));
          hue=mix(mix(summer,autumn,red),spring,petal);
          st=uv;
          float a=leaf.x+.24*sin(phase)+.29*sin(clock*5.+origin.y*2.);
          vec2 s=position.xy*size*(.115+.107*leaf.y);
          s.x*=mix(.43,1.,petal*.61+leaf.z*.39);
          vec3 p=origin+breeze(origin);
          vec4 view=modelViewMatrix*vec4(p,1.);
          view.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*s;
          view.z+=s.y*(leaf.z-.5)*1.6;
          gl_Position=projectionMatrix*view;
        }
      `,
        fragmentShader: `
        uniform sampler2D atlas;
        varying vec3 hue; varying vec2 st; varying float petal;
        void main() {
          vec2 masks=texture2D(atlas,st).rg;
          if(mix(masks.g,masks.r,petal)<.43)discard;
          float shine=petal*(1.-smoothstep(.025,.124,length(st-.5)));
          vec3 color=mix(hue*(.94+.11*st.y),vec3(1.,.74,.26),shine);
          gl_FragColor=vec4(color,1.);
        }
      `,
      }),
    );
    leaves.frustumCulled = false;
    root.add(leaves);

    // Little pendulums under the low branches.
    const starShape = ClockArt.starShape(5, 0.445);
    const starGeo = new T.ExtrudeGeometry(starShape, {
      depth: 0.24,
      bevelThickness: 0.13,
      bevelSize: 0.088,
      bevelSegments: 2,
    });
    starGeo.scale(0.114, 0.114, 0.114);
    const starMat = new T.MeshStandardMaterial({
      color: 0xffcf41,
      emissive: 0xffac21,
      emissiveIntensity: 0.86,
      metalness: 0.28,
      roughness: 0.3,
    });
    const pendulums = [];
    function pendant(path, at, length, scale) {
      const group = new T.Group();
      const anchor = path.getPointAt(at);
      const thread = new T.Mesh(
        new T.CylinderGeometry(0.006, 0.006, length, 5),
        starMat,
      );
      thread.position.y = -length * 0.5;
      const star = new T.Mesh(starGeo, starMat);
      star.scale.setScalar(scale);
      star.position.y = -length;
      star.rotation.x = -0.36;
      const halo = ClockArt.halo(0xffb937, 1.05 * scale, 0.85);
      halo.position.y = -length;
      group.add(star, thread, halo);
      root.add(group);
      pendulums.push({ group, anchor, star });
    }
    pendant(west, 0.688, 0.803, 1.02);
    pendant(east, 0.529, 0.64, 0.8);
    pendant(east, 0.853, 1.39, 1.1);

    function update(time, weights) {
      const t = (time * tau) / 32;
      uniforms.clock.value = t;
      uniforms.season.value.fromArray(weights);
      snowCover.visible = pillows.visible = weights[3] > 0.04;
      leaves.visible = weights[3] < 1;
      pendulums.forEach(({ group, anchor, star }, i) => {
        const { x, y, z } = anchor;
        const f = T.MathUtils.smoothstep(y, 1.1, 4.1) * (1 - weights[3] * 0.48);
        group.position.set(
          x +
            f *
              (0.067 * sin(t * 5 + z + y * 0.7) +
                0.043 * sin(t * 9 + x * 0.85 + z * 2)),
          y + f * 0.033 * sin(t * 7 + x * 1.4 + z * 2.4),
          z + f * 0.032 * sin(t * 5 + y + x * 0.7),
        );
        group.rotation.z =
          0.13 * sin((10 + i) * t + 2 * i) + 0.075 * sin(t * 5);
        star.rotation.y = 0.73 * sin(t * 6 + i);
      });
    }
    update(0, [1, 0, 0, 0]);
    return { root, update };
  };
})();
