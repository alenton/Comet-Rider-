/**
 * Ambient Comet entity for the Phase 1 main game screen.
 * Renders a glowing icy nucleus, luminous coma, dual ion/dust tail,
 * and trailing ice/plasma particles.
 */

export class CometPreview {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.x = width * 0.24;
    this.y = height * 0.56;
    this.targetX = this.x;
    this.targetY = this.y;

    this.particles = [];
    this.spawnAccumulator = 0;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.targetX = this.width * 0.24;
    this.targetY = this.height * 0.56;
  }

  update(dt) {
    this.time += dt;

    // Gentle orbital bobbing
    const bobX = Math.sin(this.time * 0.9) * 14;
    const bobY = Math.cos(this.time * 1.35) * 18;
    this.x = this.targetX + bobX;
    this.y = this.targetY + bobY;

    // Emit shimmering tail particles
    this.spawnAccumulator += dt * 48;
    while (this.spawnAccumulator >= 1) {
      this.spawnAccumulator -= 1;
      const spreadY = (Math.random() - 0.5) * 18;
      this.particles.push({
        x: this.x - 10 + (Math.random() - 0.5) * 8,
        y: this.y + spreadY,
        vx: -140 - Math.random() * 110,
        vy: spreadY * 0.8 + (Math.random() - 0.5) * 20,
        r: 1.2 + Math.random() * 2.4,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.65,
        hue: Math.random() > 0.35 ? '188, 95%, 78%' : '220, 95%, 75%',
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();

    // 1. Wide dust tail
    const dustGrad = ctx.createLinearGradient(this.x, this.y, this.x - 260, this.y + 28);
    dustGrad.addColorStop(0, 'rgba(186, 230, 253, 0.35)');
    dustGrad.addColorStop(0.45, 'rgba(125, 211, 252, 0.14)');
    dustGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');

    ctx.fillStyle = dustGrad;
    ctx.beginPath();
    ctx.moveTo(this.x + 4, this.y - 11);
    ctx.quadraticCurveTo(this.x - 120, this.y - 14, this.x - 260, this.y + 8);
    ctx.quadraticCurveTo(this.x - 130, this.y + 34, this.x + 4, this.y + 11);
    ctx.closePath();
    ctx.fill();

    // 2. Narrower blue ion tail
    const ionGrad = ctx.createLinearGradient(this.x, this.y, this.x - 320, this.y - 8);
    ionGrad.addColorStop(0, 'rgba(92, 225, 230, 0.55)');
    ionGrad.addColorStop(0.5, 'rgba(96, 165, 250, 0.22)');
    ionGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');

    ctx.fillStyle = ionGrad;
    ctx.beginPath();
    ctx.moveTo(this.x + 2, this.y - 6);
    ctx.lineTo(this.x - 320, this.y - 12);
    ctx.lineTo(this.x - 320, this.y + 4);
    ctx.lineTo(this.x + 2, this.y + 6);
    ctx.closePath();
    ctx.fill();

    // 3. Trailing tail particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.75;
      ctx.fillStyle = `hsla(${p.hue}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Outer coma glow
    const comaGrad = ctx.createRadialGradient(this.x, this.y, 4, this.x, this.y, 42);
    comaGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    comaGrad.addColorStop(0.28, 'rgba(165, 243, 252, 0.55)');
    comaGrad.addColorStop(0.6, 'rgba(96, 165, 250, 0.18)');
    comaGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');

    ctx.fillStyle = comaGrad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 42, 0, Math.PI * 2);
    ctx.fill();

    // 5. Icy rocky nucleus
    const coreGrad = ctx.createRadialGradient(this.x + 3, this.y - 3, 2, this.x, this.y, 13);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.55, '#bae6fd');
    coreGrad.addColorStop(1, '#38bdf8');

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 12.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
