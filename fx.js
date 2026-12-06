(() => {
  class FxSystem {
    constructor() {
      this.particles = [];
      this.floatTexts = [];
    }

    reset() {
      this.particles = [];
      this.floatTexts = [];
    }

    addFloatText(x, y, text, color = "#ffd166", duration = 0.75) {
      this.floatTexts.push({
        x,
        y,
        text,
        color,
        life: duration,
        maxLife: duration
      });
    }

    addParticle(opts) {
      this.particles.push({
        x: opts.x,
        y: opts.y,
        vx: opts.vx || 0,
        vy: opts.vy || 0,
        size: opts.size || 4,
        color: opts.color || "#ff9d2e",
        life: opts.life || 0.3,
        maxLife: opts.life || 0.3
      });
    }

    spawnBurst(x, y, count, colors, speedMin = 60, speedMax = 240) {
      const palette = Array.isArray(colors) && colors.length
        ? colors
        : ["#ff9d2e", "#ffd166", "#ffffff"];

      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          size: 3 + Math.random() * 5,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7
        });
      }
    }

    spawnJetFlame(x, y, worldSpeed, flameColors) {
      const colors = Array.isArray(flameColors) && flameColors.length
        ? flameColors
        : ["#ff9d2e", "#ffe66d"];

      this.particles.push({
        x: x + (Math.random() - 0.5) * 8,
        y,
        vx: -worldSpeed * 0.45 + (Math.random() - 0.5) * 70,
        vy: 140 + Math.random() * 140,
        size: 4 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0.26,
        maxLife: 0.26
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 42 * dt;
        ft.life -= dt;
        if (ft.life <= 0) {
          this.floatTexts.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      ctx.font = "900 15px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      for (const ft of this.floatTexts) {
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }
  }

  window.RogueFx = new FxSystem();
})();
