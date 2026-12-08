const floor = 378;

const palette=['#ff969f','#ffb782','#ffe48f','#afe2ac','#9ddde4','#b9afe7'];
const squashTime=.08, extensionTime=.055, settleTime=.22;
const unicornPoseShapes = {
  graze: { drop: 1, tilt: 0.06, nod: 1.34, legs: [0.1, -0.14, -0.12, 0.17] },
  lounge: { drop: 8, tilt: -0.16, nod: 0.64, legs: [-1.35, -1.5, -1.1, -1.32] },
  read: { drop: 11, tilt: -0.38, nod: 0.45, legs: [-1.04, -1.36, -0.98, -1.57] },
  sandwich: { drop: 11, tilt: -0.38, nod: 0.37, legs: [-1.04, -1.15, -0.98, -1.44] },
};
const unicornRestPoses = Object.keys(unicornPoseShapes);

function blendPose(from, to, amount) {
  return from + (to - from) * amount;
}

function easePose(amount) {
  return amount * amount * (3 - 2 * amount);
}

function padOffset(age){
  if(age<squashTime)return 11*Math.sin(age/squashTime*Math.PI/2);
  const release=age-squashTime;
  if(release<extensionTime)return 11-27*Math.sin(release/extensionTime*Math.PI/2);
  const settle=(release-extensionTime)/settleTime;
  return settle<1 ? -16*(1-settle)**2*Math.cos(settle*Math.PI*2) : 0;
}

function scoreText(points) {
  return String(points).padStart(gameSettings.scoreDigits, '0');
}

function timeText(seconds) {
  const time = Math.ceil(seconds);
  return Math.floor(time / 60) + ':' + String(time % 60).padStart(2, '0');
}

function formatGameCopy(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? values[key] : match
  );
}

function applyGameCopy(root, copy = gameSettings.copy) {
  for (const element of root.querySelectorAll('[data-copy]')) {
    element.textContent = copy[element.dataset.copy];
  }
  for (const element of root.querySelectorAll('[data-copy-aria]')) {
    element.setAttribute('aria-label', formatGameCopy(copy[element.dataset.copyAria], { title: copy.title }));
  }
}

function collectionText(collected, total, template = gameSettings.copy.collectionSummary) {
  const percent = total > 0 ? Math.round(100 * collected / total) : 0;
  return formatGameCopy(template, { collected, total, percent });
}

