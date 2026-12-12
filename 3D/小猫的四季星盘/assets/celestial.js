(() => {
  "use strict";
  const T = THREE,
    TAU = Math.PI * 2;

  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function texture(size, draw) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    draw(c.getContext("2d"), size);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const haloMap = texture(128, (ctx, n) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [x, a] of [
      [0, 1],
      [0.09, 0.84],
      [0.2, 0.45],
      [0.5, 0.125],
      [1, 0],
    ])
      g.addColorStop(x, "rgba(255,255,255," + a + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, n, n);
  });
  function halo(color, size, opacity) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: haloMap,
        transparent: true,
        blending: T.AdditiveBlending,
        opacity,
        depthWrite: false,
        color,
      }),
    );
    sprite.scale.setScalar(size);
    return sprite;
  }

  function starShape(arcs = 4, waist = 0.32) {
    const s = new T.Shape();
    for (let i = 0; i < 2 * arcs; i++) {
      const a = (i * Math.PI) / arcs;
      const r = i % 2 ? waist : 1;
      const x = Math.sin(a) * r,
        y = Math.cos(a) * r;
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    s.closePath();
    return s;
  }

  // A full-screen star field. Screen coordinates stay independent of the camera
  // fitted to the little clock, including on very tall phones.
  function createSky(scene, uniforms) {
    const rand = random(3908);
    const pixels = new Uint8Array(256 * 256);
    for (let i = 0; i < pixels.length; i++) pixels[i] = rand() * 256;
    const noise = new T.DataTexture(pixels, 256, 256, T.RedFormat);
    noise.wrapS = noise.wrapT = T.RepeatWrapping;
    noise.minFilter = noise.magFilter = T.LinearFilter;
    noise.needsUpdate = true;
    const sky = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { ...uniforms, noiseMap: { value: noise } },
        depthWrite: false,
        depthTest: false,
        vertexShader: `
        varying vec2 vUv;
        void main(){ vUv=uv;gl_Position=vec4(position.xy,1.,1.); }`,
        fragmentShader: `
        varying vec2 vUv;
        uniform vec4 season;
        uniform vec2 view;
        uniform float time;
        uniform sampler2D noiseMap;
        float fbm(vec2 p) {
          float s=0.,f=.50;
          for (int i=0;i<6;i++){
            s+=texture2D(noiseMap,p/256.).r*f;
            p=mat2(1.65,-1.21,1.21,1.65)*p;
            f*=.52;
          }
          return s;
        }
        void main(){
          vec2 p=(vUv-.5)*view/min(view.x,view.y);
          float a=time*.19634954;
          vec2 d=vec2(cos(a),sin(a));
          vec2 q=p+vec2(.0,-.09);
          float n=fbm(q*4.5+3.73+.14*d);
          float b=fbm(q*11.5+n*2.4+7.85+.18*d);
          float h=q.y-.28*q.x-.09*sin(3.8*q.x+1.2)-.42*(n-.5);
          float band=exp(-abs(h)*6.8);
          float band2=exp(-abs(h+.11*n-.18)*13.);
          vec3 tint=mat3(
            vec3(.33,.20,.46),vec3(.06,.40,.44),vec3(.52,.21,.23)
          )*season.xyz+vec3(.09,.27,.53)*season.w;
          vec3 c=vec3(.018,.034,.085);
          c+=vec3(.022,.062,.126)*exp(-1.65*dot(p,p));
          c+=tint*(.11+.21*n)*exp(-2.6*dot(q,q));
          c+=(mix(tint,vec3(.10,.27,.55),n)*band+tint*band2*.56)*
             (.18+3.0*pow(max(0.,b-.27),1.55));
          c+=vec3(.17,.32,.38)*smoothstep(.49,.87,b)*band;
          c*=1.-.52*smoothstep(.22,1.1,length(vUv-.5));
          float grain=texture2D(noiseMap,gl_FragCoord.xy/256.).r-.5;
          gl_FragColor=vec4(c+grain*.011,1.);
        }`,
      }),
    );
    sky.renderOrder = -100;
    sky.frustumCulled = false;
    scene.add(sky);

    const points = [],
      params = [];
    for (let i = 0; i < 3450; i++) {
      const x = rand(),
        y = rand(),
        r = rand();
      points.push(x, y, rand());
      params.push(
        rand() * TAU,
        rand(),
        r > 0.986 ? 6 + rand() * 15 : 0.65 + 3.9 * Math.pow(r, 5),
      );
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geom.setAttribute("params", new T.Float32BufferAttribute(params, 3));
    const stars = new T.Points(
      geom,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
        attribute vec3 params;
        uniform float time;
        uniform vec2 view;
        varying vec3 tint;
        varying float large;
        void main(){
          float a=time*.19634954;
          float t=params.x+a*(3.+floor(position.z*6.));
          vec2 p=position.xy*2.-1.+.011*position.z*vec2(sin(a+params.x),cos(a));
          gl_Position=vec4(p,.99999,1.);
          float k=.75+.25*sin(t);
          large=step(5.,params.z);
          gl_PointSize=max(1.2,params.z*k*min(view.x,view.y)/790.);
          tint=mix(vec3(.49,.72,1.),vec3(1.,.84,.60),params.y)*
            (.22+.78*position.z)*k*(1.+large*.8);
        }`,
        fragmentShader: `
        varying vec3 tint;
        varying float large;
        void main(){
          vec2 q=abs(gl_PointCoord*2.-1.);
          float r=length(q);
          float body=1.-smoothstep(.07,1.,r);
          float rays=exp(-min(q.x,q.y)*20.)*max(0.,1.-r);
          gl_FragColor=vec4(tint,mix(body,body*body*.48+rays,large));
        }`,
      }),
    );
    stars.frustumCulled = false;
    stars.renderOrder = -90;
    scene.add(stars);
  }

  // Curved porcelain and metal surfaces reflect a virtual strip light.
  function metal(profile, kind) {
    const geometry = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      256,
    );
    const mat = new T.ShaderMaterial({
      uniforms: { gold: { value: kind === "gold" ? 1 : 0 } },
      vertexShader: `
        varying vec3 vN,vP;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          vP=p.xyz; vN=normalMatrix*normal;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        varying vec3 vN,vP;
        uniform float gold;
        void main(){
          vec3 n=normalize(vN), r=reflect(normalize(vP),n);
          float bands=pow(abs(sin(r.x*5.+r.y*3.)),8.);
          float edge=pow(1.-max(dot(normalize(-vP),n),0.),3.);
          float key=pow(max(0.,dot(r,normalize(vec3(-.6,.38,.62)))),8.);
          float t=.42+.24*r.y+.23*bands+.68*key+.33*edge;
          vec3 brass=mix(vec3(.32,.13,.04),vec3(1.22,.92,.445),max(t,0.));
          brass+=vec3(.76,.91,1.25)*max(0.,t-.71);
          vec3 enamel=vec3(.046,.08,.16)+vec3(.06,.13,.21)*
            (.22*bands+.8*edge+key+.32*r.y);
          gl_FragColor=vec4(mix(enamel,brass,gold),1.);
        }`,
    });
    return new T.Mesh(geometry, mat);
  }

  function createDial(world) {
    const base = new T.Group();
    world.add(base);
    base.add(
      metal(
        [
          [0, -0.66],
          [4.16, -0.66],
          [4.64, -0.53],
          [4.92, -0.34],
          [5.025, -0.24],
          [5.06, -0.16],
          [5.06, -0.03],
          [5.03, 0.01],
          [4.79, 0.03],
          [0, 0.03],
        ],
        "enamel",
      ),
    );
    for (const [r, y, w] of [
      [5.03, 0, 0.035],
      [5.06, -0.19, 0.024],
      [4.91, -0.34, 0.023],
      [4.61, -0.523, 0.035],
      [4.825, 0.036, 0.028],
    ]) {
      const profile = [];
      for (let i = 0; i <= 12; i++)
        profile.push([
          r + w * Math.cos((i * TAU) / 12),
          y + w * Math.sin((i * TAU) / 12),
        ]);
      base.add(metal(profile, "gold"));
    }
    const gilded = new T.MeshBasicMaterial({ color: 0xf5c885 });
    const marks = new T.InstancedMesh(new T.BoxGeometry(), gilded, 144);
    const marker = new T.Object3D();
    for (let i = 0; i < 144; i++) {
      const a = (TAU * i) / 144;
      marker.position.set(4.953 * Math.sin(a), 0.027, 4.953 * Math.cos(a));
      marker.rotation.y = a;
      marker.scale.set(
        i % 12 === 0 ? 0.047 : 0.015,
        0.018,
        i % 12 === 0 ? 0.14 : i % 3 === 0 ? 0.095 : 0.048,
      );
      marker.updateMatrix();
      marks.setMatrixAt(i, marker.matrix);
    }
    base.add(marks);
    const plate = new T.InstancedMesh(
      new T.ShapeGeometry(starShape(4, 0.39)),
      gilded,
      72,
    );
    for (let i = 0; i < 72; i++) {
      const a = (TAU * i) / 72;
      marker.position.set(5.022 * Math.sin(a), -0.259, 5.022 * Math.cos(a));
      marker.rotation.set(0.61, a, 0, "YXZ");
      marker.scale.set(
        i % 6 === 0 ? 0.106 : 0.02,
        i % 6 === 0 ? 0.082 : 0.019,
        1,
      );
      marker.updateMatrix();
      plate.setMatrixAt(i, marker.matrix);
    }
    base.add(plate);
    // The two orbit lines sit in different planes, slipping behind the clock.
    const orbits = [];
    for (let i = 0; i < 2; i++) {
      const root = new T.Group();
      root.rotation.set(i ? 0.059 : -0.14, 0, i ? 0.124 : -0.219);
      root.position.y = i ? -0.05 : -0.06;
      const r = i ? 5.61 : 6.11;
      const path = Array.from(
        { length: 240 },
        (_, j) =>
          new T.Vector3(
            Math.cos((TAU * j) / 240) * r,
            0,
            Math.sin((TAU * j) / 240) * r,
          ),
      );
      const arc = new T.LineLoop(
        new T.BufferGeometry().setFromPoints(path),
        new T.LineBasicMaterial({
          color: i ? 0xffda92 : 0xb1d6ff,
          opacity: i ? 0.5 : 0.31,
          transparent: true,
          depthWrite: false,
        }),
      );
      root.add(arc);
      const satellite = new T.Group();
      const gem = new T.Mesh(
        new T.SphereGeometry(i ? 0.09 : 0.14, 24, 16),
        new T.MeshStandardMaterial({
          color: i ? 0xffc062 : 0x83d5ec,
          emissive: i ? 0xbc6109 : 0x1d4f8b,
          roughness: 0.36,
        }),
      );
      satellite.add(gem, halo(i ? 0xffba55 : 0x72baff, 1.1, 0.46));
      if (!i) {
        const belt = new T.Mesh(
          new T.RingGeometry(0.18, 0.26, 48),
          new T.MeshBasicMaterial({
            color: 0xffdd9b,
            side: T.DoubleSide,
            transparent: true,
            opacity: 0.9,
          }),
        );
        belt.rotation.set(-1.6, 0.44, 0);
        satellite.add(belt);
      }
      root.add(satellite);
      world.add(root);
      orbits.push({ root, satellite, r });
    }
    return (time, aspect) => {
      const fit = T.MathUtils.smoothstep(aspect, 0.55, 1.32);
      for (let i = 0; i < 2; i++) {
        const a = ((time * TAU) / 32) * (i ? 2 : -1) + (i ? 0.45 : 3.3);
        const { root, satellite, r } = orbits[i];
        root.scale.x = T.MathUtils.lerp(i ? 0.94 : 0.89, 1, fit);
        satellite.position.set(r * Math.cos(a), 0, r * Math.sin(a));
      }
    };
  }
  window.ClockArt = { random, texture, halo, starShape, createSky, createDial };
})();
