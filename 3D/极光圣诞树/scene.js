"use strict";

const stage = document.querySelector("#stage");
const sky = document.querySelector("#sky");
const land = document.querySelector("#land");
const gallery = document.querySelector("#photos");
const postcard = document.querySelector("#postcard");
const skyContext = sky.getContext("2d");
const landContext = land.getContext("2d");
const TAU = Math.PI * 2;
const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));

function randomFrom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function gradient(context, x, y, radius, stops) {
  const paint = context.createRadialGradient(x, y, 0, x, y, radius);
  for (const [offset, color] of stops) paint.addColorStop(offset, color);
  return paint;
}

function polygon(context, points, color) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.closePath();
  context.fill();
}

const stars = [];
{
  const random = randomFrom(70);
  for (let index = 0; index < 310; index++) {
    stars.push([random(), random() * 0.68, random(), random()]);
  }
}

const nightSky = document.createElement("canvas");
nightSky.width = 0;
const aurora = document.createElement("canvas");
const auroraContext = aurora.getContext("2d");
const skyDepth = 0.6;

function drawNight(width, height) {
  nightSky.width = width;
  nightSky.height = height;
  const context = nightSky.getContext("2d");
  const night = context.createLinearGradient(0, 0, width * 0.52, height);
  night.addColorStop(0, "#030a1b");
  night.addColorStop(0.46, "#0a2037");
  night.addColorStop(0.76, "#21495d");
  night.addColorStop(1, "#102334");
  context.fillStyle = night;
  context.fillRect(0, 0, width, height);

  const moonX = width * 0.88;
  const moonY = height * 0.15;
  const moonRadius = Math.max(6, Math.min(height, width) * 0.014);
  context.fillStyle = gradient(context, moonX, moonY, moonRadius * 5, [
    [0, "#b0e9ff42"],
    [1, "#a4dfff00"],
  ]);
  context.fillRect(moonX - moonRadius * 5, moonY - moonRadius * 5, moonRadius * 10, moonRadius * 10);
  context.fillStyle = "#cbeef5";
  context.beginPath();
  context.arc(moonX, moonY, moonRadius, -1.2, 2.6);
  context.quadraticCurveTo(
    moonX + moonRadius * 0.12,
    moonY + moonRadius * 0.68,
    moonX + moonRadius * Math.cos(-1.2),
    moonY + moonRadius * Math.sin(-1.2),
  );
  context.fill();

  for (const [x, y, size, brightness] of stars) {
    context.fillStyle = `rgba(211, 236, 249, ${0.19 + brightness * 0.56})`;
    context.fillRect(x * width, y * height, 0.55 + size * 1.65, 0.55 + size * 1.65);
  }
}

function smoothCurve(samples, t) {
  const position = clamp(t, 0, 1) * (samples.length - 1);
  const index = Math.min(samples.length - 2, Math.floor(position));
  const fraction = position - index;
  const a = samples[index];
  const b = samples[index + 1];
  const slopeA = (b - samples[Math.max(0, index - 1)]) / 2;
  const slopeB = (samples[Math.min(samples.length - 1, index + 2)] - a) / 2;
  return (
    a +
    fraction *
      (slopeA + fraction * (3 * (b - a) - 2 * slopeA - slopeB + fraction * (2 * (a - b) + slopeA + slopeB)))
  );
}

const auroraProfiles = [
  {
    edge: [0.15, 0.17, 0.3, 0.46, 0.48, 0.32, 0.21, 0.28],
    weight: [0.03, 0.23, 0.47, 0.34, 0.59, 0.64, 0.45, 0.11],
    scale: 0.25,
    lean: -0.38,
    speed: -0.74,
    seed: 103,
    tint: [91, 112, 239],
    upper: [132, 89, 221],
  },
  {
    edge: [0.65, 0.54, 0.36, 0.43, 0.63, 0.66, 0.47, 0.36, 0.45],
    weight: [0.72, 0.95, 0.66, 0.44, 0.66, 0.55, 0.83, 0.75, 0.32],
    scale: 0.28,
    lean: 0.31,
    speed: 1,
    seed: 221,
    tint: [81, 237, 170],
    upper: [31, 131, 156],
  },
  {
    edge: [0.91, 0.93, 0.83, 0.72, 0.71, 0.81, 0.82, 0.68, 0.65],
    weight: [0.02, 0.06, 0.28, 0.33, 0.13, 0.24, 0.45, 0.29, 0.09],
    scale: 0.16,
    lean: 0.18,
    speed: 0.45,
    seed: 315,
    tint: [74, 184, 178],
    upper: [55, 125, 184],
  },
].map((profile) => {
  const random = randomFrom(profile.seed);
  const folds = Array.from({ length: 35 }, random);
  const filaments = Array.from({ length: 151 }, random);
  const palette = new Float32Array(256 * 3);
  // The lower edge carries most of the color. The upper veil falls off gradually.
  for (let index = 0; index < 256; index++) {
    const height = (index / 255) * 1.34 - 0.22;
    const rim = 0.37 * Math.exp(-((height - 0.055) ** 2) / 0.005);
    const skirt = 0.15 * Math.exp(-((height - 0.1) ** 2) / 0.039);
    const veil = 0.32 * Math.exp(-((height - 0.35) ** 2) / 0.14);
    const fade = Math.min(1, (height + 0.22) / 0.19, (1.12 - height) / 0.45);
    for (let channel = 0; channel < 3; channel++) {
      palette[index * 3 + channel] =
        (profile.tint[channel] * (rim + skirt) + profile.upper[channel] * veil) * fade;
    }
  }
  return { ...profile, folds, filaments, palette };
});
let auroraImage;

function drawAurora(time, width, height) {
  const imageWidth = Math.min(720, width);
  const imageHeight = clamp(Math.round(height * skyDepth), 1, 355);
  if (!auroraImage || aurora.width !== imageWidth || aurora.height !== imageHeight) {
    aurora.width = imageWidth;
    aurora.height = imageHeight;
    auroraImage = auroraContext.createImageData(imageWidth, imageHeight);
  }
  const pixels = auroraImage.data;
  pixels.fill(0);
  for (let index = 3; index < pixels.length; index += 4) pixels[index] = 255;

  const framing = clamp(width / height, 0.58, 1);
  const verticalSpread = 0.47 + 0.53 * framing;
  for (const { edge, weight, scale, lean, speed, seed, folds, filaments, palette } of auroraProfiles) {
    const phase = time * speed;
    const slope = lean * Math.min(1, imageWidth / imageHeight);
    const centerRow = imageHeight * 0.48;
    const margin = Math.ceil(imageHeight * Math.abs(slope));
    // Tilt the rays with the curtain and sample past the edges so the folds can flow offscreen.
    for (let column = -margin; column < imageWidth + margin; column++) {
      const x = 0.49 + (column / Math.max(1, imageWidth - 1) - 0.5) * framing;
      const position = x + 0.018 * Math.sin(phase * 0.56 + x * 5 + seed);
      const curl = smoothCurve(folds, position + 0.011 * Math.sin(phase * 0.69 + 2.3 * x));
      const filament = smoothCurve(filaments, position - 0.009 * Math.sin(phase * 0.76 + x * 6));
      const y =
        (0.52 + (smoothCurve(edge, position) - 0.52) * verticalSpread + (curl - 0.5) * 0.037) * imageHeight;
      const length = scale * (0.68 + curl * 0.5 + filament * 0.12) * imageHeight;
      const intensity = Math.max(0, smoothCurve(weight, x)) * (0.63 + curl * 0.48 + filament * 0.18);
      const top = Math.max(0, Math.ceil(y - length * 1.12));
      const bottom = Math.min(imageHeight - 1, Math.floor(y + length * 0.22));
      for (let row = top; row <= bottom; row++) {
        const pixelX = column + Math.round((centerRow - row) * slope);
        if (pixelX < 0 || pixelX >= imageWidth) continue;
        const shade = Math.floor(((y - row) / length + 0.22) * (255 / 1.34)) * 3;
        const index = (row * imageWidth + pixelX) * 4;
        pixels[index] += palette[shade] * intensity;
        pixels[index + 1] += palette[shade + 1] * intensity;
        pixels[index + 2] += palette[shade + 2] * intensity;
      }
    }
  }
  auroraContext.putImageData(auroraImage, 0, 0);
}

