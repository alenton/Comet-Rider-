/**
 * Level 2: Asteroid Sector obstacles & moving blockers.
 * Includes oscillating energy blockers, tracking seekers, fast meteoroids,
 * jagged asteroids, derelict satellite debris, and plasma mines.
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
    this.blockers = [];
    this.impacts = [];
    this.notices = [];

    this.spawnTimer = 1.2;
    this.blockerTimer = 4.2;

    this.integrity = 100;
    this.invulnTimer = 0;
    this.shakeTimer = 0;

    this.targetSamples = 20;
    this.completed = false;
    this.timeRemaining = null;
    this.onHit = null;
  }

  reset(level = 2) {
    this.obstacles = [];
    this.blockers = [];
    this.impacts = [];
    this.notices = [];
    this.spawnTimer = level === 3 ? 0.65 : 1.0;
    this.blockerTimer = level === 3 ? 2.4 : 3.8;
    this.integrity = 100;
    this.invulnTimer = 0;
    this.shakeTimer = 0;
    this.completed = false;
    this.targetSamples = level === 3 ? 25 : 20;
    this.timeRemaining = level === 3 ? 45 : null;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  _spawnObstacle(difficultyScale = 1) {
    const margin = 72;
    const roll = Math.random();
    let kind = 'asteroid';
    if (roll > 0.82) kind = 'seeker';
    else if (roll > 0.66) kind = 'meteor';
    else if (roll > 0.48) kind = 'plasma';
    else if (roll > 0.28) kind = 'debris';

    let r = randomRange(18, 28);
    let speed = randomRange(200, 295) * difficultyScale;

    if (kind === 'plasma') {
      r = randomRange(15, 20);
    } else if (kind === 'meteor') {
      r = randomRange(11, 15);
      speed = randomRange(340, 440) * difficultyScale;
    } else if (kind === 'seeker') {
      r = 14;
      speed = randomRange(220, 275) * difficultyScale;
    }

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
      vy: kind === 'meteor' ? randomRange(-70, 70) : randomRange(-38, 38),
      r,
      damage: kind === 'plasma' ? 25 : kind === 'meteor' ? 15 : 20,
      rot: randomRange(0, Math.PI * 2),
      rotSpeed: randomRange(-2.2, 2.2),
      vertices,
      phase: randomRange(0, Math.PI * 2),
    });
  }

  _spawnMovingBlocker(difficultyScale = 1) {
    const barWidth = 22;
    const barHeight = Math.min(150, Math.max(95, this.height * 0.22));
    const centerY = randomRange(barHeight * 0.7 + 70, Math.max(barHeight + 90, this.height - barHeight * 0.7 - 50));

    this.blockers.push({
      x: this.width + 60,
      y: centerY,
      baseY: centerY,
      width: barWidth,
      height: barHeight,
      vx: -randomRange(155, 195) * Math.min(1.3, difficultyScale),
      oscAmp: randomRange(65, 125),
      oscFreq: randomRange(1.6, 2.4),
      phase: randomRange(0, Math.PI * 2),
      damage: 25,
    });
  }

  update(dt, comet, sampleManager, isPlaying, difficultyScale = 1, onGameOver = null, onLevelComplete = null) {
    this.time += dt;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (isPlaying && !this.completed && sampleManager && sampleManager.collectedCount >= this.targetSamples) {
      this.completed = true;
      if (onLevelComplete) onLevelComplete();
    }

    if (isPlaying && !this.completed && this.timeRemaining !== null) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0 && onGameOver) {
        onGameOver('timeout');
        return;
      }
    }

    if (isPlaying) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnObstacle(difficultyScale);
        this.spawnTimer = randomRange(0.75, 1.4) / Math.min(1.85, difficultyScale);
      }

      this.blockerTimer -= dt;
      if (this.blockerTimer <= 0) {
        this._spawnMovingBlocker(difficultyScale);
        this.blockerTimer = randomRange(3.2, 4.8) / Math.min(1.65, difficultyScale);
      }
    }

    const cometHitRadius = 15;

    // Update standard & challenging obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];

      // Seeker gently steers toward comet Y while ahead of the comet
      if (ob.kind === 'seeker' && isPlaying && comet && ob.x > comet.x) {
        const dy = comet.y - ob.y;
        ob.vy += Math.sign(dy) * 185 * dt;
        ob.vy = Math.max(-150, Math.min(150, ob.vy));
      }

      ob.x += ob.vx * dt;
      ob.y += ob.vy * dt;
      ob.rot += ob.rotSpeed * dt;

      if (ob.y < 64 && ob.vy < 0) ob.vy *= -1;
      if (ob.y > this.height - 48 && ob.vy > 0) ob.vy *= -1;

      if (isPlaying && comet && this.invulnTimer <= 0) {
        const dx = comet.x - ob.x;
        const dy = comet.y - ob.y;
        const dist = Math.hypot(dx, dy);
        if (dist < cometHitRadius + ob.r * 0.85) {
          this._applyHit(ob.damage, comet, ob.x, ob.y, onGameOver);
        }
      }

      if (ob.x < -ob.r - 60) {
        this.obstacles.splice(i, 1);
      }
    }

    // Update oscillating Moving Blockers
    for (let i = this.blockers.length - 1; i >= 0; i--) {
      const b = this.blockers[i];
      b.x += b.vx * dt;
      b.y = b.baseY + Math.sin(this.time * b.oscFreq + b.phase) * b.oscAmp;

      // Clamp within playable vertical space
      const halfH = b.height / 2;
      b.y = Math.max(68 + halfH, Math.min(this.height - 40 - halfH, b.y));

      if (isPlaying && comet && this.invulnTimer <= 0) {
        const closestX = Math.max(b.x - b.width / 2, Math.min(comet.x, b.x + b.width / 2));
        const closestY = Math.max(b.y - halfH, Math.min(comet.y, b.y + halfH));
        const dist = Math.hypot(comet.x - closestX, comet.y - closestY);
        if (dist < cometHitRadius) {
          this._applyHit(b.damage, comet, closestX, closestY, onGameOver);
        }
      }

      if (b.x < -b.width - 50) {
        this.blockers.splice(i, 1);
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

  _applyHit(damage, comet, hitX, hitY, onGameOver) {
    this.integrity = Math.max(0, this.integrity - damage);
    this.invulnTimer = 1.25;
    this.shakeTimer = 0.28;
    if (this.onHit) this.onHit();

    const dx = comet.x - hitX;
    const dy = comet.y - hitY;
    const dist = Math.hypot(dx, dy) || 1;
    comet.vx += (dx / dist) * 310;
    comet.vy += (dy / dist) * 310;

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + randomRange(-0.2, 0.2);
      const sp = randomRange(85, 220);
      this.impacts.push({
        x: (comet.x + hitX) * 0.5,
        y: (comet.y + hitY) * 0.5,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: randomRange(1.8, 3.8),
        color: '#fb7185',
        life: 0,
        maxLife: randomRange(0.3, 0.55),
      });
    }

    this.notices.push({
      x: comet.x,
      y: comet.y - 26,
      vy: -36,
      text: `-${damage}% INTEGRITY`,
      life: 0,
      maxLife: 0.95,
    });

    if (this.integrity <= 0 && onGameOver) {
      onGameOver();
    }
  }

  render(ctx) {
    for (const b of this.blockers) {
      this._renderBlocker(ctx, b);
    }

    for (const ob of this.obstacles) {
      if (ob.kind === 'asteroid') this._renderAsteroid(ctx, ob);
      else if (ob.kind === 'debris') this._renderDebris(ctx, ob);
      else if (ob.kind === 'meteor') this._renderMeteor(ctx, ob);
      else if (ob.kind === 'seeker') this._renderSeeker(ctx, ob);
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

  _renderBlocker(ctx, b) {
    const x = b.x - b.width / 2;
    const y = b.y - b.height / 2;

    ctx.save();

    // Fast layered plasma barrier glow (avoids expensive shadowBlur)
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 4, b.width + 12, b.height + 8, 12);
    ctx.fill();

    const grad = ctx.createLinearGradient(x, y, x + b.width, y);
    grad.addColorStop(0, '#9f1239');
    grad.addColorStop(0.5, '#fb7185');
    grad.addColorStop(1, '#9f1239');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, b.width, b.height, 8);
    ctx.fill();
    ctx.stroke();

    // Animated energy pulse inside blocker
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    const pulseY = ((this.time * 90) % (b.height - 24)) + y + 12;
    ctx.fillRect(x + 4, pulseY - 2, b.width - 8, 4);

    // End caps
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 2, y - 3, b.width + 4, 8);
    ctx.fillRect(x - 2, y + b.height - 5, b.width + 4, 8);

    ctx.restore();
  }

  _renderMeteor(ctx, ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);

    // Fiery tail
    const tailGrad = ctx.createLinearGradient(0, 0, ob.r * 4.2, -ob.vy * 0.12);
    tailGrad.addColorStop(0, 'rgba(251, 146, 60, 0.75)');
    tailGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(0, -ob.r * 0.8);
    ctx.lineTo(ob.r * 4.2, -ob.vy * 0.12);
    ctx.lineTo(0, ob.r * 0.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(0, 0, ob.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderSeeker(ctx, ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);
    const angle = Math.atan2(ob.vy, ob.vx);
    ctx.rotate(angle);

    // Glowing seeker halo
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, ob.r * 1.7);
    halo.addColorStop(0, 'rgba(192, 132, 252, 0.55)');
    halo.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, ob.r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Sleek dart hull
    ctx.fillStyle = '#581c87';
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ob.r * 1.25, 0);
    ctx.lineTo(-ob.r, -ob.r * 0.75);
    ctx.lineTo(-ob.r * 0.45, 0);
    ctx.lineTo(-ob.r, ob.r * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _renderAsteroid(ctx, ob) {
    ctx.save();
    ctx.translate(ob.x, ob.y);
    ctx.rotate(ob.rot);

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
