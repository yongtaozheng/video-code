"use strict";

const stage = document.querySelector("#stage");
const ui = Object.fromEntries(
  [
    "chapter",
    "title",
    "subtitle",
    "caption",
    "page",
    "prev",
    "next",
    "hotspot",
    "sponge",
    "patrick",
    "fallback",
  ].map((id) => [id, document.getElementById(id)]),
);
const chapters = [
  {
    chapter: "第一章 · 菠萝屋",
    title: "比奇堡的一天",
    subtitle: "A Day in Bikini Bottom",
    caption: "海绵宝宝在菠萝屋门口遇见了派大星。",
    action: "点亮菠萝屋",
    active: "关掉屋灯",
    plate: "CONCH STREET",
    ground: "#8bcdd5",
    shore: "#e7c99b",
  },
  {
    chapter: "第二章 · 蟹堡王",
    title: "蟹黄堡出炉",
    subtitle: "Fresh off the Grill",
    caption: "蟹堡王开张了，今天的第一个蟹黄堡已经摆上柜台。",
    action: "端上蟹黄堡",
    active: "收回餐盘",
    plate: "THE KRUSTY KRAB",
    ground: "#c38f7e",
    shore: "#dac09a",
  },
  {
    chapter: "第三章 · 水母田",
    title: "水母漫游",
    subtitle: "Jellyfish Fields",
    caption: "海绵宝宝和派大星来到水母田，看着水母在珊瑚间游动。",
    action: "让水母游起来",
    active: "暂停游动",
    plate: "JELLYFISH FIELDS",
    ground: "#70b39c",
    shore: "#b1d390",
  },
  {
    chapter: "第四章 · 泡泡摊",
    title: "吹个大泡泡",
    subtitle: "The Bubble Stand",
    caption: "泡泡摊开张了。海绵宝宝吹得轻，派大星追得急。",
    action: "放飞泡泡",
    active: "暂停泡泡",
    plate: "BUBBLE STAND",
    ground: "#bda4cf",
    shore: "#f0c8d7",
  },
  {
    chapter: "第五章 · 驾船学校",
    title: "第一次上路",
    subtitle: "Boating School",
    caption: "练习船已经就位，先看清信号灯，再踩油门。",
    action: "切换绿灯",
    active: "切回红灯",
    plate: "BOATING SCHOOL",
    ground: "#a7b7bc",
    shore: "#b5a082",
  },
  {
    chapter: "第六章 · 手套乐园",
    title: "夜游手套乐园",
    subtitle: "Glove World After Dark",
    caption: "摩天轮升到最高处，整个比奇堡都在脚下。",
    action: "启动摩天轮",
    active: "暂停摩天轮",
    plate: "GLOVE WORLD",
    ground: "#777aab",
    shore: "#b287a6",
  },
  {
    chapter: "第七章 · 珊迪树屋",
    title: "玻璃罩里的橡树",
    subtitle: "Sandy’s Treedome",
    caption: "气闸通向一片干燥的草地，橡树就在玻璃罩中央。",
    action: "启动换气",
    active: "关闭换气",
    plate: "SANDY’S TREEDOME",
    ground: "#8cbaa0",
    shore: "#a1bd74",
  },
  {
    chapter: "第八章 · 深海站台",
    title: "岩底的末班车",
    subtitle: "Last Bus from Rock Bottom",
    caption: "岩壁把站台围得严严实实，车灯从峡谷的另一端亮起。",
    action: "打开车灯",
    active: "关闭车灯",
    plate: "ROCK BOTTOM",
    ground: "#625780",
    shore: "#77728d",
  },
  {
    chapter: "第九章 · 咕咕礁湖",
    title: "在礁湖等浪",
    subtitle: "A Day at Goo Lagoon",
    caption: "遮阳伞下是木栈桥，浪头绕过沙滩，一层层拍上岸。",
    action: "让海浪涌起",
    active: "暂停海浪",
    plate: "GOO LAGOON",
    ground: "#58bdcb",
    shore: "#eed294",
  },
  {
    chapter: "第十章 · 飞行荷兰人号",
    title: "幽灵船现身",
    subtitle: "The Flying Dutchman",
    caption: "雾带擦过木船残骸，甲板上的两盏灯幽幽发绿。",
    action: "点亮幽灵灯",
    active: "熄灭幽灵灯",
    plate: "THE FLYING DUTCHMAN",
    ground: "#2f6363",
    shore: "#61928b",
  },
];

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
} catch {
  ui.fallback.hidden = false;
  for (const button of [ui.prev, ui.next, ui.hotspot, ui.sponge, ui.patrick])
    button.disabled = true;
}

if (renderer) createBook();

function formatPage(number) {
  return String(number).padStart(2, "0");
}