function drawSky(time) {
  const { width, height } = sky;
  if (nightSky.width !== width || nightSky.height !== height) drawNight(width, height);
  drawAurora(time, width, height);
  skyContext.drawImage(nightSky, 0, 0);
  skyContext.globalCompositeOperation = "screen";
  skyContext.drawImage(aurora, 0, 0, width, height * skyDepth);
  skyContext.globalCompositeOperation = "source-over";
}

function mountainRange(context, width, height, horizon, seed, colors, scale) {
  const random = randomFrom(seed);
  let previous = [-width * 0.15, horizon];
  for (let index = 0; index < 12; index++) {
    const span = width / 10;
    const end = [previous[0] + span * (0.87 + random() * 0.48), horizon - height * random() * 0.038];
    const peak = [
      previous[0] + (end[0] - previous[0]) * (0.32 + random() * 0.42),
      horizon - height * (0.08 + random() * 0.14) * scale,
    ];
    const foot = [peak[0] + span * 0.19, horizon + height * 0.03];
    const rise = horizon - peak[1];
    const shoulder = [peak[0] - span * 0.16, peak[1] + rise * 0.54];
    polygon(
      context,
      [
        previous,
        shoulder,
        peak,
        end,
        [end[0], horizon + height * 0.1],
        [previous[0], horizon + height * 0.1],
      ],
      colors[0],
    );
    polygon(context, [peak, end, [end[0], foot[1]], foot], colors[1]);
    polygon(
      context,
      [
        peak,
        [peak[0] + span * 0.24, peak[1] + rise * 0.44],
        [peak[0] + span * 0.055, peak[1] + rise * 0.33],
        [peak[0] - span * 0.018, peak[1] + rise * 0.47],
        [peak[0] - span * 0.07, peak[1] + rise * 0.28],
        shoulder,
      ],
      colors[2],
    );
    previous = end;
  }
}

function pine(context, x, y, size, color) {
  const stem = size * 0.27;
  polygon(
    context,
    [
      [x, y - size],
      [x + stem * 0.59, y - size * 0.58],
      [x + stem * 0.31, y - size * 0.61],
      [x + stem * 0.91, y - size * 0.27],
      [x + stem * 0.55, y - size * 0.31],
      [x + stem, y - size * 0.06],
      [x + stem * 0.13, y],
      [x - stem * 0.13, y],
      [x - stem, y - size * 0.08],
      [x - stem * 0.55, y - size * 0.32],
      [x - stem * 0.87, y - size * 0.29],
      [x - stem * 0.31, y - size * 0.61],
      [x - stem * 0.6, y - size * 0.57],
    ],
    color,
  );
}

function drawLand() {
  const width = land.width;
  const height = land.height;
  const context = landContext;
  const horizon = height * 0.64;
  const random = randomFrom(383);
  context.clearRect(0, 0, width, height);
  mountainRange(
    context,
    width,
    height,
    horizon - height * 0.016,
    36,
    ["#29566e", "#183b58", "#528395"],
    1.04,
  );
  mountainRange(
    context,
    width,
    height,
    horizon + height * 0.042,
    91,
    ["#193d54", "#102c44", "#397389"],
    0.69,
  );

  const ground = context.createLinearGradient(0, horizon, 0, height);
  ground.addColorStop(0, "#294e61");
  ground.addColorStop(0.56, "#193647");
  ground.addColorStop(1, "#091b2c");
  context.fillStyle = ground;
  context.fillRect(0, horizon, width, height - horizon);
  for (let index = 0; index < 600; index++) {
    const depth = random() ** 1.8;
    context.fillStyle = index % 3 ? "#6594a319" : "#07152524";
    context.fillRect(
      random() * width,
      horizon + depth * (height - horizon),
      (1 + depth * 10) * (1 + random() * 9),
      0.5 + depth * 1.6,
    );
  }
  for (let index = 0; index < 220; index++) {
    const foreground = index > 150;
    const size = height * ((foreground ? 0.025 : 0.014) + random() ** 2 * 0.058);
    pine(
      context,
      random() * width,
      horizon + height * (foreground ? 0.049 : 0.018) * random(),
      size,
      foreground ? "#102d3c" : "#244658",
    );
  }

  const vignette = gradient(context, width * 0.55, height * 0.68, Math.max(width, height) * 0.68, [
    [0.48, "#040d1b00"],
    [1, "#030b18a9"],
  ]);
  context.globalCompositeOperation = "source-atop";
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "source-over";
}

