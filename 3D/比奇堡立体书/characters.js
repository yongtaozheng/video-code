"use strict";

function createBookCharacters(T, mesh, paper) {
  const sphere = new T.SphereGeometry(1, 14, 10);
  const tube = new T.CylinderGeometry(1, 1, 1, 12);
  const vertical = new T.Vector3(0, 1, 0);
  const yellow = "#ffda47";
  const pink = "#f593a7";
  const cream = "#fff4dc";
  const ink = "#332b43";

  function ball(parent, x, y, z, sx, sy, sz, color) {
    const part = mesh(parent, sphere, paper(color), x, y, z);
    part.scale.set(sx, sy, sz);
    return part;
  }

  function rounded(parent, points, x, y, z, depth, bevel, color) {
    const path = new T.Shape();
    points.forEach(([px, py], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      const midpoint = [(px + nx) / 2, (py + ny) / 2];
      if (i === 0) {
        const [lx, ly] = points.at(-1);
        path.moveTo((px + lx) / 2, (py + ly) / 2);
      }
      path.quadraticCurveTo(px, py, ...midpoint);
    });
    path.closePath();
    const geometry = new T.ExtrudeGeometry(path, {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 5,
    });
    return mesh(parent, geometry, paper(color), x, y, z);
  }

  function roundedBox(parent, x, y, z, w, h, d, color) {
    const bevel = Math.min(w, h, d) * 0.13;
    const a = w / 2 - bevel;
    const b = h / 2 - bevel;
    const corner = Math.min(a, b) * 0.48;
    return rounded(
      parent,
      [
        [-a, -b + corner],
        [-a, -b],
        [-a + corner, -b],
        [a - corner, -b],
        [a, -b],
        [a, -b + corner],
        [a, b - corner],
        [a, b],
        [a - corner, b],
        [-a + corner, b],
        [-a, b],
        [-a, b - corner],
      ],
      x,
      y,
      z - d / 2 + bevel,
      d - 2 * bevel,
      bevel,
      color,
    );
  }

  function between(part, start, end, radius) {
    const axis = new T.Vector3().subVectors(end, start);
    part.position.copy(start).lerp(end, 0.5);
    part.scale.set(radius, axis.length(), radius);
    part.quaternion.setFromUnitVectors(vertical, axis.normalize());
  }

  function stroke(parent, a, b, radius, color) {
    const line = mesh(parent, tube, paper(color));
    between(line, new T.Vector3(...a), new T.Vector3(...b), radius);
    line.castShadow = false;
    return line;
  }

  function face(parent, patrick) {
    const eyesY = patrick ? 1.49 : 1.64;
    const eyesZ = patrick ? 0.277 : 0.29;
    const spacing = patrick ? 0.138 : 0.185;
    for (const side of [-1, 1]) {
      const x = side * spacing;
      ball(
        parent,
        x,
        eyesY,
        eyesZ,
        patrick ? 0.133 : 0.178,
        patrick ? 0.173 : 0.199,
        0.086,
        cream,
      );
      if (!patrick)
        ball(
          parent,
          x + 0.019,
          eyesY - 0.008,
          eyesZ + 0.076,
          0.078,
          0.09,
          0.023,
          "#66bae1",
        );
      ball(
        parent,
        x + 0.022,
        eyesY - 0.012,
        eyesZ + 0.089,
        patrick ? 0.044 : 0.048,
        0.066,
        0.017,
        ink,
      );
      ball(
        parent,
        x + 0.003,
        eyesY + 0.02,
        eyesZ + 0.106,
        0.017,
        0.022,
        0.009,
        "#ffffff",
      ).castShadow = false;
      if (patrick) {
        stroke(
          parent,
          [x - 0.075, eyesY + 0.19, eyesZ - 0.027],
          [x + 0.063, eyesY + 0.204, eyesZ - 0.028],
          0.013,
          "#8f4862",
        );
      } else {
        for (const [dx, tilt] of [
          [-0.085, -0.024],
          [0, 0],
          [0.085, 0.024],
        ]) {
          stroke(
            parent,
            [x + dx, eyesY + 0.166, eyesZ + 0.022],
            [x + dx + tilt, eyesY + 0.23, eyesZ + 0.022],
            0.012,
            ink,
          );
        }
        ball(parent, side * 0.33, 1.453, 0.29, 0.098, 0.061, 0.038, "#efaa55");
        for (const [fx, fy] of [
          [-0.034, 0.015],
          [0.025, 0.02],
          [0.006, -0.017],
        ]) {
          ball(
            parent,
            side * 0.33 + fx,
            1.453 + fy,
            0.326,
            0.011,
            0.011,
            0.006,
            "#ba6749",
          ).castShadow = false;
        }
      }
    }
    const mouthY = patrick ? 1.235 : 1.4;
    const mouthZ = patrick ? 0.325 : 0.304;
    rounded(
      parent,
      [
        [-0.234, 0.053],
        [-0.19, 0.017],
        [-0.055, -0.005],
        [0.088, 0.004],
        [0.23, 0.071],
        [0.204, -0.047],
        [0.13, -0.136],
        [-0.044, -0.151],
        [-0.169, -0.111],
      ],
      0,
      mouthY,
      mouthZ,
      0.022,
      0.007,
      "#773849",
    );
    ball(
      parent,
      0.021,
      mouthY - 0.108,
      mouthZ + 0.031,
      0.085,
      0.024,
      0.009,
      "#ef8899",
    );
    if (!patrick) {
      for (const x of [-0.047, 0.047])
        roundedBox(
          parent,
          x,
          mouthY - 0.017,
          mouthZ + 0.033,
          0.076,
          0.074,
          0.025,
          cream,
        );
      ball(parent, 0.017, 1.512, 0.373, 0.065, 0.053, 0.13, yellow).rotation.x =
        -0.28;
    }
  }

  function sponge(parent) {
    rounded(
      parent,
      [
        [-0.55, -0.01],
        [-0.59, 0.21],
        [-0.54, 0.38],
        [-0.6, 0.59],
        [-0.61, 0.84],
        [-0.38, 0.83],
        [-0.2, 0.869],
        [0.02, 0.84],
        [0.22, 0.86],
        [0.4, 0.815],
        [0.58, 0.84],
        [0.59, 0.63],
        [0.54, 0.47],
        [0.58, 0.27],
        [0.54, 0.09],
        [0.52, -0.01],
        [0.29, 0.01],
        [0.08, -0.02],
        [-0.18, 0.01],
        [-0.39, -0.02],
      ],
      0,
      1.215,
      -0.247,
      0.49,
      0.051,
      yellow,
    );
    roundedBox(parent, 0, 1.142, 0, 1.09, 0.18, 0.55, cream);
    roundedBox(parent, 0, 0.964, 0, 1.07, 0.238, 0.55, "#a76c4d");
    for (const x of [-0.35, -0.12, 0.12, 0.35])
      roundedBox(parent, x, 1.012, 0.269, 0.122, 0.032, 0.014, "#604156");
    rounded(
      parent,
      [
        [0, 0.122],
        [0.074, 0.05],
        [0.035, -0.005],
        [0.071, -0.088],
        [0, -0.15],
        [-0.071, -0.088],
        [-0.035, -0.005],
        [-0.074, 0.05],
      ],
      0,
      1.13,
      0.282,
      0.024,
      0.008,
      "#dc5060",
    );
    for (const [x, y, rx, ry] of [
      [-0.42, 1.88, 0.068, 0.045],
      [0.45, 1.88, 0.071, 0.047],
      [-0.43, 1.36, 0.056, 0.079],
      [0.42, 1.29, 0.066, 0.039],
      [-0.34, 1.26, 0.041, 0.023],
      [0.47, 1.52, 0.044, 0.06],
    ]) {
      const pore = ball(parent, x, y, 0.281, rx, ry, 0.013, "#d0a638");
      pore.castShadow = false;
    }
    for (const side of [-1, 1]) {
      for (const [y, z, r] of [
        [1.43, -0.115, 0.065],
        [1.72, 0.063, 0.073],
        [1.94, -0.107, 0.045],
        [1.31, 0.11, 0.033],
      ]) {
        const pore = ball(
          parent,
          side * 0.553,
          y,
          z,
          0.014,
          r * 0.87,
          r,
          "#d0a638",
        );
        pore.castShadow = false;
      }
    }
    face(parent, false);
  }

  function patrick(parent) {
    const profile = [
      [0, 0.63],
      [0.23, 0.66],
      [0.39, 0.83],
      [0.44, 1.02],
      [0.38, 1.19],
      [0.31, 1.4],
      [0.25, 1.57],
      [0.185, 1.76],
      [0.128, 1.96],
      [0.059, 2.13],
      [0, 2.17],
    ];
    const torso = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      24,
    );
    const vertices = torso.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i);
      vertices.setX(i, vertices.getX(i) + Math.max(y - 1.51, 0) ** 2 * 0.35);
      vertices.setZ(i, vertices.getZ(i) * 0.84);
    }
    torso.computeVertexNormals();
    mesh(parent, torso, paper(pink));
    const shorts = [
      [0, 0.67],
      [0.31, 0.68],
      [0.4, 0.76],
      [0.446, 0.91],
      [0.443, 0.975],
      [0, 0.943],
    ];
    const clothes = new T.LatheGeometry(
      shorts.map(([x, y]) => new T.Vector2(x, y)),
      24,
    );
    const hem = clothes.attributes.position;
    for (let i = 0; i < hem.count; i++) hem.setZ(i, hem.getZ(i) * 0.87);
    clothes.computeVertexNormals();
    mesh(parent, clothes, paper("#b1cf67"));
    for (const [angle, y] of [
      [-0.75, 0.858],
      [0.25, 0.791],
      [1.29, 0.858],
      [2.8, 0.805],
      [-2.6, 0.86],
    ]) {
      const print = new T.Group();
      print.position.set(0.413 * Math.sin(angle), y, 0.369 * Math.cos(angle));
      print.rotation.y = angle;
      parent.add(print);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        ball(
          print,
          Math.cos(a) * 0.033,
          Math.sin(a) * 0.033,
          0.011,
          0.034,
          0.025,
          0.009,
          "#a777b5",
        ).castShadow = false;
      }
    }
    ball(
      parent,
      0.025,
      1.055,
      0.371,
      0.031,
      0.018,
      0.009,
      "#b96a80",
    ).castShadow = false;
    face(parent, true);
  }

  function limb(parent, isPatrick, arm, side) {
    const root = new T.Vector3(
      side * (arm ? (isPatrick ? 0.337 : 0.49) : isPatrick ? 0.19 : 0.27),
      arm ? (isPatrick ? 1.18 : 1.36) : isPatrick ? 0.75 : 0.9,
      0,
    );
    const skin = isPatrick ? pink : yellow;
    const top = mesh(parent, tube, paper(skin));
    const bottom = mesh(parent, tube, paper(arm || isPatrick ? skin : cream));
    const joint = ball(parent, 0, 0, 0, 1, 1, 1, skin);
    const tip = new T.Group();
    parent.add(tip);
    const radius = arm
      ? isPatrick
        ? 0.103
        : 0.052
      : isPatrick
        ? 0.133
        : 0.064;
    if (arm) {
      if (!isPatrick)
        ball(parent, root.x, root.y, root.z, 0.117, 0.121, 0.122, cream);
      ball(
        tip,
        0,
        0,
        0,
        radius * 1.12,
        radius * (isPatrick ? 1.47 : 1.53),
        radius,
        skin,
      );
      if (!isPatrick) {
        for (const x of [-0.057, -0.014, 0.031])
          ball(tip, x, 0.071, 0.011, 0.026, 0.039, 0.032, skin);
        ball(tip, 0.061, 0.015, 0.024, 0.032, 0.052, 0.033, skin).rotation.z =
          -0.45;
      }
    } else {
      ball(
        tip,
        0,
        isPatrick ? 0.036 : 0.04,
        isPatrick ? 0.066 : 0.087,
        0.132,
        isPatrick ? 0.082 : 0.085,
        isPatrick ? 0.17 : 0.198,
        isPatrick ? skin : ink,
      );
      if (!isPatrick) {
        ball(tip, 0, 0.103, 0.014, 0.064, 0.085, 0.069, cream);
        ball(tip, 0, 0.153, 0.021, 0.068, 0.018, 0.071, "#ce687f");
      } else {
        ball(parent, root.x, root.y, root.z, 0.152, 0.144, 0.163, "#b1cf67");
      }
    }
    const elbow = new T.Vector3();
    const end = new T.Vector3();
    const axis = new T.Vector3();
    return (ends, pulse = 0) => {
      elbow.set(side * ends[0], ends[1], ends[2]);
      end.set(side * ends[3], ends[4] + pulse, ends[5]);
      between(top, root, elbow, radius);
      between(bottom, elbow, end, radius * (arm ? 0.84 : 0.93));
      joint.position.copy(elbow);
      joint.scale.setScalar(radius * 0.94);
      tip.position.copy(end);
      if (arm)
        tip.quaternion.setFromUnitVectors(
          vertical,
          axis.subVectors(end, elbow).normalize(),
        );
      else tip.rotation.y = side * 0.22;
    };
  }

  // Each chain stores elbow/knee and hand/foot coordinates. X is measured to each side.
  const spongeFeet = [
    [0.29, 0.48, 0.09, 0.32, 0.057, 0.15],
    [0.28, 0.49, -0.048, 0.35, 0.057, -0.09],
  ];
  const patrickFeet = [
    [0.26, 0.37, 0.06, 0.34, 0.038, 0.13],
    [0.27, 0.36, 0, 0.37, 0.038, -0.07],
  ];
  const poses = [
    [
      {
        yaw: -0.16,
        roll: 0.035,
        arms: [
          [0.82, 1.36, 0.09, 1.02, 1.86, 0.27],
          [0.77, 1.23, 0.1, 0.65, 0.93, 0.21],
        ],
        legs: spongeFeet,
      },
      {
        yaw: 0.19,
        roll: -0.06,
        arms: [
          [0.58, 1.03, 0.09, 0.33, 0.89, 0.31],
          [0.63, 1.1, 0.05, 0.37, 1.05, 0.29],
        ],
        legs: patrickFeet,
      },
    ],
    [
      {
        yaw: 0.29,
        roll: -0.055,
        arms: [
          [0.66, 1.15, 0.17, 0.37, 1.16, 0.54],
          [0.7, 1.16, 0.16, 0.37, 1.16, 0.54],
        ],
        legs: [
          [0.31, 0.48, 0.14, 0.43, 0.057, 0.23],
          [0.24, 0.47, -0.11, 0.27, 0.057, -0.23],
        ],
        prop: ["burger", 0, 1.27, 0.65, 0],
      },
      {
        yaw: -0.28,
        roll: 0.1,
        arms: [
          [0.51, 1.04, 0.15, 0.19, 1.26, 0.38],
          [0.56, 1.02, 0.12, 0.42, 0.86, 0.2],
        ],
        legs: patrickFeet,
      },
    ],
    [
      {
        yaw: 0.18,
        roll: -0.1,
        arms: [
          [0.7, 1.23, 0.12, 0.72, 1.08, 0.24],
          [0.82, 1.53, 0.13, 1.03, 1.78, 0.2],
        ],
        legs: [
          [0.39, 0.47, 0.03, 0.54, 0.057, 0.06],
          [0.31, 0.46, 0.06, 0.39, 0.057, 0.14],
        ],
        prop: ["net", 0.99, 1.38, 0.24, -0.59],
      },
      {
        yaw: -0.21,
        roll: 0.15,
        lean: -0.14,
        arms: [
          [0.67, 0.93, 0.18, 0.84, 1.08, 0.34],
          [0.67, 1.31, 0.21, 0.85, 1.64, 0.25],
        ],
        legs: [
          [0.35, 0.35, 0.18, 0.48, 0.18, 0.25],
          [0.34, 0.32, 0.16, 0.44, 0.18, 0.26],
        ],
      },
    ],
    [
      {
        yaw: 0.22,
        roll: -0.04,
        arms: [
          [0.71, 1.26, 0.08, 0.68, 1.15, 0.16],
          [0.74, 1.3, 0.17, 0.26, 1.48, 0.52],
        ],
        legs: spongeFeet,
        prop: ["wand", 0.31, 1.5, 0.57, -0.44],
      },
      {
        yaw: -0.28,
        roll: 0.1,
        arms: [
          [0.61, 1.32, 0.12, 0.79, 1.82, 0.2],
          [0.64, 1.29, 0.13, 0.62, 1.77, 0.26],
        ],
        legs: [
          [0.23, 0.37, 0.11, 0.24, 0.04, 0.13],
          [0.27, 0.41, -0.03, 0.39, 0.19, -0.15],
        ],
      },
    ],
    [
      {
        yaw: 0.18,
        roll: 0.07,
        arms: [
          [0.66, 1.23, 0.2, 0.31, 1.36, 0.52],
          [0.7, 1.2, 0.18, 0.31, 1.35, 0.52],
        ],
        legs: [
          [0.35, 0.45, 0.04, 0.44, 0.057, 0.08],
          [0.35, 0.45, 0.04, 0.49, 0.057, 0.13],
        ],
        prop: ["wheel", 0, 1.31, 0.57, 0],
      },
      {
        yaw: 0.32,
        roll: -0.08,
        arms: [
          [0.53, 1.0, 0.04, 0.26, 0.89, 0.23],
          [0.7, 1.35, 0.1, 0.94, 1.53, 0.14],
        ],
        legs: [
          [0.25, 0.4, -0.1, 0.26, 0.038, -0.21],
          [0.29, 0.36, 0.15, 0.36, 0.038, 0.23],
        ],
        prop: ["flag", 0.94, 1.25, 0.16, -0.4],
      },
    ],
    [
      {
        yaw: 0.35,
        roll: -0.12,
        arms: [
          [0.72, 1.12, 0.06, 0.93, 1.13, 0.18],
          [0.84, 1.52, 0.11, 1.25, 1.92, 0.16],
        ],
        legs: [
          [0.38, 0.48, 0.15, 0.5, 0.057, 0.27],
          [0.31, 0.46, -0.05, 0.47, 0.13, -0.15],
        ],
      },
      {
        yaw: 0.13,
        roll: 0.065,
        arms: [
          [0.53, 1.15, 0.16, 0.25, 1.43, 0.43],
          [0.55, 1.17, 0.2, 0.26, 1.43, 0.43],
        ],
        legs: patrickFeet,
        prop: ["camera", 0, 1.39, 0.49, 0],
      },
    ],
    [
      {
        yaw: 0.38,
        roll: -0.16,
        arms: [
          [0.76, 1.14, 0.09, 0.86, 0.97, 0.12],
          [0.68, 1.49, 0.18, 0.42, 1.62, 0.46],
        ],
        legs: [
          [0.36, 0.43, 0.07, 0.49, 0.057, 0.15],
          [0.31, 0.44, 0.11, 0.41, 0.057, 0.22],
        ],
        prop: ["lens", 0.43, 1.44, 0.51, 0.2],
      },
      {
        yaw: 0.21,
        roll: 0.13,
        arms: [
          [0.57, 1.5, 0.0, 0.54, 1.9, 0.19],
          [0.59, 1.5, -0.08, 0.47, 2.06, 0.02],
        ],
        legs: [
          [0.26, 0.41, 0.08, 0.3, 0.052, 0.2],
          [0.28, 0.38, -0.15, 0.42, 0.04, -0.17],
        ],
      },
    ],
    [
      {
        yaw: 0.45,
        roll: -0.055,
        arms: [
          [0.68, 1.2, 0.06, 0.52, 1.04, 0.16],
          [0.78, 1.75, 0.08, 0.83, 2.1, 0.26],
        ],
        legs: [
          [0.27, 0.48, 0.12, 0.31, 0.057, 0.24],
          [0.29, 0.42, -0.08, 0.4, 0.057, -0.13],
        ],
      },
      {
        yaw: -0.22,
        roll: 0.14,
        arms: [
          [0.55, 1.04, 0.14, 0.29, 1.1, 0.38],
          [0.65, 1.03, 0.2, 0.25, 0.99, 0.46],
        ],
        legs: [
          [0.24, 0.42, -0.08, 0.28, 0.041, -0.1],
          [0.31, 0.34, 0.14, 0.37, 0.04, 0.26],
        ],
        prop: ["ticket", 0.02, 1.08, 0.49, -0.22],
      },
    ],
    [
      {
        yaw: -0.18,
        roll: -0.19,
        arms: [
          [0.82, 1.3, 0.12, 1.14, 1.42, 0.14],
          [0.87, 1.54, 0.15, 1.18, 1.57, 0.12],
        ],
        legs: [
          [0.45, 0.47, 0.17, 0.66, 0.15, 0.09],
          [0.43, 0.4, 0.06, 0.62, 0.1, 0.14],
        ],
        prop: ["surf", 0, 0.024, 0.12, 0],
      },
      {
        yaw: -0.37,
        roll: 0.2,
        lean: -0.11,
        arms: [
          [0.72, 1.0, 0.2, 0.99, 1.15, 0.34],
          [0.59, 1.01, 0.05, 0.31, 0.8, 0.19],
        ],
        legs: [
          [0.42, 0.41, 0.08, 0.55, 0.16, 0.17],
          [0.32, 0.32, 0.16, 0.48, 0.16, 0.24],
        ],
      },
    ],
    [
      {
        yaw: 0.28,
        roll: 0.12,
        arms: [
          [0.75, 1.49, 0.09, 0.96, 1.43, 0.46],
          [0.61, 1.18, 0.07, 0.43, 1.08, 0.28],
        ],
        legs: [
          [0.35, 0.51, 0.15, 0.42, 0.057, 0.25],
          [0.28, 0.43, -0.14, 0.4, 0.057, -0.16],
        ],
        prop: ["lantern", -0.97, 1.01, 0.52, 0],
      },
      {
        yaw: -0.33,
        roll: -0.19,
        arms: [
          [0.73, 1.28, 0.24, 0.83, 1.49, 0.41],
          [0.66, 1.24, 0.15, 0.94, 1.33, 0.33],
        ],
        legs: [
          [0.32, 0.35, 0.15, 0.49, 0.055, 0.19],
          [0.33, 0.43, -0.03, 0.46, 0.21, -0.19],
        ],
      },
    ],
  ];

  function build(parent, chapter, index, size) {
    const rig = new T.Group();
    const sizeRatio = size / 2.13;
    rig.scale.setScalar(sizeRatio);
    parent.add(rig);
    const pose = poses[chapter][index];
    const isPatrick = index === 1;
    (isPatrick ? patrick : sponge)(rig);
    rig.rotation.set(0, pose.yaw, pose.roll);
    rig.position.y = pose.lean ?? 0;
    const arms = [-1, 1].map((side) => limb(rig, isPatrick, true, side));
    const legs = [-1, 1].map((side) => limb(rig, isPatrick, false, side));
    function apply(beat = 0) {
      arms.forEach((update, i) => update(pose.arms[i], beat * (i ? 1 : -0.65)));
      legs.forEach((update, i) => update(pose.legs[i]));
    }
    apply();
    return { rig, prop: pose.prop, apply };
  }

  return { build };
}
