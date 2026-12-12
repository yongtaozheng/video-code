(() => {
  "use strict";
  const T = THREE,
    { height, halo, starShape, random, texture } = ClockArt;
  const { PI, sin, cos } = Math,
    TAU = 2 * PI;
  const mod = (x, n) => ((x % n) + n) % n;

  function starPoint(time, out) {
    // Between seasons the star dives onto the grass, then arcs back
    // into the branches, leaving the foreground clear for the cats.
    const t = (time * TAU) / 8;
    const angle = t - 0.22 * sin(t) + 0.648 + 0.068 * sin(3 * t);
    const r = 3.52 + 0.3 * sin(4 * t - 0.35);
    const x = r * sin(angle),
      z = r * cos(angle);
    const up = Math.max(0, cos(((time - 0.34) * PI) / 2)) ** 4;
    const tap = Math.exp(-((mod(time - 0.84, 8) - 4) ** 2) * 23);
    const u = ClockArt.sceneAt(time).t;
    const retreat =
      T.MathUtils.smoothstep(u, 0, 1.02) *
      (1 - T.MathUtils.smoothstep(u, 3.38, 4.64));
    const y = height(x, z) + 0.58 + 0.17 * sin(t * 5) + up * 0.63 - 0.531 * tap;
    return out.set(
      T.MathUtils.lerp(x, 1.46, retreat),
      T.MathUtils.lerp(y, 2.69, retreat),
      T.MathUtils.lerp(z, 0.64, retreat),
    );
  }

  // Solve each paw contact once in orbit space. A footprint stays put as
  // the cat leaves, even when time is paused, reversed or wrapped.
  function footprints(world, uniforms) {
    const map = texture(96, (ctx) => {
      function pad(x, y, w, h, a) {
        for (const [offset, color] of [
          [3, "#fff"],
          [0, "#7392be"],
        ]) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(x, y + offset, w, h, a, 0, TAU);
          ctx.fill();
        }
      }
      pad(30, 48, 19, 24, 0);
      pad(51, 18, 12, 9, -0.64);
      pad(72, 37, 12, 9, -0.18);
      pad(72, 59, 12, 9, 0.18);
      pad(51, 78, 12, 9, 0.64);
    });
    const centers = [],
      timing = [];
    // Sample the actual stride clock, which stops during the snowball game.
    // Winter spans the inbound half of one lap and the outbound half of the next.
    for (let cat = 0; cat < 2; cat++) {
      for (let j = 2 * 32; j < 4 * 32; j++) {
        const contact = j * 0.5 + 0.25;
        let lo = 18,
          hi = 31.5;
        for (let k = 0; k < 18; k++) {
          const mid = (lo + hi) * 0.5;
          if (ClockArt.catAt(mid, cat).phase < contact) lo = mid;
          else hi = mid;
        }
        const { x, z, angle, leap, action } = ClockArt.catAt(hi, cat);
        if (leap > 0.18 || action.rest > 0.32) continue;
        const step = j % 2 ? -0.25 : 0.115;
        const r = j % 2 ? 0.072 : -0.072;
        const px = x + cos(angle) * step + sin(angle) * r;
        const pz = z - sin(angle) * step + cos(angle) * r;
        centers.push(px, height(px, pz) + 0.012, pz);
        timing.push(hi, angle);
      }
    }
    const geo = new T.InstancedBufferGeometry().copy(
      new T.PlaneGeometry(0.205, 0.205),
    );
    geo.instanceCount = timing.length / 2;
    geo.setAttribute(
      "center",
      new T.InstancedBufferAttribute(new Float32Array(centers), 3),
    );
    geo.setAttribute(
      "landing",
      new T.InstancedBufferAttribute(new Float32Array(timing), 2),
    );
    const prints = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, map: { value: map } },
        depthWrite: false,
        transparent: true,
        vertexShader: `
        attribute vec3 center;
        attribute vec2 landing;
        varying vec2 st;
        varying float fade;
        uniform vec4 current,nextSeason;
        uniform float transition,time;
        void main(){
          st=uv;
          float angle=landing.y;
          float age=mod(time-landing.x,32.);
          float d=length(center.xz-vec2(-3.675,-.71));
          float winter=mix(current.w,nextSeason.w,smoothstep(-.92,1.38,transition-d));
          fade=(1.-smoothstep(.5,3.9,age))*winter;
          vec3 p=center;
          p.xz+=mat2(cos(angle),-sin(angle),-sin(angle),-cos(angle))*position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
        fragmentShader: `
        uniform sampler2D map;
        varying vec2 st;
        varying float fade;
        void main(){
          vec4 c=texture2D(map,st);
          gl_FragColor=vec4(sqrt(c.rgb),c.a*fade*.92);
        }`,
      }),
    );
    prints.frustumCulled = false;
    world.add(prints);
  }

  function sparkle(world) {
    const n = 76,
      rand = random(3358);
    const map = texture(64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "white");
      g.addColorStop(0.2, "#fff6caee");
      g.addColorStop(0.34, "#ffd78088");
      g.addColorStop(1, "#ffb64f00");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    });
    const speeds = Array.from({ length: n }, () => {
      const angle = rand() * TAU,
        r = 0.56 + rand() * 1.75;
      return [r * cos(angle), 1.6 + rand() * 2.82, r * sin(angle)];
    });
    const attr = new T.BufferAttribute(new Float32Array(n * 3), 3);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", attr);
    const sparks = new T.Points(
      geometry,
      new T.PointsMaterial({
        size: 0.17,
        map,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    sparks.frustumCulled = false;
    world.add(sparks);
    const origin = starPoint(4.84, new T.Vector3());
    return (time) => {
      const age = mod(time - 4.84, 8);
      sparks.visible = age < 1.16;
      if (!sparks.visible) return;
      for (let i = 0; i < n; i++) {
        const [vx, vy, vz] = speeds[i];
        attr.setXYZ(
          i,
          origin.x + age * vx,
          origin.y + age * (vy - 4.88 * age),
          origin.z + age * vz,
        );
      }
      attr.needsUpdate = true;
      sparks.material.opacity = 1 - T.MathUtils.smoothstep(age, 0.24, 1.16);
    };
  }
  function createChase(world, uniforms) {
    footprints(world, uniforms);
    const burst = sparkle(world);
    const games = ClockArt.createGames(world, uniforms);
    const cats = [createCat(false), createCat(true)];
    cats.forEach((c) => world.add(c.root));
    const star = new T.Group();
    const geometry = new T.ExtrudeGeometry(starShape(5, 0.53), {
      depth: 0.16,
      bevelSize: 0.105,
      bevelThickness: 0.14,
      bevelSegments: 3,
    });
    const core = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        color: 0xffd536,
        emissive: 0xff850c,
        emissiveIntensity: 0.69,
        roughness: 0.3,
      }),
    );
    core.scale.setScalar(0.237);
    const glint = halo(0xffac23, 1.75, 0.84);
    const center = halo(0xffed90, 0.56, 0.56);
    center.position.set(0, 0.085, 0.14);
    star.add(core, glint, center);
    world.add(star);

    // Evaluate past positions analytically. The trail also works while scrubbing backwards.
    const dustCount = 126;
    const dust = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({ color: 0xffed9a }),
      dustCount,
    );
    dust.frustumCulled = false;
    const temp = new T.Object3D();
    const rand = random(1347);
    const offsets = Array.from({ length: dustCount }, () => [
      rand(),
      rand(),
      rand(),
    ]);
    const lineGeo = new T.BufferGeometry();
    const coords = new T.BufferAttribute(new Float32Array(3 * 37 * 2), 3);
    const ids = [];
    for (let i = 0; i < 36; i++)
      ids.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
    lineGeo.setAttribute("position", coords);
    lineGeo.setIndex(ids);
    const streamer = new T.Mesh(
      lineGeo,
      new T.MeshBasicMaterial({
        color: 0xffda5b,
        transparent: true,
        opacity: 0.76,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    streamer.frustumCulled = false;
    world.add(streamer, dust);
    const p = new T.Vector3();
    return (time) => {
      cats.forEach((cat, i) => {
        const track = ClockArt.catAt(time, i);
        ClockArt.placeCat(cat, track, time);
        (i ? uniforms.catB : uniforms.catA).value.set(
          track.x,
          track.lift + 0.102,
          track.z,
        );
        const d = uniforms.catDirections.value;
        d.setComponent(i * 2, cos(track.angle));
        d.setComponent(i * 2 + 1, -sin(track.angle));
      });
      games(time, cats[0]);
      const u = ClockArt.sceneAt(time).t;
      const strength =
        1 -
        T.MathUtils.smoothstep(u, 0.12, 0.92) *
          (1 - T.MathUtils.smoothstep(u, 3.47, 4.37));
      star.visible = dust.visible = streamer.visible = strength > 0;
      star.scale.setScalar(strength);
      streamer.material.opacity = 0.76 * strength;
      burst(time);
      starPoint(time, star.position);
      uniforms.comet.value.copy(star.position);
      uniforms.comet.value.y += 100 * (1 - strength) ** 2;
      if (!star.visible) return;
      core.rotation.set(
        -0.55,
        0.465 * sin(time * PI),
        0.25 * cos(time * PI * 0.75) + (time * TAU) / 8,
        "XZY",
      );
      glint.material.opacity = 0.53 + 0.21 * sin(time * TAU * 2);
      for (let i = 0; i <= 36; i++) {
        const f = i / 36;
        starPoint(time - f * 0.45, p);
        const size = 0.037 * (1 - f);
        coords.setXYZ(i * 2, p.x, p.y + size, p.z);
        coords.setXYZ(i * 2 + 1, p.x, p.y - size, p.z);
      }
      coords.needsUpdate = true;
      for (let i = 0; i < dustCount; i++) {
        const [a, b, c] = offsets[i];
        const f = mod(time * 1.5 + a, 1);
        starPoint(time - 0.63 * f, temp.position);
        temp.position.y += ((b - 0.45) * 0.78 - 0.22 * f) * f;
        temp.position.x += sin(31 * c + f * 5) * 0.18 * f;
        temp.position.z += cos(10 * c + f * 4) * 0.23 * f;
        temp.scale.setScalar((0.009 + 0.032 * c) * (1 - f) * strength);
        temp.updateMatrix();
        dust.setMatrixAt(i, temp.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
    };
  }

  function motes(world, uniforms) {
    const rand = random(9123);
    const map = texture(256, (ctx) => {
      ctx.fillStyle = "white";
      ctx.save();
      ctx.translate(64, 64);
      ctx.rotate(0.33);
      ctx.beginPath();
      ctx.moveTo(0, 55);
      ctx.bezierCurveTo(-67, -4, -24, -80, 0, -39);
      ctx.bezierCurveTo(29, -82, 61, 2, 0, 55);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(64, 192);
      ctx.beginPath();
      const half = [
        [0, -64],
        [13, -27],
        [28, -35],
        [21, -7],
        [49, -29],
        [46, -14],
        [62, -12],
        [44, 6],
        [55, 15],
        [25, 24],
        [31, 39],
        [4, 33],
        [3, 61],
      ];
      for (const [x, y] of half) ctx.lineTo(x, y);
      for (const [x, y] of half.reverse()) ctx.lineTo(-x, y);
      ctx.fill();
      ctx.restore();
      for (const y of [64, 192]) {
        const grad = ctx.createRadialGradient(192, y, 0, 192, y, 64);
        grad.addColorStop(0, "white");
        grad.addColorStop(y === 64 ? 0.11 : 0.38, "#ffffffec");
        grad.addColorStop(y === 64 ? 0.24 : 0.52, "#ffffff66");
        grad.addColorStop(1, "#ffffff00");
        ctx.fillStyle = grad;
        ctx.fillRect(128, y - 64, 128, 128);
      }
    });
    map.flipY = false;
    const amount = 1320;
    const coords = [],
      data = [];
    for (let i = 0; i < amount; i++) {
      const phi = rand() * TAU,
        r = Math.sqrt(rand());
      const kind = i < 225 ? 0 : i < 425 ? 1 : i < 562 ? 2 : 3;
      coords.push(r * cos(phi), rand(), r * sin(phi));
      data.push(rand(), kind, rand());
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    geom.setAttribute("data", new T.Float32BufferAttribute(data, 3));
    const spriteMaterial = new T.ShaderMaterial({
      uniforms: { ...uniforms, atlas: { value: map } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec3 data;
        uniform vec4 season;
        uniform float time,projectScale;
        varying float opacity,spin,kind;
        varying vec3 color;
        void main(){
          float t=time*.19634954;
          kind=data.y;
          float seed=data.x*6.283185;
          float phase=fract(position.y-time*(4.+floor(5.*data.z))/32.);
          float life=smoothstep(0.,.12,phase)*(1.-smoothstep(.82,1.,phase));
          spin=t*(7.+floor(data.z*5.))+seed;
          vec3 p=position;
          float flutter=sin(spin);
          float size=.06+data.x*.102;
          p.xz*=3.+1.9*(1.-phase);
          p.xz+=vec2(.43*sin(4.*t+seed+4.*phase),.36*flutter);
          p.x+=.43*(1.-phase);
          p.y=.14+phase*(4.72+.88*data.x);
          if(kind<.5){
            opacity=life*season.x;
            color=mix(vec3(1.,.52,.64),vec3(1.,.95,.88),data.z);
          } else if(kind<1.5){
            p.y=.36+position.y*1.83+.23*sin(6.*t+seed);
            p.xz=position.xz*4.44+vec2(.33*cos(7.*t+seed),.32*flutter);
            opacity=(.16*season.x+season.y+.22*season.z)*(.57+.43*sin(spin));
            color=vec3(1.,1.,.41);
            size*=2.9;
          } else if(kind<2.5){
            opacity=life*season.z;
            color=mix(vec3(.92,.105,.032),vec3(1.,.85,.07),data.z);
            size*=1.49;
          } else {
            p.xz=position.xz*6.75+vec2(.32*flutter,.3*sin(5.*t+seed));
            p.y=phase*6.33;
            opacity=life*season.w;
            color=vec3(.93,.977,1.);
            size*=.77;
          }
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=size*projectScale/(-mv.z);
          if(opacity<.008)gl_Position=vec4(2.,2.,2.,1.);
        }`,
      fragmentShader: `
        varying float opacity,spin,kind;
        varying vec3 color;
        uniform sampler2D atlas;
        void main(){
          vec2 uv=gl_PointCoord-.5;
          if(mod(kind,2.)<.5){
            uv=mat2(sin(spin),cos(spin),-cos(spin),sin(spin))*uv;
            uv.x/=.2+.8*abs(cos(spin));
          }
          if(max(abs(uv.x),abs(uv.y))>.5)discard;
          vec2 cell=vec2(mod(kind,2.),floor(kind*.5));
          float alpha=texture2D(atlas,(uv+.5+cell)*.5).a;
          gl_FragColor=vec4(color,alpha*opacity);
        }`,
    });
    const air = new T.Points(geom, spriteMaterial);
    air.frustumCulled = false;
    world.add(air);
  }
  Object.assign(ClockArt, { createChase, motes });
})();
