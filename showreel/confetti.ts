const colors = ['#c8ff00', '#ffd166', '#ff784d', '#ff8ab3', '#9b77ff', '#48dbfb', '#34e6a5'];
const gravity = 1.95;

const bursts = [
  { count: 156, at: 0, jitter: .12, speed: 1, spread: 1.45 },
  { count: 88, at: .11, jitter: .18, speed: .86, spread: 1.8 },
  { count: 54, at: .28, jitter: .31, speed: .66, spread: 2.05 },
];

function makeParticles() {
  return bursts.flatMap(burst => Array.from({ length: burst.count }, () => {
    const direction = (Math.random() - Math.random()) * burst.spread - Math.PI / 2;
    const speed = (.58 + Math.random() * 1.13) * burst.speed;
    const size = Math.random() ** 1.6;
    return {
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: burst.at + Math.random() * burst.jitter,
      lifetime: 1.38 + Math.random() * .45,
      velocityX: Math.cos(direction) * speed,
      velocityY: Math.sin(direction) * speed,
      drag: 2.2 + Math.random() * 1.2,
      length: 7 + size * 19,
      width: 3 + size * 6,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - .5) * 12,
      flutter: 8 + Math.random() * 11,
      phase: Math.random() * Math.PI * 2,
    };
  }));
}

export function playConfetti(canvas: HTMLCanvasElement, origin: { x: number; y: number }) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const particles = makeParticles();
  const duration = Math.max(...particles.map(particle => particle.delay + particle.lifetime));
  let width = 0;
  let height = 0;
  let resolution = 1;
  let frame = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    resolution = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * resolution);
    canvas.height = Math.round(height * resolution);
  }

  resize();
  window.addEventListener('resize', resize);
  const start = performance.now();

  const draw = (now: number) => {
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    const elapsed = (now - start) / 1000;
    if (elapsed >= duration) {
      window.removeEventListener('resize', resize);
      return;
    }

    const originX = width * origin.x / 100;
    const originY = height * origin.y / 100;
    const range = Math.min(height, width * .8);
    const paperScale = Math.max(.56, Math.min(1.3, range / 900));

    context.setTransform(resolution, 0, 0, resolution, 0, 0);
    for (const particle of particles) {
      const age = elapsed - particle.delay;
      if (age < 0 || age >= particle.lifetime) continue;

      // Integrate launch velocity against air resistance and gravity at real elapsed time.
      const travel = -Math.expm1(-particle.drag * age) / particle.drag;
      const fall = gravity / particle.drag * (age - travel);
      const flutter = age * particle.flutter + particle.phase;
      const x = originX + range * (particle.velocityX * travel + Math.sin(flutter) * age * .005);
      const y = originY + range * (particle.velocityY * travel + fall);
      const alpha = Math.min(1, (particle.lifetime - age) / .32, (height * .9 - y) / (height * .14));
      if (alpha <= 0) continue;

      const length = particle.length * paperScale;
      const face = .16 + .84 * Math.abs(Math.cos(flutter));
      const thickness = particle.width * paperScale * face;
      context.save();
      context.translate(x, y);
      context.rotate(particle.angle + particle.spin * age + Math.sin(flutter) * .18);
      context.fillStyle = particle.color;
      context.globalAlpha = alpha * (.8 + .2 * face);
      context.fillRect(-length / 2, -thickness / 2, length, thickness);
      context.restore();
    }
    frame = requestAnimationFrame(draw);
  };

  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
  };
}