function buildScene() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute("aria-hidden", "true");
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 110);
  const tree = new THREE.Group();
  scene.add(tree, new THREE.HemisphereLight(0xd6eeff, 0x395344, 2.05));
  const key = new THREE.DirectionalLight(0xffd8a1, 2.2);
  key.position.set(3, 6, 5);
  const rim = new THREE.DirectionalLight(0x61bbec, 1.4);
  rim.position.set(-5, 4, -7);
  scene.add(key, rim);

  const random = randomFrom(2425);
  const vector = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const time = { value: 0 };
  const screenHeight = { value: 1 };
  const scatter = { value: 0 };
  const flight = { value: 0 };
  const flightAngle = Math.PI * 0.42;
  const flightTurns = 5.8;
  const flightStart = 0.19;
  const starHeight = 7.3;
  const flightRise = starHeight - flightStart;
  const turnRise = flightRise / flightTurns;
  const openingShader = `
    uniform float flight;
    float distanceFromReveal(vec3 treePosition) {
      if (flight >= 1.0) return 2.0;
      vec2 fromAxis = treePosition.xz - vec2(0.0, 0.05);
      float angle = atan(fromAxis.y, fromAxis.x + 0.00001);
      float levelTurn = (treePosition.y - ${flightStart}) / ${turnRise};
      // Pick the first crossing at this height so an earlier turn stays revealed.
      float angleTurn = (angle - ${flightAngle}) / ${TAU};
      float crossing = levelTurn + fract(angleTurn - levelTurn);
      float surface = smoothstep(0.12, 0.65, length(fromAxis));
      float arrivalTurn = mix(levelTurn, crossing, surface);
      return (flight * ${flightTurns} - arrivalTurn) * ${turnRise};
    }
  `;
  const scatterShader = `
    uniform float scatter;
    vec3 burstOffset(vec3 anchor) {
      vec3 relative = anchor - vec3(0.0, 3.35, 0.0);
      float variation = fract(sin(dot(anchor, vec3(19.4, 37.7, 11.8))) * 17358.49);
      vec3 radial = normalize(relative * vec3(1.55, 0.85, 1.45) + vec3(0.01, 0.02, 0.01));
      vec3 tangent = vec3(-radial.z, 0.0, radial.x);
      return scatter * (radial * (1.6 + variation * 3.0) + tangent * (variation - 0.45) * 2.7
        + vec3(0.0, 0.65 - variation * scatter * 1.2, 0.0));
    }
  `;
  const treeHeight = 6.55;
  const treeBottom = 0.43;
  const crownRadius = (height, angle) => {
    const t = clamp((height - treeBottom) / treeHeight, 0, 1);
    return (
      (2.34 * (1 - t) ** 1.09 + 0.085) *
      (0.91 + 0.14 * Math.cos(t * TAU * 12 + 0.6) + 0.032 * Math.sin(angle * 7 + t * 10))
    );
  };

  function revealMaterial(material, positionExpression, program) {
    const compile = material.onBeforeCompile;
    material.onBeforeCompile = (shader) => {
      compile(shader);
      shader.uniforms.flight = flight;
      shader.vertexShader =
        "varying vec3 treePosition;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          treePosition = ${positionExpression};
        `,
        );
      shader.fragmentShader =
        openingShader +
        "varying vec3 treePosition;\n" +
        shader.fragmentShader
          .replace(
            "#include <clipping_planes_fragment>",
            `
          #include <clipping_planes_fragment>
          float revealDistance = distanceFromReveal(treePosition);
          if (revealDistance < 0.0) discard;
        `,
          )
          .replace(
            "#include <opaque_fragment>",
            `#include <opaque_fragment>
          float revealEdge = 1.0 - smoothstep(0.0, 0.23, revealDistance);
          gl_FragColor.rgb *= 1.0 + vec3(0.68, 0.32, 0.06) * revealEdge;
        `,
          );
    };
    material.customProgramCacheKey = () => program;
    return material;
  }

  function burstMaterial(material, instanced = false) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.scatter = scatter;
      shader.vertexShader =
        scatterShader +
        (instanced ? "" : "attribute vec3 branchAnchor;\n") +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
          ${
            instanced
              ? `
            vec3 offset = burstOffset(instanceMatrix[3].xyz);
            vec3 axisX = instanceMatrix[0].xyz;
            vec3 axisY = instanceMatrix[1].xyz;
            vec3 axisZ = instanceMatrix[2].xyz;
            transformed += vec3(dot(offset, axisX) / dot(axisX, axisX),
              dot(offset, axisY) / dot(axisY, axisY), dot(offset, axisZ) / dot(axisZ, axisZ));
          `
              : "transformed += burstOffset(branchAnchor);"
          }
          #include <project_vertex>
        `,
        );
    };
    return revealMaterial(
      material,
      instanced
        ? "instanceMatrix[3].xyz"
        : "vec3(branchAnchor.x, mix(branchAnchor.y, position.y, 0.25), branchAnchor.z)",
      instanced ? "burst-instance" : "burst-branch",
    );
  }

  function instances(geometry, material, records, bursts = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, records.length);
    records.forEach(({ position, size, rotation = 0, tint = 0xffffff }, index) => {
      dummy.position.set(...position);
      dummy.scale.set(...size);
      dummy.rotation.set(0, rotation, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, color.set(tint));
    });
    mesh.frustumCulled = !bursts;
    tree.add(mesh);
  }

  const foliageVertices = [];
  const foliageColors = [];
  const foliageAnchors = [];
  const needleVertices = [];
  const needleColors = [];
  const needleAnchors = [];
  const snowVertices = [];
  const snowColors = [];
  const snowNormals = [];
  const snowAnchors = [];
  const snowIndices = [];
  const snowRandom = randomFrom(641);
  const snowShape = new THREE.SphereGeometry(1, 16, 10);
  const snowShapePosition = snowShape.getAttribute("position");
  const powderRandom = randomFrom(1753);
  const powderPositions = [];
  const powderAnchors = [];
  const powderMotion = [];
  const greens = [0x104033, 0x174d38, 0x225b3e, 0x2c6243, 0x36734d, 0x386e4c, 0x53805a];
  for (let layer = 0; layer < 29; layer++) {
    const level = treeBottom + treeHeight * (layer / 29);
    const branchCount = Math.round(34 - layer * 0.75);
    for (let branch = 0; branch < branchCount; branch++) {
      const angle = (branch / branchCount) * TAU + layer * 0.72 + (random() - 0.5) * 0.25;
      const y = level + (random() - 0.5) * 0.2;
      const radius = crownRadius(y, angle) * (0.81 + random() * 0.23);
      const width = Math.max(0.062, radius * (0.12 + random() * 0.065));
      const lift = 0.16 + random() * 0.22;
      const point = (out, side, up) => [
        Math.cos(angle) * out - Math.sin(angle) * side,
        y + up,
        Math.sin(angle) * out + Math.cos(angle) * side,
      ];
      const root = point(radius * 0.12, 0, lift * 1.06);
      const middle = point(radius * 0.57, 0, lift);
      const left = point(radius * 0.63, width, -0.12);
      const right = point(radius * 0.63, -width, -0.12);
      const tip = point(radius, 0, -0.035 + random() * 0.14);
      const faces = [
        [root, left, middle],
        [root, middle, right],
        [middle, left, tip],
        [middle, tip, right],
        [root, right, tip],
        [root, tip, left],
      ];
      const tint = greens[Math.floor(random() * greens.length)];
      for (const face of faces) {
        foliageVertices.push(...face[0], ...face[1], ...face[2]);
        const faceColor = color.set(tint).multiplyScalar(0.59 + random() * 0.42);
        for (let corner = 0; corner < 3; corner++) {
          foliageColors.push(faceColor.r, faceColor.g, faceColor.b);
          foliageAnchors.push(...middle);
        }
      }
      const snowPocket = Math.sin(layer * 1.12 + angle * 2.5) * Math.cos(angle * 4.3 - layer * 0.24);
      const holdsSnow = snowRandom() < 0.43 + snowPocket * 0.17;
      if (holdsSnow) {
        const lowerCanopy = clamp((y - treeBottom) / 0.9, 0, 1);
        const center = radius * (0.63 + lowerCanopy * 0.12 + snowRandom() * 0.12);
        const length = Math.max(0.064, radius * (0.2 + snowRandom() * 0.11));
        const breadth = width * (0.87 + snowRandom() * 0.43);
        const depth = Math.min(0.145, 0.074 + radius * 0.037) * (0.79 + snowRandom() * 0.38);
        const bias = (snowRandom() - 0.5) * width * 0.55;
        const phase = snowRandom() * TAU;
        const bed = Math.max(0.1, lift * 0.52);
        const slope = -Math.min(0.4, (lift - tip[1] + y) / (radius * 0.78));
        const firstVertex = snowVertices.length / 3;
        const snowTint = 0.78 + snowRandom() * 0.16;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        // Overlapping, closed mounds give the snow a rounded lip along the sprigs.
        for (let index = 0; index < snowShapePosition.count; index++) {
          const radial = snowShapePosition.getX(index);
          const up = snowShapePosition.getY(index);
          const lateral = snowShapePosition.getZ(index);
          const profile = Math.atan2(lateral, radial);
          const scallop =
            1 + (1 - up * up) * (0.15 * Math.cos(profile * 3 + phase) + 0.07 * Math.sin(profile * 5 - phase));
          const out = radial * length * scallop;
          const side = bias + lateral * breadth * scallop;
          const height = bed + slope * out + up * depth * (up < 0 ? 0.65 : 1);
          snowVertices.push(...point(center + out, side, height));
          const vertical = up / (depth * (up < 0 ? 0.65 : 1));
          const nx = radial / length - slope * vertical;
          const nz = lateral / breadth;
          vector.set(cos * nx - sin * nz, vertical, sin * nx + cos * nz).normalize();
          snowNormals.push(vector.x, vector.y, vector.z);
          const shade = snowTint * (0.87 + up * 0.1 + 0.03 * Math.sin(profile * 2 + phase) * (1 - up * up));
          snowColors.push(shade * 0.84, shade * 0.89, shade * 0.96);
          snowAnchors.push(...middle);
        }
        for (const index of snowShape.index.array) snowIndices.push(firstVertex + index);

        for (let index = 0; index < 12; index++) {
          const local = firstVertex + Math.floor(powderRandom() * snowShapePosition.count);
          const azimuth = angle + (powderRandom() - 0.5) * 3.8;
          const drift = 0.12 + powderRandom() ** 1.4 * 1.62;
          powderPositions.push(
            snowVertices[local * 3],
            snowVertices[local * 3 + 1],
            snowVertices[local * 3 + 2],
          );
          powderAnchors.push(...middle);
          powderMotion.push(
            Math.cos(azimuth) * drift,
            (powderRandom() - 0.39) * 1.48,
            Math.sin(azimuth) * drift,
            0.017 + powderRandom() ** 1.8 * 0.046,
          );
        }
      }
      for (let needle = 0; needle < 77; needle++) {
        const fraction = 0.22 + random() * 0.78;
        const side = (random() * 2 - 1) * width * (1 - Math.abs(fraction - 0.6));
        const up = lift * (1 - fraction) + (random() - 0.4) * 0.18;
        const start = point(radius * fraction, side, up);
        const end = point(
          radius * fraction + 0.06 + random() * 0.15,
          side + (random() - 0.5) * 0.24,
          up + 0.03 + random() * 0.16,
        );
        needleVertices.push(...start, ...end);
        needleAnchors.push(...middle, ...middle);
        const needleColor = color.set(tint).multiplyScalar(0.64 + random() * 0.52);
        needleColors.push(needleColor.r * 0.48, needleColor.g * 0.48, needleColor.b * 0.48);
        const frost = holdsSnow && needle % 9 === 0 && fraction > 0.72 && up > 0.04 ? 0.09 : 0;
        needleColors.push(
          needleColor.r * 1.25 + frost * 0.77,
          needleColor.g * 1.25 + frost * 0.86,
          needleColor.b * 1.25 + frost,
        );
      }
    }
  }

  function coloredGeometry(vertices, colors) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }

  const foliage = coloredGeometry(foliageVertices, foliageColors);
  foliage.setAttribute("branchAnchor", new THREE.Float32BufferAttribute(foliageAnchors, 3));
  foliage.computeVertexNormals();
  const needles = coloredGeometry(needleVertices, needleColors);
  needles.setAttribute("branchAnchor", new THREE.Float32BufferAttribute(needleAnchors, 3));
  const branches = new THREE.Mesh(
    foliage,
    burstMaterial(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })),
  );
  const branchSnow = coloredGeometry(snowVertices, snowColors);
  branchSnow.setAttribute("branchAnchor", new THREE.Float32BufferAttribute(snowAnchors, 3));
  branchSnow.setAttribute("normal", new THREE.Float32BufferAttribute(snowNormals, 3));
  branchSnow.setIndex(snowIndices);
  snowShape.dispose();
  const powderMixShader = `
    float powderMix() {
      return smoothstep(0.055, 0.40, scatter);
    }
  `;
  const snowMaterial = burstMaterial(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0x8f9cab,
      emissiveIntensity: 0.24,
    }),
  );
  const compileSnow = snowMaterial.onBeforeCompile;
  snowMaterial.onBeforeCompile = (shader) => {
    compileSnow(shader);
    shader.fragmentShader =
      "uniform float scatter;\n" +
      powderMixShader +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float powder = powderMix();
        if (powder > 0.0) {
          float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (grain < powder) discard;
        }
        if (flight < 1.0 && revealDistance < 0.07) discard;
        #include <opaque_fragment>
      `,
      );
  };
  snowMaterial.customProgramCacheKey = () => "burst-snow-powder";
  const snowyTips = new THREE.Mesh(branchSnow, snowMaterial);

  const powderGeometry = new THREE.BufferGeometry();
  powderGeometry.setAttribute("position", new THREE.Float32BufferAttribute(powderPositions, 3));
  powderGeometry.setAttribute("branchAnchor", new THREE.Float32BufferAttribute(powderAnchors, 3));
  powderGeometry.setAttribute("motion", new THREE.Float32BufferAttribute(powderMotion, 4));
  const powder = new THREE.Points(
    powderGeometry,
    new THREE.ShaderMaterial({
      uniforms: { scatter, screenHeight },
      transparent: true,
      depthWrite: false,
      vertexShader: `
      ${scatterShader}
      ${powderMixShader}
      uniform float screenHeight;
      attribute vec3 branchAnchor;
      attribute vec4 motion;
      varying float opacity;
      void main() {
        float spread = scatter / 1.38;
        vec3 point = position + burstOffset(branchAnchor) + motion.xyz * pow(spread, 0.76);
        point.y -= spread * spread * (0.28 + motion.w * 7.3);
        vec4 view = modelViewMatrix * vec4(point, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = clamp(motion.w * screenHeight * projectionMatrix[1][1] / max(1.0, -view.z), 1.5, 13.0);
        opacity = powderMix() * (0.95 - spread * 0.27);
      }
    `,
      fragmentShader: `
      varying float opacity;
      void main() {
        float radius = length(gl_PointCoord * 2.0 - 1.0);
        float alpha = (1.0 - smoothstep(0.29, 1.0, radius)) * opacity;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(0.72, 0.88, 1.0, alpha);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  powder.frustumCulled = false;
  powder.visible = false;
  const tips = new THREE.LineSegments(
    needles,
    burstMaterial(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.51 })),
  );
  branches.frustumCulled = snowyTips.frustumCulled = tips.frustumCulled = false;
  tree.add(branches, snowyTips, tips, powder);

  function luminousPoints(records, { flicker = 0.2, snow = false, burst = false, sparks = false } = {}) {
    const positions = [];
    const colors = [];
    const sizes = [];
    const phases = [];
    for (const { position, size, tint } of records) {
      positions.push(...position);
      color.set(tint);
      colors.push(color.r, color.g, color.b);
      sizes.push(size);
      phases.push(random() * TAU);
    }
    const geometry = coloredGeometry(positions, colors);
    geometry.setAttribute("size", new THREE.Float32BufferAttribute(sizes, 1));
    geometry.setAttribute("phase", new THREE.Float32BufferAttribute(phases, 1));
    const points = new THREE.Points(
      geometry,
      new THREE.ShaderMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        depthTest: !snow,
        blending: THREE.AdditiveBlending,
        uniforms: {
          time,
          screenHeight,
          flicker: { value: flicker },
          snow: { value: snow },
          burst: { value: burst },
          sparks: { value: sparks },
          scatter,
          flight,
        },
        vertexShader: `
        ${scatterShader}
        ${openingShader}
        attribute float size;
        attribute float phase;
        uniform float time;
        uniform float screenHeight;
        uniform float flicker;
        uniform bool snow;
        uniform bool burst;
        uniform bool sparks;
        varying vec3 lightColor;
        varying float shine;
        void main() {
          vec3 point = position;
          if (snow) {
            point.y = mod(point.y - time * (0.16 + phase * 0.045), 11.0);
            point.x += sin(point.y * 0.9 + phase + time * 0.5) * 0.35;
          }
          if (burst) point += burstOffset(position) * (sparks ? 1.05 + phase * 0.055 : 1.0);
          vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
          gl_Position = projectionMatrix * viewPosition;
          float pixels = size * screenHeight * projectionMatrix[1][1] / max(1.0, -viewPosition.z);
          gl_PointSize = snow ? size * screenHeight / 820.0 : clamp(pixels, 1.5, 128.0);
          shine = 1.0 - flicker * (0.5 + 0.5 * sin(time * (1.6 + phase * 0.48) + phase));
          if (burst) shine *= smoothstep(0.0, 0.20, distanceFromReveal(position));
          if (sparks) shine *= smoothstep(0.08, 0.63 + phase * 0.045, scatter);
          lightColor = color;
        }
      `,
        fragmentShader: `
        uniform bool burst;
        uniform bool sparks;
        varying vec3 lightColor;
        varying float shine;
        void main() {
          float distanceToCenter = length(gl_PointCoord * 2.0 - 1.0);
          float core = exp(-distanceToCenter * distanceToCenter * 29.0);
          float halo = exp(-distanceToCenter * distanceToCenter * 5.8) * (burst && !sparks ? 0.24 : 0.43);
          float fade = 1.0 - smoothstep(0.73, 1.0, distanceToCenter);
          gl_FragColor = vec4(mix(lightColor, vec3(1.0, 0.99, 0.89), core * 0.56),
            fade * shine * (core + halo));
          #include <colorspace_fragment>
        }
      `,
      }),
    );
    points.frustumCulled = !snow && !burst;
    points.renderOrder = snow ? 3 : 2;
    return points;
  }

  const lamps = [];
  const cable = [];
  for (let index = 0; index <= 1680; index++) {
    const t = index / 1680;
    const angle = t * TAU * 10.7 + 0.3;
    const y = 0.6 + t * 6.32 + 0.075 * Math.sin(angle * 2);
    const radius = crownRadius(y, angle) + 0.1 + (1 - t) * 0.05;
    const position = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    cable.push(...position);
    if (index % 3 === 0)
      lamps.push({ position, size: 0.075 + random() * 0.11, tint: index % 9 ? 0xffd784 : 0xfff0b9 });
  }
  for (let index = 0; index < 1000; index++) {
    const y = 0.51 + random() ** 1.33 * 6.36;
    const angle = random() * TAU;
    const radius = crownRadius(y, angle) * (0.73 + random() * 0.3);
    lamps.push({
      position: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
      size: 0.035 + random() ** 2 * 0.11,
      tint: [0xffcf78, 0xffe5a2, 0xfac66b, 0xffedc9][index % 4],
    });
  }
  const cableGeometry = new THREE.BufferGeometry();
  cableGeometry.setAttribute("position", new THREE.Float32BufferAttribute(cable, 3));
  const wire = new THREE.Line(
    cableGeometry,
    revealMaterial(
      new THREE.LineBasicMaterial({ color: 0xa28d55, transparent: true, opacity: 0.68 }),
      "position",
      "reveal-wire",
    ),
  );
  tree.add(wire, luminousPoints(lamps, { flicker: 0.49, burst: true }));

  const ornaments = [];
  const hooks = [];
  const ornamentColors = [0xa91027, 0xe52843, 0xba142b, 0xd49a42, 0xead2a2];
  for (let index = 0; index < 127; index++) {
    const fraction = index / 127;
    const y = 0.72 + fraction ** 1.3 * 5.86;
    const angle = index * 2.399963 + (random() - 0.5) * 0.25;
    const radius = crownRadius(y, angle) + 0.035;
    const size = (0.088 + random() * 0.085) * (1 - fraction * 0.43);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    ornaments.push({
      position: [x, y, z],
      size: [size, size, size],
      tint: ornamentColors[index % ornamentColors.length],
    });
    hooks.push({
      position: [x, y + size * 0.97, z],
      size: [size * 0.41, size * 0.3, size * 0.41],
      tint: 0xd3a964,
    });
  }
  instances(
    new THREE.SphereGeometry(1, 12, 10),
    burstMaterial(
      new THREE.MeshPhysicalMaterial({ roughness: 0.25, metalness: 0.12, clearcoat: 0.55 }),
      true,
    ),
    ornaments,
    true,
  );
  const box = new THREE.BoxGeometry(1, 1, 1);
  const matte = new THREE.MeshStandardMaterial({ roughness: 0.63 });
  instances(box, burstMaterial(matte.clone(), true), hooks, true);

  const hangingRandom = randomFrom(283);
  const bells = [];
  const parcels = [];
  for (let index = 0; index < 32; index++) {
    const level = index / 31;
    const y = 1.05 + level * 4.57;
    const angle = index * 2.399963 + 0.52;
    const radius = crownRadius(y + 0.25, angle) + 0.25;
    const size = (0.43 - level * 0.16) * (0.94 + hangingRandom() * 0.16);
    const position = [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
    const decoration = { position, size: [size, size, size], rotation: Math.PI / 2 - angle };
    if (index % 2 === 0) bells.push({ ...decoration, tint: hangingRandom() < 0.5 ? 0xffc26b : 0xffdc94 });
    else parcels.push({ ...decoration, tint: index % 4 === 1 ? 0xb41c34 : 0x1c7962 });
  }

  const brass = burstMaterial(new THREE.MeshStandardMaterial({ metalness: 0.47, roughness: 0.3 }), true);
  const bellProfile = [
    [0.06, 0.3],
    [0.19, 0.18],
    [0.25, -0.12],
    [0.36, -0.34],
    [0.46, -0.36],
    [0.49, -0.31],
    [0.44, -0.24],
    [0.37, -0.17],
    [0.3, -0.04],
    [0.26, 0.18],
    [0.2, 0.29],
    [0.11, 0.34],
    [0, 0.34],
  ];
  instances(
    new THREE.LatheGeometry(
      bellProfile.map(([x, y]) => new THREE.Vector2(x, y)),
      24,
    ),
    brass,
    bells,
    true,
  );
  instances(
    new THREE.TorusGeometry(0.425, 0.035, 8, 24).rotateX(Math.PI / 2).translate(0, -0.315, 0),
    brass,
    bells,
    true,
  );
  instances(new THREE.SphereGeometry(0.09, 12, 8).translate(0, -0.39, 0), brass, bells, true);
  instances(new THREE.TorusGeometry(0.1, 0.024, 8, 16).translate(0, 0.41, 0), brass, bells, true);

  instances(new THREE.BoxGeometry(0.83, 0.74, 0.75), burstMaterial(matte.clone(), true), parcels, true);
  const goldRibbon = burstMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xffda85,
      metalness: 0.2,
      roughness: 0.38,
    }),
    true,
  );
  const ribbonParcels = parcels.map((parcel) => ({ ...parcel, tint: 0xffffff }));
  const cords = [...bells, ...ribbonParcels];
  const cordRise = 0.73;
  const cordReach = 1.35;
  const cord = new THREE.CylinderGeometry(0.013, 0.013, Math.hypot(cordRise, cordReach), 6)
    .rotateX(-Math.atan2(cordReach, cordRise))
    .translate(0, 0.43 + cordRise / 2, -cordReach / 2);
  instances(cord, goldRibbon, cords, true);
  instances(new THREE.BoxGeometry(0.13, 0.755, 0.767), goldRibbon, ribbonParcels, true);
  instances(new THREE.BoxGeometry(0.847, 0.755, 0.13), goldRibbon, ribbonParcels, true);
  for (const side of [-1, 1]) {
    const bow = new THREE.TorusGeometry(0.116, 0.026, 8, 16)
      .scale(1.4, 0.67, 1)
      .rotateZ(side * 0.45)
      .translate(side * 0.135, 0.46, 0);
    instances(bow, goldRibbon, ribbonParcels, true);
  }

  const gifts = [];
  const ribbons = [];
  const giftColors = [0xa22437, 0xbc3046, 0x1c6956, 0x348d6e, 0xe3c180, 0x8d2d42];
  for (let row = 0; row < 3; row++) {
    const count = 24 + row * 8;
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TAU + (random() - 0.5) * 0.22;
      const radius = 1.29 + row * 0.61 + random() * 0.35;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const width = 0.21 + random() ** 1.2 * 0.54;
      const height = width * (0.63 + random() * 0.95);
      const depth = width * (0.65 + random() * 0.48);
      const rotation = angle + (random() - 0.5) * 1.23;
      const position = [x, height / 2, z];
      const tint = index % 4 ? 0xffe1a0 : 0xe9eee2;
      gifts.push({
        position,
        size: [width, height, depth],
        rotation,
        tint: giftColors[(index + row * 2) % giftColors.length],
      });
      ribbons.push(
        { position, size: [width * 0.16, height + 0.012, depth + 0.014], rotation, tint },
        { position, size: [width + 0.014, height + 0.016, depth * 0.14], rotation, tint },
        {
          position: [x, height + width * 0.07, z],
          size: [width * 0.43, width * 0.13, depth * 0.19],
          rotation: rotation + 0.38,
          tint,
        },
      );
    }
  }
  instances(box, matte, gifts);
  instances(box, matte, ribbons);

  const shape = new THREE.Shape();
  for (let index = 0; index < 10; index++) {
    const angle = Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 ? 0.245 : 0.55;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.082,
      bevelThickness: 0.037,
      bevelSize: 0.042,
      bevelSegments: 2,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xffdf98,
      emissive: 0xffb156,
      emissiveIntensity: 1.26,
      roughness: 0.35,
    }),
  );
  star.position.set(0, starHeight, 0.05);
  star.scale.setScalar(0.89);
  scene.add(star);

  function haloTexture(stops) {
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = textureCanvas.height = 128;
    const context = textureCanvas.getContext("2d");
    context.fillStyle = gradient(context, 64, 64, 64, stops);
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTexture([
        [0, "#fff5bd71"],
        [0.13, "#ffd76ba8"],
        [0.32, "#ffad372b"],
        [0.65, "#ff891013"],
        [1, "#ff891000"],
      ]),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.position.set(0, 7.3, 0.17);
  halo.scale.set(3.2, 3.2, 1);
  halo.renderOrder = 2;
  scene.add(halo);

  const trailOpacity = { value: 1 };
  const flightPosition = (progress) => {
    const angle = flightAngle + progress * TAU * flightTurns;
    const y = flightStart + progress * flightRise;
    const taper = clamp((1 - progress) / 0.078, 0, 1);
    const radius = (2.74 * (1 - progress) ** 0.98 + 0.24) * taper;
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius + 0.05];
  };
  const cometTexture = haloTexture([
    [0, "#fffef7"],
    [0.1, "#fff2cf"],
    [0.18, "#ffcc68d0"],
    [0.34, "#ffac374f"],
    [0.53, "#ee951a24"],
    [1, "#e9982900"],
  ]);
  const comet = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: cometTexture,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  comet.scale.set(1.35, 1.35, 1);
  comet.renderOrder = 3;
  const burstFlash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: cometTexture,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  burstFlash.position.set(0, 3.5, 0.2);
  burstFlash.visible = false;
  burstFlash.renderOrder = 3;
  scene.add(burstFlash);

  const trailRandom = randomFrom(257);
  const trailPositions = [];
  const trailColors = [];
  const trailMoments = [];
  const trailSizes = [];
  for (let index = 0; index <= 1100; index++) {
    const progress = index / 1100;
    const [x, y, z] = flightPosition(progress);
    const jitter = index % 3 === 0 ? 0.2 : 0.027;
    trailPositions.push(
      x + (trailRandom() - 0.5) * jitter,
      y + (trailRandom() - 0.5) * jitter,
      z + (trailRandom() - 0.5) * jitter,
    );
    color.set(index % 11 === 0 ? 0x9effde : index % 3 === 0 ? 0xffba4b : 0xffe7a1);
    trailColors.push(color.r, color.g, color.b);
    trailSizes.push((0.037 + trailRandom() ** 2 * (index % 6 === 0 ? 0.32 : 0.14)) * (1 - progress * 0.47));
    trailMoments.push(progress);
  }
  const trailGeometry = coloredGeometry(trailPositions, trailColors);
  trailGeometry.setAttribute("moment", new THREE.Float32BufferAttribute(trailMoments, 1));
  trailGeometry.setAttribute("size", new THREE.Float32BufferAttribute(trailSizes, 1));
  const trail = new THREE.Points(
    trailGeometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      uniforms: { flight, trailOpacity, screenHeight },
      vertexShader: `
      uniform float flight;
      uniform float screenHeight;
      attribute float moment;
      attribute float size;
      varying float intensity;
      varying vec3 sparkColor;
      void main() {
        float age = flight - moment;
        intensity = step(0.0, age) * (1.0 - smoothstep(0.012, 0.19, age));
        vec3 point = position + vec3(position.x * 0.17, -0.62, position.z * 0.17) * clamp(age, 0.0, 0.19);
        vec4 viewPosition = modelViewMatrix * vec4(point, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = clamp(size * screenHeight * projectionMatrix[1][1] / max(1.0, -viewPosition.z), 1.5, 45.0);
        sparkColor = color;
      }
    `,
      fragmentShader: `
      uniform float trailOpacity;
      varying float intensity;
      varying vec3 sparkColor;
      void main() {
        if (intensity < 0.004) discard;
        vec2 offset = gl_PointCoord * 2.0 - 1.0;
        float distanceSquared = dot(offset, offset);
        float brightness = (exp(-distanceSquared * 8.0) + exp(-distanceSquared * 30.0) * 0.75)
          * (1.0 - smoothstep(0.65, 1.0, distanceSquared));
        gl_FragColor = vec4(sparkColor, brightness * intensity * trailOpacity);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  trail.renderOrder = 3;
  class FlightCurve extends THREE.Curve {
    getPoint(progress, target = new THREE.Vector3()) {
      return target.set(...flightPosition(progress));
    }
  }
  const filament = new THREE.Mesh(
    new THREE.TubeGeometry(new FlightCurve(), 400, 0.013, 5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { flight, trailOpacity },
      vertexShader: `
      varying float moment;
      void main() {
        moment = (position.y - ${flightStart}) / ${flightRise};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
      fragmentShader: `
      uniform float flight;
      uniform float trailOpacity;
      varying float moment;
      void main() {
        float age = flight - moment;
        if (age < 0.0 || age > 0.16) discard;
        float glow = 1.0 - smoothstep(0.01, 0.16, age);
        gl_FragColor = vec4(1.0, 0.73, 0.34, glow * trailOpacity * 0.92);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  filament.renderOrder = 3;
  const wake = new THREE.Group();
  wake.add(trail, filament);
  tree.add(wake, comet);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 9.8),
    new THREE.MeshBasicMaterial({
      map: haloTexture([
        [0, "#ffc46da7"],
        [0.32, "#e39c5769"],
        [0.58, "#d08a4b31"],
        [1, "#d08a4b00"],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -0.03;
  pool.renderOrder = 1;
  scene.add(pool);

  const ring = [];
  for (let index = 0; index < 730; index++) {
    const angle = random() * TAU;
    const radius = 2.76 + random() ** 2 * 1.7;
    ring.push({
      position: [Math.cos(angle) * radius, 0.01 + random() ** 3 * 0.1, Math.sin(angle) * radius],
      size: 0.025 + random() * 0.077,
      tint: index % 3 ? 0xf8c56c : 0xffeedb,
    });
  }
  scene.add(luminousPoints(ring, { flicker: 0.6 }));

  const snowflakes = [];
  for (let index = 0; index < 235; index++) {
    snowflakes.push({
      position: [(random() - 0.5) * 37, random() * 11, -8 + random() * 20],
      size: 1.15 + random() ** 2 * 3.05,
      tint: 0xbbddf5,
    });
  }
  scene.add(luminousPoints(snowflakes, { flicker: 0.18, snow: true }));

  const sparkRecords = lamps
    .filter((_, index) => index % 2 === 0)
    .map((lamp, index) => ({ ...lamp, size: lamp.size * (index % 5 === 0 ? 2.1 : 1.45) }));
  const sparks = luminousPoints(sparkRecords, { flicker: 0.28, burst: true, sparks: true });
  sparks.visible = false;
  tree.add(sparks);

  const outline = [new THREE.Vector2(0, treeBottom)];
  for (let index = 0; index <= 30; index++) {
    const y = treeBottom + (treeHeight * index) / 30;
    outline.push(new THREE.Vector2(crownRadius(y, 0) + 0.11, y));
  }
  outline.push(new THREE.Vector2(0, treeBottom + treeHeight));
  const treeHitArea = new THREE.Mesh(
    new THREE.LatheGeometry(outline, 32),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  treeHitArea.visible = false;
  scene.add(treeHitArea);

  return {
    renderer,
    scene,
    camera,
    tree,
    star,
    starHeight,
    halo,
    time,
    screenHeight,
    vector,
    scatter,
    wire,
    sparks,
    powder,
    burstFlash,
    treeHitArea,
    comet,
    wake,
    flight,
    trailOpacity,
    flightPosition,
  };
}

function start() {
  const {
    renderer,
    scene,
    camera,
    tree,
    star,
    starHeight,
    halo,
    time,
    screenHeight,
    vector,
    scatter,
    wire,
    sparks,
    powder,
    burstFlash,
    treeHitArea,
    comet,
    wake,
    flight,
    trailOpacity,
    flightPosition,
  } = buildScene();
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const replay = document.querySelector("#replay");
  replay.hidden = reducedMotion.matches;
  const flightDuration = 3.35;
  const finishDuration = 0.4;
  const openingDuration = flightDuration + finishDuration;
  let openingElapsed = reducedMotion.matches ? openingDuration : 0;
  const view = { yaw: 0.28, pitch: 0.13, zoom: 1 };
  const target = { ...view };
  const pointerPositions = new Map();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickTargets = [treeHitArea, star];
  const intersections = [];
  let tap = null;
  let burstStarted = null;
  let width = 1;
  let height = 1;
  let photoWidth = 50;
  let skyTime = -1;
  let elapsed = 0;
  let previous = performance.now();
  let requestedFrame = 0;

  const photos = [
    {
      title: "雪后的山谷",
      file: "snowy-valley.jpg",
      radius: 3.6,
      angle: 2.87,
      level: 2.44,
      phase: 0.4,
      rate: 0.49,
      roll: -13,
    },
    {
      title: "日出时的雪林",
      file: "winter-sunrise.jpg",
      radius: 2.93,
      angle: -2.65,
      level: 4.52,
      phase: 2.3,
      rate: 0.62,
      roll: 7,
    },
    {
      title: "雪林与湖面倒影",
      file: "snowy-lake.jpg",
      radius: 2.74,
      angle: -0.49,
      level: 4.23,
      phase: 4.1,
      rate: 0.53,
      roll: -8,
    },
    {
      title: "暮色中的雪村",
      file: "snowy-village.jpg",
      radius: 3.78,
      angle: 0.32,
      level: 2.12,
      phase: 5.2,
      rate: 0.44,
      roll: 12,
    },
  ].map((photo) => {
    const button = document.createElement("button");
    const paper = document.createElement("span");
    const image = new Image();
    const source = `assets/photos/${photo.file}`;
    button.type = "button";
    button.className = "photo";
    button.setAttribute("aria-label", photo.title);
    paper.className = "photo-paper";
    image.src = source;
    image.alt = "";
    paper.append(image);
    button.append(paper);
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" || event.pointerType === "pen") button.classList.add("is-held");
    });
    button.addEventListener("pointerleave", () => button.classList.remove("is-held"));
    button.addEventListener("click", () => {
      const preview = postcard.querySelector("img");
      preview.src = source;
      preview.alt = photo.title;
      postcard.setAttribute("aria-label", photo.title);
      postcard.showModal();
    });
    gallery.append(button);
    return { ...photo, button, paper, driftTime: 0 };
  });

  postcard.querySelector(".close").addEventListener("click", () => postcard.close());
  postcard.addEventListener("click", (event) => {
    if (event.target !== postcard) return;
    const bounds = postcard.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      postcard.close();
  });

  function schedule() {
    if (!requestedFrame && !document.hidden) requestedFrame = requestAnimationFrame(frame);
  }

  function hitTree(event) {
    if (openingElapsed < openingDuration) return false;
    const bounds = stage.getBoundingClientRect();
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    raycaster.setFromCamera(pointer, camera);
    intersections.length = 0;
    return raycaster.intersectObjects(pickTargets, false, intersections).length > 0;
  }

  function burstTree() {
    if (burstStarted !== null || openingElapsed < openingDuration) return;
    burstStarted = performance.now();
    schedule();
  }

  function updateOpening() {
    const progress = clamp(openingElapsed / flightDuration, 0, 1);
    const ignition = clamp((openingElapsed - flightDuration) / finishDuration, 0, 1);
    flight.value = progress + ignition * 0.19;
    trailOpacity.value = 1 - ignition;
    const head = flightPosition(progress);
    comet.visible = progress < 1;
    wake.visible = ignition < 1;
    if (comet.visible) {
      comet.position.set(...head);
      const glimmer = 1.31 + 0.13 * Math.sin(progress * 79);
      comet.scale.set(glimmer, glimmer, 1);
    }

    star.visible = halo.visible = progress === 1;
    const flash = Math.sin(Math.PI * ignition) * (1 - ignition);
    star.scale.setScalar(0.89 * (1 + flash * 0.33));
    const glow = 3.2 + flash * 4.2;
    halo.scale.set(glow, glow, 1);
    halo.material.opacity = 0.93 + Math.sin(elapsed * 2.1) * 0.07 + flash * 0.7;

    const photoOpacity = ignition ** 1.65;
    gallery.style.visibility = photoOpacity > 0 ? "visible" : "hidden";
    gallery.style.opacity = photoOpacity * (reducedMotion.matches ? 1 : 1 - scatter.value * 0.33);
  }

  function updateBurst(now) {
    const age = burstStarted === null ? 3 : Math.max(0, (now - burstStarted) / 1000);
    const reduce = reducedMotion.matches;
    const seconds = Math.max(0, age - 0.11);
    if (reduce) {
      scatter.value = age < 0.6 ? 1.12 : 0;
    } else if (seconds < 0.72) {
      scatter.value = 1.38 * (1 - (1 - seconds / 0.72) ** 3);
    } else {
      const recovery = clamp((seconds - 0.72) / 1.65, 0, 1);
      scatter.value = 1.38 * (1 - recovery * recovery * (3 - 2 * recovery));
    }
    if (age >= (reduce ? 0.6 : 2.48)) burstStarted = null;
    const pulse = clamp(age / 0.29, 0, 1);
    const glow = 0.65 + pulse * 2.45;
    burstFlash.visible = !reduce && age < 0.29;
    burstFlash.scale.set(glow, glow * 0.83, 1);
    burstFlash.material.opacity = Math.sin(pulse * Math.PI) ** 2 * 0.71;
    sparks.visible = scatter.value > 0.08;
    powder.visible = scatter.value > 0.055;
    wire.visible = scatter.value < 0.13;
    wire.material.opacity = 0.68 * (1 - clamp(scatter.value / 0.13, 0, 1));
  }

  function positionPhotos(delta, distance, aspect) {
    const lateralFit = clamp(aspect / 0.84, 0.73, 1);
    const push = reducedMotion.matches ? 0 : scatter.value * 0.55;
    for (const photo of photos) {
      const { button, paper } = photo;
      if (!postcard.open && !button.classList.contains("is-held") && !button.matches(":focus-visible")) {
        photo.driftTime += delta;
      }
      const phase = photo.driftTime * photo.rate + photo.phase;
      const bearing = photo.angle + Math.sin(phase) * 0.43 + Math.sin(view.yaw - 0.28) * 0.14;
      const radius = photo.radius + Math.sin(phase * 0.67 - photo.phase) * 0.34;
      const worldX = Math.cos(bearing) * (radius + push) * lateralFit;
      const worldY = photo.level + Math.cos(phase - 0.4) * 0.29 + Math.sin(phase * 0.57) * 0.13;
      const worldZ = Math.sin(bearing) * radius;
      vector.set(worldX, worldY, worldZ);
      const depth = camera.position.distanceTo(vector);
      vector.project(camera);

      const scale = clamp(((distance * view.zoom) / depth) * (0.97 + worldZ * 0.047), 0.79, 1.3);
      const margin = Math.min(width * 0.24, photoWidth * scale * 0.65 + 7);
      const x = clamp(((vector.x + 1) * width) / 2, margin, width - margin);
      const y = clamp(((1 - vector.y) * height) / 2, margin + 6, Math.max(margin + 6, height - 97));
      button.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
      button.style.setProperty("--photo-depth", Math.round(300 - depth * 6));
      const pitch = -4 + Math.sin(phase - 0.8) * 10;
      const yaw = (worldX < 0 ? 1 : -1) * 15 + Math.sin(phase + 0.7) * 16;
      const roll = photo.roll + Math.sin(phase + 0.4) * 7;
      paper.style.setProperty("--pitch", `${pitch}deg`);
      paper.style.setProperty("--yaw", `${yaw}deg`);
      paper.style.setProperty("--roll", `${roll}deg`);
      paper.style.setProperty("--light-side", worldX < 0 ? "to left" : "to right");
      paper.style.setProperty("--paper-light", clamp(0.24 + worldZ * 0.09, 0.06, 0.46));
    }
  }

  function frame(now) {
    requestedFrame = 0;
    const frameSeconds = Math.max(0, (now - previous) / 1000);
    const delta = Math.min(frameSeconds, 0.05);
    const animate = !reducedMotion.matches;
    previous = now;
    if (animate) {
      elapsed += delta;
      openingElapsed = Math.min(openingDuration, openingElapsed + Math.min(frameSeconds, 0.12));
    }
    time.value = elapsed;

    if (skyTime < 0 || (animate && elapsed - skyTime > 0.045)) {
      drawSky(elapsed);
      skyTime = elapsed;
    }

    const easing = reducedMotion.matches ? 1 : 1 - Math.exp(-delta * 15);
    for (const key of ["yaw", "pitch", "zoom"]) {
      const difference = target[key] - view[key];
      view[key] += Math.abs(difference) < 0.00015 ? difference : difference * easing;
    }

    updateBurst(now);
    updateOpening();
    const aspect = width / height;
    const horizontalFit = Math.max(1, 0.7 / aspect);
    const distance = ((17.1 * horizontalFit) / view.zoom) * (1 + (animate ? scatter.value * 0.085 : 0));
    const centerY = aspect < 0.77 ? 5.15 : 3.68;
    const centerX = aspect > 1.2 ? -Math.min(2.55, (aspect - 1.05) * 2.4) : 0;
    tree.rotation.y = view.yaw;
    camera.position.set(centerX, centerY + Math.sin(view.pitch) * distance, Math.cos(view.pitch) * distance);
    camera.lookAt(centerX, centerY, 0);
    star.position.set(scatter.value * 0.44, starHeight + scatter.value * 0.91, 0.05);
    star.rotation.y = Math.sin(elapsed * 0.57) * 0.23 + Math.sin(view.yaw) * 0.18 + scatter.value * 0.8;
    star.rotation.z = scatter.value * -0.47;
    halo.position.copy(star.position);
    halo.position.z += 0.12;
    camera.updateMatrixWorld();

    positionPhotos(animate ? delta : 0, distance, aspect);

    renderer.render(scene, camera);
    const moving = view.yaw !== target.yaw || view.pitch !== target.pitch || view.zoom !== target.zoom;
    if (animate || moving || burstStarted !== null) schedule();
  }

  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    photoWidth = photos[0].button.offsetWidth;
    const backgroundScale = Math.min(devicePixelRatio, 1.25, 1700 / width, 1200 / height);
    sky.width = land.width = Math.round(width * backgroundScale);
    sky.height = land.height = Math.round(height * backgroundScale);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, 2300 / width, 1600 / height));
    renderer.setSize(width, height, false);
    screenHeight.value = renderer.domElement.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    drawLand();
    skyTime = -1;
    schedule();
  }

  function adjustZoom(multiplier) {
    target.zoom = clamp(target.zoom * multiplier, 0.69, 1.58);
    schedule();
  }

  function reset() {
    target.yaw = view.yaw + Math.atan2(Math.sin(0.28 - view.yaw), Math.cos(0.28 - view.yaw));
    target.pitch = 0.13;
    target.zoom = 1;
    schedule();
  }

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointerPositions.size >= 2) return;
    if (event.pointerType === "touch") event.preventDefault();
    else stage.focus({ preventScroll: true });
    stage.setPointerCapture(event.pointerId);
    pointerPositions.set(event.pointerId, { x: event.clientX, y: event.clientY });
    tap =
      pointerPositions.size === 1
        ? { id: event.pointerId, x: event.clientX, y: event.clientY, onTree: hitTree(event) }
        : null;
  });

  stage.addEventListener("pointermove", (event) => {
    const old = pointerPositions.get(event.pointerId);
    if (!old) {
      if (event.pointerType === "mouse") stage.classList.toggle("tree-hover", hitTree(event));
      return;
    }
    const next = { x: event.clientX, y: event.clientY };
    if (tap && Math.hypot(next.x - tap.x, next.y - tap.y) < 7) return;
    tap = null;
    stage.classList.add("dragging");
    pointerPositions.set(event.pointerId, next);
    if (pointerPositions.size === 2) {
      const [, other] = [...pointerPositions].find(([id]) => id !== event.pointerId);
      const previousGap = Math.hypot(old.x - other.x, old.y - other.y);
      if (previousGap > 2) adjustZoom(Math.hypot(next.x - other.x, next.y - other.y) / previousGap);
    } else {
      target.yaw += (next.x - old.x) * 0.01;
      target.pitch = clamp(target.pitch - (next.y - old.y) * 0.005, -0.09, 0.49);
      schedule();
    }
  });

  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    stage.addEventListener(eventName, (event) => {
      if (
        eventName === "pointerup" &&
        tap?.id === event.pointerId &&
        tap.onTree &&
        Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 7 &&
        hitTree(event)
      )
        burstTree();
      if (tap?.id === event.pointerId) tap = null;
      pointerPositions.delete(event.pointerId);
      if (pointerPositions.size === 0) stage.classList.remove("dragging");
    });
  }
  stage.addEventListener("pointerleave", () => stage.classList.remove("tree-hover"));

  stage.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1);
      adjustZoom(Math.exp(clamp(-pixels * 0.0011, -0.38, 0.38)));
    },
    { passive: false },
  );

  stage.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "Enter":
      case " ":
        if (!event.repeat) burstTree();
        break;
      case "ArrowLeft":
        target.yaw -= 0.19;
        break;
      case "ArrowRight":
        target.yaw += 0.19;
        break;
      case "ArrowUp":
        target.pitch = clamp(target.pitch + 0.065, -0.09, 0.49);
        break;
      case "ArrowDown":
        target.pitch = clamp(target.pitch - 0.065, -0.09, 0.49);
        break;
      case "+":
      case "=":
        adjustZoom(1.12);
        break;
      case "-":
        adjustZoom(1 / 1.12);
        break;
      case "Home":
        reset();
        break;
      default:
        return;
    }
    event.preventDefault();
    schedule();
  });

  replay.addEventListener("click", () => {
    burstStarted = null;
    openingElapsed = 0;
    stage.classList.remove("tree-hover");
    schedule();
  });
  reducedMotion.addEventListener("change", (event) => {
    replay.hidden = event.matches;
    if (event.matches) openingElapsed = openingDuration;
    schedule();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(requestedFrame);
      requestedFrame = 0;
    } else {
      previous = performance.now();
      schedule();
    }
  });
  renderer.domElement.addEventListener("webglcontextrestored", schedule);
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  resize();
}

try {
  start();
} catch (error) {
  console.error(error);
  document.querySelector("#fallback").hidden = false;
  document.querySelector("footer").hidden = true;
  stage.removeAttribute("tabindex");
  sky.width = land.width = Math.max(1, innerWidth);
  sky.height = land.height = Math.max(1, innerHeight);
  drawSky(0);
  drawLand();
}