function createGameArt(c) {
  function path(d, fill, stroke, width = 2) {
    const shape = new Path2D(d);
    c.fillStyle = fill;
    c.fill(shape);
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(shape);
    }
  }

  function oval(x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
  }

  function repeat({ width, world }, period, rate, draw) {
    const offset = world * rate % period;
    for (let i = -1; i <= Math.ceil(width / period); i++) {
      c.save();
      c.translate(i * period - offset, 0);
      draw();
      c.restore();
    }
  }

  const layers = {
    sky({ width, height, sky }) {
      const gradient = c.createLinearGradient(0, 0, 0, floor);
      gradient.addColorStop(0, '#b9b5e8');
      gradient.addColorStop(0.65, '#ffe0d6');
      gradient.addColorStop(1, '#ffeac8');
      c.fillStyle = gradient;
      c.fillRect(0, -sky, width, height);
    },
    sun({ width }) {
      oval(width * 0.77, 110, 58, 58, '#ffe9ac');
    },
    clouds(view) {
      repeat(view, 360, 0.09, () => {
        path('M20 97 Q18 87 36 86 Q33 68 56 64 Q74 60 83 78 Q104 70 114 87 Q133 86 136 97Z', '#fff4eb');
        path('M211 46 Q215 39 227 39 Q239 20 252 38 Q272 35 278 46Z', '#f7e5f0');
      });
    },
    mountains(view) {
      repeat(view, 480, 0.17, () => {
        path('M-60 310 L122 124 Q128 118 135 125 L253 247 L341 156 L530 333Z', '#b9a6ce');
        path('M122 124 L71 179 L99 166 L110 173 L127 153 L152 166 L145 153 L178 172 L135 125Z', '#fae1e8');
      });
    },
    hills(view) {
      repeat(view, 530, 0.29, () => {
        path('M-20 306 Q93 196 160 224 T322 240 Q440 174 550 248 L550 385 H-20Z', '#c8bfd8');
        path('M-10 332 Q88 269 177 288 T370 288 Q461 240 540 282 V385 H-10Z', '#9cc9bc');
      });
    },
    trees(view) {
      repeat(view, 207, 0.44, () => {
        for (const [x, height] of [[11, 66], [40, 91], [104, 52], [165, 77]]) {
          c.save();
          c.translate(x, 343);
          c.scale(height / 80, height / 80);
          path('M0 -80 L-12 -53 L-7 -54 L-20 -30 L-13 -32 L-27 -7 Q0 1 25 -7 L12 -33 L19 -30 L7 -55 L12 -52Z', '#77afa9');
          c.restore();
        }
      });
    },
    meadow(view) {
      repeat(view, 360, 0.58, () => {
        path('M-10 347 Q85 302 178 338 T370 335 V390 H-10Z', '#bbdcaf');
      });
    },
    flowers(view) {
      repeat(view, 125, 0.79, () => {
        for (let i = 0; i < 3; i++) {
          const x = 18 + i * 27;
          const y = 354 + i * 5;
          path('M' + x + ' 380 q4 -13 0 -23', '#7caa90', '#7caa90');
          oval(x, y, 3, 3, i % 2 ? '#ffb1a9' : '#fff1a8');
        }
      });
    },
    ground(view) {
      const { width, height } = view;
      c.fillStyle = '#956c8c';
      c.fillRect(0, floor, width, height - floor);
      palette.forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect(0, floor + 4 + i * 16, width, 16);
      });
      repeat(view, 55, 1, () => {
        path('M4 384 l7 0 -4 4 -7 0Z', '#fff0cd');
      });
    },
  };

  function scene(view) {
    for (const drawLayer of Object.values(layers)) drawLayer(view);
  }

  function unicorn(x, y, world, support, rest) {
    const ink = '#57405f';
    const amount = easePose(rest?.amount ?? 0);
    const age = rest?.age ?? 0;
    const kind = rest?.pose;
    const pose = unicornPoseShapes[kind] ?? unicornPoseShapes.graze;
    const tilt = amount * pose.tilt;
    const drop = amount * pose.drop;
    const bob = (support ? Math.sin(world / 12) * 2 : 0) * (1 - amount);
    const graze = kind === 'graze' ? 0.06 * Math.sin(age * 3) : 0;
    const sip = kind === 'lounge' ? occasionalMotion(age, 4.8, 1.5) : 0;
    const turn = kind === 'read' ? occasionalMotion(age, 3.9, 0.86) : 0;
    const bite = kind === 'sandwich' ? occasionalMotion(age, 3.1, 0.95) : 0;
    const nod = amount * (pose.nod + graze - sip * 0.17 + bite * 0.13);
    const cos = Math.cos(nod);
    const sin = Math.sin(nod);
    function headPoint(x, y) {
      const dx = x - 12;
      const dy = y + 45;
      return [12 + dx * cos - dy * sin, -45 + dx * sin + dy * cos];
    }
    const point = (x, y) => headPoint(x, y).join(' ');
    const showProps = easePose(Math.max(0, (amount - 0.25) / 0.75));

    c.save();
    c.translate(x, y);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (showProps > 0 && kind === 'graze') {
      c.save();
      c.globalAlpha *= showProps;
      drawGrass(age, ink);
      c.restore();
    }
    if (showProps > 0 && kind === 'lounge') {
      c.save();
      c.globalAlpha *= showProps;
      drawBeachBed(ink);
      c.restore();
    }

    c.translate(0, bob - 2 + drop);
    c.rotate(tilt);
    path('M-21 -42 Q-45 -64 -58 -36 Q-66 -17 -77 -23 Q-58 -3 -43 -29 Q-36 -44 -22 -32Z', '#c799e6', ink);
    path('M-27 -43 Q-49 -57 -56 -34 Q-65 -15 -73 -22 Q-57 -12 -49 -33 Q-43 -45 -27 -38Z', '#ffb0c4');

    for (let i = 0; i < 4; i++) {
      const gait = support ? Math.sin(world / 14 + i * 2.3) * 0.56 : (i % 2 ? -0.74 : 0.62);
      const gesture = i === 3 ? 0.45 * turn - 0.3 * bite : 0;
      const angle = blendPose(gait, pose.legs[i] + gesture, amount);
      c.save();
      c.translate(i % 2 ? 11 : -18, -23);
      c.rotate(angle);
      path('M-5 -6 L-4 18 Q0 23 5 18 L7 -5Z', i < 2 ? '#d9c3de' : '#fffcf2', ink);
      path('M-4 14 L5 14 L5 19 Q0 23 -4 18Z', '#a583bc');
      c.restore();
    }

    path(`M-28 -39 Q-24 -52 -6 -48 Q${point(10, -47)} ${point(16, -66)}
      L${point(24, -76)} L${point(27, -89)} Q${point(38, -86)} ${point(37, -76)}
      Q${point(48, -74)} ${point(47, -64)} L${point(57, -55)}
      Q${point(60, -46)} ${point(49, -44)} Q${point(41, -43)} ${point(33, -49)}
      Q${point(28, -32)} 17 -25 Q3 -15 -18 -23 Q-33 -26 -28 -39Z`, '#fffaf2', ink, 2.8);
    path('M-14 -42 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z', '#e2a1cd');
    c.save();
    c.translate(12, -45);
    c.rotate(nod);
    c.translate(-12, 45);
    path('M34 -77 L47 -100 L43 -73Z', '#ffde80', ink);
    path('M39 -83 l5 2 M41 -89 l4 1', 'transparent', ink, 1);
    path('M28 -78 Q14 -86 9 -72 Q11 -65 4 -63 Q-5 -61 0 -53 Q-8 -49 -14 -50 Q3 -35 15 -50 Q26 -60 22 -67 Q28 -68 30 -73Z', '#c08add', ink);
    path('M27 -76 Q16 -78 16 -67 Q18 -57 4 -52 Q15 -52 20 -63 Q21 -71 27 -72Z', '#ffb3c3');
    oval(39, -66, 2.8, 3.7, ink);
    oval(39.8, -67, 1, 1, 'white');
    oval(42, -57, 4, 2.4, '#ffbfc5');
    oval(52, -53, 1.4, 1.4, ink);
    if (showProps > 0) {
      c.save();
      c.globalAlpha *= showProps;
      if (kind === 'lounge') drawSunglasses(ink);
      if (kind === 'graze' || kind === 'sandwich') {
        const cheek = Math.abs(Math.sin(age * 7));
        path(`M43 -48 q5 ${2 + cheek * 3} 9 0`, 'transparent', ink, 1.25);
      }
      c.restore();
    }
    c.restore();

    if (showProps > 0) {
      c.save();
      c.globalAlpha *= showProps;
      const [mouthX, mouthY] = headPoint(54, -50);
      if (kind === 'read') drawBook(turn, ink);
      if (kind === 'sandwich') {
        c.translate(blendPose(35, mouthX + 2, bite), blendPose(-22, mouthY, bite));
        drawSandwich(age, ink);
      }
      if (kind === 'lounge') {
        c.translate(blendPose(59, mouthX + 13, sip), blendPose(-4, mouthY + 21, sip));
        c.rotate(-tilt - sip * 0.12);
        drawCocktail(ink);
      }
      c.restore();
    }
    c.restore();
  }

  function occasionalMotion(age, period, duration) {
    const phase = (age + period - 0.9) % period;
    return phase < duration ? Math.sin(Math.PI * phase / duration) ** 2 : 0;
  }

  function drawGrass(age, ink) {
    const sway = Math.sin(age * 3) * 2;
    path(`M7 1 Q11 -5 12 -9 Q18 -3 18 0 Q19 -10 ${23 + sway} -15
      Q23 -6 25 -2 Q29 -11 34 -12 Q31 -4 32 0 Q39 -5 43 -3 L39 1Z`, '#8dc98f', '#548d67', 1.5);
    if (Math.sin(age * 3) > 0) {
      path('M24 -9 l3 -3 M29 -7 l4 -3', 'transparent', ink, 0.9);
    }
  }

  function drawBeachBed(ink) {
    path('M-58 -15 L-50 0 M44 -15 L35 0', 'transparent', ink, 5);
    path('M-66 -17 H-12 L30 -29 Q35 -31 38 -27 L45 -18 H54 V-11 H-66Z', '#f8a0aa', ink);
    path('M-65 -17 H-12 L30 -29 Q36 -30 38 -25 L41 -21 L-10 -12 H-65Z', '#ffdfab', ink, 1.5);
    path('M-55 -17 v5 M-40 -17 v5 M-25 -17 v5 M5 -21 l2 5 M20 -25 l2 6 M33 -28 l2 6', 'transparent', '#e59198', 2.5);
  }

  function drawSunglasses(ink) {
    path('M24 -72 L32 -69 M43 -68 L45 -67', 'transparent', ink, 2.2);
    path('M31 -72 Q38 -74 44 -71 L42 -64 Q39 -60 34 -63Z M45 -70 L51 -69 L50 -63 Q46 -61 45 -65Z', '#422d5c', ink, 1.3);
    path('M34 -70 l4 -1 M46 -68 l2 0', 'transparent', '#aea1d9', 1.25);
  }

  function drawCocktail(ink) {
    path('M-8 -20 H9 L3 -10 H-2Z', '#ffc1ae', ink, 1.5);
    path('M-5 -17 H6 L2 -11 H-1Z', '#eb7898');
    path('M0 -10 V-2 M-5 -2 H5 M1 -18 L-5 -28 H-11', 'transparent', ink, 1.5);
    path('M5 -21 Q8 -27 13 -22 L9 -18Z', '#f9d57e', ink, 1.1);
  }

  function drawBook(turn, ink) {
    path('M16 -30 Q26 -35 37 -27 Q45 -36 58 -34 L54 -16 Q45 -16 37 -10 Q28 -17 13 -15Z', '#a084cf', ink);
    path('M17 -32 Q28 -36 37 -28 Q46 -37 56 -35 L53 -19 Q44 -19 37 -13 Q28 -20 15 -18Z', '#fff4d1', ink, 1.25);
    path('M37 -27 L37 -14 M21 -28 Q27 -29 32 -26 M20 -24 Q27 -25 32 -22 M42 -26 Q46 -30 51 -30 M42 -22 Q46 -26 50 -26', 'transparent', '#a486a0', 1.15);
    if (turn > 0.01) {
      const edge = blendPose(54, 17, turn);
      const lift = 9 * Math.sin(Math.PI * turn);
      path(`M37 -28 Q${edge} ${-38 - lift} ${edge} ${-34 - lift} L${edge} ${-20 - lift} Q42 -15 37 -13Z`, '#fff9e6', '#ac8b9f', 1);
    }
  }

  function drawSandwich(age, ink) {
    const bitten = age % 3.1 > 1.35;
    const edge = bitten ? 'Q5 -6 9 -8 Q8 -4 12 -4' : 'L12 -4';
    path(`M-11 -4 L-1 -13 Q1 -15 4 -13 ${edge} L8 3 H-10Z`, '#ebb66e', ink, 1.6);
    path('M-10 -3 Q-6 -5 -3 -3 Q0 -1 2 -3 Q6 -5 11 -2 L9 1 Q6 3 3 1 Q0 0 -3 2 L-10 0Z', '#86b977', '#628658', 1);
    path('M-9 1 H9 L8 4 H-10Z', '#ffdc95', ink, 1);
    path('M-5 -7 l1 -1 M0 -10 l1 -1', 'transparent', '#b9835c', 1);
  }

  function diamond() {
    path('M-11 -5 L-6 -12 H6 L12 -5 L0 11Z', '#ad60d5', '#634375');
    path('M-10 -5 L-6 -11 H0 L-3 -5Z', '#ffe0ff');
    path('M-3 -5 H6 L0 10Z', '#dd9cf2');
    path('M0 -11 H6 L11 -5 H5Z', '#efc4ff');
  }

  function platform(width) {
    const shape = new Path2D();
    shape.roundRect(0, 0, width, 24, 11);
    c.save();
    c.clip(shape);
    palette.forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect(0, i * 4, width, 4);
    });
    c.restore();
    c.strokeStyle = '#846783';
    c.lineWidth = 2;
    c.stroke(shape);
  }

  function springboard(offset) {
    c.save();
    c.translate(0, 16);
    c.scale(1, (16 - offset) / 16);
    c.translate(0, -16);
    path('M8 16 L62 16 L20 10 L59 5 L14 1', 'transparent', '#765985', 4);
    c.restore();
    c.save();
    c.translate(0, offset);
    path('M0 0 Q2 -5 8 -5 H66 Q75 -4 74 2 L71 5 H3Z', '#ffd06e', '#856183');
    c.restore();
  }

  function spark(x, y, angle, remaining) {
    const distance = (0.4 - remaining) * 62;
    oval(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 2, 2, '#fff7be');
  }

  return { layers, scene, unicorn, diamond, platform, springboard, spark };
}
