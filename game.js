(() => {
  const canvas = document.getElementById("game-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;

  const state = {
    elapsed: 0,
    lastTime: 0,
  };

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

    // Subtle engraved brass inner frame
    ctx.save();
    ctx.strokeStyle = "rgba(217, 178, 98, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);

    ctx.strokeStyle = "rgba(217, 178, 98, 0.1)";
    ctx.lineWidth = 1;
    ctx.strokeRect(26, 26, WIDTH - 52, HEIGHT - 52);
    ctx.restore();
  }

  function drawPendulumPreview(time) {
    const pivotX = WIDTH * 0.5;
    const pivotY = 92;
    const rodLength = 290;
    const maxAngle = 0.24;
    const angle = Math.sin(time * 2.1) * maxAngle;

    const bobX = pivotX + Math.sin(angle) * rodLength;
    const bobY = pivotY + Math.cos(angle) * rodLength;

    // Pivot mount
    ctx.save();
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
    const bobGrad = ctx.createRadialGradient(
      bobX - 9,
      bobY - 9,
      4,
      bobX,
      bobY,
      30
    );
    bobGrad.addColorStop(0, "#f2d999");
    bobGrad.addColorStop(0.55, "#b88635");
    bobGrad.addColorStop(1, "#5c4018");

    ctx.fillStyle = bobGrad;
    ctx.beginPath();
    ctx.arc(bobX, bobY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(242, 217, 153, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawFooterText() {
    ctx.save();
    ctx.fillStyle = "rgba(235, 214, 171, 0.55)";
    ctx.font = '14px "Georgia", serif';
    ctx.textAlign = "center";
    ctx.fillText("960 × 600 • Brass & Wood Horological Canvas Ready", WIDTH * 0.5, HEIGHT - 48);
    ctx.restore();
  }

  function render(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;
    state.elapsed += dt;

    drawBackdrop();
    drawPendulumPreview(state.elapsed);
    drawFooterText();

    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
})();
