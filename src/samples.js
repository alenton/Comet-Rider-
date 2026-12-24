/**
 * Scientific sample-collecting objects for Comet Rider.
 * Features 6 distinct sample types with unique visuals and gameplay perks:
 * Cryo-Crystal, Nebula Pod, Quantum Core, Solar Shard (full boost),
 * Bio-Spore (hull repair), and Chrono Relic (bonus time).
 */

const SAMPLE_TYPES = [
  {
    id: 'cryo',
    label: 'CRYO',
    points: 10,
    boostRestore: 0.08,
    hullRestore: 0,
    timeBonus: 0,
    radius: 13,
    primary: '#67e8f9',
    secondary: '#0284c7',
    glow: 'rgba(103, 232, 249, 0.45)',
    weight: 0.42,
  },
  {
    id: 'nebula',
    label: 'NEBULA',
    points: 25,
    boostRestore: 0.22,
    hullRestore: 0,
    timeBonus: 0,
    radius: 14,
    primary: '#e879f9',
    secondary: '#7e22ce',
    glow: 'rgba(232, 121, 249, 0.48)',
    weight: 0.22,
  },
  {
    id: 'solar',
    label: 'SOLAR',
    points: 35,
    boostRestore: 1.0,
    hullRestore: 0,
    timeBonus: 0,
    radius: 14,
    primary: '#fb923c',
    secondary: '#ea580c',
    glow: 'rgba(251, 146, 60, 0.52)',
    weight: 0.12,
  },
  {
    id: 'bio',
    label: 'BIO',
    points: 30,
    boostRestore: 0.12,
    hullRestore: 15,
    timeBonus: 0,
    radius: 14,
    primary: '#4ade80',
    secondary: '#15803d',
    glow: 'rgba(74, 222, 128, 0.5)',
    weight: 0.1,
  },
  {
    id: 'chrono',
    label: 'CHRONO',
    points: 40,
    boostRestore: 0.15,
    hullRestore: 0,
    timeBonus: 5,
    radius: 14,
    primary: '#93c5fd',
    secondary: '#2563eb',
    glow: 'rgba(147, 197, 253, 0.52)',
    weight: 0.07,
  },
  {
    id: 'quantum',
    label: 'QUANTUM',
    points: 50,
    boostRestore: 0.35,
    hullRestore: 0,
    timeBonus: 0,
    radius: 15,
    primary: '#fde047',
    secondary: '#d97706',
    glow: 'rgba(253, 224, 71, 0.55)',
    weight: 0.07,
  },
];

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickSampleType() {
  const roll = Math.random();
  let acc = 0;
  for (const t of SAMPLE_TYPES) {
    acc += t.weight;
    if (roll <= acc) return t;
  }
  return SAMPLE_TYPES[0];
}

export class SampleManager {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.samples = [];
    this.bursts = [];
    this.popups = [];

