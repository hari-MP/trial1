(() => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const TARGET_FPS = 60;
  const MAX_DT = 0.05;

  const GameState = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    WIN: "WIN",
    LOSE: "LOSE",
  });

  const engine = {
    state: GameState.MENU,
    stateTime: 0,
    totalTime: 0,
    lastTimestamp: 0,
    dt: 1 / TARGET_FPS,
    fps: TARGET_FPS,
    frameCount: 0,
    fpsAccumulator: 0,
    fpsFrames: 0,
    pendulumAngle: 0,
    solenoidPulse: 0,
    lastClick: null,
  };

  function setState(nextState) {
    if (!Object.values(GameState).includes(nextState)) return;
    engine.state = nextState;
    engine.stateTime = 0;
    engine.solenoidPulse = nextState === GameState.PLAYING ? 1 : 0;
  }

  function restartGame() {
    engine.state = GameState.PLAYING;
    engine.stateTime = 0;
    engine.totalTime = 0;
    engine.pendulumAngle = 0;
    engine.solenoidPulse = 1;
    engine.lastClick = null;
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? WIDTH / rect.width : 1;
    const scaleY = rect.height > 0 ? HEIGHT / rect.height : 1;
    return {
      x: Math.max(0, Math.min(WIDTH, (event.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(HEIGHT, (event.clientY - rect.top) * scaleY)),
    };
  }

  function handleAction(coords = null) {
    if (coords) {
      engine.lastClick = { x: coords.x, y: coords.y, alpha: 1 };
    }

    switch (engine.state) {
      case GameState.MENU:
        setState(GameState.PLAYING);
        break;
      case GameState.PLAYING:
        engine.solenoidPulse = 1;
        break;
      case GameState.WIN:
      case GameState.LOSE:
        setState(GameState.MENU);
        break;
    }
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === " " || event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) {
        handleAction();
      }
      return;
    }

    if (event.repeat) return;

    if (key === "1") {
      setState(GameState.MENU);
    } else if (key === "2") {
      setState(GameState.PLAYING);
    } else if (key === "3" || key === "w") {
      setState(GameState.WIN);
    } else if (key === "4" || key === "l") {
      setState(GameState.LOSE);
    } else if (key === "r") {
      restartGame();
    }
  });

  canvas.addEventListener("click", (event) => {
    const coords = getCanvasCoords(event);
    handleAction(coords);
  });

  function update(dt) {
    engine.totalTime += dt;
    engine.stateTime += dt;

    const swingSpeed = engine.state === GameState.PLAYING ? 2.6 : 1.8;
    const swingAmplitude = engine.state === GameState.PLAYING ? 0.34 : 0.22;
    engine.pendulumAngle = Math.sin(engine.totalTime * swingSpeed) * swingAmplitude;

    if (engine.solenoidPulse > 0) {
      engine.solenoidPulse = Math.max(0, engine.solenoidPulse - dt * 2.4);
    }

    if (engine.lastClick) {
      engine.lastClick.alpha = Math.max(0, engine.lastClick.alpha - dt * 2.0);
      if (engine.lastClick.alpha <= 0) {
        engine.lastClick = null;
      }
    }
  }

  function drawBrassGear(x, y, radius, teeth, angle, alpha) {
    const innerRadius = radius * 0.82;
    const hubRadius = radius * 0.24;
    const spokeInner = radius * 0.34;
    const spokeOuter = radius * 0.72;
    const spokes = 5;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;

    // Gear teeth & outer ring
    ctx.beginPath();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.48;
      const a3 = a0 + step * 0.7;
      if (i === 0) {
        ctx.moveTo(Math.cos(a0) * innerRadius, Math.sin(a0) * innerRadius);
      } else {
        ctx.lineTo(Math.cos(a0) * innerRadius, Math.sin(a0) * innerRadius);
      }
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerRadius, Math.sin(a3) * innerRadius);
    }
    ctx.closePath();

    // Cutout spokes (even-odd fill rule)
    for (let s = 0; s < spokes; s += 1) {
      const sa0 = (s * Math.PI * 2) / spokes + 0.14;
      const sa1 = ((s + 1) * Math.PI * 2) / spokes - 0.14;
      ctx.moveTo(Math.cos(sa0) * spokeInner, Math.sin(sa0) * spokeInner);
      ctx.arc(0, 0, spokeOuter, sa0, sa1, false);
      ctx.arc(0, 0, spokeInner, sa1, sa0, true);
      ctx.closePath();
    }

    const gearGrad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.2, radius * 0.1, 0, 0, radius);
    gearGrad.addColorStop(0, "#e6c27a");
    gearGrad.addColorStop(0.65, "#9e7330");
    gearGrad.addColorStop(1, "#5c4018");
    ctx.fillStyle = gearGrad;
    ctx.fill("evenodd");

    ctx.strokeStyle = "rgba(242, 217, 153, 0.45)";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Center hub & axle pin
    ctx.beginPath();
    ctx.arc(0, 0, hubRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#7a5620";
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, hubRadius * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = "#2b1a0e";
    ctx.fill();

    ctx.restore();
  }

  function drawRecessedPanel(x, y, w, h) {
    ctx.save();

    // Outer carved molding
    ctx.fillStyle = "rgba(18, 10, 6, 0.72)";
    ctx.fillRect(x, y, w, h);

    // Bevel highlight (bottom-right) & shadow (top-left)
    ctx.strokeStyle = "rgba(0, 0, 0, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();

    ctx.strokeStyle = "rgba(148, 97, 54, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.stroke();

    // Inner carved trim
    const inset = 12;
    ctx.strokeStyle = "rgba(166, 124, 55, 0.18)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);

    // Subtle corner notches
    const c = 8;
    ctx.fillStyle = "rgba(166, 124, 55, 0.22)";
    const corners = [
      [x + inset, y + inset],
      [x + w - inset - c, y + inset],
      [x + inset, y + h - inset - c],
      [x + w - inset - c, y + h - inset - c],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillRect(cx, cy, c, c);
    }

    ctx.restore();
  }

  function drawWoodBeam(x1, y1, x2, y2, thickness) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    const beamGrad = ctx.createLinearGradient(0, -thickness * 0.5, 0, thickness * 0.5);
    beamGrad.addColorStop(0, "#4a2e1a");
    beamGrad.addColorStop(0.28, "#382112");
    beamGrad.addColorStop(0.8, "#24140a");
    beamGrad.addColorStop(1, "#140b05");

    ctx.fillStyle = beamGrad;
    ctx.fillRect(0, -thickness * 0.5, length, thickness);

    // Subtle wood grain lines along the beam
    ctx.strokeStyle = "rgba(235, 190, 130, 0.08)";
    ctx.lineWidth = 1;
    for (let g = -thickness * 0.28; g <= thickness * 0.28; g += 8) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(length, g);
      ctx.stroke();
    }

    // Top highlight & bottom shadow edge
    ctx.strokeStyle = "rgba(217, 178, 98, 0.16)";
    ctx.beginPath();
    ctx.moveTo(0, -thickness * 0.5 + 1);
    ctx.lineTo(length, -thickness * 0.5 + 1);
    ctx.stroke();

    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
    ctx.beginPath();
    ctx.moveTo(0, thickness * 0.5);
    ctx.lineTo(length, thickness * 0.5);
    ctx.stroke();

    ctx.restore();
  }

  function drawBackdrop() {
    // Warm attic lantern-lit wall base
    const bg = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.44,
      36,
      WIDTH * 0.5,
      HEIGHT * 0.5,
      WIDTH * 0.68
    );
    bg.addColorStop(0, "#331e11");
    bg.addColorStop(0.45, "#21130b");
    bg.addColorStop(0.8, "#140b06");
    bg.addColorStop(1, "#0b0603");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle vertical wood planking on attic walls
    ctx.save();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
    ctx.lineWidth = 1;
    for (let x = 48; x < WIDTH; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, HEIGHT);
      ctx.stroke();
    }
    ctx.restore();

    // Recessed carved wall panels
    drawRecessedPanel(56, 118, 224, 340);
    drawRecessedPanel(WIDTH - 280, 118, 224, 340);
    drawRecessedPanel(304, 118, 352, 340);

    // Lower wainscoting panels
    drawRecessedPanel(56, 476, 412, 86);
    drawRecessedPanel(492, 476, 412, 86);

    // Subtle rotating brass gears recessed in the attic background
    const t = engine.totalTime;
    drawBrassGear(154, 246, 68, 16, t * 0.22, 0.19);
    drawBrassGear(226, 326, 42, 12, -t * 0.36 + 0.2, 0.16);
    drawBrassGear(806, 250, 74, 18, -t * 0.18, 0.19);
    drawBrassGear(732, 338, 44, 12, t * 0.3 + 0.15, 0.16);
    drawBrassGear(WIDTH * 0.5 - 92, 178, 52, 14, t * 0.25, 0.14);
    drawBrassGear(WIDTH * 0.5 + 92, 178, 52, 14, -t * 0.25 + 0.22, 0.14);

    // Warm wood attic beams (vertical posts, pitched rafters, and tie beam)
    drawWoodBeam(20, 0, 20, HEIGHT, 36);
    drawWoodBeam(WIDTH - 20, 0, WIDTH - 20, HEIGHT, 36);
    drawWoodBeam(-10, 146, 290, -10, 32);
    drawWoodBeam(WIDTH + 10, 146, WIDTH - 290, -10, 32);
    drawWoodBeam(0, 74, WIDTH, 74, 28);

    // Brass corner bracket rivets on the tie beam
    ctx.save();
    ctx.fillStyle = "rgba(217, 178, 98, 0.45)";
    for (const rx of [32, 210, WIDTH - 210, WIDTH - 32]) {
      ctx.beginPath();
      ctx.arc(rx, 74, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle brass inner frame
    ctx.save();
    ctx.strokeStyle = "rgba(217, 178, 98, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);
    ctx.restore();
  }

  function drawPendulumAndSolenoid() {
    const pivotX = WIDTH * 0.5;
    const pivotY = 96;
    const rodLength = 270;
    const bobX = pivotX + Math.sin(engine.pendulumAngle) * rodLength;
    const bobY = pivotY + Math.cos(engine.pendulumAngle) * rodLength;

    ctx.save();

    // Solenoid coil housing at bottom center
    const coilX = pivotX - 58;
    const coilY = pivotY + rodLength + 46;
    const glow = engine.solenoidPulse;

    if (glow > 0) {
      ctx.fillStyle = `rgba(242, 217, 153, ${0.22 * glow})`;
      ctx.beginPath();
      ctx.arc(pivotX, coilY + 14, 52 + glow * 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#3b2615";
    ctx.strokeStyle = "#a67c37";
    ctx.lineWidth = 2;
    ctx.fillRect(coilX, coilY, 116, 28);
    ctx.strokeRect(coilX, coilY, 116, 28);

    // Copper/brass coil windings
    ctx.strokeStyle = glow > 0.1 ? "#f2d999" : "#c99a49";
    ctx.lineWidth = 2;
    for (let x = coilX + 12; x <= coilX + 104; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, coilY + 2);
      ctx.lineTo(x, coilY + 26);
      ctx.stroke();
    }

    // Pivot mount
    ctx.fillStyle = "#8c6428";
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f2d999";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brass rod
    ctx.strokeStyle = "#c99a49";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Pendulum bob
    const bobGrad = ctx.createRadialGradient(bobX - 9, bobY - 9, 4, bobX, bobY, 28);
    bobGrad.addColorStop(0, "#f2d999");
    bobGrad.addColorStop(0.55, "#b88635");
    bobGrad.addColorStop(1, "#5c4018");

    ctx.fillStyle = bobGrad;
    ctx.beginPath();
    ctx.arc(bobX, bobY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(242, 217, 153, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  function drawOverlay(title, subtitle, accentColor) {
    ctx.save();
    ctx.fillStyle = "rgba(13, 8, 5, 0.72)";
    ctx.fillRect(WIDTH * 0.5 - 230, HEIGHT * 0.5 - 70, 460, 140);

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(WIDTH * 0.5 - 230, HEIGHT * 0.5 - 70, 460, 140);

    ctx.textAlign = "center";
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 28px "Georgia", serif';
    ctx.fillText(title, WIDTH * 0.5, HEIGHT * 0.5 - 12);

    ctx.fillStyle = "#ebd6ab";
    ctx.font = '15px "Georgia", serif';
    ctx.fillText(subtitle, WIDTH * 0.5, HEIGHT * 0.5 + 28);
    ctx.restore();
  }

  function drawHud() {
    ctx.save();
    ctx.fillStyle = "rgba(235, 214, 171, 0.75)";
    ctx.font = '13px "Georgia", serif';
    ctx.textAlign = "left";
    ctx.fillText(
      `STATE: ${engine.state}   |   FPS: ${Math.round(engine.fps)}   |   DT: ${(engine.dt * 1000).toFixed(1)} ms   |   FRAME: ${engine.frameCount}`,
      38,
      46
    );

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(235, 214, 171, 0.55)";
    ctx.fillText("Keys: [1] Menu  [2] Playing  [3/W] Win  [4/L] Lose  [Space/Click] Action", WIDTH - 38, HEIGHT - 36);
    ctx.restore();
  }

  function render() {
    // Clear full canvas every frame before drawing
    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    drawBackdrop();
    drawPendulumAndSolenoid();

    switch (engine.state) {
      case GameState.MENU:
        drawOverlay("PENDULUM-CHIME SOLENOID", "Click or press Space / Enter to start", "#d9b262");
        break;
      case GameState.PLAYING:
        break;
      case GameState.WIN:
        drawOverlay("CHIME HARMONY ACHIEVED", "Click or press Space / Enter for Menu", "#f2d999");
        break;
      case GameState.LOSE:
        drawOverlay("RESONANCE LOST", "Click or press Space / Enter for Menu", "#c96a49");
        break;
    }

    drawHud();
  }

  function gameLoop(timestamp) {
    if (!engine.lastTimestamp) {
      engine.lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - engine.lastTimestamp) / 1000;
    engine.lastTimestamp = timestamp;
    engine.dt = Math.min(Math.max(rawDt, 0), MAX_DT);

    engine.frameCount += 1;
    engine.fpsAccumulator += rawDt;
    engine.fpsFrames += 1;
    if (engine.fpsAccumulator >= 0.5) {
      engine.fps = engine.fpsFrames / engine.fpsAccumulator;
      engine.fpsAccumulator = 0;
      engine.fpsFrames = 0;
    }

    update(engine.dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  // Expose state machine & loop metrics for inspection/testing
  window.PendulumGame = {
    GameState,
    setState,
    getState: () => engine.state,
    getMetrics: () => ({
      state: engine.state,
      fps: engine.fps,
      dt: engine.dt,
      frameCount: engine.frameCount,
      totalTime: engine.totalTime,
    }),
  };

  requestAnimationFrame(gameLoop);
})();
