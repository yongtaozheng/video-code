/* A painted distant boat, attached to the sea by one shared waterline. */
window.createSaltBoat = function (T, image, scene, world) {
  const width = 0.67,
    height = 0.67,
    pivotV = 0.87,
    period = 240;
  const map = new T.Texture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  const geometry = new T.PlaneGeometry(width, height, 1, 1);
  // The image's waterline, not its center, is the motion/roll pivot.
  geometry.translate(0, (pivotV - 0.5) * height, 0);
  const vertex = `varying vec2 vUv;varying float pageY;void main(){vUv=uv;pageY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const uniforms = {
    map: { value: map },
    clock: { value: 0 },
    fade: { value: 1 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: vertex,
    fragmentShader: `uniform sampler2D map;uniform float clock;uniform float fade;varying vec2 vUv;varying float pageY;
 void main(){float sail=smoothstep(.3,.9,vUv.y);vec2 uv=vUv+vec2(sin(clock*1.6+vUv.y*12.)*.0015*sail,0.);vec4 paint=texture2D(map,uv);float gray=dot(paint.rgb,vec3(.2126,.7152,.0722));vec3 col=mix(paint.rgb,vec3(gray),.12);col=mix(col,vec3(.36,.56,.54),.07);
 float waterEdge=smoothstep(.122,.142,vUv.y+sin(vUv.x*47.-clock*1.8)*.0015);gl_FragColor=vec4(col,paint.a*waterEdge*fade*.94);
 #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.renderOrder = 2;
  scene.add(mesh);
  const reflectionMaterial = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: vertex,
    fragmentShader: `uniform sampler2D map;uniform float clock;uniform float fade;varying vec2 vUv;varying float pageY;
 void main(){if(pageY<0.)discard;vec2 uv=vUv+vec2(sin(vUv.y*83.-clock*2.1)*.018,0.);vec4 paint=texture2D(map,uv);float gray=dot(paint.rgb,vec3(.2126,.7152,.0722));vec3 col=mix(vec3(gray),vec3(.24,.43,.40),.55);float breaks=.35+.65*smoothstep(-.5,.7,sin(pageY*260.+clock*1.8));float alpha=paint.a*exp(-pageY*6.)*breaks*fade*.14;gl_FragColor=vec4(col,alpha);
 #include <colorspace_fragment>
 }`,
  });
  reflectionMaterial.forceSinglePass = true;
  const reflection = new T.Mesh(geometry, reflectionMaterial);
  reflection.scale.set(1, -0.32, 1);
  reflection.renderOrder = 1;
  scene.add(reflection);
  let state = { x: 0.72, y: 0.405, visible: true, fade: 1 };
  const smooth = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  return {
    update(time) {
      const x = 1.03 - ((time + 74.4) % period) / period,
        y = 0.405 + Math.sin(time * 0.32) * 0.0004,
        fade = smooth((x - 0.404) / 0.03) * (1 - smooth((x - 0.914) / 0.026));
      mesh.visible = reflection.visible = fade > 0.001;
      uniforms.fade.value = fade;
      uniforms.clock.value = time;
      mesh.position.copy(world(x, y, 0.25));
      reflection.position.copy(world(x, y + 0.0004, 0.22));
      const roll = Math.sin(time * 0.46) * 0.0035;
      mesh.rotation.z = roll;
      reflection.rotation.z = -roll * 0.32;
      state = { x, y, visible: mesh.visible, fade };
      return state;
    },
    get status() {
      return {
        ...state,
        style: "painted-watercolor",
        periodSeconds: period,
        waterlinePivot: pivotV,
        reflection: true,
      };
    },
  };
};
