/**
 * Procedural outer-space background renderer.
 * Renders a deep-space gradient, cached volumetric nebula clouds,
 * a multi-layer twinkling parallax starfield, a distant ringed planet,
 * occasional shooting stars, and drifting cosmic dust.
 */

const STAR_PALETTE = [
  '#ffffff',
  '#dbeafe', // blue-white
  '#bae6fd', // cyan-white
  '#fef3c7', // warm yellow
  '#fed7aa', // pale amber
  '#e9d5ff', // soft violet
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

    this.starLayers = [];
    this.dustParticles = [];
    this.shootingStars = [];
    this.nextShootingStarIn = randomRange(2.5, 6.0);

    this.planet = {
      xRatio: 0.78,
      yRatio: 0.28,
      radius: 0,
    };

    this.resize(width, height);
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    this.planet.radius = Math.max(44, Math.min(this.width, this.height) * 0.085);

    this._buildNebulaLayer();
    this._buildStarLayers();
    this._buildDustParticles();
  }

  _buildNebulaLayer() {
    // Tileable-width offscreen canvas for smooth horizontal drift
    const w = Math.ceil(this.width * 1.5);
    const h = this.height;
    this.nebulaCanvas.width = w;
    this.nebulaCanvas.height = h;

    const ctx = this.nebulaCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const clouds = [
      { x: 0.18, y: 0.30, r: 0.42, color: 'rgba(56, 189, 248, 0.11)' },
      { x: 0.32, y: 0.52, r: 0.38, color: 'rgba(139, 92, 246, 0.12)' },
      { x: 0.52, y: 0.26, r: 0.44, color: 'rgba(236, 72, 153, 0.075)' },
      { x: 0.68, y: 0.66, r: 0.46, color: 'rgba(37, 99, 235, 0.11)' },
      { x: 0.84, y: 0.38, r: 0.36, color: 'rgba(45, 212, 191, 0.085)' },
      { x: 0.44, y: 0.78, r: 0.34, color: 'rgba(168, 85, 247, 0.09)' },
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
    bandGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.065)');
    bandGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bandGrad;
    ctx.fillRect(-w, -h * 0.28, w * 2, h * 0.56);
    ctx.restore();
  }

  _buildStarLayers() {
    const area = this.width * this.height;
    const scale = Math.max(0.6, Math.min(2.2, area / (1280 * 720)));

    const layerConfigs = [
      { count: Math.floor(170 * scale), speed: 8, minR: 0.5, maxR: 1.1, minAlpha: 0.25, maxAlpha: 0.65, spikes: false },
      { count: Math.floor(90 * scale), speed: 18, minR: 0.9, maxR: 1.7, minAlpha: 0.45, maxAlpha: 0.85, spikes: false },
      { count: Math.floor(30 * scale), speed: 34, minR: 1.4, maxR: 2.4, minAlpha: 0.7, maxAlpha: 1.0, spikes: true },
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
          hasSpikes: cfg.spikes && Math.random() > 0.45,
        });
      }
      return { speed: cfg.speed, stars };
    });
  }

  _buildDustParticles() {
    const count = 42;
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

  update(dt) {
    this.time += dt;

    // Slow nebula drift
    const nebulaDriftLimit = this.nebulaCanvas.width - this.width;
    if (nebulaDriftLimit > 0) {
      this.nebulaOffset = (this.nebulaOffset + dt * 4) % nebulaDriftLimit;
    }

    // Parallax stars
    for (const layer of this.starLayers) {
      for (const star of layer.stars) {
        star.x -= layer.speed * dt;
        if (star.x < -4) {
          star.x = this.width + 4;
          star.y = Math.random() * this.height;
        }
      }
    }

    // Cosmic dust
    for (const mote of this.dustParticles) {
      mote.x -= mote.speedX * dt;
      mote.y += mote.speedY * dt;
      if (mote.x < -4) {
        mote.x = this.width + 4;
        mote.y = Math.random() * this.height;
      }
      if (mote.y < -4) mote.y = this.height + 4;
      if (mote.y > this.height + 4) mote.y = -4;
    }

    // Shooting stars
    this.nextShootingStarIn -= dt;
    if (this.nextShootingStarIn <= 0) {
      this._spawnShootingStar();
      this.nextShootingStarIn = randomRange(3.5, 8.5);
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
    // 1. Deep space base gradient
    const bgGrad = ctx.createLinearGradient(0, 0, this.width * 0.6, this.height);
    bgGrad.addColorStop(0, '#040715');
    bgGrad.addColorStop(0.5, '#070b1e');
    bgGrad.addColorStop(1, '#020309');
    ctx.fillStyle = bgGrad;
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

    // 3. Distant ringed planet
    this._renderPlanet(ctx);

    // 4. Multi-layer twinkling starfield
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

    // 5. Shooting stars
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

    // 6. Ambient cosmic dust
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

  _renderPlanet(ctx) {
    const px = this.width * this.planet.xRatio;
    const py = this.height * this.planet.yRatio + Math.sin(this.time * 0.25) * 3;
    const r = this.planet.radius;

    ctx.save();
    ctx.translate(px, py);

    // Outer atmospheric glow
    const halo = ctx.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.7);
    halo.addColorStop(0, 'rgba(96, 165, 250, 0.16)');
    halo.addColorStop(1, 'rgba(96, 165, 250, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Back half of planetary rings
    ctx.save();
    ctx.rotate(-0.32);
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

    // Planet sphere with crescent lighting
    const bodyGrad = ctx.createRadialGradient(-r * 0.38, -r * 0.35, r * 0.12, 0, 0, r);
    bodyGrad.addColorStop(0, '#7dd3fc');
    bodyGrad.addColorStop(0.45, '#3b5bdb');
    bodyGrad.addColorStop(0.85, '#171d42');
    bodyGrad.addColorStop(1, '#070a1c');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Front half of planetary rings
    ctx.save();
    ctx.rotate(-0.32);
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

    ctx.restore();
  }
}
