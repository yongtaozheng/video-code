(() => {
  "use strict";
  const T = THREE;
  const { PI, sin, cos } = Math,
    TAU = PI * 2;
  const { lerp: mix, euclideanModulo: mod, smoothstep } = T.MathUtils;
  const { height, random } = ClockArt;
  const size = 1.14;
  const ease = (t, a, b) => smoothstep(t, a, b);
  const hold = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));
  const arc = (t, a, b) => {
    const p = T.MathUtils.clamp((t - a) / (b - a), 0, 1);
    return 4 * p * (1 - p);
  };
  const pulse = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));

  // The cats return to the front just before each new season. Integrate
  // a trapezoidal velocity curve: accelerate, run, then brake to a stop.
  function lapTime(time) {
    const lap = Math.floor((time - 2) / 8),
      u = time - 2 - lap * 8;
    const ramp = 0.8,
      duration = 5.5;
    const travel =
      u < ramp
        ? (u * u) / (2 * ramp)
        : u < duration - ramp
          ? u - ramp * 0.5
          : duration - ramp - Math.max(duration - u, 0) ** 2 / (2 * ramp);
    return 8 * (lap + travel / (duration - ramp));
  }
  function sceneAt(time) {
    const clock = mod(time + 1.5, 32);
    return { season: Math.floor(clock / 8), t: clock % 8 };
  }
  function runner(time, i) {
    const laps = lapTime(time);
    const a = (laps * TAU) / 8;
    const pair = mod(laps, 16);
    const lead = 1 - 2 * ease(pair, 4.36, 6.63) + 2 * ease(pair, 12.36, 14.63);
    const offset = (0.255 + 0.038 * sin(2 * a + 0.37)) * lead;
    const angle = a + (i ? -offset : offset);
    const r =
      3.53 +
      (i ? 1 : -1) * (0.38 - 0.266 * lead * lead) +
      0.106 * sin(3 * a + i * 2) * lead * lead;
    const x = r * sin(angle),
      z = r * cos(angle);
    const local = mod(time - 2, 8);
    const leap =
      arc(local, 0.22 + i * 0.27, 0.94 + i * 0.27) * 0.9 +
      arc(local, 3.53 + i * 0.28, 4.13 + i * 0.28) * 0.66;
    return {
      x,
      z,
      angle,
      leap,
      lift: 0.51 * leap,
      roll: 0,
      phase: (angle * 16) / TAU + 0.27 * i + 0.06,
      action: {},
    };
  }

  // All four vignettes share a left- and a right-hand player. The cats
  // trade sides behind the tree, so the partner changes from lap to lap.
  const takeoff = 2.34;
  function spring(t, p, right) {
    const a = p.action;
    const dt = t - takeoff;
    if (right) {
      // A pair of small nose twitches, a held breath, then one quick sneeze.
      const sniff = pulse(dt, -0.58, 0.046) + 0.8 * pulse(dt, -0.37, 0.051);
      const inhale = hold(dt, -0.32, -0.075, -0.01, 0.118);
      const sneeze = pulse(dt, 0.123, 0.085);
      const shake = hold(dt, 0.245, 0.36, 0.62, 0.82);
      p.x = 0.797;
      p.yaw += 0.25;
      a.sit = hold(t, 0.73, 1.15, 3.15, 3.55);
      a.sneeze = sneeze - 0.59 * inhale - 0.14 * sniff;
      a.pitch =
        0.255 +
        0.26 * pulse(t, 1.05, 0.28) -
        0.107 * sniff +
        0.4 * inhale -
        0.82 * sneeze +
        0.12 * pulse(dt, 0.3, 0.07) +
        0.29 * ease(dt, 0.58, 0.85);
      a.blink = 0.5 * sniff + hold(dt, -0.096, 0.046, 0.312, 0.446);
      a.yaw = 0.025 + 0.22 * shake * sin(dt * 30);
      a.tilt = 0.13 * sin(t * 4.7) + 0.26 * shake * sin(dt * 24);
    } else {
      // Watch the butterfly, hesitate, and hop sideways a beat after the sneeze.
      const hop = arc(dt, 0.215, 0.707);
      const land = pulse(dt, 0.742, 0.074);
      p.x = -0.79 - 0.578 * ease(dt, 0.215, 0.707);
      p.z += 0.082 + 0.15 * hop;
      p.yaw -= 0.24 + 0.26 * hop;
      p.lift = 0.424 * hop;
      a.startle = hop;
      a.sit = 0.78 * hold(t, 0.87, 1.28, 1.79, 2.28) + 0.48 * land;
      a.pitch =
        0.48 * pulse(t, 0.9, 0.405) +
        0.11 +
        0.48 * ease(dt, 0.31, 0.69) -
        0.24 * land;
      a.yaw = 0.085 + 0.1 * hop;
      a.blink = pulse(dt, 0.144, 0.078) + pulse(dt, 0.738, 0.064);
      a.tilt = 0.38 * hold(t, 1.31, 1.65, 1.91, 2.19) - 0.2 * hop + 0.15 * land;
    }
  }
  function visit(butterfly, flutter, cat, t) {
    const dt = t - takeoff;
    const perch = hold(t, 0.89, 1.52, takeoff, takeoff + 0.18);
    const land = ease(t, 0.87, 1.55);
    const leave = ease(dt, -0.028, 0.11);
    const fly = ease(dt, 0, 1.61);
    const drift = 1 - perch;
    // The landing point follows the posed head, even when time is reversed.
    const pos = cat.nosePosition(butterfly.position);
    pos.x = mix(-1.69 + 1.68 * ease(t, 0.13, 1.32), pos.x, land);
    pos.y = mix(1.51 + 0.2 * sin(t * 6.54), pos.y, land);
    pos.z = mix(2.59 + 1.03 * ease(t, 0.12, 1.13), pos.z, land);
    if (leave > 0) {
      pos.x = mix(pos.x, 0.52 - 0.74 * sin(dt * 4.16) - 2.74 * fly, leave);
      pos.y = mix(
        pos.y,
        1.2 + 1.15 * ease(dt, 0, 0.51) + 0.18 * sin(dt * 8) + 0.72 * fly,
        leave,
      );
      pos.z = mix(pos.z, 3.56 - 2.69 * fly, leave);
    }
    butterfly.rotation.set(
      0.4 + 0.09 * sin(t * 9) * drift,
      0.67 + 0.28 * drift * sin(t * 5.3) - 1.02 * ease(dt, -0.04, 0.36),
      0.29 * perch + 0.2 * drift * cos(7 * t),
    );
    butterfly.scale.setScalar(1.045 * hold(t, 0.18, 0.84, 3.46, 3.94));
    flutter(t, perch);
  }
  function flight(t) {
    // Each arch just grazes a raised paw, then swerves towards its partner.
    const sweep = ease(t, 1.37, 2.19),
      back = ease(t, 2.23, 2.83),
      away = ease(t, 2.9, 3.97);
    return {
      x:
        mix(-1.95, -0.412, ease(t, 0.02, 1.25)) +
        0.817 * sweep -
        1.08 * back +
        3.8 * away,
      y:
        0.97 +
        0.86 * ease(t, 0.77, 1.32) +
        0.45 * arc(t, 1.39, 2.15) +
        0.19 * arc(t, 2.21, 2.76) -
        0.61 * back +
        0.82 * away +
        0.04 * sin(16 * t),
      z: 3.64 + 0.13 * sin(6 * t) - 1.27 * away,
    };
  }
  function summer(t, p, right) {
    const c = right ? 2.17 : 1.32,
      f = flight(t);
    const reach = hold(t, c - 0.34, c - 0.12, c + 0.12, c + 0.33);
    const hop = arc(t, c - 0.32, c + 0.32);
    const watch = 1 - reach;
    p.x *= 1.18 - 0.23 * reach;
    p.z += right ? -0.105 : 0.105;
    p.yaw += (right ? 1 : -1) * (0.52 - 0.36 * reach);
    p.lift = 0.5 * hop;
    p.action.bow =
      0.87 * pulse(t, c - 0.37, 0.14) + 0.58 * pulse(t, c + 0.35, 0.11);
    p.action.rear = reach;
    p.action.swat = hold(t, c - 0.17, c - 0.025, c + 0.07, c + 0.25);
    p.action.pitch =
      watch * (0.11 + 0.43 * ease(f.y, 0.9, 1.82)) + 0.12 * reach;
    p.action.yaw = (right ? -1 : 1) * 0.39 * watch + 0.18 * sin(t * 5);
    p.action.tilt = 0.23 * sin(t * 6 - 1) * watch;
    p.action.sit = right
      ? hold(t, 0.81, 1.11, 1.45, 1.68)
      : hold(t, 1.73, 1.97, 2.89, 3.31);
    p.action.blink =
      pulse(t, c + 0.34, 0.067) + pulse(t, right ? 1.2 : 2.86, 0.075);
  }
  function autumn(t, p, right) {
    if (right) {
      const dive = hold(t, 1.01, 1.52, 2.88, 3.37);
      const tumble = ease(t, 1.58, 2.02) + ease(t, 2.44, 2.95);
      p.x = 1.53 - 0.982 * dive;
      p.z += 0.34 * (tumble - 1) * dive;
      p.lift = 0.54 * arc(t, 1.07, 1.54) + 0.187 * arc(t, 2.98, 3.4);
      p.roll = PI * tumble + 0.19 * sin(t * 18) * hold(t, 2, 2.08, 2.39, 2.51);
      p.action.bow =
        0.88 * pulse(t, 0.97, 0.19) +
        0.83 * pulse(t, 1.57, 0.085) +
        0.67 * pulse(t, 2.97, 0.13);
      p.action.tuck = hold(t, 1.54, 1.82, 2.74, 2.94);
      p.action.blink = hold(t, 1.48, 1.57, 2.51, 2.76);
      p.action.swat = hold(t, 1.02, 1.27, 1.41, 1.53);
      p.action.pitch = -0.3 * arc(t, 1.23, 1.57);
    } else {
      const bat = hold(t, 2.52, 2.82, 2.91, 3.08);
      p.x = -1.09 + 0.121 * bat;
      p.action.sit = hold(t, 0.81, 1.17, 2.34, 2.65);
      p.action.tilt = 0.36 * sin(6 * t) * hold(t, 1.1, 1.39, 2.62, 2.84);
      p.action.pitch = 0.52 * arc(t, 1.52, 2.56) + 0.33 * arc(t, 2.95, 3.49);
      p.action.blink = pulse(t, 1.54, 0.085) + pulse(t, 2.52, 0.1);
      p.action.swat = bat;
      p.action.rear = 0.58 * bat;
      p.action.bow = 0.59 * pulse(t, 3.2, 0.11);
      p.yaw -= 0.28 * (1 - bat);
    }
  }
  const hits = [1.09, 1.91, 2.67, 3.27];
  function winter(t, p, right) {
    const a = hits[+right],
      b = hits[2 + Number(right)];
    const strike = (c) => hold(t, c - 0.2, c, c + 0.046, c + 0.21);
    const tap = strike(a) + strike(b);
    const anticipation = (c) => pulse(t, c - 0.255, 0.118);
    p.x *= 1.53 - 0.112 * tap;
    p.action.bow = 0.62 * (anticipation(a) + anticipation(b));
    p.action.swat = tap;
    p.action.pitch = -0.34 + 0.19 * tap;
    p.action.tilt = 0.23 * sin(t * 8);
    p.action.sit = right
      ? hold(t, 0.75, 1.06, 1.31, 1.53)
      : hold(t, 1.42, 1.69, 2.06, 2.3);
    const surprise = arc(t, 3.29, 3.82);
    p.lift = 0.32 * surprise;
    p.action.blink =
      pulse(t, a + 0.11, 0.068) + hold(t, 3.24, 3.31, 3.49, 3.64);
    p.action.rear = 0.6 * surprise;
  }

  const games = [spring, summer, autumn, winter];
  function catAt(time, i) {
    const track = runner(time, i);
    const { season, t } = sceneAt(time);
    if (t <= 0.13 || t >= 4.34) return track;
    const right = i === season % 2;
    const rest = hold(t, 0.55, 0.96, 3.45, 3.98);
    const blend = hold(t, 0.13, 0.97, 3.48, 4.34);
    const turn = hold(t, 0.43, 1.02, 3.33, 3.94);
    const play = {
      x: right ? 1 : -1,
      z: 3.49,
      yaw: right ? -PI : 0,
      roll: 0,
      lift: 0,
      action: { rest, side: right ? -1 : 1 },
    };
    games[season](t, play, right);
    const forward = TAU * Math.round(track.angle / TAU);
    track.x = mix(track.x, play.x, blend);
    track.z = mix(track.z, play.z, blend);
    track.angle = mix(track.angle, forward + play.yaw, turn);
    track.lift = mix(track.lift, play.lift, blend);
    if (right)
      track.lift += 0.105 * arc(t, 0.43, 0.94) + 0.135 * arc(t, 3.43, 3.92);
    track.roll = play.roll;
    for (const key of ["tilt", "pitch", "yaw"])
      play.action[key] = (play.action[key] || 0) * rest;
    track.action = play.action;
    return track;
  }

  function placeCat(cat, track, time) {
    const { root, pose } = cat;
    const { x, z, lift, angle, roll, phase, leap, action } = track;
    const running = 1 - (action.rest || 0);
    root.scale.setScalar(size);
    root.rotation.set(
      roll - 0.08 * running,
      angle,
      (0.044 * sin(TAU * phase) + leap * 0.07) * running,
      "YXZ",
    );
    const offset = 0.31 * (1 - cos(roll)) - 0.024 * sin(roll) ** 2;
    const pivot = 0.31 * size * sin(roll);
    root.position.set(
      x - pivot * sin(angle),
      height(x, z) + 0.009 + lift + size * offset,
      z - pivot * cos(angle),
    );
    pose(mod(phase, 1), leap, time, action, roll);
  }
  // Deterministic bursts use the same local clock as the paws. Nothing
  // accumulates from frame to frame, including when the year runs backwards.
  function scatter(world) {
    const rand = random(3678);
    const geometry = new T.IcosahedronGeometry(1, 1);
    const material = new T.MeshLambertMaterial({ color: 0xdcefff });
    const cloud = new T.InstancedMesh(geometry, material, 74);
    cloud.frustumCulled = false;
    world.add(cloud);
    const parts = Array.from({ length: cloud.count }, () => {
      const a = rand() * TAU,
        v = 0.5 + rand() * 2.3;
      return {
        dx: cos(a) * v,
        dy: rand() * 2.9 + 0.7,
        dz: sin(a) * v * 0.48,
        size: 0.33 + rand() * 0.78,
      };
    });
    const stamp = new T.Object3D();
    return (age, x, y, z) => {
      cloud.visible = age >= 0 && age < 0.98;
      if (!cloud.visible) return;
      parts.forEach(({ dx, dy, dz, size }, i) => {
        stamp.position.set(
          x + age * dx,
          y + age * (dy - 5.52 * age),
          z + age * dz,
        );
        const fade =
          (1 - ease(age, 0.28, 0.98)) * ease(stamp.position.y, 0.067, 0.245);
        stamp.scale.setScalar(0.063 * size * fade);
        stamp.rotation.z = age * dx;
        stamp.updateMatrix();
        cloud.setMatrixAt(i, stamp.matrix);
      });
      cloud.instanceMatrix.needsUpdate = true;
    };
  }

  // A few fallen cherry petals lift off the path in the puff of air.
  function petalGust(world) {
    const rand = random(232);
    const outline = new T.Shape();
    outline.moveTo(0, -1);
    outline.bezierCurveTo(-1, 0.12, -0.59, 1.39, 0, 0.61);
    outline.bezierCurveTo(0.59, 1.39, 1, 0.12, 0, -1);
    const petals = new T.InstancedMesh(
      new T.ShapeGeometry(outline, 4),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
      11,
    );
    petals.frustumCulled = false;
    world.add(petals);
    const stamp = new T.Object3D();
    const paths = Array.from({ length: petals.count }, (_, i) => {
      petals.setColorAt(i, new T.Color([0xff7eae, 0xffb7cf, 0xffe7e8][i % 3]));
      return [
        rand() * 0.17,
        rand() * 1.74 + 0.78,
        rand() * 1.93 + 1.52,
        1.55 * rand() - 0.7,
        rand() * 7,
      ];
    });
    return (age) => {
      petals.visible = age > 0 && age < 1.2;
      if (!petals.visible) return;
      paths.forEach(([delay, vx, vy, vz, spin], i) => {
        const u = Math.max(0, age - delay);
        const h = u * (vy - 3.65 * u);
        stamp.position.set(
          0.21 - delay - vx * u + 0.098 * sin(3 * spin),
          0.14 + Math.max(0, h),
          3.5 + vz * (0.2 + u),
        );
        stamp.scale.setScalar((0.057 + 0.005 * spin) * ease(h, 0, 0.1));
        stamp.rotation.set(
          spin + u * 10,
          0.68 * cos(u * 9 + spin),
          spin + u * 4,
        );
        stamp.updateMatrix();
        petals.setMatrixAt(i, stamp.matrix);
      });
      petals.instanceMatrix.needsUpdate = true;
    };
  }

  function createGames(world, uniforms) {
    const { butterfly, flutter, firefly, maple, pile, ball, flap } =
      ClockArt.createPlaythings(world);
    const powder = scatter(world),
      gust = petalGust(world);
    const rand = random(1003);
    const palette = [0xffdc39, 0xff5123, 0xe02218].map((color) => {
      const m = maple.children[0].material.clone();
      m.color.setHex(color);
      return m;
    });
    const leaves = Array.from({ length: 14 }, (_, i) => {
      const leaf = maple.clone();
      leaf.children[0].material = palette[i % palette.length];
      world.add(leaf);
      return {
        leaf,
        vx: rand() * 3.8 - 1.9,
        vy: 1.83 + rand() * 2.9,
        vz: rand() * 1.56 - 0.78,
      };
    });
    return (time, whiteCat) => {
      const { t, season } = sceneAt(time);
      const spring = season === 0,
        summer = season === 1,
        autumn = season === 2,
        winter = season === 3;
      butterfly.visible = spring && t > 0.18 && t < 3.94;
      if (butterfly.visible) visit(butterfly, flutter, whiteCat, t);
      gust(spring ? t - takeoff - 0.14 : -1);
      firefly.visible = summer && t < 3.99;
      if (firefly.visible) {
        const f = flight(t);
        firefly.position.set(f.x, f.y, f.z);
        firefly.rotation.set(-0.35, 0.4 * cos(7 * t), 0.24 * sin(6 * t));
        firefly.scale.setScalar(1.24 * hold(t, 0.11, 0.92, 3.32, 3.99));
        flap(time);
      }
      pile.visible = autumn && t < 3.59;
      maple.visible = autumn && t > 1.5 && t < 3.77;
      if (autumn) {
        const impact = ease(t, 1.47, 1.62);
        const scale = hold(t, 0, 0.8, 2.67, 3.59);
        pile.position.set(0.38, height(0.38, 3.51), 3.51);
        pile.scale
          .set(1.21 + impact * 0.38, 0.99 - impact * 0.74, 1.1 + impact * 0.44)
          .multiplyScalar(scale);
        const drift = ease(t, 1.51, 2.49),
          bounce = ease(t, 2.76, 3.76);
        maple.position.set(
          0.36 - 0.82 * drift + 0.085 * sin(t * 9) + 1.89 * bounce,
          0.35 +
            1.13 * arc(t, 1.5, 2.53) +
            0.503 * drift +
            1.22 * arc(t, 2.84, 3.76) -
            0.38 * bounce,
          3.58 + 0.065 * sin(t * 7),
        );
        maple.rotation.set(-0.45, 0.52 * cos(t * 8), t * 5.25);
        maple.scale.setScalar(1.33 * hold(t, 1.51, 1.64, 3.29, 3.76));
      }
      const age = t - 1.49;
      leaves.forEach(({ leaf, vx, vy, vz }, i) => {
        leaf.visible = autumn && age > 0 && age < 1.68;
        if (!leaf.visible) return;
        const x = 0.36 + vx * age,
          z = 3.5 + vz * age;
        const h = 0.24 + age * (vy - 4.1 * age);
        leaf.position.set(x, Math.max(height(x, z) + 0.043, h), z);
        leaf.rotation.set(
          h > 0.13 ? sin(i + age * 7) : -PI * 0.5,
          vy * age,
          i + age * 8,
        );
        leaf.scale.setScalar(
          (0.52 + i * 0.022) * hold(age, 0, 0.08, 0.97, 1.68),
        );
      });
      ball.visible = winter && t > 0.27 && t < 3.36;
      const shadow = uniforms.snowball.value;
      shadow.z = 0;
      if (ball.visible) {
        // Roll on the line joining the two outstretched front paws.
        const scale = hold(t, 0.27, 0.97, 3.26, 3.36);
        let x = -0.52,
          hop = 0;
        for (let k = 0; k < hits.length - 1; k++) {
          const progress = T.MathUtils.clamp(
            (t - hits[k]) / (hits[k + 1] - hits[k]),
            0,
            1,
          );
          x += (k % 2 ? -1 : 1) * 1.04 * progress * (1.37 - 0.37 * progress);
          hop += (k + 1) * 0.024 * arc(progress, 0, 1);
        }
        const z = 3.703;
        ball.position.set(x, height(x, z) + 0.26 * scale + hop, z);
        ball.rotation.z = -x / 0.26;
        ball.scale.setScalar(scale);
        shadow.set(x, z, scale);
      }
      powder(winter ? t - 3.26 : -1, 0.52, 0.37, 3.703);
    };
  }
  Object.assign(ClockArt, { catAt, placeCat, sceneAt, createGames });
})();
