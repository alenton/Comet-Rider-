/**
 * Level 1: Orbital Training (no time pressure).
 * Guides the player through basic steering, boosting, sample collection
 * (goal: 10 samples), and dodging slow, non-lethal practice debris protected
 * by a training shield.
 */

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

export class Level1Training {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.targetSamples = 10;
    this.completed = false;
    this.freeFlight = false;

    // Slow, clearly-marked practice asteroids (non-lethal training shield)
    this.practiceRocks = [];
    this.spawnTimer = 2.5;
    this.shieldFlash = 0;
    this.shieldNotices = [];
    this.onShieldBounce = null;

    // Interactive tutorial progression (teaches riding & collecting)
    this.tutorialStep = 0; // 0: steer, 1: boost, 2: collect, 3: dodge & finish
    this.distanceMoved = 0;
    this.hasBoosted = false;
    this.stepFeedbackTimer = 0;
  }

  reset() {
    this.completed = false;
    this.freeFlight = false;
    this.practiceRocks = [];
    this.spawnTimer = 2.2;
    this.shieldFlash = 0;
    this.shieldNotices = [];
    this.onShieldBounce = null;

    this.tutorialStep = 0;
    this.distanceMoved = 0;
    this.hasBoosted = false;
    this.stepFeedbackTimer = 0;
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
  }

  _spawnPracticeRock() {
    const margin = 85;
    const r = randomRange(16, 24);
    const sides = 7;
    const vertices = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const dist = r * randomRange(0.78, 1.12);
      vertices.push({ x: Math.cos(a) * dist, y: Math.sin(a) * dist });
    }

    this.practiceRocks.push({
      x: this.width + r + 20,
      y: randomRange(margin, Math.max(margin + 20, this.height - margin)),
      vx: -randomRange(110, 155),
      vy: randomRange(-18, 18),
      r,
      rot: randomRange(0, Math.PI * 2),
      rotSpeed: randomRange(-0.9, 0.9),
      vertices,
      cooldown: 0,
    });
  }

  update(dt, comet, sampleManager, isPlaying, onComplete) {
    if (!isPlaying) return;

    this.shieldFlash = Math.max(0, this.shieldFlash - dt * 2.5);
    this.stepFeedbackTimer = Math.max(0, this.stepFeedbackTimer - dt);

    // Advance interactive tutorial lessons based on player actions
    if (this.tutorialStep === 0) {
      this.distanceMoved += Math.hypot(comet.vx, comet.vy) * dt;
      if (this.distanceMoved >= 110) {
        this.tutorialStep = 1;
        this.stepFeedbackTimer = 0.85;
      }
    } else if (this.tutorialStep === 1) {
      if (comet.isBoosting) {
        this.hasBoosted = true;
        this.tutorialStep = 2;
        this.stepFeedbackTimer = 0.85;
      }
    } else if (this.tutorialStep === 2) {
      if (sampleManager.collectedCount >= 2) {
        this.tutorialStep = 3;
        this.stepFeedbackTimer = 0.85;
      }
    }

    // Check training completion (no timer!)
    if (!this.completed && sampleManager.collectedCount >= this.targetSamples) {
      this.completed = true;
      if (onComplete) onComplete();
    }

    // Spawn occasional slow practice rocks
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.practiceRocks.length < 3) {
      this._spawnPracticeRock();
      this.spawnTimer = randomRange(3.2, 4.8);
    }

    const cometRadius = 20;

    for (let i = this.practiceRocks.length - 1; i >= 0; i--) {
      const rock = this.practiceRocks[i];
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.rotSpeed * dt;
      if (rock.cooldown > 0) rock.cooldown -= dt;

      // Soft training-shield deflection (0% damage in Level 1)
      const dx = comet.x - rock.x;
      const dy = comet.y - rock.y;
      const dist = Math.hypot(dx, dy);
      if (dist < cometRadius + rock.r && rock.cooldown <= 0) {
        const nx = dx / (dist || 1);
        const ny = dy / (dist || 1);
        comet.vx += nx * 240;
        comet.vy += ny * 240;
        rock.cooldown = 0.6;
        this.shieldFlash = 1;
        if (this.onShieldBounce) this.onShieldBounce();
        this.shieldNotices.push({
          x: comet.x,
          y: comet.y - 26,
          vy: -32,
          life: 0,
          maxLife: 0.9,
        });
      }

      if (rock.x < -rock.r - 40) {
        this.practiceRocks.splice(i, 1);
      }
    }

    for (let i = this.shieldNotices.length - 1; i >= 0; i--) {
      const n = this.shieldNotices[i];
      n.y += n.vy * dt;
      n.life += dt;
      if (n.life >= n.maxLife) {
        this.shieldNotices.splice(i, 1);
      }
    }
  }

  getTutorialPrompt(sampleManager) {
    if (this.completed) return null;

    const prompts = [
      {
        step: 'LESSON 1 OF 4',
        text: 'Steer your comet with WASD, Arrow Keys, or by dragging anywhere.',
      },
      {
        step: 'LESSON 2 OF 4',
        text: 'Hold Space, Shift, or the Boost button while moving to surge forward!',
      },
      {
        step: 'LESSON 3 OF 4',
        text: 'Fly through glowing Cryo, Nebula & Quantum samples to collect them.',
      },
      {
        step: 'LESSON 4 OF 4',
        text: `Dodge orange debris & gather ${this.targetSamples} samples (${sampleManager.collectedCount}/${this.targetSamples}) to clear Level 1!`,
      },
    ];

    return {
      ...prompts[this.tutorialStep],
      justCompleted: this.stepFeedbackTimer > 0,
    };
  }

  render(ctx, comet) {
    // Render slow practice rocks
    for (const rock of this.practiceRocks) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rot);

      ctx.fillStyle = '#334155';
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      rock.vertices.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle hazard beacon dot
      ctx.fillStyle = 'rgba(251, 146, 60, 0.7)';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Training shield flash around comet on bump
    if (this.shieldFlash > 0.02 && comet) {
      ctx.save();
      ctx.strokeStyle = `rgba(103, 232, 249, ${this.shieldFlash * 0.75})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(comet.x, comet.y, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating shield notice
    ctx.save();
    ctx.font = '600 11px "Orbitron", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const n of this.shieldNotices) {
      const alpha = Math.max(0, 1 - n.life / n.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('TRAINING SHIELD', n.x, n.y);
    }
    ctx.restore();
  }
}
