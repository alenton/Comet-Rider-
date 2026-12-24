/**
 * Player-controlled Comet + Rider entity.
 * Features smooth space-glide movement, a path-following curved dual tail,
 * pulsing coma & bow-shock arc, rotating crystalline nucleus with outgassing
 * jets, rich ice/plasma particles, and a space-suited rider perched on top.
 */

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export class CometRider {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.x = width * 0.24;
    this.y = height * 0.56;
    this.vx = 0;
    this.vy = 0;

    // Visual banking angle and squash/stretch
    this.tilt = 0;
    this.coreRotation = 0;
    this.boostFlash = 0;

    // Boost state (0..1)
    this.boostEnergy = 1;
    this.isBoosting = false;
    this.wasBoosting = false;

    // Comet physics tuning for crisp 4-way control
    this.accel = 1550;
    this.boostMultiplier = 1.65;
    this.damping = 5.4;
    this.maxSpeed = 480;

    // Path history for organic curved tail ribbons
    this.trailPoints = [];
    this.trailSampleTimer = 0;

    // Particle effects
    this.particles = [];
    this.rings = [];
    this.spawnAccumulator = 0;

    this.mode = 'menu'; // 'menu' | 'playing'
    this.onBoostStart = null;
    this._seedTrail();
  }

  _seedTrail() {
    this.trailPoints = [];
    const count = 18;
    for (let i = 0; i < count; i++) {
      this.trailPoints.push({
        x: this.x - i * 16,
        y: this.y,
      });
    }
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'menu') {
      this.vx = 0;
      this.vy = 0;
      this.isBoosting = false;
      this.wasBoosting = false;
      this.setSpeedProfile('normal');
    }
  }

  setSpeedProfile(profile) {
    if (profile === 'hyper') {
      this.accel = 1900;
      this.maxSpeed = 580;
    } else {
      this.accel = 1550;
      this.maxSpeed = 480;
    }
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.x = clamp(this.x, 48, this.width - 48);
    this.y = clamp(this.y, 64, this.height - 48);
  }

  update(dt, input) {
    this.time += dt;
    this.coreRotation += dt * (this.isBoosting ? 1.4 : 0.45);
    this.boostFlash = Math.max(0, this.boostFlash - dt * 2.5);

    if (this.mode === 'menu') {
      const homeX = this.width * 0.24;
      const homeY = this.height * 0.56;
      const targetX = homeX + Math.sin(this.time * 0.9) * 16;
      const targetY = homeY + Math.cos(this.time * 1.35) * 20;

      // Smooth spring follow for menu bobbing
      this.vx = (targetX - this.x) * 5;
      this.vy = (targetY - this.y) * 5;
      this.x += this.vx * dt;
      this.y += this.vy * dt;

      this.tilt += (Math.sin(this.time * 1.35) * 0.09 - this.tilt) * Math.min(1, dt * 6);
      this.isBoosting = false;
      this.wasBoosting = false;
      this.boostEnergy = Math.min(1, this.boostEnergy + dt * 0.35);
    } else {
      this._updateFlight(dt, input);
    }

    this._updateTrail(dt);
    this._updateParticles(dt);
    this._updateRings(dt);
  }

  _updateFlight(dt, input) {
    let moveX = input.x;
    let moveY = input.y;

    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    const wantsBoost = input.boost && mag > 0.05;
    if (wantsBoost && this.boostEnergy > 0.04) {
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 0.48);
      if (!this.wasBoosting) {
        this.boostFlash = 1;
        if (this.onBoostStart) this.onBoostStart();
        this.rings.push({
          x: this.x,
          y: this.y,
          r: 14,
          maxR: 68,
          life: 0,
          maxLife: 0.45,
        });
      }
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(1, this.boostEnergy + dt * 0.24);
    }
    this.wasBoosting = this.isBoosting;

    const activeAccel = this.accel * (this.isBoosting ? this.boostMultiplier : 1);
    const activeMaxSpeed = this.maxSpeed * (this.isBoosting ? 1.45 : 1);

    this.vx += moveX * activeAccel * dt;
    this.vy += moveY * activeAccel * dt;

    // Exponential damping for smooth space-drift feel
    const dampFactor = Math.exp(-this.damping * dt);
    this.vx *= dampFactor;
    this.vy *= dampFactor;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > activeMaxSpeed) {
      this.vx = (this.vx / speed) * activeMaxSpeed;
      this.vy = (this.vy / speed) * activeMaxSpeed;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep comet + rider cleanly inside the viewport
    const marginX = 52;
    const marginTop = 76;
    const marginBottom = 52;

    if (this.x < marginX) {
      this.x = marginX;
      if (this.vx < 0) this.vx *= -0.2;
    } else if (this.x > this.width - marginX) {
      this.x = this.width - marginX;
      if (this.vx > 0) this.vx *= -0.2;
    }

    if (this.y < marginTop) {
      this.y = marginTop;
      if (this.vy < 0) this.vy *= -0.2;
    } else if (this.y > this.height - marginBottom) {
      this.y = this.height - marginBottom;
      if (this.vy > 0) this.vy *= -0.2;
    }

    // Bank smoothly into vertical velocity and horizontal thrust
    const targetTilt =
      clamp(this.vy / 420, -0.45, 0.45) * 0.75 + clamp(this.vx / 600, -0.2, 0.25) * 0.25;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);
  }

  _updateTrail(dt) {
    // Solar wind pushes existing trail points leftward so the tail always streams back
    const windSpeed = this.isBoosting ? 430 : 280;
    for (let i = 1; i < this.trailPoints.length; i++) {
      const pt = this.trailPoints[i];
      pt.x -= windSpeed * dt;
      // Gently relax toward comet's current Y with distance
      pt.y += (this.y - pt.y) * dt * 0.65;
    }

    // Anchor head point to comet center
    this.trailPoints[0].x = this.x;
    this.trailPoints[0].y = this.y;

    this.trailSampleTimer += dt;
    if (this.trailSampleTimer >= 0.025) {
      this.trailSampleTimer = 0;
      this.trailPoints.unshift({ x: this.x, y: this.y });
      if (this.trailPoints.length > 20) {
        this.trailPoints.pop();
      }
    }
  }

  _updateParticles(dt) {
    const rate = this.isBoosting ? 125 : 54;
    this.spawnAccumulator += dt * rate;

    while (this.spawnAccumulator >= 1) {
      this.spawnAccumulator -= 1;
      const spreadY = (Math.random() - 0.5) * (this.isBoosting ? 24 : 18);
      const speedScale = this.isBoosting ? 1.55 : 1;
      const isSparkle = Math.random() > 0.72;

      this.particles.push({
        x: this.x - 8 + (Math.random() - 0.5) * 10,
        y: this.y + spreadY,
        vx: (-160 - Math.random() * 130) * speedScale - this.vx * 0.22,
        vy: spreadY * 0.7 - this.vy * 0.18 + (Math.random() - 0.5) * 22,
        r: (isSparkle ? 1.8 : 1.1) + Math.random() * (this.isBoosting ? 2.6 : 2.0),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.65,
        isSparkle,
        hue: this.isBoosting
          ? (Math.random() > 0.35 ? '185, 100%, 84%' : '268, 95%, 78%')
          : (Math.random() > 0.35 ? '190, 95%, 78%' : '220, 95%, 75%'),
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

  _updateRings(dt) {
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const ring = this.rings[i];
      ring.life += dt;
      const t = ring.life / ring.maxLife;
      ring.r = 14 + (ring.maxR - 14) * (1 - Math.pow(1 - t, 2));
      if (ring.life >= ring.maxLife) {
        this.rings.splice(i, 1);
      }
    }
  }

  render(ctx) {
    ctx.save();

    // 1. Curved Dust & Ion Tails along trailPoints
    this._renderCurvedTails(ctx);

    // 2. Boost shockwave rings
    for (const ring of this.rings) {
      const alpha = Math.max(0, 1 - ring.life / ring.maxLife) * 0.65;
      ctx.strokeStyle = `rgba(103, 232, 249, ${alpha})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(ring.x, ring.y, ring.r * 0.65, ring.r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Trailing ice crystals & plasma particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.82;
      ctx.fillStyle = `hsla(${p.hue}, ${alpha})`;
      if (p.isSparkle) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.time * 4 + p.x * 0.05);
        ctx.fillRect(-p.r * 0.8, -p.r * 0.8, p.r * 1.6, p.r * 1.6);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rotate comet head + rider together for banking feel
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // 4. Bow-shock arc on the leading edge when moving fast or boosting
    const speed = Math.hypot(this.vx, this.vy);
    const shockAlpha = clamp((speed - 120) / 340, 0, 0.55) + (this.isBoosting ? 0.28 : 0);
    if (shockAlpha > 0.05) {
      ctx.strokeStyle = `rgba(165, 243, 252, ${Math.min(0.75, shockAlpha)})`;
      ctx.lineWidth = this.isBoosting ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(4, 0, 22, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }

    // 5. Pulsing Outer Coma Glow
    const pulse = Math.sin(this.time * 4.2) * 2.5;
    const comaRadius = (this.isBoosting ? 52 : 43) + pulse + this.boostFlash * 10;
    const comaGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, comaRadius);
    comaGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    comaGrad.addColorStop(0.28, this.isBoosting ? 'rgba(103, 232, 249, 0.72)' : 'rgba(165, 243, 252, 0.56)');
    comaGrad.addColorStop(0.6, this.isBoosting ? 'rgba(167, 139, 250, 0.3)' : 'rgba(96, 165, 250, 0.2)');
    comaGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');

    ctx.fillStyle = comaGrad;
    ctx.beginPath();
    ctx.arc(0, 0, comaRadius, 0, Math.PI * 2);
    ctx.fill();

    // 6. Rotating Icy Crystalline Nucleus
    this._renderNucleus(ctx);

    // 7. Player Character (Space Explorer riding atop the comet)
    this._renderRider(ctx);

    ctx.restore();
    ctx.restore();
  }

  _renderCurvedTails(ctx) {
    const pts = this.trailPoints;
    if (pts.length < 2) return;

    const tailEnd = pts[pts.length - 1];
    const scale = this.isBoosting ? 1.25 : 1;

    // Wide Dust Tail Ribbon
    const dustGrad = ctx.createLinearGradient(this.x, this.y, tailEnd.x - 40, tailEnd.y);
    dustGrad.addColorStop(0, this.isBoosting ? 'rgba(165, 243, 252, 0.48)' : 'rgba(186, 230, 253, 0.34)');
    dustGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.14)');
    dustGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');

    ctx.fillStyle = dustGrad;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const halfW = (12 + t * 18) * (1 - t * 0.65) * scale;
      const px = pts[i].x;
      const py = pts[i].y - halfW;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const t = i / (pts.length - 1);
      const halfW = (12 + t * 18) * (1 - t * 0.65) * scale;
      ctx.lineTo(pts[i].x, pts[i].y + halfW);
    }
    ctx.closePath();
    ctx.fill();

    // Shimmering Ion Tail Stream
    const ionGrad = ctx.createLinearGradient(this.x, this.y, tailEnd.x - 60, tailEnd.y);
    ionGrad.addColorStop(0, this.isBoosting ? 'rgba(103, 232, 249, 0.82)' : 'rgba(92, 225, 230, 0.58)');
    ionGrad.addColorStop(0.55, this.isBoosting ? 'rgba(167, 139, 250, 0.36)' : 'rgba(96, 165, 250, 0.22)');
    ionGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');

    ctx.fillStyle = ionGrad;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const t = i / (pts.length - 1);
      const wave = Math.sin(this.time * 9 - i * 0.6) * (1.8 * t);
      const halfW = (6.5 * (1 - t * 0.78)) * scale;
      const px = pts[i].x;
      const py = pts[i].y - halfW + wave;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const t = i / (pts.length - 1);
      const wave = Math.sin(this.time * 9 - i * 0.6) * (1.8 * t);
      const halfW = (6.5 * (1 - t * 0.78)) * scale;
      ctx.lineTo(pts[i].x, pts[i].y + halfW + wave);
    }
    ctx.closePath();
    ctx.fill();
  }

  _renderNucleus(ctx) {
    ctx.save();
    ctx.rotate(this.coreRotation);

    const coreGrad = ctx.createRadialGradient(3, -3, 2, 0, 0, 14);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.55, '#bae6fd');
    coreGrad.addColorStop(1, '#38bdf8');

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Crystalline facets & craters rotating gently
    ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
    ctx.beginPath();
    ctx.arc(-4.5, 3.2, 4.0, 0, Math.PI * 2);
    ctx.arc(4.2, 4.8, 2.6, 0, Math.PI * 2);
    ctx.arc(-2.5, -5.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Luminous ice veins
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7, -2);
    ctx.lineTo(0, 1);
    ctx.lineTo(6, -5);
    ctx.stroke();

    ctx.restore();
  }

  _renderRider(ctx) {
    ctx.save();
    ctx.translate(-1, -12);

    const lean = this.isBoosting ? 0.28 : 0.14 + clamp(this.vx / 1200, -0.1, 0.16);
    ctx.rotate(lean);

    // Flowing cosmic scarf trailing in the solar wind
    const wave1 = Math.sin(this.time * 12) * 3.5;
    const wave2 = Math.cos(this.time * 15) * 4.5;
    const scarfLen = this.isBoosting ? 30 : 22;

    const scarfGrad = ctx.createLinearGradient(-2, -10, -scarfLen, -6);
    scarfGrad.addColorStop(0, '#f43f5e');
    scarfGrad.addColorStop(0.6, '#ec4899');
    scarfGrad.addColorStop(1, 'rgba(168, 85, 247, 0.2)');

    ctx.strokeStyle = scarfGrad;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.quadraticCurveTo(-scarfLen * 0.5, -13 + wave1, -scarfLen, -8 + wave2);
    ctx.stroke();

    // Boots / crouched legs gripping the comet
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-1, 2);
    ctx.moveTo(2, -4);
    ctx.lineTo(5, -1);
    ctx.lineTo(6, 2);
    ctx.stroke();

    // Backpack / life-support thruster unit
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-7, -12, 4.5, 8, 1.5);
    ctx.fill();

    // Torso
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-3.5, -13, 7.5, 9.5, 3);
    ctx.fill();

    // Suit chest accent
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0.5, -10.5, 2.5, 3.5);

    // Arm
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(1.5, -10);
    ctx.lineTo(7, -7);
    ctx.stroke();

    // Helmet
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0.5, -17.5, 5.8, 0, Math.PI * 2);
    ctx.fill();

    // Helmet visor
    const visorGrad = ctx.createLinearGradient(-1, -20, 6, -15);
    visorGrad.addColorStop(0, '#67e8f9');
    visorGrad.addColorStop(0.55, '#0284c7');
    visorGrad.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = visorGrad;
    ctx.beginPath();
    ctx.ellipse(2.6, -17.4, 3.8, 3.1, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Visor glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(3.6, -18.5, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Helmet antenna
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, -22);
    ctx.lineTo(-4, -26);
    ctx.stroke();

    ctx.fillStyle = this.isBoosting ? '#67e8f9' : '#f43f5e';
    ctx.beginPath();
    ctx.arc(-4, -26.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
