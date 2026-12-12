(() => {
  "use strict";
  const T = THREE,
    TAU = Math.PI * 2;

  function height(x, z) {
    const r = Math.hypot(x, z);
    const bank = T.MathUtils.smoothstep(Math.abs(r - 3.53), 0.28, 0.8);
    const edge = 1 - T.MathUtils.smoothstep(r, 4.48, 4.83);
    const ripple =
      0.033 * Math.sin(x * 2.4 + z) * Math.cos(z * 2.5) +
      0.042 * Math.sin(z * 1.5 - x);
    return (
      0.043 +
      edge * (0.053 + bank * (0.058 + ripple + 0.39 * Math.exp(-r * r * 0.21)))
    );
  }

  const common = `
    uniform float time,transition;
    uniform vec4 current,nextSeason;
    uniform vec3 catA,catB,comet,snowball;
    uniform vec4 catDirections;
    varying vec3 vColor;
    float square(float x) {return x*x;}

    // A rippled front travels from the star's landing point to the far bank.
    float distanceFromStar(vec2 xz){
      return length(xz-vec2(-3.675,-.71)) + .12*sin(xz.y*4.5+xz.x*2.)+.1*cos(5.*xz.x);
    }
    vec4 weights(vec2 xz) {
      return mix(current,nextSeason,smoothstep(-1.4,1.4,transition-distanceFromStar(xz)));
    }
    float mottling(vec2 p){
      return .48*sin(p.x*3.-p.y*1.46)*sin(1.4*p.y)+
             .26*cos(p.y*3.2+p.x*.51)+.15*sin(p.x*7.-p.y*5.)+.11*sin(p.y*15.+p.x*11.);
    }
    vec3 fieldColor(vec2 xz, float tip,float seed,vec4 w) {
      float r=length(xz), n=mottling(xz);
      float track=1.-smoothstep(.21,.62,abs(r-3.53)+n*.10);
      vec3 root=vec3(.064,.358,.215)*w.x+vec3(.023,.223,.199)*w.y+
                vec3(.545,.147,.074)*w.z+vec3(.65,.797,.954)*w.w;
      vec3 endColor=vec3(.592,.869,.272)*w.x+vec3(.3,.812,.323)*w.y+
                 vec3(1.,.742,.198)*w.z+vec3(.963,.981,1.)*w.w;
      float light=.215+tip*.71+seed*.21;
      float speckle=sin(64.*xz.x+4.*xz.y)*sin(55.*xz.y)*.026;
      light+=n*.31 + speckle;
      vec3 c=mix(root,endColor,light);
      vec3 pathColor=vec3(.64,.784,.35)*w.x+vec3(.453,.69,.309)*w.y+
                vec3(.983,.704,.342)*w.z+vec3(.703,.825,.956)*w.w;
      c=mix(c,pathColor*(1.+.15*n+speckle),track*.60);
      c*=1.+(.18*tip+seed*.15-.17)*(1.-w.w);
      return c;
    }
    float shadow(vec2 p,vec3 cat,vec2 longAxis) {
      vec2 delta=p-cat.xz;
      vec2 lateral=vec2(-longAxis.y,longAxis.x);
      return exp(-square(dot(delta,longAxis)*2.12)-square(dot(delta,lateral)*4.23))
             *(.69-min(.45,cat.y*.65));
    }
    vec3 lightAt(vec3 color,vec2 p, vec4 w){
      float d=length(p);
      float shade=exp(-.30*dot(p-vec2(.55,-.46),p-vec2(.55,-.46)));
      float spots=.75+.25*sin(p.x*6.-p.y)*cos(p.y*4.+sin(time*.7854));
      color*=1.-(.42-.22*w.w)*spots*shade;
      color*=1.-.61*exp(-5.*square(length(p+vec2(0.,.32))));
      color*=1.-.27*smoothstep(4.43,4.91,d);
      float backlight=(1.-smoothstep(-3.,1.,p.y))*.22;
      color*=mix(vec3(.86,.88,.995),vec3(1.04,1.,.974),clamp(.45-.1*p.x+backlight,0.,1.));
      color*=1.-shadow(p,catA,catDirections.xy)-shadow(p,catB,catDirections.zw);
      color*=1.-.44*snowball.z*exp(-17.*square(length(p-snowball.xy)));
      color*=1.-.32*(1.-w.x)*exp(-6.*square(length(p-vec2(-1.94,1.25))));
      float gleam=exp(-square((transition-distanceFromStar(p))*1.85));
      color+=vec3(1.,.78,.31)*(.314*gleam+.48*exp(-2.8*square(length(p-comet.xz)))/(1.+comet.y));
      return color;
    }`;
  const fragmentShader = `
    varying vec3 vColor;
    void main(){ gl_FragColor=vec4(vColor,1.); }`;
  function terrain(world, uniforms) {
    const geo = new T.RingGeometry(0.001, 4.84, 216, 88);
    const ps = geo.attributes.position;
    for (let i = 0; i < ps.count; i++) {
      const x = ps.getX(i),
        z = -ps.getY(i);
      ps.setXYZ(i, x, height(x, z), z);
    }
    const surface = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms,
        vertexShader:
          common +
          `
        void main(){
          vec4 w=weights(position.xz);
          vColor=lightAt(fieldColor(position.xz,.05,0.,w),position.xz,w);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader,
      }),
    );
    world.add(surface);
  }

  function batch(world, uniforms, positions, indices, attributes, code) {
    const geo = new T.InstancedBufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    for (const [name, values] of Object.entries(attributes))
      geo.setAttribute(
        name,
        new T.InstancedBufferAttribute(new Float32Array(values), 3),
      );
    const mesh = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms,
        vertexShader: common + code,
        fragmentShader,
        side: T.DoubleSide,
      }),
    );
    mesh.frustumCulled = false;
    world.add(mesh);
  }

  function grass(world, uniforms, rand) {
    const origin = [],
      details = [];
    const count = innerWidth < 700 ? 62000 : 105000;
    for (let i = 0; i < count; i++) {
      const a = TAU * rand(),
        r = 4.81 * Math.sqrt(rand());
      const x = r * Math.cos(a),
        z = r * Math.sin(a);
      const factor = T.MathUtils.smoothstep(Math.abs(r - 3.53), 0.22, 0.7);
      const h =
        (0.055 + 0.18 * factor) *
        (0.4 + 0.85 * rand()) *
        (0.84 + 0.21 * Math.sin(x * 4 + z * 3)) *
        (1 - 0.64 * T.MathUtils.smoothstep(r, 4.59, 4.81));
      origin.push(x, height(x, z) - 0.009, z);
      details.push(h, rand() * TAU, rand() - 0.5);
    }
    batch(
      world,
      uniforms,
      [-1, 0, 0, 1, 0, 0, -0.68, 0.53, 0, 0.68, 0.53, 0, 0, 1, 0],
      [0, 1, 2, 1, 3, 2, 2, 3, 4],
      { origin, details },
      `
      attribute vec3 origin,details;
      void main(){
        vec2 p=origin.xz;
        vec4 w=weights(p);
        float t=position.y;
        float h=details.x*(1.-w.w*.952);
        float a=time*.19634954;
        float wind=sin(9.*a+2.1*p.x+1.4*p.y)+.59*sin(16.*a+4.3*p.y-3.*p.x);
        vec2 direction=vec2(cos(details.y),sin(details.y));
        vec2 bend=vec2(.18+.235*wind,.067*wind)+direction*.52;
        float nearA=exp(-6.*square(length(p-catA.xz)));
        float nearB=exp(-6.*square(length(p-catB.xz)));
        bend+=2.*((p-catA.xz)*nearA+(p-catB.xz)*nearB);
        vec3 q=origin;
        q.y+=h*t*(1.-.32*(nearA+nearB));
        q.xz+=direction.yx*vec2(-1.,1.)*(.009+h*.042)*position.x + bend*t*t*h;
        vColor=lightAt(fieldColor(p,t,details.z,w),p,w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    );
  }
  function wildflowers(world, uniforms, rand) {
    const positions = [],
      ids = [],
      origin = [],
      style = [];
    function triangle(a, b, c) {
      ids.push(a, b, c);
    }
    function ellipse(x, y, a, len, width, kind) {
      const k = positions.length / 3;
      positions.push(x, y, kind);
      for (let i = 0; i < 8; i++) {
        const dx = len * Math.cos((i * TAU) / 8),
          dy = width * Math.sin((i * TAU) / 8);
        positions.push(
          x + dx * Math.cos(a) - dy * Math.sin(a),
          y + dx * Math.sin(a) + dy * Math.cos(a),
          kind,
        );
        triangle(k, k + 1 + i, k + 1 + ((i + 1) % 8));
      }
    }
    positions.push(-0.018, -1, 0, 0.018, -1, 0, 0.012, 0, 0, -0.012, 0, 0);
    ids.push(0, 1, 2, 0, 2, 3);
    ellipse(-0.13, -0.45, -0.63, 0.21, 0.07, 0);
    ellipse(0.12, -0.63, 0.63, 0.21, 0.063, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5;
      ellipse(0.145 * Math.cos(a), 0.145 * Math.sin(a), a, 0.119, 0.089, 1);
    }
    ellipse(0, 0, 0, 0.105, 0.105, 2);
    for (let i = 0; i < 218; i++) {
      const a = rand() * TAU,
        r = rand() < 0.48 ? 4.23 + rand() * 0.45 : 0.55 + rand() * 2.22;
      const tone = rand();
      for (let j = 0; j < 2 + rand() * 5; j++) {
        const x = r * Math.sin(a) + (rand() - 0.5) * 0.63,
          z = r * Math.cos(a) + (rand() - 0.5) * 0.63,
          rr = Math.hypot(x, z);
        if (
          rr > 4.72 ||
          Math.abs(rr - 3.53) < 0.57 ||
          Math.hypot(x + 1.94, z - 1.25) < 0.46
        )
          continue;
        origin.push(x, height(x, z), z);
        style.push(
          0.135 + rand() ** 2 * 0.179,
          rand() * TAU,
          tone * 0.86 + 0.14 * rand(),
        );
      }
    }
    batch(
      world,
      uniforms,
      positions,
      ids,
      { origin, style },
      `
      attribute vec3 origin,style;
      void main(){
        vec4 w=weights(origin.xz);
        float h=style.x*(w.x+w.y*(.33+.55*step(.33,style.z))+.44*w.z);
        float a=time*.19634954;
        vec2 p=origin.xz;
        vec2 xy=position.xy;
        float spin=style.y+sin(a*7.+p.y*3.)*.18;
        float sway=.18*sin(9.*a+2.1*p.x+1.4*p.y)+.10*sin(16.*a+4.3*p.y-3.*p.x);
        vec3 q=origin;
        vec3 c=vec3(.255,.53,.171);
        if(position.z>.5) {
          xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*xy;
          float k=style.z;
          vec3 spring=k<.34?vec3(1.,.48,.64):k<.47?vec3(1.,.834,.23):vec3(1.,.985,.867);
          vec3 summer=k<.4?vec3(.66,.67,1.):k<.76?vec3(1.,.825,.167):vec3(.94,.98,1.);
          c=position.z>1.5?vec3(1.,.64,.075):(spring*w.x+summer*w.y+vec3(1.,.60,.105)*w.z)/max(.01,1.-w.w);
          q.z+=h*(-xy.y*.72+.042*position.z);
          xy.y*=.68;
        }
        q.y+=h*(1.+xy.y);
        q.x+=h*(xy.x+sway*(position.z>.5?1.:1.+xy.y));
        vColor=lightAt(c*(.92+.15*cos(style.y)),origin.xz,w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
      }`,
    );
  }
  // Small clusters rather than a uniform carpet: red maple leaves collect
  // in hollows before the winter snow settles into the same banks.
  function banks(world, uniforms, rand) {
    const snow = [],
      rocks = [],
      fallen = [],
      turn = [];
    for (let i = 0; i < 52; i++) {
      const a = TAU * rand(),
        r = i < 28 ? 4.26 + rand() * 0.2 : 0.52 + rand() * 1.96;
      const cx = r * Math.sin(a),
        cz = r * Math.cos(a);
      if (Math.hypot(cx + 1.94, cz - 1.25) < 0.86) continue;
      for (let j = 0; j < 5; j++) {
        const x = cx + (rand() - 0.5) * 0.59,
          z = cz + (rand() - 0.5) * 0.42;
        const size = 0.072 + rand() ** 2 * 0.245;
        snow.push(x, height(x, z) - size * 0.145, z);
        rocks.push(size, 0.36 + rand() * 0.38, 0.64 + 0.39 * rand());
      }
      for (let j = 0; j < 12; j++) {
        const x = cx + (rand() - 0.5),
          z = cz + (rand() - 0.5);
        const d = Math.hypot(x, z);
        if (d > 4.78 || Math.abs(d - 3.53) < 0.48) continue;
        fallen.push(x, height(x, z) + 0.12, z);
        turn.push(0.053 + rand() * 0.103, rand() * TAU, rand());
      }
    }
    const mound = new T.SphereGeometry(1, 12, 7);
    batch(
      world,
      uniforms,
      mound.attributes.position.array,
      mound.index,
      { origin: snow, detail: rocks },
      `
      attribute vec3 origin,detail;
      void main(){
        vec4 w=weights(origin.xz);
        vec3 p=origin+vec3(1.19,detail.y,detail.z)*detail.x*position*smoothstep(.12,.91,w.w);
        vec3 normal=normalize(position/vec3(1.19,detail.y,detail.z));
        float l=dot(normal,normalize(vec3(-.78,.8,.25)))*.53+.51;
        vec3 c=mix(vec3(.54,.68,.885),vec3(.993,.986,1.),l);
        vColor=c*(.86+.14*smoothstep(0.,.77,position.y));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    );
    const blades = [0, 0, 0],
      index = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10,
        r = i % 2 ? 0.42 : 1;
      blades.push(Math.sin(a) * r, 1 + 0.4 * Math.cos(a), Math.cos(a) * r);
      index.push(0, i + 1, ((i + 1) % 10) + 1);
    }
    batch(
      world,
      uniforms,
      blades,
      index,
      { origin: fallen, detail: turn },
      `
      attribute vec3 origin,detail;
      void main(){
        vec4 w=weights(origin.xz);
        vec3 f=position;
        f.y*=.39;
        float a=detail.y+.16*sin(1.57079633*time+detail.y);
        f.xz=mat2(sin(a),cos(a),-cos(a),sin(a))*f.xz;
        vec3 p=origin+detail.x*f*w.z;
        p.y-=.126*(1.-w.z);
        vec3 c=mix(vec3(.84,.082,.018),vec3(1.,.66,.067),detail.z);
        vColor=lightAt(c*(.84+.21*position.y),origin.xz,w);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    );
  }

  function dew(world, uniforms, rand) {
    const points = [];
    for (let i = 0; i < 2600; i++) {
      const a = TAU * rand(),
        r = 4.72 * Math.sqrt(rand());
      if (Math.abs(r - 3.53) < 0.56) continue;
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r;
      points.push(x, height(x, z), z);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    const dew = new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          common +
          `
        uniform float projectScale;
        void main(){
          vec4 w=weights(position.xz);
          float seed=fract(position.x*35.+position.z*178.);
          float k=sin(1.57079633*time+position.x*19.+position.z*31.);
          float flash=smoothstep(.37,1.,k)*seed;
          vec3 p=position+vec3(0.,(.10+.126*seed)*(1.-.77*w.w),0.);
          p.x+=.056*sin(1.76714587*time+2.1*p.x+1.4*p.z);
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=max(1.,projectScale*(.012+.042*flash)/-mv.z);
          vColor=mix(vec3(1.,1.,.69),vec3(.82,.93,1.),w.w)*(.115+.73*flash);
        }`,
        fragmentShader: `
        varying vec3 vColor;
        void main(){
          float r=length(gl_PointCoord-.5);
          gl_FragColor=vec4(vColor,1.-smoothstep(.065,.5,r));
        }`,
      }),
    );
    world.add(dew);
  }

  function createMeadow(world, uniforms) {
    const rand = ClockArt.random(1484);
    terrain(world, uniforms);
    grass(world, uniforms, rand);
    wildflowers(world, uniforms, rand);
    banks(world, uniforms, rand);
    dew(world, uniforms, rand);
  }
  Object.assign(ClockArt, { createMeadow, height });
})();
