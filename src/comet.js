/**
 * Player-controlled Comet + Rider entity.
 * Combines the icy comet (nucleus, coma, dual ion/dust tails, plasma particles)
 * with a stylized space-suited rider perched on top, complete with dynamic
 * banking, a solar-wind-blown scarf, and boost surge physics.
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

    // Visual banking angle (radians)
    this.tilt = 0;

    // Boost state (0..1)
    this.boostEnergy = 1;
    this.isBoosting = false;

    // Comet physics tuning
    this.accel = 1350;
    this.boostMultiplier = 1.65;
    this.damping = 5.2;
    this.maxSpeed = 460;

    this.particles = [];
    this.spawnAccumulator = 0;

    this.mode = 'menu'; // 'menu' | 'playing'
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'menu') {
      this.vx = 0;
      this.vy = 0;
      this.isBoosting = false;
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

    if (this.mode === 'menu') {
      const homeX = this.width * 0.24;
      const homeY = this.height * 0.56;
      const bobX = homeX + Math.sin(this.time * 0.9) * 14;
      const bobY = homeY + Math.cos(this.time * 1.35) * 18;

      this.vx = (bobX - this.x) * 4;
      this.vy = (bobY - this.y) * 4;
      this.x = bobX;
      this.y = bobY;
      this.tilt += (Math.sin(this.time * 1.35) * 0.08 - this.tilt) * Math.min(1, dt * 6);
      this.isBoosting = false;
      this.boostEnergy = Math.min(1, this.boostEnergy + dt * 0.35);
    } else {
      this._updateFlight(dt, input);
    }

    this._updateParticles(dt);
  }

  _updateFlight(dt, input) {
    let moveX = input.x;
    let moveY = input.y;

    // Normalize diagonal input
    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    // Boost logic
    const wantsBoost = input.boost && mag > 0.05;
    if (wantsBoost && this.boostEnergy > 0.04) {
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - dt * 0.48);
    } else {
      this.isBoosting = false;
      this.boostEnergy = Math.min(1, this.boostEnergy + dt * 0.24);
    }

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
    const targetTilt = clamp(this.vy / 420, -0.45, 0.45) * 0.75 + clamp(this.vx / 600, -0.2, 0.25) * 0.25;
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 10);
  }

  _updateParticles(dt) {
    const rate = this.isBoosting ? 115 : 48;
    this.spawnAccumulator += dt * rate;

    while (this.spawnAccumulator >= 1) {
      this.spawnAccumulator -= 1;
      const spreadY = (Math.random() - 0.5) * (this.isBoosting ? 24 : 18);
      const speedScale = this.isBoosting ? 1.55 : 1;
      this.particles.push({
        x: this.x - 10 + (Math.random() - 0.5) * 8,
        y: this.y + spreadY,
        vx: (-150 - Math.random() * 120) * speedScale - this.vx * 0.25,
        vy: spreadY * 0.75 - this.vy * 0.2 + (Math.random() - 0.5) * 20,
        r: (1.2 + Math.random() * 2.4) * (this.isBoosting ? 1.25 : 1),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.65,
        hue: this.isBoosting
          ? (Math.random() > 0.3 ? '185, 100%, 82%' : '265, 95%, 78%')
          : (Math.random() > 0.35 ? '188, 95%, 78%' : '220, 95%, 75%'),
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

    // Dynamic tail deflection opposite to vertical motion
    const tailBendY = clamp(-this.vy * 0.14, -45, 45);
    const tailLengthBoost = this.isBoosting ? 1.32 : 1;

    // 1. Wide dust tail
    const dustLen = 260 * tailLengthBoost;
    const dustGrad = ctx.createLinearGradient(this.x, this.y, this.x - dustLen, this.y + 28 + tailBendY);
    dustGrad.addColorStop(0, this.isBoosting ? 'rgba(165, 243, 252, 0.5)' : 'rgba(186, 230, 253, 0.35)');
    dustGrad.addColorStop(0.45, 'rgba(125, 211, 252, 0.14)');
    dustGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');

    ctx.fillStyle = dustGrad;
    ctx.beginPath();
    ctx.moveTo(this.x + 4, this.y - 11);
    ctx.quadraticCurveTo(this.x - dustLen * 0.46, this.y - 14 + tailBendY * 0.5, this.x - dustLen, this.y + 8 + tailBendY);
    ctx.quadraticCurveTo(this.x - dustLen * 0.5, this.y + 34 + tailBendY * 0.5, this.x + 4, this.y + 11);
    ctx.closePath();
    ctx.fill();

    // 2. Narrower blue/violet ion tail
    const ionLen = 320 * tailLengthBoost;
    const ionGrad = ctx.createLinearGradient(this.x, this.y, this.x - ionLen, this.y - 6 + tailBendY * 0.8);
    ionGrad.addColorStop(0, this.isBoosting ? 'rgba(103, 232, 249, 0.78)' : 'rgba(92, 225, 230, 0.55)');
    ionGrad.addColorStop(0.5, this.isBoosting ? 'rgba(167, 139, 250, 0.34)' : 'rgba(96, 165, 250, 0.22)');
    ionGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');

    ctx.fillStyle = ionGrad;
    ctx.beginPath();
    ctx.moveTo(this.x + 2, this.y - 6);
    ctx.lineTo(this.x - ionLen, this.y - 12 + tailBendY * 0.8);
    ctx.lineTo(this.x - ionLen, this.y + 4 + tailBendY * 0.8);
    ctx.lineTo(this.x + 2, this.y + 6);
    ctx.closePath();
    ctx.fill();

    // 3. Trailing tail particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.78;
      ctx.fillStyle = `hsla(${p.hue}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotate comet head + rider together for banking feel
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.tilt);

    // 4. Outer coma glow
    const comaRadius = this.isBoosting ? 50 : 42;
    const comaGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, comaRadius);
    comaGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    comaGrad.addColorStop(0.28, this.isBoosting ? 'rgba(103, 232, 249, 0.68)' : 'rgba(165, 243, 252, 0.55)');
    comaGrad.addColorStop(0.6, this.isBoosting ? 'rgba(167, 139, 250, 0.28)' : 'rgba(96, 165, 250, 0.18)');
    comaGrad.addColorStop(1, 'rgba(96, 165, 250, 0)');

    ctx.fillStyle = comaGrad;
    ctx.beginPath();
    ctx.arc(0, 0, comaRadius, 0, Math.PI * 2);
    ctx.fill();

    // 5. Icy rocky nucleus
    const coreGrad = ctx.createRadialGradient(3, -3, 2, 0, 0, 14);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.55, '#bae6fd');
    coreGrad.addColorStop(1, '#38bdf8');

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();

    // Subtle surface facets on the comet core
    ctx.fillStyle = 'rgba(14, 116, 144, 0.22)';
    ctx.beginPath();
    ctx.arc(-4, 3, 4.2, 0, Math.PI * 2);
    ctx.arc(4, 5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 6. Player Character (Space Explorer riding atop the comet)
    this._renderRider(ctx);

    ctx.restore();
    ctx.restore();
  }

  _renderRider(ctx) {
    ctx.save();
    // Perched on top of the 13.5px comet nucleus
    ctx.translate(-1, -12);

    // Subtle forward lean when accelerating or boosting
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
    // Back leg
    ctx.moveTo(-2, -4);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-1, 2);
    // Front leg
    ctx.moveTo(2, -4);
    ctx.lineTo(5, -1);
    ctx.lineTo(6, 2);
    ctx.stroke();

    // Backpack / life-support thruster unit
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-7, -12, 4.5, 8, 1.5);
    ctx.fill();

    // Torso (white/cyan space suit)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-3.5, -13, 7.5, 9.5, 3);
    ctx.fill();

    // Suit chest accent
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0.5, -10.5, 2.5, 3.5);

    // Arm reaching forward/holding reins of light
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

    // Helmet visor (reflective cyan-gold)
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
