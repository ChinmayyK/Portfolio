// The computer dodges bugs on its own display. Coordinates are CRT pixels.
const computer = [
  "1111111111",
  "1000000001",
  "1001001001",
  "1000000001",
  "1000110001",
  "1000000001",
  "1111111111",
  "1111111001",
  "1111111111",
];
const bug = [
  "01000010",
  "00100100",
  "10111101",
  "01111110",
  "11011011",
  "01111110",
  "10111101",
  "01000010",
];

export function startGame(canvas: HTMLCanvasElement, onEnd: (points: number) => void) {
  const ctx = canvas.getContext("2d")!;
  const floor = 128;
  let height = 0, velocity = 0, x = 208, score = 0;
  let previous = performance.now(), frame = 0;

  function draw(sprite: string[], left: number, top: number) {
    sprite.forEach((line, row) => {
      for (let col = 0; col < line.length; col++) {
        if (line[col] === "1") ctx.fillRect(left + col * 2, top + row * 2, 2, 2);
      }
    });
  }

  function tick(now: number) {
    const dt = Math.min(0.04, (now - previous) / 1000);
    previous = now;
    velocity -= 710 * dt;
    height = Math.max(0, height + velocity * dt);
    x -= Math.min(211, 110 + score * 7) * dt;
    if (x < -16) {
      score++;
      x = 193 + Math.random() * 42;
    }
    // Slightly forgiving hitboxes exclude antennae and the runner's feet.
    if (x < 46 && x > 16 && height < 13) {
      onEnd(score);
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#d4f25a";
    ctx.font = "bold 17px monospace";
    ctx.textAlign = "center";
    ctx.fillText(String(score).padStart(3, "0"), 96, 27);
    ctx.fillRect(0, floor, canvas.width, 2);
    draw(computer, 28, floor - 23 - Math.round(height));
    const step = height > 0 ? 0 : Math.floor(x / 12) % 2 * 4;
    ctx.fillRect(31 + step, floor - 5 - Math.round(height), 3, 5);
    ctx.fillRect(42 - step, floor - 5 - Math.round(height), 3, 5);
    draw(bug, Math.round(x), floor - 16);
    frame = requestAnimationFrame(tick);
  }

  frame = requestAnimationFrame(tick);
  return {
    jump() { if (height === 0) velocity = 300; },
    stop() { cancelAnimationFrame(frame); },
  };
}