    this.spawnTimer = 0.8;
    this.collectedCount = 0;
    this.countsByType = {
      cryo: 0,
      nebula: 0,
      solar: 0,
      bio: 0,
      chrono: 0,
      quantum: 0,
    };
    this.score = 0;
    this.onCollect = null;
  }

  reset() {
    this.samples = [];
    this.bursts = [];
    this.popups = [];
    this.spawnTimer = 0.6;
    this.collectedCount = 0;
    this.countsByType = {
      cryo: 0,
      nebula: 0,
      solar: 0,
      bio: 0,
      chrono: 0,
      quantum: 0,
    };
    this.score = 0;
    this.onCollect = null;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  _spawnWave(paceScale = 1) {
    const margin = 90;
    const minY = margin;
    const maxY = Math.max(margin + 20, this.height - margin);
    const baseY = randomRange(minY, maxY);
    const baseSpeed = randomRange(175, 225) * paceScale;

    const count = Math.random() < 0.45 ? 3 : 1;
    const arcSlope = randomRange(-28, 28);

    for (let i = 0; i < count; i++) {
      const type = pickSampleType();
      const y = Math.max(minY, Math.min(maxY, baseY + (i - (count - 1) / 2) * arcSlope));
      this.samples.push({
        type,
        x: this.width + 40 + i * 54,
        y,
        baseY: y,
        vx: -baseSpeed,
        bobAmp: randomRange(6, 14),
        bobFreq: randomRange(1.8, 3.0),
        phase: randomRange(0, Math.PI * 2),
        rot: randomRange(0, Math.PI * 2),
        rotSpeed: randomRange(-1.8, 1.8),
      });
    }
  }

  update(dt, comet, isPlaying, paceScale = 1, obstacleManager = null) {
    this.time += dt;

    if (isPlaying) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this._spawnWave(paceScale);
        this.spawnTimer = randomRange(1.3, 2.4) / Math.min(1.8, paceScale);
      }
    }

    const collectRadius = 34;

    for (let i = this.samples.length - 1; i >= 0; i--) {
      const s = this.samples[i];
      s.x += s.vx * dt;
      s.y = s.baseY + Math.sin(this.time * s.bobFreq + s.phase) * s.bobAmp;
      s.rot += s.rotSpeed * dt;

      if (isPlaying && comet) {
        const dist = Math.hypot(s.x - comet.x, s.y - comet.y);
        if (dist <= collectRadius + s.type.radius) {
          this._collectSample(s, comet, obstacleManager);
          this.samples.splice(i, 1);
          continue;
        }
      }

      if (s.x < -60) {
        this.samples.splice(i, 1);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-3.5 * dt);
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.bursts.splice(i, 1);
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy * dt;
      pop.life += dt;
      if (pop.life >= pop.maxLife) {
        this.popups.splice(i, 1);
      }
    }
  }

  _collectSample(sample, comet, obstacleManager) {
    const { type } = sample;
    this.collectedCount += 1;
    this.countsByType[type.id] = (this.countsByType[type.id] || 0) + 1;
    this.score += type.points;
    if (this.onCollect) this.onCollect(type.id);

    comet.boostEnergy = Math.min(1, comet.boostEnergy + type.boostRestore);

    let bonusTag = '';
    if (type.id === 'solar') {
      bonusTag = ' • FULL BOOST';
    } else if (type.hullRestore > 0 && obstacleManager) {
      obstacleManager.integrity = Math.min(100, obstacleManager.integrity + type.hullRestore);
      bonusTag = ` • +${type.hullRestore}% HULL`;
    } else if (type.timeBonus > 0 && obstacleManager && obstacleManager.timeRemaining !== null) {
      obstacleManager.timeRemaining += type.timeBonus;
      bonusTag = ` • +${type.timeBonus}s`;
    }

    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + randomRange(-0.2, 0.2);
      const speed = randomRange(65, 175);
      this.bursts.push({
        x: sample.x,
        y: sample.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: randomRange(1.8, 3.6),
        color: type.primary,
        life: 0,
        maxLife: randomRange(0.35, 0.65),
      });
    }

    this.popups.push({
      x: sample.x,
      y: sample.y - 12,
      vy: -42,
      text: `+${type.points} ${type.label}${bonusTag}`,
      color: type.primary,
      life: 0,
      maxLife: 1.0,
    });
  }

  render(ctx) {
    for (const s of this.samples) {
      this._renderSample(ctx, s);
    }

    for (const p of this.bursts) {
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
    for (const pop of this.popups) {
      const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.restore();
  }

  _renderSample(ctx, s) {
    const { type } = s;
    const r = type.radius;

    ctx.save();
    ctx.translate(s.x, s.y);

    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
    halo.addColorStop(0, type.glow);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(s.rot);

    if (type.id === 'cryo') {
      ctx.fillStyle = type.secondary;
      ctx.strokeStyle = type.primary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r * 0.78;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
    } else if (type.id === 'nebula') {
      ctx.strokeStyle = 'rgba(240, 171, 252, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.25, r * 0.45, 0.4, 0, Math.PI * 2);
      ctx.stroke();

      const grad = ctx.createRadialGradient(-3, -3, 1, 0, 0, r * 0.8);
      grad.addColorStop(0, '#fdf4ff');
      grad.addColorStop(0.5, type.primary);
      grad.addColorStop(1, type.secondary);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fill();
    } else if (type.id === 'solar') {
      // Triangular Solar Shard with fiery core
      ctx.fillStyle = type.secondary;
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const px = Math.cos(a) * r * 1.1;
        const py = Math.sin(a) * r * 1.1;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff7ed';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (type.id === 'bio') {
      // Bioluminescent Bio-Spore capsule
      ctx.fillStyle = type.secondary;
      ctx.strokeStyle = type.primary;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-r * 0.55, -r * 0.9, r * 1.1, r * 1.8, r * 0.55);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.arc(0, -r * 0.28, r * 0.22, 0, Math.PI * 2);
      ctx.arc(0, r * 0.28, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (type.id === 'chrono') {
      // Gyroscopic Chrono Relic with crossed rings
      ctx.strokeStyle = type.primary;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.15, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.45, r * 1.15, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#eff6ff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Quantum Core 4-point star relic
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = type.primary;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 1.05 : r * 0.42;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
