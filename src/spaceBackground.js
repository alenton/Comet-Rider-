/**
 * Procedural outer-space background renderer.
 * Renders a deep-space gradient, cached volumetric nebula clouds,
 * distant spiral galaxies, a pulsing pulsar, multiple planets with moons,
 * a multi-layer twinkling parallax starfield, distant tumbling asteroids,
 * a deep-space research probe silhouette, shooting stars, and cosmic dust.
 */

const STAR_PALETTE = [
  '#ffffff',
  '#dbeafe', // blue-white
  '#bae6fd', // cyan-white
  '#fef3c7', // warm yellow
  '#fed7aa', // pale amber
  '#e9d5ff', // soft violet
  '#fecdd3', // soft rose
];

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export class SpaceBackground {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.nebulaCanvas = document.createElement('canvas');
    this.nebulaOffset = 0;
    this.bgGrad = null;

    this.galaxies = [];
    this.planets = [];
    this.pulsar = null;
    this.bgAsteroids = [];
    this.probe = null;

    this.starLayers = [];
    this.dustParticles = [];
    this.shootingStars = [];
    this.nextShootingStarIn = randomRange(2.0, 5.5);

    this.resize(width, height);
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.bgGrad = null;

    this._buildNebulaLayer();
    this._buildGalaxies();
    this._buildPlanets();
    this._buildPulsar();
    this._buildStarLayers();
    this._buildBackgroundAsteroids();
    this._buildDeepSpaceProbe();
    this._buildDustParticles();
  }

  _buildNebulaLayer() {
    const w = Math.ceil(this.width * 1.5);
    const h = this.height;
    this.nebulaCanvas.width = w;
    this.nebulaCanvas.height = h;

    const ctx = this.nebulaCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const clouds = [
      { x: 0.16, y: 0.28, r: 0.42, color: 'rgba(56, 189, 248, 0.11)' },
      { x: 0.32, y: 0.54, r: 0.38, color: 'rgba(139, 92, 246, 0.12)' },
      { x: 0.52, y: 0.24, r: 0.44, color: 'rgba(236, 72, 153, 0.075)' },
      { x: 0.68, y: 0.68, r: 0.46, color: 'rgba(37, 99, 235, 0.11)' },
      { x: 0.86, y: 0.36, r: 0.36, color: 'rgba(45, 212, 191, 0.085)' },
      { x: 0.44, y: 0.80, r: 0.34, color: 'rgba(168, 85, 247, 0.09)' },
    ];

    const baseDim = Math.max(w, h);
    for (const cloud of clouds) {
      const cx = cloud.x * w;
      const cy = cloud.y * h;
      const radius = cloud.r * baseDim * 0.55;

      const grad = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius);
      grad.addColorStop(0, cloud.color);
      grad.addColorStop(0.5, cloud.color.replace(/[\d.]+\)$/, '0.035)'));
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle galactic dust band diagonally across the sky
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.rotate(-0.24);
    const bandGrad = ctx.createLinearGradient(0, -h * 0.28, 0, h * 0.28);
    bandGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bandGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.07)');
    bandGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(-w, -h * 0.28, w * 2, h * 0.56);
    ctx.restore();
  }

  _createSpiralGalaxySprite(size, coreColor, armColor) {
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const ctx = sprite.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.44;

    // Soft outer halo
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, maxR);
    halo.addColorStop(0, coreColor);
    halo.addColorStop(0.3, armColor);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    // Two logarithmic-style spiral arms made of soft star-dust dots
    for (let arm = 0; arm < 2; arm++) {
      const baseAngle = arm * Math.PI;
      for (let i = 0; i < 85; i++) {
        const t = i / 85;
        const angle = baseAngle + t * Math.PI * 2.4 + (Math.random() - 0.5) * 0.35;
        const dist = t * maxR * 0.92 + (Math.random() - 0.5) * 6;
        const px = cx + Math.cos(angle) * dist;
        const py = cy + Math.sin(angle) * dist;
        const dotR = (1 - t * 0.6) * (0.8 + Math.random() * 1.4);

        ctx.fillStyle = i < 20 ? coreColor : armColor;
        ctx.globalAlpha = (1 - t * 0.8) * randomRange(0.25, 0.7);
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Bright galactic nucleus
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 0.24);
    core.addColorStop(0, 'rgba(255, 250, 235, 0.9)');
    core.addColorStop(0.5, coreColor);
    core.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.24, 0, Math.PI * 2);
    ctx.fill();

    return sprite;
  }

  _buildGalaxies() {
    this.galaxies = [
      {
        x: this.width * 0.22,
        y: this.height * 0.22,
        speed: 2.2,
        tilt: -0.45,
        scaleY: 0.48,
        rotation: 0,
        rotSpeed: 0.02,
        sprite: this._createSpiralGalaxySprite(
          160,
          'rgba(254, 243, 199, 0.55)',
          'rgba(167, 139, 250, 0.28)'
        ),
      },
      {
        x: this.width * 0.62,
        y: this.height * 0.76,
        speed: 1.5,
        tilt: 0.32,
        scaleY: 0.42,
        rotation: 1.2,
        rotSpeed: -0.015,
        sprite: this._createSpiralGalaxySprite(
          120,
          'rgba(224, 242, 254, 0.5)',
          'rgba(56, 189, 248, 0.24)'
        ),
      },
    ];
  }

  _buildPlanets() {
    const base = Math.min(this.width, this.height);
    this.planets = [
      {
        // Ringed ice-blue gas giant
        x: this.width * 0.78,
        y: this.height * 0.27,
        radius: Math.max(42, base * 0.082),
        speed: 3.4,
        bobAmp: 3,
        bobFreq: 0.25,
        hasRings: true,
        ringTilt: -0.32,
        colors: ['#7dd3fc', '#3b5bdb', '#171d42', '#070a1c'],
        haloColor: 'rgba(96, 165, 250, 0.16)',
        moon: null,
      },
      {
        // Amber-terracotta exoplanet with an orbiting moon
        x: this.width * 0.36,
        y: this.height * 0.78,
        radius: Math.max(24, base * 0.046),
        speed: 5.2,
        bobAmp: 2,
        bobFreq: 0.32,
        hasRings: false,
        colors: ['#fdba74', '#c2410c', '#431407', '#09050a'],
        haloColor: 'rgba(251, 146, 60, 0.14)',
        moon: {
          orbitRadius: Math.max(38, base * 0.072),
          radius: Math.max(4.5, base * 0.008),
          angle: 0.8,
          speed: 0.45,
        },
      },
      {
        // Distant emerald-teal crescent world
        x: this.width * 0.14,
        y: this.height * 0.64,
        radius: Math.max(15, base * 0.026),
        speed: 2.1,
        bobAmp: 1.5,
        bobFreq: 0.2,
        hasRings: false,
        colors: ['#5eead4', '#0f766e', '#042f2e', '#020617'],
        haloColor: 'rgba(45, 212, 191, 0.12)',
        moon: null,
      },
    ];
  }

  _buildPulsar() {
    this.pulsar = {
      x: this.width * 0.54,
      y: this.height * 0.18,
      speed: 1.8,
      angle: 0.4,
    };
  }

  _buildBackgroundAsteroids() {
    const count = 14;
    this.bgAsteroids = [];
    for (let i = 0; i < count; i++) {
      const r = randomRange(2.5, 7.5);
      const vertices = [];
      const sides = 6 + Math.floor(Math.random() * 3);
      for (let v = 0; v < sides; v++) {
        const a = (v / sides) * Math.PI * 2;
        const dist = r * randomRange(0.7, 1.15);
        vertices.push({ x: Math.cos(a) * dist, y: Math.sin(a) * dist });
      }
      this.bgAsteroids.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        speed: randomRange(10, 24),
        rot: Math.random() * Math.PI * 2,
        rotSpeed: randomRange(-0.5, 0.5),
        alpha: randomRange(0.22, 0.45),
        vertices,
      });
    }
  }

  _buildDeepSpaceProbe() {
    this.probe = {
      x: this.width * 0.88,
      y: this.height * 0.62,
      speed: 11,
      bobPhase: 0,
    };
  }

  _buildStarLayers() {
    const area = this.width * this.height;
    const scale = Math.max(0.6, Math.min(2.2, area / (1280 * 720)));

    const layerConfigs = [
      { count: Math.floor(190 * scale), speed: 7, minR: 0.5, maxR: 1.1, minAlpha: 0.25, maxAlpha: 0.65, spikes: false },
      { count: Math.floor(95 * scale), speed: 16, minR: 0.9, maxR: 1.7, minAlpha: 0.45, maxAlpha: 0.85, spikes: false },
      { count: Math.floor(34 * scale), speed: 32, minR: 1.4, maxR: 2.4, minAlpha: 0.7, maxAlpha: 1.0, spikes: true },
    ];

    this.starLayers = layerConfigs.map((cfg) => {
      const stars = [];
      for (let i = 0; i < cfg.count; i++) {
        stars.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: randomRange(cfg.minR, cfg.maxR),
          baseAlpha: randomRange(cfg.minAlpha, cfg.maxAlpha),
          twinkleSpeed: randomRange(1.2, 3.6),
          twinklePhase: randomRange(0, Math.PI * 2),
          color: STAR_PALETTE[Math.floor(Math.random() * STAR_PALETTE.length)],
          hasSpikes: cfg.spikes && Math.random() > 0.42,
        });
      }
      return { speed: cfg.speed, stars };
    });
  }

  _buildDustParticles() {
    const count = 44;
    this.dustParticles = [];
    for (let i = 0; i < count; i++) {
      this.dustParticles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: randomRange(0.7, 1.8),
        speedX: randomRange(42, 78),
        speedY: randomRange(-6, 6),
        alpha: randomRange(0.12, 0.35),
      });
    }
  }

  _spawnShootingStar() {
    const startX = randomRange(this.width * 0.35, this.width * 1.05);
    const startY = randomRange(-20, this.height * 0.45);
    const speed = randomRange(650, 1050);
    const angle = randomRange(Math.PI * 0.72, Math.PI * 0.84);

    this.shootingStars.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: randomRange(85, 160),
      life: 0,
      maxLife: randomRange(0.55, 0.95),
    });
  }

  update(dt, camVx = 0, camVy = 0) {
    this.time += dt;

    // Nebula drift
    const nebulaDriftLimit = this.nebulaCanvas.width - this.width;
    if (nebulaDriftLimit > 0) {
      this.nebulaOffset = (this.nebulaOffset + dt * 4) % nebulaDriftLimit;
    }

    // Galaxies
    for (const g of this.galaxies) {
      g.x -= g.speed * dt;
      g.rotation += g.rotSpeed * dt;
      if (g.x < -120) {
        g.x = this.width + 120;
      }
    }

    // Pulsar
    if (this.pulsar) {
      this.pulsar.x -= this.pulsar.speed * dt;
      this.pulsar.angle += dt * 0.75;
      if (this.pulsar.x < -40) {
        this.pulsar.x = this.width + 40;
      }
    }

    // Planets & moons
    for (const p of this.planets) {
      p.x -= p.speed * dt;
      if (p.moon) {
        p.moon.angle += p.moon.speed * dt;
      }
      const pad = p.radius * 2.4;
      if (p.x < -pad) {
        p.x = this.width + pad;
      }
    }

    // Background asteroids
    for (const a of this.bgAsteroids) {
      a.x -= a.speed * dt;
      a.rot += a.rotSpeed * dt;
      if (a.x < -20) {
        a.x = this.width + 20;
        a.y = Math.random() * this.height;
      }
    }

    // Deep-space probe
    if (this.probe) {
      this.probe.x -= this.probe.speed * dt;
      this.probe.bobPhase += dt * 1.1;
      if (this.probe.x < -40) {
        this.probe.x = this.width + 40;
        this.probe.y = randomRange(this.height * 0.18, this.height * 0.82);
      }
    }

    // Parallax stars (respond subtly to player 4-way velocity)
    for (let li = 0; li < this.starLayers.length; li++) {
      const layer = this.starLayers[li];
      const parallaxFactor = (li + 1) * 0.035;
      for (const star of layer.stars) {
        star.x -= (layer.speed + camVx * parallaxFactor) * dt;
        star.y -= camVy * parallaxFactor * dt;
        if (star.x < -4) {
          star.x = this.width + 4;
          star.y = Math.random() * this.height;
        } else if (star.x > this.width + 4) {
          star.x = -4;
          star.y = Math.random() * this.height;
        }
        if (star.y < -4) star.y = this.height + 4;
        else if (star.y > this.height + 4) star.y = -4;
      }
    }

    // Cosmic dust
    for (const mote of this.dustParticles) {
      mote.x -= (mote.speedX + camVx * 0.12) * dt;
      mote.y += (mote.speedY - camVy * 0.12) * dt;
      if (mote.x < -4) {
        mote.x = this.width + 4;
        mote.y = Math.random() * this.height;
      } else if (mote.x > this.width + 4) {
        mote.x = -4;
        mote.y = Math.random() * this.height;
      }
      if (mote.y < -4) mote.y = this.height + 4;
      if (mote.y > this.height + 4) mote.y = -4;
    }

    // Shooting stars
    this.nextShootingStarIn -= dt;
    if (this.nextShootingStarIn <= 0) {
      this._spawnShootingStar();
      this.nextShootingStarIn = randomRange(3.0, 7.5);
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const s = this.shootingStars[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.shootingStars.splice(i, 1);
      }
    }
  }

  render(ctx) {
    // 1. Deep space base gradient (cached on resize)
    if (!this.bgGrad) {
      this.bgGrad = ctx.createLinearGradient(0, 0, this.width * 0.6, this.height);
      this.bgGrad.addColorStop(0, '#040715');
      this.bgGrad.addColorStop(0.5, '#070b1e');
      this.bgGrad.addColorStop(1, '#020309');
    }
    ctx.fillStyle = this.bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Nebula cloud layer
    ctx.drawImage(
      this.nebulaCanvas,
      this.nebulaOffset,
      0,
      this.width,
      this.height,
      0,
      0,
      this.width,
      this.height
    );

    // 3. Distant spiral galaxies
    for (const g of this.galaxies) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.tilt);
      ctx.scale(1, g.scaleY);
      ctx.rotate(g.rotation);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(g.sprite, -g.sprite.width / 2, -g.sprite.height / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 4. Distant pulsar
    if (this.pulsar) {
      this._renderPulsar(ctx, this.pulsar);
    }

    // 5. Multi-layer twinkling starfield
    for (const layer of this.starLayers) {
      for (const star of layer.stars) {
        const twinkle = 0.72 + 0.28 * Math.sin(this.time * star.twinkleSpeed + star.twinklePhase);
        const alpha = star.baseAlpha * twinkle;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();

        if (star.hasSpikes) {
          this._renderStarSpikes(ctx, star.x, star.y, star.r * 3.8, star.color, alpha * 0.65);
        }
      }
    }
    ctx.globalAlpha = 1;

    // 6. Planets & moons
    for (const p of this.planets) {
      this._renderPlanet(ctx, p);
    }

    // 7. Distant tumbling asteroids
    for (const a of this.bgAsteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rot);
      ctx.globalAlpha = a.alpha;
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      a.vertices.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // 8. Deep-space probe silhouette
    if (this.probe) {
      this._renderProbe(ctx, this.probe);
    }

    // 9. Shooting stars
    for (const s of this.shootingStars) {
      const progress = s.life / s.maxLife;
      const alpha = Math.sin(progress * Math.PI);
      const norm = Math.hypot(s.vx, s.vy) || 1;
      const tailX = s.x - (s.vx / norm) * s.length;
      const tailY = s.y - (s.vy / norm) * s.length;

      const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      grad.addColorStop(0, `rgba(224, 242, 254, ${alpha})`);
      grad.addColorStop(0.35, `rgba(92, 225, 230, ${alpha * 0.55})`);
      grad.addColorStop(1, 'rgba(92, 225, 230, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }

    // 10. Ambient cosmic dust
    ctx.fillStyle = '#bae6fd';
    for (const mote of this.dustParticles) {
      ctx.globalAlpha = mote.alpha;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _renderStarSpikes(ctx, x, y, len, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - len, y);
    ctx.lineTo(x + len, y);
    ctx.moveTo(x, y - len);
    ctx.lineTo(x, y + len);
    ctx.stroke();
    ctx.restore();
  }

  _renderPulsar(ctx, pulsar) {
    ctx.save();
    ctx.translate(pulsar.x, pulsar.y);
    ctx.rotate(pulsar.angle);

    const pulse = 0.65 + 0.35 * Math.sin(this.time * 5.2);
    const beamLen = 46;

    const beamGrad = ctx.createLinearGradient(-beamLen, 0, beamLen, 0);
    beamGrad.addColorStop(0, 'rgba(92, 225, 230, 0)');
    beamGrad.addColorStop(0.5, `rgba(165, 243, 252, ${0.42 * pulse})`);
    beamGrad.addColorStop(1, 'rgba(92, 225, 230, 0)');

    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-beamLen, 0);
    ctx.lineTo(beamLen, 0);
    ctx.stroke();

    const coreGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 10);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.4, `rgba(103, 232, 249, ${0.7 * pulse})`);
    coreGrad.addColorStop(1, 'rgba(103, 232, 249, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _renderPlanet(ctx, p) {
    const px = p.x;
    const py = p.y + Math.sin(this.time * p.bobFreq) * p.bobAmp;
    const r = p.radius;

    // Moon behind planet if sin < 0
    if (p.moon && Math.sin(p.moon.angle) < 0) {
      this._renderMoon(ctx, px, py, p.moon);
    }

    ctx.save();
    ctx.translate(px, py);

    // Outer atmospheric glow
    const halo = ctx.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.7);
    halo.addColorStop(0, p.haloColor);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Back half of planetary rings
    if (p.hasRings) {
      ctx.save();
      ctx.rotate(p.ringTilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.15, r * 0.48, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.22)';
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.38, 0, Math.PI, Math.PI * 2);
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.16)';
      ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.stroke();
      ctx.restore();
    }

    // Planet sphere with crescent lighting
    const bodyGrad = ctx.createRadialGradient(-r * 0.38, -r * 0.35, r * 0.12, 0, 0, r);
    bodyGrad.addColorStop(0, p.colors[0]);
    bodyGrad.addColorStop(0.45, p.colors[1]);
    bodyGrad.addColorStop(0.85, p.colors[2]);
    bodyGrad.addColorStop(1, p.colors[3]);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Front half of planetary rings
    if (p.hasRings) {
      ctx.save();
      ctx.rotate(p.ringTilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 2.15, r * 0.48, 0, 0, Math.PI);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
      ctx.lineWidth = Math.max(3, r * 0.12);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.75, r * 0.38, 0, 0, Math.PI);
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.24)';
      ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Moon in front of planet if sin >= 0
    if (p.moon && Math.sin(p.moon.angle) >= 0) {
      this._renderMoon(ctx, px, py, p.moon);
    }
  }

  _renderMoon(ctx, px, py, moon) {
    const mx = px + Math.cos(moon.angle) * moon.orbitRadius;
    const my = py + Math.sin(moon.angle) * (moon.orbitRadius * 0.34);

    ctx.save();
    const grad = ctx.createRadialGradient(mx - 1.5, my - 1.5, 0.5, mx, my, moon.radius);
    grad.addColorStop(0, '#f1f5f9');
    grad.addColorStop(0.6, '#94a3b8');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(mx, my, moon.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _renderProbe(ctx, probe) {
    const py = probe.y + Math.sin(probe.bobPhase) * 3;
    ctx.save();
    ctx.translate(probe.x, py);
    ctx.rotate(-0.18);
    ctx.globalAlpha = 0.65;

    // Solar panels
    ctx.fillStyle = '#1e3a8a';
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.fillRect(-13, -2, 9, 4);
    ctx.strokeRect(-13, -2, 9, 4);
    ctx.fillRect(4, -2, 9, 4);
    ctx.strokeRect(4, -2, 9, 4);

    // Probe body & dish
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-3, -3.5, 6, 7);
    ctx.beginPath();
    ctx.arc(0, -5, 4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Blinking telemetry beacon
    if (Math.sin(this.time * 4) > 0.35) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, 5, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