function createBook() {
  const T = THREE;
  const half = 7.25;
  const depth = 8.2;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = T.MathUtils.clamp;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  const book = new T.Group();
  scene.add(book);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  stage.appendChild(renderer.domElement);
  renderer.domElement.setAttribute("aria-hidden", "true");

  scene.add(new T.HemisphereLight(0xffefd9, 0x849182, 1.8));
  const key = new T.DirectionalLight(0xffedcc, 2.0);
  key.position.set(-6, 11, 7);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -10,
    right: 10,
    top: 9,
    bottom: -9,
    near: 0.5,
    far: 32,
  });
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.normalBias = 0.035;
  key.shadow.bias = -0.00025;
  scene.add(key);

  function seeded(seed) {
    return () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function canvasTexture(width, height, draw, color = true) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d"), width, height);
    const texture = new T.CanvasTexture(canvas);
    if (color) texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }

  const grain = canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const random = seeded(82);
      const image = ctx.createImageData(w, h);
      for (let i = 0; i < image.data.length; i += 4) {
        const shade = 228 + Math.floor(random() * 27);
        image.data.set([shade, shade, shade, 255], i);
      }
      ctx.putImageData(image, 0, 0);
    },
    false,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(2, 2);

  const materialCache = new Map();
  function paper(color) {
    if (!materialCache.has(color)) {
      materialCache.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: 1,
          side: T.DoubleSide,
          map: grain,
        }),
      );
    }
    return materialCache.get(color);
  }

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function block(parent, x, y, z, w, h, d, color) {
    return mesh(parent, new T.BoxGeometry(w, h, d), paper(color), x, y, z);
  }

  function cut(parent, points, color, x = 0, y = 0, z = 0, thickness = 0.035) {
    const shape = new T.Shape();
    points.forEach(([px, py], i) =>
      i ? shape.lineTo(px, py) : shape.moveTo(px, py),
    );
    shape.closePath();
    return mesh(
      parent,
      new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }),
      paper(color),
      x,
      y,
      z,
    );
  }

  function disc(parent, x, y, z, radius, color, edges = 36) {
    return mesh(
      parent,
      new T.CircleGeometry(radius, edges),
      paper(color),
      x,
      y,
      z,
    );
  }

  const shadow = canvasTexture(128, 128, (ctx, w, h) => {
    const fade = ctx.createRadialGradient(
      w / 2,
      h / 2,
      10,
      w / 2,
      h / 2,
      w / 2,
    );
    fade.addColorStop(0, "#10150eaf");
    fade.addColorStop(0.54, "#10150e80");
    fade.addColorStop(1, "#10150e00");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  });
  const contact = new T.Mesh(
    new T.PlaneGeometry(19, 12.8),
    new T.MeshBasicMaterial({
      map: shadow,
      transparent: true,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -0.55;
  book.add(contact);

  function paintTerrain(ctx, w, h, chapter, index, side, random) {
    const mid = w;
    const span = 2 * w;
    ctx.save();
    ctx.translate(-side * w, 0);
    ctx.fillStyle = chapter.ground;
    ctx.fillRect(0, 0, span, h);

    function path(points, fill, stroke, width = 3) {
      ctx.beginPath();
      for (const [i, [x, y]] of points.entries())
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }
    function line(points, color, width, dash = []) {
      ctx.setLineDash(dash);
      path(points, null, color, width);
      ctx.setLineDash([]);
    }

    if (index === 0) {
      path(
        [
          [0, 0],
          [span, 0],
          [span, h * 0.56],
          [span * 0.85, h * 0.68],
          [span * 0.71, h * 0.55],
          [span * 0.54, h * 0.71],
          [span * 0.37, h * 0.63],
          [span * 0.22, h * 0.75],
          [0, h * 0.57],
        ],
        chapter.shore,
      );
      line(
        [
          [90, 460],
          [375, 405],
          [690, 451],
          [941, 422],
          [1210, 389],
          [1450, 437],
        ],
        "#b09589",
        98,
      );
      line(
        [
          [90, 459],
          [375, 404],
          [690, 450],
          [941, 421],
          [1210, 388],
          [1450, 436],
        ],
        "#fbe1ab",
        4,
        [24, 19],
      );
    } else if (index === 1) {
      ctx.fillStyle = chapter.shore;
      ctx.fillRect(260, 106, 1070, 640);
      for (let y = 130; y < 744; y += 48)
        for (let x = 285; x < 1310; x += 52) {
          ctx.fillStyle =
            ((x - 285) / 52 + (y - 130) / 48) % 2 ? "#ce866c" : "#e9ad88";
          ctx.fillRect(x, y, 50, 46);
        }
      line(
        [
          [259, 110],
          [1329, 110],
          [1329, 746],
          [259, 746],
          [259, 110],
        ],
        "#9c675e",
        13,
      );
    } else if (index === 2 || index === 6) {
      for (let i = 0; i < (index === 2 ? 15 : 8); i++) {
        const x = random() * span,
          y = random() * h;
        const size = (index === 2 ? 80 : 63) + random() * 155;
        for (let ring = 0; ring < 3; ring++) {
          ctx.beginPath();
          ctx.ellipse(
            x,
            y,
            size * (1 - ring * 0.19),
            size * (0.45 - ring * 0.08),
            random() * 0.4,
            0,
            Math.PI * 2,
          );
          ctx.fillStyle =
            ring % 2 ? chapter.shore : index === 2 ? "#92c9a9" : "#bbd389";
          ctx.fill();
        }
      }
      if (index === 6)
        line(
          [
            [0, 658],
            [269, 587],
            [520, 636],
            [807, 577],
            [1125, 610],
            [1536, 553],
          ],
          "#dccc91",
          92,
        );
    } else if (index === 3) {
      for (let x = -h; x < span; x += 160) {
        path(
          [
            [x, 0],
            [x + 58, 0],
            [x + h, h],
            [x + h - 58, h],
          ],
          chapter.shore,
        );
      }
      for (let i = 0; i < 32; i++) {
        ctx.beginPath();
        ctx.arc(
          random() * span,
          random() * h,
          14 + random() * 43,
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = "#f4cbd6";
        ctx.lineWidth = 5;
        ctx.stroke();
      }
    } else if (index === 4) {
      const road = [
        [160, 682],
        [229, 393],
        [441, 240],
        [658, 293],
        [807, 515],
        [1076, 602],
        [1320, 402],
        [1373, 181],
      ];
      ctx.lineJoin = "round";
      line(road, chapter.shore, 179);
      line(road, "#5a7085", 146);
      line(road, "#fff0bf", 5, [22, 22]);
      for (const x of [1240, 1265, 1290, 1315, 1340]) {
        line(
          [
            [x, 401],
            [x + 32, 441],
          ],
          "#dce4d6",
          8,
        );
      }
    } else if (index === 5) {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const b = a + 0.15;
        path(
          [
            [mid, 430],
            [mid + 1400 * Math.cos(a), 430 + 1400 * Math.sin(a)],
            [mid + 1400 * Math.cos(b), 430 + 1400 * Math.sin(b)],
          ],
          chapter.shore,
        );
      }
      for (const r of [147, 308, 465]) {
        ctx.beginPath();
        ctx.ellipse(mid, 435, r, r * 0.7, 0, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#e9c394";
        ctx.stroke();
      }
    } else if (index === 7) {
      path(
        [
          [0, 0],
          [275, 0],
          [315, 250],
          [470, 346],
          [362, 500],
          [230, 620],
          [280, h],
          [0, h],
        ],
        "#544a76",
      );
      path(
        [
          [span, 0],
          [1266, 0],
          [1308, 247],
          [1110, 442],
          [1258, 596],
          [1175, h],
          [span, h],
        ],
        "#493c69",
      );
      line(
        [
          [180, 733],
          [546, 641],
          [932, 605],
          [1278, 572],
        ],
        chapter.shore,
        94,
      );
      line(
        [
          [180, 733],
          [546, 641],
          [932, 605],
          [1278, 572],
        ],
        "#dbc6ad",
        4,
        [19, 16],
      );
      for (let i = 0; i < 65; i++) {
        const x = random() * span,
          y = random() * h;
        path(
          [
            [x - 9, y],
            [x - 4, y - 10],
            [x + 7, y - 16],
            [x + 17, y + 4],
          ],
          "#756390",
        );
      }
    } else if (index === 8) {
      const sand = [
        [0, 402],
        [214, 374],
        [372, 476],
        [553, 411],
        [741, 460],
        [919, 349],
        [1115, 375],
        [1302, 282],
        [span, 271],
      ];
      path([...sand, [span, h], [0, h]], chapter.shore);
      line(sand, "#eef6d1", 22);
      line(
        sand.map(([x, y]) => [x, y - 35]),
        "#9de5d8",
        8,
      );
      line(
        sand.map(([x, y]) => [x, y - 74]),
        "#80ced0",
        8,
      );
    } else {
      for (let i = 0; i < 5; i++) {
        const points = Array.from({ length: 20 }, (_, j) => [
          j * 84,
          215 + i * 88 + Math.sin(j * 0.58 + i * 0.73) * 64,
        ]);
        line(points, i % 2 ? chapter.shore : "#467570", 13);
      }
      for (let i = 0; i < 32; i++) {
        const x = random() * span,
          y = random() * h;
        path(
          [
            [x - 10, y],
            [x + 5, y - 7],
            [x + 14, y],
            [x + 4, y + 4],
          ],
          "#68918a",
        );
      }
    }

    ctx.restore();
    for (let i = 0; i < 175; i++) {
      const x = random() * w,
        y = random() * h;
      ctx.fillStyle = i % 3 ? "#fff8d238" : "#30244031";
      ctx.fillRect(x, y, 2 + random() * 9, 1 + random() * 2);
    }
  }

  function pageArtwork(chapter, index, side) {
    return canvasTexture(768, 868, (ctx, w, h) => {
      const random = seeded(210 + index * 30 + side);
      ctx.fillStyle = "#ead7a6";
      ctx.fillRect(0, 0, w, h);
      const fold = ctx.createLinearGradient(0, 0, w, 0);
      fold.addColorStop(side ? 0 : 1, "#80624286");
      fold.addColorStop(side ? 0.12 : 0.88, "#a67e3b00");
      ctx.fillStyle = fold;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#967344a5";
      for (const inset of [24, 30])
        ctx.strokeRect(inset, 28, w - inset * 2, h - 56);
      ctx.save();
      ctx.beginPath();
      ctx.rect(55, 57, w - 110, h - 147);
      ctx.clip();
      paintTerrain(ctx, w, h, chapter, index, side, random);
      ctx.restore();
      for (let i = 0; i < 14000; i++) {
        ctx.fillStyle = random() > 0.5 ? "#fff7d922" : "#44351c20";
        ctx.fillRect(random() * w, random() * h, 1 + random() * 1.6, 1);
      }
      ctx.font = "19px Georgia";
      ctx.fillStyle = "#6c5636";
      ctx.textAlign = side ? "right" : "left";
      ctx.fillText(
        side ? `PLATE  /  ${formatPage(index + 1)}` : chapter.plate,
        side ? w - 57 : 57,
        h - 54,
      );
    });
  }

  const art = chapters.map((chapter, index) =>
    [0, 1].map(
      (side) =>
        new T.MeshStandardMaterial({
          map: pageArtwork(chapter, index, side),
          side: T.DoubleSide,
          roughness: 1,
        }),
    ),
  );

  const pagePlane = () => new T.PlaneGeometry(half, depth, 38, 1);
  function orientArtwork(geometry, flipped) {
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = (i % 39) / 38;
      uv.setX(i, flipped ? 1 - u : u);
    }
    uv.needsUpdate = true;
  }

  function placePaper(geometry, side, lift = 0, curl = 0) {
    const p = geometry.attributes.position;
    const direction = side ? 1 : -1;
    for (let i = 0; i < p.count; i++) {
      const u = (i % 39) / 38;
      const z = i < 39 ? -depth / 2 : depth / 2;
      const angle = lift + curl * (u - 0.44) * (1 + (0.25 * z) / depth);
      const arch = 0.17 * Math.sin(Math.PI * u) - 0.06 * u;
      p.setXYZ(
        i,
        direction * (half * u * Math.cos(angle) - arch * Math.sin(angle)),
        half * u * Math.sin(angle) + arch * Math.cos(angle),
        z,
      );
    }
    p.needsUpdate = true;
    geometry.computeVertexNormals();
  }

  const pages = [0, 1].map((side) => {
    const sign = side ? 1 : -1;
    block(book, sign * 3.73, -0.42, 0, 7.5, 0.16, 8.55, "#71402d");
    block(book, sign * 3.63, -0.294, 0, 7.3, 0.145, 8.25, "#b59661");
    for (let i = 0; i < 8; i++) {
      const geometry = pagePlane();
      placePaper(geometry, side);
      const leaf = mesh(
        book,
        geometry,
        paper(i % 2 ? "#d6bf91" : "#ba9e6c"),
        0,
        -0.24 + 0.03 * i,
      );
      leaf.castShadow = false;
    }
    const geometry = pagePlane();
    placePaper(geometry, side);
    orientArtwork(geometry, side === 0);
    const surface = mesh(book, geometry, art[0][side], 0, 0.025);
    surface.castShadow = false;
    return surface;
  });

  block(book, 0, -0.34, 0.035, 0.3, 0.19, 8.53, "#79432d");
  for (let i = 0; i < 13; i++) {
    const stitch = mesh(
      book,
      new T.TorusGeometry(0.078, 0.015, 5, 14, Math.PI),
      paper("#aa8652"),
      0,
      0.025,
      (i - 6) * 0.59,
    );
    stitch.castShadow = false;
  }

  // A single segmented leaf bends around the spine, with different artwork on its two sides.
  const turnMaterials = art.map((spread) =>
    spread.map((page, side) => {
      const material = page.clone();
      material.side = side === 1 ? T.FrontSide : T.BackSide;
      return material;
    }),
  );
  const turning = [0, 1].map((side) => {
    const geometry = pagePlane();
    orientArtwork(geometry, side === 0);
    const leaf = mesh(book, geometry, turnMaterials[0][side], 0, 0.061);
    leaf.frustumCulled = false;
    leaf.visible = false;
    return leaf;
  });

  function hinge(layer, x, z) {
    const pivot = new T.Group();
    pivot.position.set(x, 0.17, z);
    pivot.rotation.y = -0.07;
    layer.group.add(pivot);
    layer.hinges.push(pivot);
    return pivot;
  }

  function oval(parent, x, y, z, width, height, color, angle = 0) {
    const shape = disc(parent, x, y, z, 1, color);
    shape.scale.set(width, height, 1);
    shape.rotation.z = angle;
    return shape;
  }

  function sign(parent, text, x, y, z, width, color) {
    const label = canvasTexture(768, 180, (ctx, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#fff1b1";
      ctx.lineWidth = 8;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.fillStyle = "#fff6d5";
      ctx.font = "bold 67px Georgia";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, w / 2, h / 2 + 4, w - 74);
    });
    return mesh(
      parent,
      new T.PlaneGeometry(width, (width * 180) / 768),
      new T.MeshStandardMaterial({ map: label, roughness: 1 }),
      x,
      y,
      z,
    );
  }

  const characters = createBookCharacters(T, mesh, paper);

  function actionProp(parent, kind) {
    const prop = new T.Group();
    parent.add(prop);
    if (kind === "burger") {
      for (const [y, width, height, color] of [
        [-0.09, 0.34, 0.11, "#db9c58"],
        [0, 0.33, 0.062, "#9c5949"],
        [0.06, 0.36, 0.05, "#9acf6e"],
        [0.15, 0.34, 0.13, "#ffc782"],
      ]) {
        oval(prop, 0, y, 0, width, height, color);
      }
    } else if (kind === "net") {
      block(prop, 0, 0.24, 0, 0.068, 0.96, 0.068, "#b58a60");
      mesh(
        prop,
        new T.TorusGeometry(0.31, 0.032, 6, 24),
        paper("#fff0bb"),
        0,
        0.91,
        0,
      );
      for (const offset of [-0.15, 0, 0.15]) {
        block(prop, offset, 0.91, 0, 0.019, 0.49, 0.017, "#e2e3bf").rotation.z =
          0.4;
        block(
          prop,
          0,
          0.91 + offset,
          0,
          0.49,
          0.018,
          0.017,
          "#e2e3bf",
        ).rotation.z = 0.4;
      }
    } else if (kind === "bubbles") {
      bubbleRing(prop, 0, 0, 0, 0.27);
      bubbleRing(prop, 0.36, 0.43, 0, 0.18);
      bubbleRing(prop, -0.25, 0.56, 0, 0.12);
    } else if (kind === "boat") {
      cut(
        prop,
        [
          [-0.83, 0.34],
          [0.84, 0.34],
          [0.59, -0.06],
          [-0.63, -0.06],
        ],
        "#efc786",
        0,
        0,
        0,
        0.28,
      );
      cut(
        prop,
        [
          [-0.73, 0.22],
          [0.73, 0.22],
          [0.66, 0.11],
          [-0.68, 0.11],
        ],
        "#eb7969",
        0,
        0,
        0.29,
      );
      for (const x of [-0.51, 0.52])
        disc(prop, x, -0.067, 0.14, 0.126, "#574d66", 16);
    } else if (kind === "flag") {
      block(prop, 0, 0.25, 0, 0.044, 0.97, 0.044, "#e0bd85");
      cut(
        prop,
        [
          [0, 0.7],
          [0.57, 0.57],
          [0, 0.38],
        ],
        "#f18091",
      );
    } else if (kind === "camera") {
      block(prop, 0, 0, 0, 0.61, 0.36, 0.17, "#646087");
      disc(prop, 0, 0, 0.094, 0.14, "#a9dde7");
      block(prop, -0.17, 0.2, 0, 0.18, 0.096, 0.11, "#ffe4ab");
    } else if (kind === "spark") {
      for (const [x, y, size] of [
        [0, 0, 0.23],
        [0.35, 0.23, 0.17],
        [-0.22, 0.4, 0.12],
      ]) {
        const star = cut(
          prop,
          [
            [0, 1],
            [0.26, 0.24],
            [1, 0],
            [0.26, -0.24],
            [0, -1],
            [-0.26, -0.24],
            [-1, 0],
            [-0.26, 0.24],
          ],
          "#ffebae",
          x,
          y,
          0,
        );
        star.scale.setScalar(size);
      }
    } else if (kind === "wand") {
      bubbleRing(prop, 0, 0.13, 0, 0.125);
      block(prop, 0, -0.13, 0, 0.045, 0.27, 0.045, "#8bbfc9");
    } else if (kind === "lens") {
      mesh(
        prop,
        new T.TorusGeometry(0.25, 0.034, 8, 24),
        paper("#e7d69b"),
        0,
        0.29,
        0,
      );
      disc(prop, 0, 0.29, -0.025, 0.235, "#b2dfcb", 24);
      block(prop, 0, -0.04, 0, 0.075, 0.32, 0.073, "#966e51");
    } else if (kind === "ticket") {
      cut(
        prop,
        [
          [-0.25, -0.105],
          [-0.2, -0.05],
          [-0.25, 0],
          [-0.25, 0.1],
          [0.25, 0.1],
          [0.2, 0.05],
          [0.25, 0],
          [0.25, -0.1],
        ],
        "#f3bd86",
      );
      for (const x of [-0.11, 0.03, 0.13])
        block(prop, x, 0.03, 0.041, 0.04, 0.026, 0.017, "#b77d83");
    } else if (kind === "surf") {
      const board = mesh(
        prop,
        new T.SphereGeometry(1, 16, 9),
        paper("#f4bb70"),
      );
      board.scale.set(0.8, 0.051, 0.26);
      const stripe = mesh(
        prop,
        new T.SphereGeometry(1, 12, 8),
        paper("#f48275"),
        0,
        0.036,
      );
      stripe.scale.set(0.59, 0.019, 0.073);
    } else if (kind === "lantern") {
      block(prop, 0, 0.11, 0, 0.25, 0.3, 0.21, "#bde19b");
      for (const y of [-0.061, 0.284])
        block(prop, 0, y, 0, 0.29, 0.057, 0.25, "#58766b");
      mesh(
        prop,
        new T.TorusGeometry(0.094, 0.019, 6, 18),
        paper("#6b8070"),
        0,
        0.358,
      );
    } else if (kind === "wheel") {
      mesh(prop, new T.TorusGeometry(0.235, 0.038, 8, 24), paper("#ab7661"));
      for (let i = 0; i < 3; i++) {
        block(prop, 0, 0, 0, 0.38, 0.042, 0.035, "#ab7661").rotation.z =
          (i * Math.PI) / 3;
      }
    }
    prop.visible = false;
    return prop;
  }

  // The motion callback returns the character pose and, when needed, the hand prop pose.
  const characterActions = [
    [
      {
        label: "挥手",
        pose: (t, e) => ({
          roll: 0.1 * e * Math.sin(t * 16),
          armBeat: 0.18 * e * Math.sin(t * 27),
        }),
      },
      {
        label: "蹦两下",
        prop: "spark",
        pose: (t, e) => ({
          y: 0.78 * Math.abs(Math.sin(t * 2 * Math.PI)),
          roll: -0.13 * Math.sin(t * 2 * Math.PI),
          hand: [0.61, 0.15, 0.1, 0],
        }),
      },
    ],
    [
      {
        label: "送餐",
        prop: "burger",
        pose: (t, e) => ({
          x: 0.54 * e,
          z: 0.48 * e,
          roll: -0.16 * e,
          hand: [0.63, 1.15 + 0.2 * e, 0.18, -0.12 * e],
        }),
      },
      {
        label: "咬一口",
        prop: "burger",
        pose: (t, e) => ({
          y: 0.06 * Math.sin(t * 29) * e,
          sy: 1 - 0.11 * e * Math.abs(Math.sin(t * 23)),
          hand: [0.25 * (1 - e), 0.62 + 0.48 * e, 0.12, 0],
        }),
      },
    ],
    [
      {
        label: "挥捕网",
        prop: "net",
        pose: (t, e) => ({
          roll: -0.23 * Math.sin(t * 2 * Math.PI),
          x: 0.21 * e,
          hand: [0.77, 0.7, 0.12, 0.87 - 2.13 * t],
        }),
      },
      {
        label: "蹲下躲水母",
        prop: "spark",
        pose: (t, e) => ({
          sy: 1 - 0.43 * e,
          sx: 1 + 0.22 * e,
          x: -0.42 * e,
          roll: 0.2 * e,
          hand: [0.75, 1.84, 0.14, 0],
        }),
      },
    ],
    [
      {
        label: "吹泡泡",
        prop: "bubbles",
        pose: (t, e) => ({
          z: 0.14 * e,
          sx: 1 + 0.085 * e * Math.sin(t * 13),
          roll: -0.11 * e,
          hand: [0.38 + t * 1.05, 1.12 + t * 0.92, 0.1, -t * 0.3],
        }),
      },
      {
        label: "拍破泡泡",
        prop: "spark",
        pose: (t, e) => ({
          x: 0.57 * e,
          y: 0.28 * e,
          roll: -0.35 * e,
          hand: [0.88, 1.24, 0.1, t * 2],
        }),
      },
    ],
    [
      {
        label: "开练习船",
        prop: "boat",
        pose: (t, e) => ({
          x: 0.83 * Math.sin(t * Math.PI * 2) * e,
          z: 0.55 * e,
          y: 0.19 * e,
          roll: 0.14 * Math.sin(t * 14) * e,
          hand: [0, 0.08, 0.24, 0],
        }),
      },
      {
        label: "挥信号旗",
        prop: "flag",
        pose: (t, e) => ({
          roll: 0.13 * Math.sin(t * 10) * e,
          hand: [0.72, 1.09, 0.11, 0.75 * Math.sin(t * 18)],
        }),
      },
    ],
    [
      {
        label: "转一圈",
        prop: "spark",
        pose: (t, e) => ({
          yaw: Math.PI * 2 * T.MathUtils.smoothstep(t, 0, 1),
          y: 0.46 * e,
          x: 0.22 * Math.sin(t * 2 * Math.PI),
          hand: [0.79, 1.08, 0.16, -t * 1.1],
        }),
      },
      {
        label: "拍张照",
        prop: "camera",
        pose: (t, e) => ({
          z: 0.32 * e,
          roll: 0.13 * e,
          hand: [0.12, 0.58 + 0.54 * e, 0.2, 0],
          flash: Math.abs(t - 0.57) < 0.085,
        }),
      },
    ],
    [
      {
        label: "照照叶片",
        prop: "lens",
        pose: (t, e) => ({
          roll: -0.22 * e,
          z: 0.31 * e,
          sy: 1 - 0.14 * e,
          hand: [0.57, 0.94 + 0.64 * e, 0.28, -0.41 * e],
        }),
      },
      {
        label: "伸懒腰",
        pose: (t, e) => ({
          sy: 1 + 0.18 * e,
          sx: 1 - 0.11 * e,
          armBeat: 0.32 * e,
          yaw: -0.28 * e,
        }),
      },
    ],
    [
      {
        label: "招手拦车",
        pose: (t, e) => ({
          x: 0.26 * e,
          yaw: 0.39 * e,
          roll: -0.12 * e,
          armBeat: (0.22 + 0.16 * Math.sin(t * 25)) * e,
        }),
      },
      {
        label: "翻找车票",
        prop: "ticket",
        pose: (t, e) => ({
          roll: 0.18 * e * Math.sin(t * 12),
          sy: 1 - 0.13 * e,
          hand: [0.12, 0.77 + 0.59 * e, 0.45, -0.85 + 1.2 * t],
        }),
      },
    ],
    [
      {
        label: "踩板冲浪",
        prop: "surf",
        pose: (t, e) => ({
          x: 1.2 * Math.sin(t * Math.PI * 2) * e,
          z: 0.3 * e,
          y: 0.25 * e,
          roll: 0.27 * Math.sin(t * 12) * e,
          hand: [0, 0.015, 0.11, 0],
        }),
      },
      {
        label: "扑进沙滩",
        prop: "spark",
        pose: (t, e) => ({
          z: 0.49 * e,
          sy: 1 - 0.48 * e,
          sx: 1 + 0.2 * e,
          roll: 0.41 * e,
          hand: [0.75, 0.24, 0.18, t],
        }),
      },
    ],
    [
      {
        label: "提灯探路",
        prop: "lantern",
        pose: (t, e) => ({
          x: 0.54 * e,
          z: 0.22 * e,
          yaw: 0.37 * Math.sin(t * 9) * e,
          hand: [0.79, 0.75 + 0.42 * e, 0.31, 0.27 * e * Math.sin(t * 14)],
        }),
      },
      {
        label: "吓一跳",
        pose: (t, e) => ({
          x: -0.5 * e,
          y: 0.84 * e * Math.abs(Math.sin(t * 7)),
          z: 0.36 * e,
          roll: 0.32 * e,
          sy: 1 + 0.12 * e,
          armBeat: 0.4 * e,
        }),
      },
    ],
  ];

  function setActorPose(actor, progress) {
    const { body, puppet, staticProp, prop, flash, action } = actor;
    const active = progress > 0 && progress < 1;
    const motion = active
      ? action.pose(progress, Math.sin(progress * Math.PI))
      : {};
    body.position.set(motion.x ?? 0, motion.y ?? 0, motion.z ?? 0);
    body.rotation.set(0, motion.yaw ?? 0, motion.roll ?? 0);
    body.scale.set(motion.sx ?? 1, motion.sy ?? 1, 1);
    puppet.apply(
      motion.armBeat ??
        (active
          ? Math.sin(progress * Math.PI * 5) *
            Math.sin(progress * Math.PI) *
            0.13
          : 0),
    );
    if (staticProp) staticProp.visible = !active;
    if (prop) prop.visible = Boolean(motion.hand);
    if (prop && motion.hand) {
      const [x, y, z, roll] = motion.hand;
      prop.position.set(x, y, z);
      prop.rotation.z = roll;
      const size = T.MathUtils.smoothstep(
        Math.min(progress, 1 - progress),
        0,
        0.14,
      );
      prop.scale.setScalar(size);
    }
    if (flash) flash.visible = Boolean(motion.flash);
  }

  function character(layer, x, z, size, index) {
    const figure = hinge(layer, x, z);
    const body = new T.Group();
    figure.add(body);
    const puppet = characters.build(body, layer.chapterIndex, index, size);
    const action = layer.actions[index];
    const prop = action.prop ? actionProp(body, action.prop) : null;
    const flash = action.prop === "camera" ? actionProp(prop, "spark") : null;
    if (flash) flash.position.set(0, 0.15, 0.23);
    let staticProp = null;
    if (puppet.prop) {
      const [kind, px, py, pz, roll] = puppet.prop;
      staticProp = actionProp(puppet.rig, kind);
      staticProp.position.set(px, py, pz);
      staticProp.rotation.z = roll;
      staticProp.visible = true;
    }
    const actor = {
      body,
      puppet,
      staticProp,
      action,
      prop,
      flash,
      started: null,
      timer: null,
    };
    body.userData.actor = actor;
    layer.actors.push(actor);
  }

  function seaFlower(layer, x, y, z, size, color) {
    const pole = hinge(layer, x, z);
    block(pole, 0, y / 2, -0.04, 0.025, y, 0.03, "#648fac");
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4 + 0.3;
      oval(
        pole,
        Math.cos(angle) * size * 0.55,
        y + Math.sin(angle) * size * 0.55,
        0.02,
        size * 0.53,
        size * 0.27,
        color,
        angle,
      );
    }
    disc(pole, 0, y, 0.027, size * 0.24, "#eadc9d");
  }

  function seaweed(layer, x, z, height, color) {
    const stem = hinge(layer, x, z);
    cut(
      stem,
      [
        [-0.16, 0],
        [-0.37, height * 0.4],
        [-0.27, height * 0.64],
        [-0.4, height * 0.92],
        [-0.19, height * 0.79],
        [-0.09, height * 0.46],
        [-0.02, height],
        [0.17, height * 0.79],
        [0.13, height * 0.44],
        [0.39, height * 0.81],
        [0.34, height * 0.4],
        [0.17, 0],
      ],
      color,
    );
  }

  function windowRing(parent, x, y, z, radius, lens) {
    mesh(
      parent,
      new T.TorusGeometry(radius, radius * 0.2, 8, 24),
      paper("#81c5ca"),
      x,
      y,
      z,
    );
    mesh(parent, new T.CircleGeometry(radius * 0.92, 24), lens, x, y, z);
    oval(
      parent,
      x - radius * 0.28,
      y + radius * 0.3,
      z + 0.012,
      radius * 0.3,
      radius * 0.08,
      "#d4f3e5",
      0.4,
    );
  }

  function pineapple(layer) {
    const house = hinge(layer, 2.62, -0.52);
    layer.target = house;

    const rind = canvasTexture(768, 512, (ctx, w, h) => {
      ctx.fillStyle = "#ef9e43";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#a85238";
      ctx.lineWidth = 5;
      for (const direction of [-1, 1]) {
        for (let x = -w; x < w * 2; x += 76.8) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x + direction * w * 0.66, h);
          ctx.stroke();
        }
      }
      const random = seeded(127);
      for (let i = 0; i < 13000; i++) {
        ctx.fillStyle = random() > 0.5 ? "#ffeab749" : "#9b41152d";
        ctx.fillRect(random() * w, random() * h, 2, 2);
      }
    });
    const profile = [
      [0, 0],
      [0.84, 0],
      [1.22, 0.23],
      [1.38, 0.8],
      [1.43, 1.41],
      [1.32, 2.13],
      [0.98, 2.64],
      [0.52, 2.86],
      [0, 2.88],
    ];
    mesh(
      house,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        32,
      ),
      new T.MeshStandardMaterial({ map: rind, roughness: 1 }),
    );

    for (const [x, slant, height, color] of [
      [-0.23, 0.62, 1.39, "#579e73"],
      [0.08, -0.15, 1.65, "#399c82"],
      [0.19, -0.55, 1.32, "#77aa54"],
      [-0.42, 0.94, 1.12, "#7eb66b"],
      [0.38, -0.88, 1.12, "#429474"],
    ]) {
      const leaf = cut(
        house,
        [
          [-0.13, 0],
          [-0.34, height * 0.54],
          [-0.23, height * 0.78],
          [0, height],
          [0.04, height * 0.71],
          [0.29, height * 0.35],
          [0.18, 0],
        ],
        color,
        x,
        2.65,
        0.01,
      );
      leaf.rotation.z = slant;
    }
    const arch = [
      [-0.39, 0.04],
      [-0.39, 0.73],
      [-0.28, 0.92],
      [0, 1.04],
      [0.28, 0.92],
      [0.39, 0.73],
      [0.39, 0.04],
    ];
    cut(house, arch, "#487e9e", 0, 0, 1.22, 0.13);
    cut(
      house,
      arch.map(([x, y]) => [x * 0.85, y * 0.88 + 0.04]),
      "#689cb1",
      0,
      0,
      1.36,
    );
    const glass = new T.MeshStandardMaterial({
      color: "#8de1d8",
      emissive: "#ffcf6a",
      emissiveIntensity: 0,
    });
    for (const [x, y, z, angle] of [
      [-0.62, 1.57, 1.29, -0.44],
      [0.58, 1.96, 1.24, 0.44],
    ]) {
      const frame = new T.Group();
      frame.position.set(x, y, z);
      frame.rotation.y = angle;
      house.add(frame);
      windowRing(frame, 0, 0, 0, 0.25, glass);
    }
    block(house, 0, 0.047, 1.26, 0.88, 0.094, 0.44, "#acbcb2");
    windowRing(house, 0, 0.72, 1.41, 0.12, glass);
    disc(house, 0.23, 0.4, 1.415, 0.048, "#f5cc78");
    layer.react = () => {
      glass.emissiveIntensity = layer.active ? 1.25 : 0;
    };

    const neighbor = hinge(layer, -2.65, -0.7);
    cut(
      neighbor,
      [
        [-0.87, 0],
        [-0.71, 2.44],
        [-0.54, 2.9],
        [0.58, 2.88],
        [0.78, 2.43],
        [0.83, 0],
      ],
      "#7696a5",
      0,
      0,
      -0.4,
      0.83,
    );
    block(neighbor, 0, 0.46, 0.48, 0.49, 0.85, 0.09, "#54697d");
    for (const x of [-0.36, 0.36])
      oval(neighbor, x, 1.75, 0.49, 0.17, 0.11, "#4d657e");
    cut(
      neighbor,
      [
        [-0.14, 1.8],
        [0.04, 2.19],
        [0.22, 1.42],
        [-0.24, 1.42],
      ],
      "#9ebbc0",
      0,
      0,
      0.53,
    );
    cut(
      neighbor,
      [
        [-0.95, 1.95],
        [-0.62, 2.04],
        [-0.63, 1.47],
        [-0.87, 1.36],
      ],
      "#8cacb9",
      0,
      0,
      0.46,
    );
    cut(
      neighbor,
      [
        [0.65, 2.04],
        [0.96, 1.95],
        [0.87, 1.36],
        [0.65, 1.48],
      ],
      "#8cacb9",
      0,
      0,
      0.46,
    );
    const rock = hinge(layer, -5.1, 0.22);
    mesh(
      rock,
      new T.SphereGeometry(0.83, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      paper("#b98570"),
    );
    block(rock, 0, 0.84, 0, 0.055, 0.7, 0.055, "#6a635a");
    for (const angle of [-0.85, 0.85]) {
      const antenna = block(rock, 0, 1.14, 0, 0.7, 0.05, 0.05, "#6a635a");
      antenna.rotation.z = angle;
    }
  }

  function galley(layer) {
    const restaurant = hinge(layer, 2.35, -0.72);
    layer.target = restaurant;
    block(restaurant, 0, 0.08, 0.2, 4.1, 0.16, 2.13, "#be805a");
    const wall = [
      [-1.82, 0],
      [-1.72, 1.89],
      [-1.38, 2.42],
      [-0.77, 2.82],
      [0, 2.92],
      [0.77, 2.82],
      [1.38, 2.42],
      [1.72, 1.89],
      [1.82, 0],
    ];
    cut(restaurant, wall, "#b76d4d", 0, 0.1, -0.68, 1.35);
    cut(
      restaurant,
      wall.map(([x, y]) => [x * 0.91, y * 0.93]),
      "#dea36d",
      0,
      0.14,
      0.69,
    );
    for (const x of [-1.39, -0.92, -0.46, 0, 0.46, 0.92, 1.39]) {
      block(
        restaurant,
        x,
        Math.abs(x) > 1 ? 1.08 : 1.23,
        0.741,
        0.043,
        Math.abs(x) > 1 ? 1.89 : 2.12,
        0.035,
        "#b27353",
      );
    }
    const glass = new T.MeshStandardMaterial({
      color: "#70c4d1",
      emissive: "#ffc96d",
      emissiveIntensity: 0,
    });
    for (const x of [-1.04, 1.04])
      windowRing(restaurant, x, 1.37, 0.79, 0.42, glass);
    block(restaurant, 0, 0.64, 0.81, 0.58, 1.1, 0.1, "#54748a");
    disc(restaurant, 0.17, 0.62, 0.87, 0.047, "#f4d393");
    sign(restaurant, "KRUSTY KRAB", 0, 2.44, 0.77, 2.66, "#a54654");
    for (const [i, color] of [
      "#f1bf55",
      "#e47e85",
      "#6fc6b5",
      "#f1bf55",
      "#e47e85",
      "#6fc6b5",
    ].entries()) {
      const x = (i - 2.5) * 0.44;
      const y = 3.27 + 0.31 * Math.abs(x);
      cut(
        restaurant,
        [
          [-0.16, 0],
          [0.16, 0],
          [0, -0.28],
        ],
        color,
        x,
        y,
        0.68,
      );
    }
    for (const x of [-1.4, 1.4])
      block(restaurant, x, 2.73, 0.64, 0.052, 1.82, 0.052, "#896158");

    const burger = hinge(layer, -2.72, -0.1);
    const serving = new T.Group();
    burger.add(serving);
    block(burger, 0, 0.58, 0, 1.67, 0.16, 0.73, "#68a4ab");
    block(burger, 0, 0.26, 0, 1.47, 0.45, 0.65, "#5d8da4");
    for (const [y, w, h, color] of [
      [0.77, 0.67, 0.15, "#e4a05d"],
      [0.92, 0.64, 0.08, "#955046"],
      [1.01, 0.69, 0.056, "#96bd65"],
      [1.07, 0.61, 0.05, "#e87760"],
      [1.22, 0.62, 0.18, "#f4b865"],
    ]) {
      oval(serving, 0, y, 0.37, w, h, color);
    }
    for (const [x, y] of [
      [-0.34, 1.28],
      [-0.07, 1.33],
      [0.23, 1.3],
      [0.39, 1.22],
    ]) {
      oval(serving, x, y, 0.38, 0.049, 0.017, "#fff0b6", 0.38);
    }
    layer.react = () => {
      glass.emissiveIntensity = layer.active ? 1.07 : 0;
      serving.position.y = layer.active ? 0.25 : 0;
    };
  }

  function jellyfish(layer, x, z, y, size, color, spots) {
    const stand = hinge(layer, x, z);
    block(stand, 0, y / 2, -0.045, 0.034, y, 0.034, "#80a6b9");
    const jelly = new T.Group();
    jelly.position.y = y;
    jelly.scale.setScalar(size);
    stand.add(jelly);
    for (const [i, offset] of [-0.35, -0.13, 0.14, 0.37].entries()) {
      cut(
        jelly,
        [
          [-0.045, 0],
          [0.04, 0],
          [0.14, -0.24],
          [0.03, -0.4],
          [0.075, -0.61],
          [-0.015, -0.69],
          [-0.075, -0.39],
          [0.035, -0.22],
        ],
        spots,
        offset,
        0.015,
        0.018,
      ).rotation.z = (i - 1.5) * 0.16;
    }
    cut(
      jelly,
      [
        [-0.63, 0],
        [-0.59, 0.27],
        [-0.47, 0.48],
        [-0.26, 0.62],
        [0, 0.68],
        [0.26, 0.62],
        [0.47, 0.48],
        [0.59, 0.27],
        [0.63, 0],
        [0.41, -0.07],
        [0.22, -0.016],
        [0, -0.07],
        [-0.22, -0.016],
        [-0.43, -0.07],
      ],
      color,
    );
    for (const [dx, dy, r] of [
      [-0.27, 0.22, 0.095],
      [0.06, 0.47, 0.107],
      [0.29, 0.24, 0.09],
    ]) {
      oval(jelly, dx, dy, 0.043, r, r * 0.77, spots);
    }
    return { stand, jelly, y };
  }

  function jellyFields(layer) {
    const jellies = [
      jellyfish(layer, 2.6, -0.87, 2.97, 1.96, "#f990b9", "#c55e9f"),
      jellyfish(layer, 5.12, -1.2, 2.04, 1.02, "#efb1c7", "#b770ac"),
      jellyfish(layer, -0.12, -1.52, 2.17, 1.1, "#b8abed", "#8e78c4"),
      jellyfish(layer, -3.47, -0.1, 1.59, 0.88, "#ea90b5", "#bc65a1"),
      jellyfish(layer, 4.78, 0.94, 1.09, 0.7, "#f4a6ac", "#ca7198"),
    ];
    layer.target = jellies[0].stand;
    let time = 0;
    layer.animate = (dt) => {
      time += dt * 2.4;
      for (const [i, { jelly, y }] of jellies.entries()) {
        jelly.position.y = y + Math.sin(time + i * 0.84) * 0.27;
        jelly.rotation.z = Math.sin(time * 0.8 + i) * 0.14;
      }
    };
  }

  function bubbleRing(parent, x, y, z, size) {
    const ring = mesh(
      parent,
      new T.TorusGeometry(size, size * 0.045, 6, 32),
      paper("#b9f4ef"),
      x,
      y,
      z,
    );
    ring.castShadow = false;
    oval(
      ring,
      -size * 0.46,
      size * 0.56,
      0.013,
      size * 0.22,
      size * 0.042,
      "#f8ffef",
      0.55,
    ).castShadow = false;
    return ring;
  }

  function bubbleStand(layer) {
    const stall = hinge(layer, 2.77, -0.86);
    layer.target = stall;
    for (const x of [-1.29, 1.29])
      block(stall, x, 1.62, 0.42, 0.1, 3.24, 0.11, "#847298");
    block(stall, 0, 0.46, 0, 2.74, 0.92, 1.38, "#cf91b5");
    block(stall, 0, 0.99, 0, 3, 0.15, 1.52, "#fff1c5");
    block(stall, 0, 2.96, -0.24, 3.05, 0.1, 1.65, "#f1b8ce").rotation.x = -0.22;
    for (let i = 0; i < 8; i++) {
      cut(
        stall,
        [
          [-0.18, 0],
          [-0.18, 0.35],
          [0.18, 0.35],
          [0.18, 0],
          [0.09, -0.1],
          [-0.09, -0.1],
        ],
        i % 2 ? "#ef90ae" : "#fff0c1",
        (i - 3.5) * 0.368,
        2.6,
        0.61,
      );
    }
    sign(stall, "BUBBLE STAND", 0, 2.16, 0.43, 2.45, "#9877a8");
    for (const [x, color] of [
      [-0.76, "#87d1d4"],
      [-0.24, "#eeb979"],
      [0.36, "#cbaddc"],
    ]) {
      block(stall, x, 1.25, 0.37, 0.29, 0.4, 0.31, color);
      block(stall, x, 1.49, 0.37, 0.19, 0.11, 0.19, "#f3e3c3");
    }
    const rings = [
      [-3.4, 2.9, -1.6, 0.43],
      [-2.27, 3.69, -2, 0.61],
      [-0.23, 3.12, -2.8, 0.32],
      [4.48, 3.46, -2.04, 0.44],
      [5.42, 2.48, -0.56, 0.54],
    ].map(([x, y, z, size]) => {
      const support = hinge(layer, x, z);
      block(support, 0, y / 2, -0.04, 0.022, y, 0.025, "#80b7ba");
      return { ring: bubbleRing(support, 0, y, 0, size), y };
    });
    let time = 0;
    layer.animate = (dt) => {
      time += dt * 2.7;
      rings.forEach(({ ring, y }, i) => {
        ring.position.y = y + 0.2 * Math.sin(time + i);
        ring.rotation.y = 0.36 * Math.sin(time * 0.75 + i);
      });
    };
  }

  function boatingSchool(layer) {
    const school = hinge(layer, 2.6, -1.45);
    layer.target = school;
    block(school, 0, 0.1, 0, 3.7, 0.19, 1.7, "#b58669");
    cut(
      school,
      [
        [-1.82, 0.65],
        [-2.02, 1.01],
        [-2.19, 1.56],
        [2.19, 1.56],
        [1.94, 0.95],
        [1.68, 0.65],
      ],
      "#f2e1ba",
      0,
      0,
      -0.56,
      1.12,
    );
    cut(
      school,
      [
        [-2.07, 1.18],
        [-2.19, 1.56],
        [2.19, 1.56],
        [2.02, 1.18],
      ],
      "#ca7864",
      0,
      0,
      -0.577,
      1.154,
    );
    block(school, 0.28, 2.19, 0.03, 2.03, 1.27, 1.03, "#c4dde0");
    cut(
      school,
      [
        [-1.26, 2.81],
        [0.1, 3.28],
        [1.18, 2.81],
      ],
      "#7a9bb1",
      0.28,
      0,
      -0.56,
      1.18,
    );
    const lens = new T.MeshStandardMaterial({
      color: "#80c9db",
      emissive: "#ffdba0",
      emissiveIntensity: 0,
    });
    for (const x of [-0.34, 0.33, 0.98])
      windowRing(school, x, 2.29, 0.59, 0.22, lens);
    sign(school, "BOATING SCHOOL", 0, 1.02, 0.618, 2.28, "#796e95");
    const signal = hinge(layer, -3.89, -0.65);
    block(signal, 0, 1, 0, 0.09, 2, 0.09, "#6d6b85");
    block(signal, 0, 1.95, 0, 0.42, 0.88, 0.28, "#52607c");
    const stop = disc(signal, 0, 2.16, 0.154, 0.138, "#f6847b");
    const go = disc(signal, 0, 1.75, 0.154, 0.138, "#55796e");
    layer.react = () => {
      stop.material = paper(layer.active ? "#ab666d" : "#f6847b");
      go.material = paper(layer.active ? "#c1ef8b" : "#55796e");
      lens.emissiveIntensity = layer.active ? 0.9 : 0;
    };
    for (const [x, z] of [
      [-4.8, 1.75],
      [0.59, 2.02],
      [4.9, 0.7],
    ]) {
      const cone = hinge(layer, x, z);
      cut(
        cone,
        [
          [-0.28, 0],
          [-0.17, 0.08],
          [0, 0.63],
          [0.17, 0.08],
          [0.28, 0],
        ],
        "#f1a16c",
      );
      cut(
        cone,
        [
          [-0.12, 0.24],
          [-0.08, 0.38],
          [0.08, 0.38],
          [0.12, 0.24],
        ],
        "#fff0c4",
        0,
        0,
        0.04,
      );
    }
  }

  function gloveWorld(layer) {
    const wheel = hinge(layer, 2.89, -0.79);
    layer.target = wheel;
    for (const angle of [-0.4, 0.4]) {
      block(
        wheel,
        Math.sign(angle) * 0.54,
        1.05,
        0.08,
        0.15,
        2.35,
        0.17,
        "#e3a986",
      ).rotation.z = angle;
    }
    const rotor = new T.Group();
    rotor.position.y = 2.52;
    wheel.add(rotor);
    mesh(rotor, new T.TorusGeometry(1.54, 0.057, 8, 48), paper("#eeb391"));
    disc(rotor, 0, 0, 0.06, 0.27, "#f2d18a", 12);
    const cabins = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      block(
        rotor,
        -Math.sin(angle) * 0.76,
        Math.cos(angle) * 0.76,
        0,
        0.045,
        1.52,
        0.056,
        "#e2ca9a",
      ).rotation.z = angle;
      const car = new T.Group();
      car.position.set(Math.cos(angle) * 1.57, Math.sin(angle) * 1.57, 0.13);
      rotor.add(car);
      cabins.push(car);
      cut(
        car,
        [
          [-0.31, 0.05],
          [-0.23, -0.43],
          [0.23, -0.43],
          [0.31, 0.05],
        ],
        ["#e89dbf", "#a7c8e5", "#f2c575", "#9ed7bf"][i % 4],
      );
      block(car, 0, -0.07, 0.046, 0.56, 0.055, 0.055, "#f7e3ab");
      block(car, 0, 0.17, 0, 0.039, 0.25, 0.045, "#897fa0");
    }
    layer.animate = (dt) => {
      rotor.rotation.z += dt * 0.52;
      cabins.forEach((car) => {
        car.rotation.z = -rotor.rotation.z;
      });
    };
    const gate = hinge(layer, -3.5, -0.8);
    for (const x of [-1, 1])
      block(gate, x, 1.45, 0, 0.16, 2.9, 0.18, "#ce83ac");
    sign(gate, "GLOVE WORLD", 0, 2.85, 0.13, 2.52, "#a26bab");
    const glove = cut(
      gate,
      [
        [-0.35, 0],
        [-0.58, 0.36],
        [-0.48, 0.54],
        [-0.27, 0.36],
        [-0.39, 1.0],
        [-0.22, 1.09],
        [-0.09, 0.62],
        [-0.1, 1.27],
        [0.08, 1.29],
        [0.15, 0.67],
        [0.25, 1.12],
        [0.44, 1.05],
        [0.39, 0.61],
        [0.57, 0.83],
        [0.71, 0.68],
        [0.55, 0.24],
        [0.32, 0],
      ],
      "#f3d792",
      0,
      3.14,
      0,
    );
    glove.scale.setScalar(0.73);
  }

  function treeDome(layer) {
    const garden = hinge(layer, 2.41, -0.58);
    layer.target = garden;
    const base = mesh(
      garden,
      new T.CylinderGeometry(2.33, 2.42, 0.24, 48),
      paper("#9a9165"),
      0,
      0.03,
    );
    base.scale.z = 0.8;
    const sod = mesh(
      garden,
      new T.CylinderGeometry(2.26, 2.26, 0.12, 48),
      paper("#acf094"),
      0,
      0.19,
    );
    sod.scale.z = 0.8;
    for (const y of [0.23, 0.36]) {
      const frame = mesh(
        garden,
        new T.TorusGeometry(2.28, 0.055, 8, 48),
        paper("#a7e2c4"),
        0,
        y,
      );
      frame.rotation.x = -Math.PI / 2;
      frame.scale.y = 0.8;
    }
    const tree = new T.Group();
    garden.add(tree);
    mesh(
      tree,
      new T.CylinderGeometry(0.17, 0.35, 2.57, 9),
      paper("#986247"),
      -0.25,
      1.32,
      -0.13,
    ).rotation.z = -0.13;
    for (const [x, y, z, s, color] of [
      [-0.85, 2.5, 0.03, 0.92, "#77b869"],
      [0.62, 2.7, 0.1, 0.83, "#92cd70"],
      [0, 3.16, -0.14, 0.84, "#b5dc7c"],
      [-0.4, 2.98, 0.51, 0.72, "#a0d16b"],
      [0.62, 2.32, -0.66, 0.65, "#72a861"],
    ]) {
      const leaf = mesh(
        tree,
        new T.IcosahedronGeometry(s, 1),
        paper(color),
        x,
        y,
        z,
      );
      leaf.scale.set(1.12, 0.82, 1);
    }
    const domeMat = new T.MeshBasicMaterial({
      color: "#a4f4d4",
      transparent: true,
      opacity: 0.14,
      side: T.FrontSide,
      depthWrite: false,
    });
    const glass = mesh(
      garden,
      new T.SphereGeometry(2.28, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat,
      0,
      0.36,
    );
    glass.scale.set(1, 1.65, 0.8);
    glass.castShadow = false;
    glass.renderOrder = 3;
    for (const angle of [-0.62, 0.64, 1.51]) {
      const rib = mesh(
        garden,
        new T.TorusGeometry(2.28, 0.027, 6, 46, Math.PI),
        paper("#dcf3d0"),
        0,
        0.36,
      );
      rib.rotation.y = angle;
      rib.scale.set(1 - 0.13 * Math.abs(Math.sin(angle)), 1.65, 1);
      rib.castShadow = false;
    }
    const lock = hinge(layer, -0.18, -0.14);
    block(lock, 0, 0.62, 0, 1.27, 1.23, 1.08, "#a6b99e");
    windowRing(
      lock,
      0,
      0.7,
      0.57,
      0.42,
      new T.MeshStandardMaterial({ color: "#76bca2" }),
    );
    sign(lock, "AIR LOCK", 0, 1.41, 0.57, 1.15, "#657d51");
    const vent = new T.Group();
    vent.position.set(0, 1.96, 0.61);
    lock.add(vent);
    mesh(vent, new T.TorusGeometry(0.23, 0.033, 8, 22), paper("#9bcbb2"));
    for (let i = 0; i < 3; i++)
      block(vent, 0, 0, 0, 0.4, 0.051, 0.034, "#9bcbb2").rotation.z =
        (i * Math.PI) / 3;
    layer.react = () => {
      domeMat.opacity = layer.active ? 0.23 : 0.14;
    };
    layer.animate = (dt) => {
      vent.rotation.z += dt * 2.05;
    };
  }

  function rockBottom(layer) {
    const canyon = hinge(layer, 0, -2.7);
    cut(
      canyon,
      [
        [-6.5, 0],
        [-6.36, 3.86],
        [-5.33, 4.25],
        [-4.73, 3.81],
        [-3.75, 4.23],
        [-3.43, 2.87],
        [-2.58, 2.38],
        [-2.02, 1.29],
        [-0.8, 0],
      ],
      "#493f78",
      0,
      0,
      -0.12,
      0.31,
    );
    cut(
      canyon,
      [
        [0.79, 0],
        [2.48, 1.29],
        [2.91, 2.81],
        [4.03, 3.26],
        [4.62, 4.32],
        [5.47, 3.96],
        [6, 4.3],
        [6.37, 3.89],
        [6.54, 0],
      ],
      "#5f4c8c",
      0,
      0,
      -0.19,
      0.31,
    );
    cut(
      canyon,
      [
        [2.62, 0],
        [3.76, 1.41],
        [4.34, 3.0],
        [5.7, 3.48],
        [6.54, 3.27],
        [6.54, 0],
      ],
      "#7a5898",
      0,
      0,
      0.23,
      0.13,
    );
    cut(
      canyon,
      [
        [-6.5, 0],
        [-6.21, 3.4],
        [-5.2, 3.62],
        [-4.67, 2.53],
        [-3.69, 2.19],
        [-2.23, 0],
      ],
      "#624f91",
      0,
      0,
      0.23,
      0.13,
    );
    const bus = hinge(layer, 1.78, -0.34);
    layer.target = bus;
    cut(
      bus,
      [
        [-1.65, 0.19],
        [-1.67, 1.52],
        [-1.28, 1.8],
        [1.25, 1.8],
        [1.63, 1.43],
        [1.63, 0.19],
      ],
      "#b8a26c",
      0,
      0,
      -0.58,
      1.15,
    );
    block(bus, 0, 0.57, 0.583, 3.3, 0.19, 0.06, "#d68b50");
    const glass = new T.MeshStandardMaterial({
      color: "#8c95c2",
      emissive: "#f6c95f",
      emissiveIntensity: 0,
    });
    for (const x of [-1.07, -0.44, 0.19, 0.83]) {
      mesh(bus, new T.BoxGeometry(0.47, 0.41, 0.064), glass, x, 1.22, 0.602);
    }
    for (const x of [-1.09, 1.01]) {
      disc(bus, x, 0.22, 0.637, 0.28, "#29263f", 20);
      disc(bus, x, 0.22, 0.643, 0.117, "#b9a5a9", 14);
    }
    const lamp = hinge(layer, -2.9, -0.41);
    block(lamp, 0, 1.15, 0, 0.088, 2.3, 0.088, "#9b89b8");
    sign(lamp, "ROCK BOTTOM", 0, 2.01, 0.054, 2.05, "#65508a");
    const glow = new T.PointLight("#ffc066", 3.9, 6);
    glow.position.set(0, 1.36, 1);
    bus.add(glow);
    layer.react = () => {
      glass.emissiveIntensity = layer.active ? 1.35 : 0;
      glow.visible = layer.active;
    };
  }

  function gooLagoon(layer) {
    const pier = hinge(layer, 2.15, -0.74);
    layer.target = pier;
    for (const x of [-1.58, -0.83, -0.08, 0.67, 1.42]) {
      block(pier, x, 0.2, 0.65, 0.13, 0.53, 0.17, "#ae794e");
      block(pier, x, 0.2, -0.41, 0.13, 0.53, 0.17, "#ae794e");
    }
    for (let i = 0; i < 12; i++) {
      block(
        pier,
        (i - 5.5) * 0.29,
        0.44,
        0.13,
        0.276,
        0.11,
        1.6,
        i % 2 ? "#ceaa6e" : "#e3bd7e",
      );
    }
    block(pier, 0.69, 1.44, -0.11, 0.07, 2, 0.07, "#c28568");
    const parasol = new T.Group();
    parasol.position.set(0.69, 2.45, -0.11);
    pier.add(parasol);
    for (let i = 0; i < 10; i++) {
      const theta = (i * Math.PI) / 5;
      const sweep = new T.ConeGeometry(
        1.28,
        0.59,
        4,
        1,
        true,
        theta,
        Math.PI / 5,
      );
      mesh(parasol, sweep, paper(i % 2 ? "#fff0be" : "#ef7881"));
    }
    sign(pier, "GOO LAGOON", 0.6, 1.08, 0.59, 1.55, "#51829c");
    const waves = [
      [-5.47, -1.49, 1.12],
      [-4.21, -2.4, 0.82],
      [-2.38, -1.65, 0.87],
      [4.99, 1.12, 0.78],
      [5.56, -1.93, 0.88],
    ].map(([x, z, size]) => {
      const bank = hinge(layer, x, z);
      const crest = cut(
        bank,
        [
          [-0.97, 0],
          [-0.62, 0.3],
          [-0.24, 0.8],
          [0.19, 0.84],
          [0.45, 0.62],
          [0.23, 0.66],
          [0.26, 0.44],
          [0.59, 0.22],
          [0.97, 0.03],
        ],
        "#74d4db",
      );
      cut(
        crest,
        [
          [-0.66, 0.25],
          [-0.24, 0.8],
          [0.19, 0.84],
          [0.45, 0.62],
          [0.23, 0.66],
          [0.02, 0.72],
          [-0.28, 0.55],
        ],
        "#eff6d4",
        0,
        0,
        0.045,
      );
      crest.scale.setScalar(size);
      return crest;
    });
    let time = 0;
    layer.animate = (dt) => {
      time += dt * 2.6;
      waves.forEach((wave, i) => {
        wave.position.y = 0.1 + 0.1 * Math.sin(time + i);
        wave.rotation.z = 0.09 * Math.sin(time + i);
      });
      parasol.rotation.y = time * 0.22;
    };
  }

  function ghostShip(layer) {
    const wreck = hinge(layer, 1.48, -0.71);
    layer.target = wreck;
    const vessel = new T.Group();
    vessel.position.y = 0.33;
    wreck.add(vessel);
    cut(
      vessel,
      [
        [-2.82, 1.22],
        [-2.21, 0.37],
        [-1.36, 0.04],
        [1.55, 0.05],
        [2.4, 0.54],
        [2.61, 1.37],
        [1.73, 1.07],
        [-1.68, 1.05],
      ],
      "#496b60",
      0,
      0,
      -0.67,
      1.27,
    );
    cut(
      vessel,
      [
        [-2.39, 0.72],
        [-2.12, 0.45],
        [-1.39, 0.18],
        [1.54, 0.19],
        [2.34, 0.61],
        [2.38, 0.79],
        [1.5, 0.46],
        [-1.42, 0.45],
      ],
      "#75927a",
      0,
      0,
      0.615,
    );
    for (const x of [-1.67, -1.12, -0.55, 1.17, 1.73])
      disc(vessel, x, 0.72, 0.633, 0.11, "#273e46", 14);
    block(vessel, 0.27, 2.36, 0, 0.13, 3.01, 0.14, "#847a63");
    block(vessel, 0.18, 3.45, 0.016, 2.48, 0.095, 0.098, "#847a63");
    cut(
      vessel,
      [
        [-1.05, 3.41],
        [1.32, 3.38],
        [1.11, 2.91],
        [1.19, 2.23],
        [0.78, 2.39],
        [0.42, 2.03],
        [0.14, 2.17],
        [-0.32, 2.04],
        [-0.25, 2.28],
        [-0.86, 2.11],
        [-0.74, 2.61],
      ],
      "#8abea6",
      0,
      0,
      0.116,
    );
    cut(
      vessel,
      [
        [0.22, 3.9],
        [1.13, 3.77],
        [0.72, 3.59],
        [0.22, 3.66],
      ],
      "#4d977e",
      0,
      0,
      0.1,
    );
    disc(vessel, 0.24, 2.87, 0.172, 0.25, "#cae6bf", 22);
    for (const x of [0.15, 0.33])
      disc(vessel, x, 2.9, 0.181, 0.052, "#3d6f5e", 12);
    block(vessel, 0.24, 2.66, 0.185, 0.2, 0.08, 0.016, "#cae6bf");
    const lanterns = [-1.94, 2.14].map((x) => {
      block(vessel, x, 1.36, 0.48, 0.078, 0.71, 0.09, "#757f64");
      const material = new T.MeshStandardMaterial({
        color: "#b0d397",
        emissive: "#6bf69b",
        emissiveIntensity: 0,
      });
      mesh(
        vessel,
        new T.BoxGeometry(0.24, 0.34, 0.22),
        material,
        x,
        1.65,
        0.57,
      );
      return material;
    });
    layer.react = () =>
      lanterns.forEach((material) => {
        material.emissiveIntensity = layer.active ? 1.7 : 0;
      });
    let time = 0;
    layer.animate = (dt) => {
      time += dt * 2.45;
      vessel.position.y = 0.33 + 0.15 * Math.sin(time);
      vessel.rotation.z = 0.037 * Math.sin(time * 0.72);
    };
    for (const [x, z, rotation] of [
      [-4.85, -1.15, -0.25],
      [4.73, -1.85, 0.39],
      [-4.82, 2.45, 0.19],
    ]) {
      const rib = hinge(layer, x, z);
      mesh(
        rib,
        new T.TorusGeometry(0.79, 0.069, 6, 23, Math.PI * 0.89),
        paper("#929d8c"),
        0,
        0.08,
        0,
      ).rotation.z = rotation;
    }
  }

  function buildSpread(index) {
    const group = new T.Group();
    book.add(group);
    const layer = {
      group,
      hinges: [],
      target: null,
      active: false,
      actors: [],
      actions: characterActions[index],
      chapterIndex: index,
    };
    const settings = [
      {
        flowers: [
          [-3.8, 3.64, -3.4, 0.81, "#9ad7bc"],
          [0.12, 4.1, -3.6, 0.7, "#b7b4e4"],
          [4.45, 3.67, -3.4, 0.89, "#80d4d3"],
        ],
      },
      {
        greens: [
          [-5.5, -1.8, 0.7, "#8ab9a0"],
          [5.55, 0.42, 0.67, "#a4b084"],
        ],
      },
      {
        greens: [
          [-6, -1.52, 1.61, "#71ad97"],
          [-4.4, -2.42, 1.68, "#7f98bc"],
          [-2.6, -1.89, 0.99, "#77ac89"],
          [0.86, -2.32, 1.59, "#96bea0"],
          [4.76, -2.51, 1.18, "#a391bf"],
          [5.85, 0.28, 1.57, "#5a9c91"],
          [-5.16, 2.16, 0.72, "#96bf8f"],
        ],
      },
      {
        flowers: [[5.69, 3.71, -2.5, 0.59, "#eab7d9"]],
        greens: [
          [-5.1, 1.03, 0.73, "#98adcc"],
          [4.92, -1.87, 0.78, "#9a85be"],
        ],
      },
      {
        greens: [
          [-5.84, -1.34, 0.65, "#8aaea8"],
          [5.58, -1.78, 0.66, "#9bb29e"],
        ],
      },
      {
        flowers: [
          [-5.65, 3.22, -2.58, 0.63, "#dba3d1"],
          [-0.58, 4.06, -3.34, 0.53, "#e1b88c"],
        ],
      },
      {
        greens: [
          [-5.58, -1.8, 1.12, "#81b67e"],
          [-3.9, -2.44, 1.4, "#9dc87e"],
          [-4.92, 1.64, 0.79, "#a1bd78"],
          [5.5, 0.33, 1.51, "#8abf88"],
        ],
      },
      {},
      {},
      {
        greens: [
          [-5.98, -2.15, 1.64, "#548780"],
          [5.87, -1, 1.52, "#589385"],
          [5.44, 1.64, 0.96, "#709b8e"],
        ],
      },
    ][index];
    for (const entry of settings.flowers ?? []) seaFlower(layer, ...entry);
    for (const entry of settings.greens ?? []) seaweed(layer, ...entry);
    [
      pineapple,
      galley,
      jellyFields,
      bubbleStand,
      boatingSchool,
      gloveWorld,
      treeDome,
      rockBottom,
      gooLagoon,
      ghostShip,
    ][index](layer);
    const positions = [
      [
        [-1.64, 1.58],
        [-4.08, 0.96],
      ],
      [
        [-0.83, 1.58],
        [-4.08, 0.96],
      ],
      [
        [-1.64, 1.58],
        [-0.1, 2.25],
      ],
      [
        [-2.16, 1.45],
        [0.37, 2.12],
      ],
      [
        [-1.65, 1.54],
        [-4.02, 1.2],
      ],
      [
        [-1.72, 1.52],
        [1.12, 2.06],
      ],
      [
        [-1.88, 1.72],
        [-4.3, 0.57],
      ],
      [
        [-1.85, 1.61],
        [0.41, 2.21],
      ],
      [
        [-2.16, 1.51],
        [0.5, 2.4],
      ],
      [
        [-2.21, 2.02],
        [2.74, 2.47],
      ],
    ][index];
    positions.forEach(([x, z], i) =>
      character(layer, x, z, i === 0 ? 2.12 : 1.94, i),
    );
    const marker = hinge(layer, 4.33, 2.64);
    block(marker, 0, 0.31, 0, 0.075, 0.62, 0.09, "#816783");
    sign(marker, chapters[index].plate, 0, 0.58, 0.066, 1.5, "#8d6189");
    layer.react?.();
    return layer;
  }

  const layers = chapters.map((_, i) => buildSpread(i));
  layers.forEach((layer, i) => {
    layer.group.visible = i === 0;
  });
  let current = 0;
  let transition = null;
  let yaw = -0.11;
  let pitch = 0.5;
  let pointer = null;
  let frame = 0;
  let last = 0;

  function pose(layer, openness) {
    layer.group.visible = openness > 0.015;
    if (!layer.group.visible) return;
    for (const [i, joint] of layer.hinges.entries()) {
      const lag = (i % 5) * 0.025;
      const amount = clamp((openness - lag) / (1 - lag), 0, 1);
      joint.rotation.x = (1 - amount) * 1.47;
      joint.scale.y = 0.44 + amount * 0.56;
    }
  }

  function updateUI() {
    const chapter = chapters[current];
    ui.chapter.textContent = chapter.chapter;
    ui.title.textContent = chapter.title;
    ui.subtitle.textContent = chapter.subtitle;
    ui.caption.textContent = chapter.caption;
    ui.page.firstChild.nodeValue = `${formatPage(current + 1)} `;
    ui.page.lastChild.nodeValue = ` ${formatPage(chapters.length)}`;
    document.body.dataset.chapter = String(current + 1);
    ui.prev.disabled = current === 0;
    ui.next.disabled = current === chapters.length - 1;
    ui.hotspot.disabled = Boolean(transition);
    for (const [i, control] of [ui.sponge, ui.patrick].entries()) {
      control.disabled = Boolean(transition);
      control.textContent = `${i === 0 ? "海绵宝宝" : "派大星"}${characterActions[current][i].label}`;
    }
    ui.hotspot.textContent = layers[current].active
      ? chapter.active
      : chapter.action;
    ui.hotspot.setAttribute("aria-pressed", layers[current].active);
  }

  function setPages(index) {
    pages.forEach((page, side) => {
      page.material = art[index][side];
    });
  }

  function canTurn(direction) {
    const next = current + direction;
    return next >= 0 && next < layers.length;
  }

  function beginTurn(direction, dragging) {
    for (const actor of layers[current].actors) resetActor(actor);
    stage.classList.remove("scene-target");
    transition = {
      from: current,
      next: current + direction,
      side: direction > 0 ? 1 : 0,
      dragging,
      progress: 0,
      settlement: null,
    };
    stage.classList.remove("page-edge");
    updateUI();
  }

  function finishTurn(progress) {
    const { from, next } = transition;
    current = progress === 1 ? next : from;
    pose(layers[from], current === from ? 1 : 0);
    pose(layers[next], current === next ? 1 : 0);
    setPages(current);
    for (const leaf of turning) leaf.visible = false;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    transition = null;
    updateUI();
    invalidate();
  }

  function settleTurn(to, duration) {
    const from = transition.progress;
    if (reducedMotion.matches || from === to) {
      finishTurn(to);
      return;
    }
    transition.settlement = { from, to, duration, start: performance.now() };
    invalidate();
  }

  function turn(direction) {
    if (transition || pointer || !canTurn(direction)) return;
    beginTurn(direction, false);
    settleTurn(1, 1260);
  }

  function drawTurn(progress) {
    const { from, next, side } = transition;
    const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
    const angle = Math.PI * progress;
    camera.zoom = 1 - 0.1 * Math.sin(angle);
    camera.updateProjectionMatrix();
    pose(layers[from], 1 - smooth(progress / 0.32));
    pose(layers[next], smooth((progress - 0.72) / 0.28));
    pages[side].material = art[progress > 0.008 ? next : from][side];
    const coveredSide = 1 - side;
    pages[coveredSide].material =
      art[progress >= 0.997 ? next : from][coveredSide];
    turning.forEach((leaf, face) => {
      leaf.visible = progress > 0.008 && progress < 0.997;
      if (leaf.visible) {
        leaf.material = turnMaterials[face === side ? from : next][face];
        placePaper(leaf.geometry, side, angle, 0.74 * Math.sin(angle));
      }
    });
  }

  function animateTurn(now) {
    const settlement = transition.settlement;
    if (settlement) {
      const { from, to, duration, start } = settlement;
      const t = clamp((now - start) / duration, 0, 1);
      if (t === 1) {
        finishTurn(to);
        return;
      }
      const eased = transition.dragging
        ? 1 - (1 - t) ** 3
        : T.MathUtils.smoothstep(t, 0, 1);
      transition.progress = T.MathUtils.lerp(from, to, eased);
    }
    if (!reducedMotion.matches) drawTurn(transition.progress);
  }

  function toggleTarget() {
    if (transition) return;
    const layer = layers[current];
    layer.active = !layer.active;
    layer.react?.();
    if (layer.animate && layer.active && reducedMotion.matches)
      layer.animate(0.65);
    updateUI();
    invalidate();
  }

  function resetActor(actor) {
    clearTimeout(actor.timer);
    actor.timer = null;
    actor.started = null;
    setActorPose(actor, 1);
  }

  function playActor(actor) {
    if (transition) return;
    resetActor(actor);
    if (reducedMotion.matches) {
      setActorPose(actor, actor.flash ? 0.57 : 0.5);
      actor.timer = setTimeout(() => {
        resetActor(actor);
        invalidate();
      }, 480);
    } else {
      actor.started = performance.now();
    }
    invalidate();
  }

  function invalidate() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function render(now) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 0.045) : 0;
    last = now;
    if (transition) animateTurn(now);
    const layer = layers[current];
    const animating = layer.active && layer.animate && !reducedMotion.matches;
    if (animating) layer.animate(dt);
    for (const actor of layer.actors) {
      if (actor.started === null) continue;
      const progress = clamp((now - actor.started) / 1540, 0, 1);
      if (progress === 1 || reducedMotion.matches) resetActor(actor);
      else setActorPose(actor, progress);
    }
    renderer.render(scene, camera);
    if (
      transition?.settlement ||
      animating ||
      layer.actors.some((actor) => actor.started !== null)
    )
      invalidate();
    else last = 0;
  }

  function resize() {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    positionCamera();
  }

  function positionCamera() {
    const portrait = camera.aspect < 0.85;
    camera.setViewOffset(
      stage.clientWidth,
      stage.clientHeight,
      0,
      portrait ? 0 : -stage.clientHeight * 0.065,
      stage.clientWidth,
      stage.clientHeight,
    );
    const distance = Math.max(17.4, (portrait ? 29.2 : 27.6) / camera.aspect);
    camera.position.set(
      0,
      Math.sin(pitch) * distance + 1.45,
      Math.cos(pitch) * distance,
    );
    camera.lookAt(0, 1.45, 0);
    book.rotation.y = yaw;
    camera.updateProjectionMatrix();
    invalidate();
  }

  const ray = new T.Raycaster();

  function aimRay(event, rect) {
    camera.updateMatrixWorld();
    book.updateMatrixWorld(true);
    ray.setFromCamera(
      {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((event.clientY - rect.top) / rect.height) * 2,
      },
      camera,
    );
  }

  function pageGrab(event) {
    const rect = stage.getBoundingClientRect();
    aimRay(event, rect);
    const hit = ray.intersectObjects(pages, false)[0];
    if (!hit) return null;
    const point = book.worldToLocal(hit.point.clone());
    const direction = Math.sign(point.x);
    const edge = point.z > depth * 0.29 ? 0.62 : 0.76;
    if (Math.abs(point.x) < half * edge || !canTurn(direction)) return null;

    // Project the path between equivalent points on the two pages.
    const start = hit.point.clone().project(camera);
    point.x *= -1;
    const end = book.localToWorld(point).project(camera);
    const dx = ((end.x - start.x) * rect.width) / 2;
    const dy = ((start.y - end.y) * rect.height) / 2;
    const travel = Math.max(Math.hypot(dx, dy), 1);
    return { direction, x: dx / travel, y: dy / travel, travel };
  }

  function pickScene() {
    const layer = layers[current];
    for (const { object } of ray.intersectObject(layer.group, true)) {
      if (!object.isMesh) continue;
      let target = null;
      let visible = true;
      for (
        let part = object;
        part && part !== layer.group;
        part = part.parent
      ) {
        if (!part.visible) visible = false;
        if (part.userData.actor) target = part.userData.actor;
        if (part === layer.target) target = layer.target;
      }
      if (visible) return target;
    }
    return null;
  }

  function updatePageDrag(event, dx, dy) {
    const { direction, x, y, travel } = pointer.page;
    const distance = dx * x + dy * y;
    const time = event.timeStamp;
    const samples = pointer.samples;
    samples.push({ distance, time });
    while (samples.length > 1 && time - samples[0].time > 110) {
      samples.shift();
    }
    if (!transition && distance >= 5) beginTurn(direction, true);
    if (transition) {
      // The tip of a hinged page moves faster near the middle of its arc.
      const fraction = clamp(distance / (travel * 0.82), 0, 1);
      transition.progress = Math.acos(1 - 2 * fraction) / Math.PI;
      invalidate();
    }
    return distance;
  }

  function shouldCompleteDrag(distance, time) {
    const { travel } = pointer.page;
    if (distance >= clamp(travel * 0.18, 24, 150)) return true;

    const sample = pointer.samples[0];
    const elapsed = time - sample.time;
    const speed = (distance - sample.distance) / Math.max(elapsed, 16);
    return distance >= clamp(travel * 0.07, 16, 60) && speed >= 0.55;
  }

  stage.addEventListener("pointerdown", (event) => {
    if (transition || pointer || event.button !== 0) return;
    pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      yaw,
      pitch,
      page: pageGrab(event),
      samples: [{ distance: 0, time: event.timeStamp }],
      moved: false,
    };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", (event) => {
    if (!pointer && !transition && event.pointerType === "mouse") {
      const edge = Boolean(pageGrab(event));
      stage.classList.toggle("page-edge", edge);
      stage.classList.toggle("scene-target", !edge && Boolean(pickScene()));
    }
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved && Math.hypot(dx, dy) < 5) return;
    pointer.moved = true;
    stage.classList.add("dragging");
    if (pointer.page) {
      updatePageDrag(event, dx, dy);
      return;
    }
    yaw = clamp(pointer.yaw + dx * 0.008, -0.65, 0.65);
    pitch = clamp(pointer.pitch + dy * 0.005, 0.35, 0.82);
    positionCamera();
  });
  function endPointer(event) {
    if (pointer?.id !== event.pointerId) return;
    const released = event.type === "pointerup";
    let complete = false;
    if (released && pointer.page) {
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      const distance = updatePageDrag(event, dx, dy);
      complete = shouldCompleteDrag(distance, event.timeStamp);
    }
    if (pointer.page && transition?.dragging) {
      const to = complete ? 1 : 0;
      const remaining = Math.abs(to - transition.progress);
      settleTurn(to, 240 + remaining * 410);
    } else if (!pointer.moved && released && !transition) {
      aimRay(event, stage.getBoundingClientRect());
      const hit = pickScene();
      if (hit && hit === layers[current].target) toggleTarget();
      else if (hit) playActor(hit);
    }
    pointer = null;
    stage.classList.remove("dragging", "page-edge", "scene-target");
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    stage.addEventListener(event, endPointer);
  }
  ui.prev.addEventListener("click", () => turn(-1));
  ui.next.addEventListener("click", () => turn(1));
  ui.hotspot.addEventListener("click", toggleTarget);
  [ui.sponge, ui.patrick].forEach((button, i) => {
    button.addEventListener("click", () =>
      playActor(layers[current].actors[i]),
    );
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      turn(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && transition) {
      if (transition.settlement) finishTurn(transition.settlement.to);
      else drawTurn(0);
    }
    invalidate();
  });
  new ResizeObserver(resize).observe(stage);
  resize();
  updateUI();
}
