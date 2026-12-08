const byId = id => document.getElementById(id);

function drawing(canvas) {
  const context = canvas.getContext('2d');
  const width = canvas.width / 2;
  const height = canvas.height / 2;
  context.scale(2, 2);
  const art = createGameArt(context);

  return (draw, top = 0) => {
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(0, -top);
    draw(art, context, width);
    context.restore();
  };
}

function sprite(draw) {
  const paint = drawing(document.querySelector('canvas'));
  return (now = performance.now()) => paint((art, context, width) => {
    context.translate(width / 2, 90);
    draw(art, context, now);
  });
}

function animate(draw) {
  let previous = performance.now();
  function frame(now) {
    draw(now, Math.max(0, Math.min((now - previous) / 1000, 0.1)));
    previous = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function editCopy(update) {
  const copy = { ...gameSettings.copy };
  const render = () => {
    applyGameCopy(document, copy);
    update?.(copy);
  };
  for (const field of document.querySelectorAll('[data-copy-input]')) {
    const key = field.dataset.copyInput;
    field.value = copy[key];
    field.addEventListener('input', () => {
      copy[key] = field.value;
      render();
    });
  }
  render();
  return copy;
}

const previews = {
  parallax() {
    const speed = byId('speed');
    const { runSpeed } = gameSettings.motion;
    const defaultSpeed = gameSettings.preview.parallaxSpeedMultiplier;
    speed.max = Math.max(3, defaultSpeed);
    const showSpeed = () => {
      const multiplier = speed.valueAsNumber;
      const pixelsPerSecond = Number((multiplier * runSpeed).toFixed(1));
      byId('speed-value').value = `${multiplier}× (${pixelsPerSecond} px/s)`;
    };
    const setSpeed = value => {
      speed.value = value;
      showSpeed();
    };
    speed.addEventListener('input', showSpeed);
    byId('reset-speed').onclick = () => setSpeed(defaultSpeed);
    setSpeed(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : defaultSpeed);
    const canvases = [...document.querySelectorAll('canvas')].map(canvas => ({
      paint: drawing(canvas),
      layer: canvas.dataset.layer,
      top: Number(canvas.dataset.top),
    }));
    let world = 0;
    let previousWorld;
    animate((now, dt) => {
      world += runSpeed * speed.valueAsNumber * dt;
      if (world === previousWorld) return;
      previousWorld = world;
      for (const { paint, layer, top } of canvases) {
        paint((art, context, width) => {
          const view = { width, height: 475, sky: 0, world };
          if (layer === 'all') art.scene(view);
          else art.layers[layer](view);
        }, top);
      }
    });
  },

  'open-screen-title'() {
    editCopy();
  },

  diamond() {
    let collectedAt;
    let frame;
    const paint = sprite((art, context, now) => {
      context.scale(3, 3);
      if (collectedAt === undefined) {
        art.diamond();
        return;
      }
      const age = Math.max(0, (now - collectedAt) / 1000);
      if (age < 0.4) {
        for (let i = 0; i < 6; i++) art.spark(0, 0, i * 1.047, 0.4 - age);
        frame = requestAnimationFrame(paint);
      }
    });
    byId('collect').onclick = () => {
      cancelAnimationFrame(frame);
      collectedAt = performance.now();
      paint();
    };
    byId('reset').onclick = () => {
      cancelAnimationFrame(frame);
      collectedAt = undefined;
      paint();
    };
    paint();
  },

  unicorn() {
    const { gravity, jumpSpeed, runSpeed, restTransitionSeconds } = gameSettings.motion;
    const pose = byId('rest-pose');
    const walk = byId('walk');
    const rest = byId('rest');
    const jump = byId('jump');
    let restAmount = 1;
    let target = 1;
    let restAge = 0;
    let world = 0;
    let jumpedAt = -Infinity;
    function setTarget(amount) {
      target = amount;
      walk.disabled = target === 0;
      rest.disabled = target === 1;
    }
    walk.onclick = () => setTarget(0);
    rest.onclick = () => setTarget(1);
    pose.onchange = () => {
      restAge = 0;
      setTarget(1);
    };
    jump.onclick = () => { jumpedAt = performance.now(); };
    const paint = sprite((art, context, now) => {
      const age = Math.max(0, (now - jumpedAt) / 1000);
      const airborne = age < 2 * jumpSpeed / gravity;
      const offset = airborne ? (0.5 * gravity * age - jumpSpeed) * age : 0;
      jump.disabled = target !== 0 || restAmount > 0 || airborne;
      context.scale(0.85, 0.85);
      art.unicorn(10, 72 + offset * 0.45 * (1 - restAmount), world, !airborne,
        { pose: pose.value, amount: restAmount, age: restAge });
    });
    animate((now, dt) => {
      const change = dt / restTransitionSeconds;
      restAmount = target === 1 ? Math.min(1, restAmount + change) : Math.max(0, restAmount - change);
      if (restAmount < 1) world += runSpeed * dt;
      restAge += dt;
      paint(now);
    });
  },

  platform() {
    const width = byId('width');
    const paint = sprite((art, context) => {
      const size = width.valueAsNumber;
      context.translate(-size / 2, -12);
      art.platform(size);
    });
    width.oninput = () => paint();
    paint();
  },

  springboard() {
    let pressedAt = -Infinity;
    let frame;
    const paint = sprite((art, context, now) => {
      const age = Math.max(0, (now - pressedAt) / 1000);
      context.scale(2.5, 2.5);
      context.translate(-37, -5);
      art.springboard(padOffset(age));
      if (age < squashTime + extensionTime + settleTime) {
        frame = requestAnimationFrame(paint);
      }
    });
    byId('press').onclick = () => {
      cancelAnimationFrame(frame);
      pressedAt = performance.now();
      paint();
    };
    paint();
  },

  timer() {
    editCopy();
    const toggle = byId('toggle');
    const display = byId('time');
    const { roundSeconds } = gameSettings;
    let remaining = roundSeconds;
    let deadline;
    let frame;
    display.textContent = timeText(remaining);

    function tick() {
      remaining = Math.max(0, (deadline - performance.now()) / 1000);
      display.textContent = timeText(remaining);
      if (remaining > 0) frame = requestAnimationFrame(tick);
      else {
        deadline = undefined;
        toggle.textContent = 'Start';
      }
    }

    toggle.onclick = () => {
      const now = performance.now();
      if (deadline !== undefined) {
        remaining = Math.max(0, (deadline - now) / 1000);
        display.textContent = timeText(remaining);
        cancelAnimationFrame(frame);
        deadline = undefined;
        toggle.textContent = remaining > 0 ? 'Resume' : 'Start';
        return;
      }
      if (remaining === 0) remaining = roundSeconds;
      deadline = now + remaining * 1000;
      toggle.textContent = 'Pause';
      tick();
    };
    byId('reset').onclick = () => {
      cancelAnimationFrame(frame);
      deadline = undefined;
      remaining = roundSeconds;
      display.textContent = timeText(remaining);
      toggle.textContent = 'Start';
    };
  },

  score() {
    editCopy();
    const points = byId('points');
    points.step = gameSettings.pointsPerDiamond;
    points.oninput = () => {
      byId('score').textContent = scoreText(Math.max(0, Math.floor(points.valueAsNumber || 0)));
    };
    points.oninput();
  },

  'end-screen'() {
    const collected = byId('collected');
    const total = byId('total');
    function update(copy) {
      const available = Math.max(0, Math.floor(total.valueAsNumber || 0));
      const count = Math.min(available, Math.max(0, Math.floor(collected.valueAsNumber || 0)));
      collected.max = available;
      byId('final-score').textContent = count * gameSettings.pointsPerDiamond;
      byId('collection').textContent = collectionText(count, available, copy.collectionSummary);
    }
    const copy = editCopy(update);
    collected.oninput = total.oninput = () => update(copy);
    addEventListener('keydown', event => {
      if (event.key === 'Enter' && event.target === document.body) {
        document.querySelector('.replay').click();
      }
    });
  },
};

previews[document.body.dataset.component]();
