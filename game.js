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
  };

  function setState(nextState) {
    if (!Object.values(GameState).includes(nextState)) return;
    engine.state = nextState;
    engine.stateTime = 0;
    engine.solenoidPulse = nextState === GameState.PLAYING ? 1 : 0;
  }

  function handleAction() {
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
    if (key === " " || key === "enter") {
      event.preventDefault();
      handleAction();
    } else if (key === "1") {
      setState(GameState.MENU);
    } else if (key === "2") {
      setState(GameState.PLAYING);
    } else if (key === "3" || key === "w") {
      setState(GameState.WIN);
    } else if (key === "4" || key === "l") {
      setState(GameState.LOSE);
    }
  });

  canvas.addEventListener("click", handleAction);

  function update(dt) {
    engine.totalTime += dt;
    engine.stateTime += dt;

    const swingSpeed = engine.state === GameState.PLAYING ? 2.6 : 1.8;
    const swingAmplitude = engine.state === GameState.PLAYING ? 0.34 : 0.22;
    engine.pendulumAngle = Math.sin(engine.totalTime * swingSpeed) * swingAmplitude;

    if (engine.solenoidPulse > 0) {
      engine.solenoidPulse = Math.max(0, engine.solenoidPulse - dt * 2.4);
    }
  }

  function drawBackdrop() {
    const bg = ctx.createRadialGradient(
      WIDTH * 0.5,
      HEIGHT * 0.42,
      40,
      WIDTH * 0.5,
      HEIGHT * 0.5,
      WIDTH * 0.65
    );
    bg.addColorStop(0, "#24170f");
    bg.addColorStop(0.6, "#160e09");
    bg.addColorStop(1, "#0d0805");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.strokeStyle = "rgba(217, 178, 98, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);

    ctx.strokeStyle = "rgba(217, 178, 98, 0.1)";
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, WIDTH - 52, HEIGHT - 52);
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
