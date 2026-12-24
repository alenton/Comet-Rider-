/**
 * Hazardous space obstacles for Comet Rider.
 * Spawns jagged asteroids, derelict satellite debris, and pulsing plasma mines
 * that the player must avoid. Handles collision, knockback, invulnerability
 * frames, impact particles, and integrity damage.
 */

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export class ObstacleManager {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.obstacles = [];
    this.impacts = [];
    this.notices = [];

    this.spawnTimer = 1.4;
    this.integrity = 100;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.targetSamples = 20;
  }

  reset() {
    this.obstacles = [];
    this.impacts = [];
    this.notices = [];
    this.spawnTimer = 1.2;
    this.integrity = 100;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  _spawnObstacle(difficultyScale = 1) {
    const margin = 72;
    const roll = Math.random();
    let kind = 'asteroid';
    if (roll > 0.72) kind = 'plasma';
    else if (roll > 0.45) kind = 'debris';

    const r = kind === 'plasma' ? randomRange(15, 20) : randomRange(18, 30);
    const speed = randomRange(190, 290) * difficultyScale;

    const vertices = [];
    if (kind === 'asteroid') {
      const sides = 8;
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const dist = r * randomRange(0.72, 1.16);
        vertices.push({ x: Math.cos(a) * dist, y: Math.sin(a) * dist });
      }
    }

    this.obstacles.push({
      kind,
      x: this.width + r + 30,
      y: randomRange(margin, Math.max(margin + 20, this.height - margin)),
      vx: -speed,
      vy: randomRange(-36, 36),
      r,
      damage: kind === 'plasma' ? 25 : 20,
      rot: randomRange(0, Math.PI * 2),
      rotSpeed: randomRange(-2.0, 2.0),
      vertices,
      phase: randomRange(0, Math.PI * 2),
    });
  }

  update(dt, comet, isPlaying, difficultyScale = 1, onGameOver = null) {
    this.time += dt;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (isPlaying) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnObstacle(difficultyScale);
        this.spawnTimer = randomRange(0.95, 1.75) / Math.min(1.4, difficultyScale);
      }
    }

    const cometHitRadius = 15;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.x += ob.vx * dt;
      ob.y += ob.vy * dt;
      ob.rot += ob.rotSpeed * dt;

      // Gentle bounce off top/bottom edges
      if (ob.y < 64 && ob.vy < 0) ob.vy *= -1;
      if (ob.y > this.height - 48 && ob.vy > 0) ob.vy *= -1;

      if (isPlaying && comet && this.invulnTimer <= 0) {
        const dx = comet.x - ob.x;
        const dy = comet.y - ob.y;
        const dist = Math.hypot(dx, dy);
        if (dist < cometHitRadius + ob.r * 0.85) {
          this._handleCollision(ob, comet, dx, dy, dist, onGameOver);
        }
      }

      if (ob.x < -ob.r - 60) {
        this.obstacles.splice(i, 1);
      }
    }

    // Impact sparks
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const p = this.impacts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.impacts.splice(i, 1);
      }
    }

    // Damage notices
    for (let i = this.notices.length - 1; i >= 0; i--) {
      const n = this.notices[i];
      n.y += n.vy * dt;
      n.life += dt;
      if (n.life >= n.maxLife) {
        this.notices.splice(i, 1);
      }
    }
  }

  _handleCollision(ob, comet, dx, dy, dist, onGameOver) {
    this.integrity = Math.max(0, this.integrity - ob.damage);
    this.invulnTimer = 1.25;
    this.shakeTimer = 0.28;

    const nx = dx / (dist || 1);
    const ny = dy / (dist || 1);
    comet.vx += nx * 300;
    comet.vy += ny * 300;

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + randomRange(-0.2, 0.2);
      const sp = randomRange(80, 210);
      this.impacts.push({
        x: (comet.x + ob.x) * 0.5,
        y: (comet.y + ob.y) * 0.5,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: randomRange(1.8, 3.8),
        color: ob.kind === 'plasma' ? '#fb7185' : '#fb923c',
        life: 0,
        maxLife: randomRange(0.3, 0.55),
      });
    }

    this.notices.push({
      x: comet.x,
      y: comet.y - 26,
      vy: -36,
      text: `-${ob.damage}% INTEGRITY`,
      life: 0,
      maxLife: 0.95,
    });

    if (this.integrity <= 0 && onGameOver) {
      onGameOver();
    }
  }

  render(ctx) {
    for (const ob of this.obstacles) {
      if (ob.kind === 'asteroid') this._renderAsteroid(ctx, ob);
      else if (ob.kind === 'debris') this._renderDebris(ctx, ob);
      else this._renderPlasmaMine(ctx, ob);
    }

    for (const p of this.impacts) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.font = '700 12px "Orbitron", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const n of this.notices) {
      const alpha = Math.max(0, 1 - n.life / n.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fb7185';
      ctx.fillText(n.text, n.x, n.y);
    }
    ctx.restore();
  }

  _renderAsteroid(ctx, ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.rotate(ob.rot);

    // Subtle danger rim glow
    const halo = ctx.createRadialGradient(0, 0, ob.r * 0.6, 0, 0, ob.r * 1.45);
    halo.addColorStop(0, 'rgba(249, 115, 22, 0.22)');
    halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, ob.r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ob.vertices.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.x, v.y);
      else ctx.lineTo(v.x, v.y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing magma fissure
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-ob.r * 0.4, -ob.r * 0.2);
    ctx.lineTo(0, ob.r * 0.1);
    ctx.lineTo(ob.r * 0.35, -ob.r * 0.3);
    ctx.stroke();

    ctx.restore();
  }

  _renderDebris(ctx, ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.rotate(ob.rot);

    const w = ob.r * 1.5;
    const h = ob.r * 0.75;

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 3);
    ctx.fill();
    ctx.stroke();

    // Solar fin & hazard strobe
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(-w * 0.35, -h * 0.3, w * 0.4, h * 0.6);

    if (Math.sin(this.time * 8 + ob.phase) > 0) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(w * 0.3, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _renderPlasmaMine(ctx, ob) {
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 7 + ob.phase);
    const r = ob.r * pulse;

    ctx.save();
    ctx.translate(ob.x, ob.y);

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.9);
    halo.addColorStop(0, 'rgba(244, 63, 94, 0.55)');
    halo.addColorStop(0.55, 'rgba(225, 29, 72, 0.2)');
    halo.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Spiked energy core
    ctx.rotate(ob.rot);
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rad = i % 2 === 0 ? r * 1.05 : r * 0.55;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
