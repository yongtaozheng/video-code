(() => {
  "use strict";
  const TAU = 2 * Math.PI;
  const { sin, cos } = Math;

  // Soft grazing light along the fur, especially around the dark kitten.
  function coatMaterial() {
    const material = new THREE.MeshPhongMaterial({
      vertexColors: true,
      specular: 0x08080e,
      shininess: 8,
    });
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float edge = 1. - clamp(dot(normal, normalize(vViewPosition)),0.,1.);
        float velvet = pow(edge, 2.5)*(.55+.45*normal.y);
        outgoingLight+=velvet*(vec3(.16,.16,.21)+.24*diffuseColor.rgb);
        #include <opaque_fragment>
      `,
      );
    };
    return material;
  }

  // Bind the short coat to triangles, so the hairs follow the same folds
  // as the body and tail. Only the positions and normals change per pose.
  function bindCoat(mesh, count, length) {
    const T = THREE,
      rand = ClockArt.random(count);
    const { position, normal, color } = mesh.geometry.attributes;
    const idx = mesh.geometry.index.array;
    const geo = new T.BufferGeometry();
    const xyz = new T.BufferAttribute(new Float32Array(count * 9), 3).setUsage(
      T.DynamicDrawUsage,
    );
    const norm = new T.BufferAttribute(new Float32Array(count * 9), 3).setUsage(
      T.DynamicDrawUsage,
    );
    const tones = [],
      triangles = [];
    const roots = [];
    const p = new T.Vector3(),
      n = new T.Vector3(),
      side = new T.Vector3();
    // Use area in the initial pose. Sampling faces uniformly would give
    // the much smaller paw-pad triangles most of the strands.
    const areas = new Float32Array(idx.length / 3);
    let total = 0;
    for (let k = 0; k < areas.length; k++) {
      p.fromBufferAttribute(position, idx[k * 3]);
      n.fromBufferAttribute(position, idx[k * 3 + 1]).sub(p);
      side.fromBufferAttribute(position, idx[k * 3 + 2]).sub(p);
      total += n.cross(side).length();
      areas[k] = total;
    }
    let tri = 0;
    for (let i = 0; i < count; i++) {
      const area = ((i + rand()) * total) / count;
      while (tri < areas.length - 1 && area > areas[tri]) tri++;
      const j = 3 * tri;
      const a = idx[j],
        b = idx[j + 1],
        c = idx[j + 2],
        w = Math.sqrt(rand()),
        u = w * rand();
      const k = i * 3;
      const value = 0.89 + 0.18 * rand();
      for (let v = 0; v < 3; v++)
        for (let m = 0; m < 3; m++) {
          const tone =
            color.array[3 * a + m] * (1 - w) +
            color.array[3 * b + m] * u +
            color.array[3 * c + m] * (w - u);
          tones.push(tone * value * (v === 2 ? 1.12 : 1));
        }
      triangles.push(k, k + 1, k + 2, k, k + 2, k + 1);
      roots.push({
        a,
        b,
        c,
        wa: 1 - w,
        wb: u,
        wc: w - u,
        len: length * (0.58 + 0.85 * rand()),
        curl: rand() - 0.5,
      });
    }
    geo.setAttribute("position", xyz);
    geo.setAttribute("normal", norm);
    geo.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
    geo.setIndex(triangles);
    const fur = new T.Mesh(geo, mesh.material);
    fur.frustumCulled = false;
    mesh.add(fur);
    const temp = new T.Vector3();
    function sample(attr, out, r) {
      out.fromBufferAttribute(attr, r.a).multiplyScalar(r.wa);
      out.addScaledVector(temp.fromBufferAttribute(attr, r.b), r.wb);
      out.addScaledVector(temp.fromBufferAttribute(attr, r.c), r.wc);
    }
    return () => {
      for (let i = 0; i < count; i++) {
        const r = roots[i],
          k = i * 3;
        sample(normal, n, r);
        n.normalize();
        sample(position, p, r);
        side.set(-0.84, -0.37, r.curl).cross(n).normalize();
        p.addScaledVector(n, -0.001);
        xyz.setXYZ(
          k,
          p.x - 0.0034 * side.x,
          p.y - 0.0034 * side.y,
          p.z - 0.0034 * side.z,
        );
        xyz.setXYZ(
          k + 1,
          p.x + 0.0034 * side.x,
          p.y + 0.0034 * side.y,
          p.z + 0.0034 * side.z,
        );
        p.addScaledVector(n, r.len * 0.83).addScaledVector(
          temp.crossVectors(n, side),
          r.len,
        );
        xyz.setXYZ(k + 2, p.x, p.y, p.z);
        for (let v = k; v < k + 3; v++) norm.setXYZ(v, n.x, n.y, n.z);
      }
      xyz.needsUpdate = norm.needsUpdate = true;
    };
  }

  // Transport the circular cross sections along each curl of the tail.
  function createTail(root, material, dark) {
    const count = 42,
      sides = 18;
    const coat = new THREE.Color(dark ? 0x302f42 : 0xffe4bc);
    const stripe = new THREE.Color(dark ? 0x585775 : 0xefab6e);
    const tip = new THREE.Color(dark ? 0xffebd9 : 0xfff6e1);
    function colors(u) {
      const bands = Math.pow(0.5 + 0.5 * cos(26 * u + 1.23), 1.8);
      return coat
        .clone()
        .lerp(stripe, bands * 0.8)
        .lerp(tip, THREE.MathUtils.smoothstep(u, 0.805, 0.875));
    }
    const geometry = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(
      new Float32Array((count + 1) * sides * 3),
      3,
    );
    const indices = [],
      tints = [];
    for (let i = 0; i <= count; i++) {
      const color = colors(i / count);
      for (let j = 0; j < sides; j++) {
        tints.push(color.r, color.g, color.b);
        const a = i * sides + j,
          b = i * sides + ((j + 1) % sides);
        if (i < count) indices.push(a, a + sides, b, b, a + sides, b + sides);
      }
    }
    geometry.setIndex(indices);
    geometry.setAttribute("position", positions);
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    root.add(mesh);

    const tangent = new THREE.Vector3(),
      up = new THREE.Vector3(),
      across = new THREE.Vector3();
    const points = [];
    let groom;
    return (sample) => {
      for (let i = 0; i <= count; i++) points[i] = sample(i / count);
      // Carry the frame along the curve, even when the tail curls
      // back towards the camera and its horizontal tangent vanishes.
      across.set(0, 0, 1);
      for (let i = 0; i <= count; i++) {
        const { x, y, z, width, height } = points[i];
        tangent
          .subVectors(
            points[Math.min(i + 1, count)],
            points[Math.max(0, i - 1)],
          )
          .normalize();
        up.crossVectors(tangent, across).normalize();
        across.crossVectors(up, tangent);
        for (let j = 0; j < sides; j++) {
          const theta = (j * TAU) / sides;
          const dy = height * cos(theta);
          const dz = width * sin(theta);
          positions.setXYZ(
            i * sides + j,
            x + dy * up.x + dz * across.x,
            y + dy * up.y + dz * across.y,
            z + dy * up.z + dz * across.z,
          );
        }
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      groom ??= bindCoat(mesh, 2200, 0.014);
      groom();
    };
  }

  window.createCat = function createCat(dark) {
    const root = new THREE.Group();
    const fur = coatMaterial();
    const head = new THREE.Group();
    root.add(head);
    const face = createKittenFace(head, dark, fur);
    const body = createKittenBody(root, dark, fur);
    const scarf = createKittenScarf(root, dark);
    const tail = createTail(root, fur, dark);
    const mix = THREE.MathUtils.lerp;
    let groom;

    // The pose channels interpolate joint targets in local cat space. The
    // paw contacts stay fixed while the shoulders and hips move above them.
    function pose(phase, leap, time, action = {}, tumble = 0) {
      const {
        rest = 0,
        bow = 0,
        sit = 0,
        rear = 0,
        swat = 0,
        side = 1,
        pitch = 0,
        yaw = 0,
        tilt = 0,
        blink = 0,
        tuck = 0,
        sneeze = 0,
        startle = 0,
      } = action;
      const target = (run, stand, crouch, seat, up, roll) =>
        mix(
          run,
          mix(
            mix(mix(mix(stand, crouch, bow), seat, sit), up, rear),
            roll,
            tuck,
          ),
          rest,
        );
      const beat = phase * TAU;
      const breeze = (time * TAU) / 32;
      const flick = 28 * breeze + (dark ? 1.8 : 0);
      const breath = 0.009 * sin(18 * breeze);
      const wiggle = bow * rest * sin(78 * breeze);
      const extend = cos(beat) * (1 - leap) + leap;
      const back = 0.312 + 0.043 * cos(2 * beat) + 0.02 * extend;
      const hipX = target(
        -0.286 - 0.034 * extend,
        -0.282,
        -0.293,
        -0.241,
        -0.188,
        -0.25,
      );
      const hipY = target(
        back + 0.022 * sin(beat),
        0.307,
        0.379,
        0.17,
        0.319,
        0.31,
      );
      const hipZ = 0.054 * wiggle;
      const chestX =
        target(0.121, 0.135, 0.134, 0.058, -0.064, 0.115) + 0.045 * sneeze;
      const chestY =
        target(back, 0.343, 0.154, 0.344, 0.683, 0.303) +
        rest * breath -
        0.06 * sneeze +
        0.087 * startle;
      head.position.set(
        target(0.335 + 0.018 * extend, 0.32, 0.334, 0.168, 0.003, 0.285) +
          0.072 * sneeze -
          0.05 * startle,
        target(
          0.499 + 0.032 * cos(2 * beat - 0.38) + 0.034 * leap,
          0.546,
          0.263,
          0.558,
          0.902,
          0.252,
        ) +
          rest * breath -
          0.109 * sneeze +
          0.072 * startle -
          0.047 * (1 - cos(tumble)) * 0.5,
        -0.071 * sin(tumble),
      );
      head.rotation.set(
        0.06 * sin(7 * breeze) * (1 - rest) + tilt,
        0.12 * sin(5 * breeze) * (1 - rest) +
          yaw -
          0.57 * Math.max(0, -cos(tumble)) ** 2,
        target(
          0.19 + 0.04 * sin(beat) + 0.09 * leap,
          0.19,
          0.19,
          0.19,
          0.19,
          -0.18,
        ) + pitch,
        "YZX",
      );
      head.updateMatrix();
      face(breeze, blink, yaw, pitch, sneeze, startle, tumble);

      const neckX =
        target(0.166, 0.201, 0.203, 0.094, -0.033, 0.174) + 0.05 * sneeze;
      const neckY =
        target(back + 0.11, 0.411, 0.196, 0.435, 0.764, 0.279) +
        rest * breath -
        0.071 * sneeze +
        0.068 * startle;
      const neckAngle = target(0.78, 0.83, 0.36, 1.17, 1.33, -0.32);
      body.spine({
        hipX,
        hipY,
        hipZ,
        chestX,
        chestY,
        neckX,
        neckY,
        rest,
        sit,
        bow,
        rear,
        tuck,
        beat,
      });
      scarf({
        neckX,
        neckY,
        neckAngle,
        rest,
        sit,
        rear,
        bow,
        tuck,
        sneeze,
        startle,
        beat,
        breeze,
      });

      // Gather the forefeet in a bow, then reach with just the chosen
      // paw. The other one supports the body or curls under the chin.
      for (let s = -1; s <= 1; s += 2) {
        for (const direction of [-1, 1]) {
          const front = direction === 1;
          const t = beat + s * 0.3 + (front ? 0 : Math.PI);
          const reach = cos(t) * (1 - leap) + direction * leap;
          const joint = front ? chestX : hipX;
          const jointY = front ? chestY : hipY;
          const gathered = Math.max(0, -direction * reach) ** 2;
          const swing = front && s === side ? rest * swat : 0;
          const paddle = sin(74 * breeze + 1.4 * s + direction);
          const z =
            s *
              mix(
                front ? 0.106 - 0.039 * gathered : 0.114 + 0.074 * gathered,
                front ? 0.118 + 0.029 * bow : 0.126,
                rest,
              ) +
            s * 0.072 * swing -
            s * 0.029 * swing * bow;
          const runX = joint + 0.244 * reach + 0.021 + direction * 0.075 * leap;
          const runY =
            0.055 + Math.max(0, 0.64 - sin(t)) * 0.115 + 0.052 * leap;
          const px =
            (front
              ? mix(
                  target(
                    runX,
                    0.171,
                    0.396,
                    0.141,
                    0.148,
                    0.112 + 0.076 * paddle,
                  ),
                  mix(0.524, 0.34, rear),
                  swing,
                )
              : target(
                  runX,
                  -0.261,
                  -0.331,
                  -0.117,
                  -0.136,
                  -0.182 + 0.093 * paddle,
                )) +
            startle * (front ? 0.085 : -0.077);
          const py =
            (front
              ? mix(
                  target(
                    runY,
                    0.056,
                    0.056,
                    0.056,
                    0.587,
                    0.073 + 0.041 * paddle,
                  ),
                  mix(0.301, 0.896, rear),
                  swing,
                )
              : target(
                  runY,
                  0.056,
                  0.056,
                  0.056,
                  0.056,
                  0.047 - 0.041 * paddle,
                )) +
            startle * (front ? 0.147 : 0.069);
          const restingBend = front ? -0.061 * (1 - bow) : 0.071 + 0.029 * rear;
          const kneeX = mix(
            joint + 0.118 * reach - direction * (0.067 + 0.036 * sin(t)),
            (joint + px) / 2 + restingBend - 0.008 * swing,
            rest,
          );
          const kneeY =
            (py + jointY) / 2 +
            rest * (front ? -0.039 * bow - 0.055 * swing : 0.027 * sit);
          const roll = mix(
            target(
              direction * 0.24 * sin(t),
              0,
              0,
              0,
              front ? -0.48 : 0,
              0.29 * paddle,
            ),
            1.29,
            swing,
          );
          body.leg({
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
            tuck,
            rest,
          });
        }
      }
      body.finish();
      groom ??= bindCoat(body.mesh, 5300, 0.012);
      groom();

      const sway = beat - 1.3;
      tail((u) => {
        const wave = 5.65 * u - 0.56 * sin(sway) - 0.48 * cos(9 * breeze);
        const r =
          (0.063 + 0.018 * sin(u * Math.PI)) *
          Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.88) / 0.12) ** 2));
        const curl = 3.02 * u + 0.38 * u * sin(flick);
        const hookX = hipX - 0.081 - 0.316 * sin(curl) - 0.143 * u;
        const hookY =
          hipY + 0.04 + 0.61 * sin(1.93 * u) - 0.059 * u ** 2 * cos(flick);
        const hookZ = hipZ + 0.172 * u * sin(flick - 2 * u);
        return {
          x: target(
            -0.34 - 0.6 * u,
            hookX,
            hookX,
            hipX - 0.081 - 0.35 * sin(u * 3.21),
            hipX - 0.081 - 0.875 * u + (0.5 + 0.074 * sin(flick)) * u ** 3,
            hipX - 0.063 - 0.59 * u,
          ),
          y: target(
            back +
              0.07 +
              0.149 * u +
              0.108 * sin(wave) * u +
              0.23 * u ** 3 -
              0.16 * leap * u,
            hookY,
            hookY,
            0.087 + 0.066 * (1 - u) + 0.028 * u * sin(flick),
            hipY + 0.051 + 0.385 * u + 0.063 * u ** 2 * cos(flick),
            0.31 + 0.072 * u * sin(flick + 3 * u),
          ),
          z: target(
            0.134 * u * sin(4 * u - 9 * breeze),
            hookZ,
            hookZ,
            0.365 * (1 - cos(u * 3.14)) * 0.5 + 0.062 * u * sin(flick),
            hookZ,
            0.19 * u * cos(flick + 2 * u),
          ),
          width: r,
          height: r,
        };
      });
    }
    pose(0, 0, 0);
    // Read the bridge of the nose in the clock's local space after posing.
    function nosePosition(out) {
      root.updateMatrix();
      return out
        .set(0.316, -0.013, 0)
        .applyMatrix4(head.matrix)
        .applyMatrix4(root.matrix);
    }
    return { root, pose, nosePosition };
  };
})();
