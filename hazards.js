(() => {
  class HazardSystem {
    constructor() {
      this.items = [];
      this.spawnTimer = 0.7;
    }

    reset() {
      this.items = [];
      this.spawnTimer = 0.65;
    }

    spawnSingle(extraOffsetX, params) {
      const {
        viewW,
        ceiling,
        counterTop,
        worldSpeed,
        diff,
        heatLevel
      } = params;

      const playHeight = counterTop - ceiling;
      const roll = Math.random();

      if (roll < 0.28) {
        // Flying Fork with escalating vertical weave
        const y = ceiling + 24 + Math.random() * Math.max(40, playHeight - 95);
        this.items.push({
          type: "fork",
          x: viewW + 50 + extraOffsetX,
          y,
          w: 58,
          h: 20,
          vx: -(worldSpeed * (1.14 + Math.min(0.45, (diff - 1) * 0.16) + Math.random() * 0.2)),
          vy: 0,
          phase: Math.random() * Math.PI * 2,
          weaveAmp: 42 * Math.min(2.1, diff),
          passed: false
        });
      } else if (roll < 0.5) {
        // Runaway Roomba on the counter
        const w = 56;
        const h = 24;
        this.items.push({
          type: "roomba",
          x: viewW + 40 + extraOffsetX,
          y: counterTop - h,
          w,
          h,
          vx: -(worldSpeed * (1.06 + Math.min(0.3, (diff - 1) * 0.1))),
          vy: 0,
          hopTimer: Math.max(0.35, 0.95 - (diff - 1) * 0.2) + Math.random() * 0.5,
          hopBoost: Math.min(170, (diff - 1) * 65),
          passed: false
        });
      } else if (roll < 0.68) {
        // Sloshing Milk Wave
        const h = Math.min(76, 36 + Math.random() * 24 + (diff - 1) * 8);
        const y = ceiling + 36 + Math.random() * Math.max(50, playHeight - h - 60);
        this.items.push({
          type: "milk",
          x: viewW + 45 + extraOffsetX,
          y,
          w: 52,
          h,
          vx: -(worldSpeed * 0.98),
          vy: 0,
          wavePhase: Math.random() * Math.PI * 2,
          waveAmp: 28 * Math.min(2.0, diff),
          passed: false
        });
      } else if (roll < 0.85) {
        // Spinning Hot Toast
        const y = ceiling + 30 + Math.random() * Math.max(45, playHeight - 85);
        this.items.push({
          type: "toast",
          x: viewW + 48 + extraOffsetX,
          y,
          w: 40,
          h: 34,
          vx: -(worldSpeed * (1.2 + Math.min(0.4, (diff - 1) * 0.14))),
          vy: (Math.random() < 0.5 ? -1 : 1) * (55 + (diff - 1) * 35),
          spin: 0,
          spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (6 + diff * 2.5),
          passed: false
        });
      } else {
        // Bubbling Oil Slick along the counter surface
        const w = Math.min(125, 68 + (heatLevel - 1) * 8);
        const h = 16;
        this.items.push({
          type: "oil",
          x: viewW + 45 + extraOffsetX,
          y: counterTop - h + 2,
          w,
          h,
          vx: -worldSpeed,
          vy: 0,
          bubblePhase: Math.random() * Math.PI * 2,
          passed: false
        });
      }
    }

    spawnWave(params) {
      const { diff } = params;
      this.spawnSingle(0, params);
      if (diff > 1.45 && Math.random() < Math.min(0.45, (diff - 1.45) * 0.25)) {
        this.spawnSingle(Math.max(190, 270 - (diff - 1) * 35), params);
      }
    }

    update(dt, params) {
      const {
        ceiling,
        counterTop,
        diff,
        player,
        rectsOverlap,
        onPass,
        onHit
      } = params;

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnWave(params);
        const minGap = Math.max(0.42, 1.25 / Math.pow(diff, 0.55));
        const jitter = Math.max(0.22, 0.5 / Math.pow(diff, 0.4));
        this.spawnTimer = minGap + Math.random() * jitter;
      }

      for (let i = this.items.length - 1; i >= 0; i--) {
        const h = this.items[i];
        h.x += h.vx * dt;

        if (h.type === "fork") {
          h.phase += dt * (5.5 + (diff - 1) * 2.2);
          h.y += Math.cos(h.phase) * h.weaveAmp * dt;
        } else if (h.type === "roomba") {
          h.hopTimer -= dt;
          if (h.hopTimer <= 0 && h.y + h.h >= counterTop - 1) {
            h.vy = -(290 + h.hopBoost);
            h.hopTimer = Math.max(0.45, 1.15 - (diff - 1) * 0.22) + Math.random() * 0.65;
          }
          h.vy += 980 * dt;
          h.y += h.vy * dt;
          if (h.y + h.h > counterTop) {
            h.y = counterTop - h.h;
            h.vy = 0;
          }
        } else if (h.type === "milk") {
          h.wavePhase += dt * (6 + (diff - 1) * 2);
          h.y += Math.sin(h.wavePhase) * h.waveAmp * dt;
        } else if (h.type === "toast") {
          h.y += h.vy * dt;
          h.spin += h.spinSpeed * dt;
          if (h.y < ceiling + 10) {
            h.y = ceiling + 10;
            h.vy = Math.abs(h.vy);
          } else if (h.y + h.h > counterTop - 6) {
            h.y = counterTop - 6 - h.h;
            h.vy = -Math.abs(h.vy);
          }
        } else if (h.type === "oil") {
          h.bubblePhase += dt * 7;
          h.y = counterTop - h.h + 2;
        }

        if (!h.passed && h.x + h.w < player.x) {
          h.passed = true;
          if (onPass) onPass(h);
        }

        if (rectsOverlap(player, h, 5)) {
          const hit = onHit ? onHit(h, i) : true;
          if (hit) {
            this.items.splice(i, 1);
            return true;
          }
        }

        if (h.x + h.w < -110) {
          this.items.splice(i, 1);
        }
      }

      return false;
    }

    draw(ctx, roundRect) {
      for (const h of this.items) {
        if (h.type === "fork") {
          ctx.save();
          ctx.translate(h.x + h.w * 0.5, h.y + h.h * 0.5);
          ctx.fillStyle = "#d8dee9";
          ctx.fillRect(-h.w * 0.5, -3, h.w * 0.58, 6);
          ctx.fillRect(-h.w * 0.5, -9, 16, 3);
          ctx.fillRect(-h.w * 0.5, -1.5, 16, 3);
          ctx.fillRect(-h.w * 0.5, 6, 16, 3);
          ctx.restore();
        } else if (h.type === "roomba") {
          ctx.save();
          ctx.translate(h.x + h.w * 0.5, h.y + h.h * 0.5);
          ctx.fillStyle = "#2b2f36";
          ctx.strokeStyle = "#ff4d4d";
          ctx.lineWidth = 2.5;
          roundRect(ctx, -h.w * 0.5, -h.h * 0.5, h.w, h.h, 11);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ff4d4d";
          ctx.fillRect(-h.w * 0.45, -4, 7, 8);
          ctx.restore();
        } else if (h.type === "milk") {
          ctx.save();
          ctx.translate(h.x + h.w * 0.5, h.y + h.h * 0.5);
          ctx.fillStyle = "#f4f9ff";
          ctx.strokeStyle = "#90e0ef";
          ctx.lineWidth = 2.5;
          roundRect(ctx, -h.w * 0.5, -h.h * 0.5, h.w, h.h, 14);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (h.type === "toast") {
          ctx.save();
          ctx.translate(h.x + h.w * 0.5, h.y + h.h * 0.5);
          ctx.rotate(h.spin);
          ctx.fillStyle = "#c68642";
          ctx.strokeStyle = "#ff7b1c";
          ctx.lineWidth = 2.5;
          roundRect(ctx, -h.w * 0.5, -h.h * 0.5, h.w, h.h, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#f3d5a5";
          roundRect(ctx, -h.w * 0.35, -h.h * 0.34, h.w * 0.7, h.h * 0.68, 4);
          ctx.fill();
          ctx.restore();
        } else if (h.type === "oil") {
          ctx.save();
          ctx.translate(h.x + h.w * 0.5, h.y + h.h * 0.5);
          ctx.fillStyle = "#1a120b";
          ctx.strokeStyle = "#ff7b1c";
          ctx.lineWidth = 2;
          roundRect(ctx, -h.w * 0.5, -h.h * 0.5, h.w, h.h, 8);
          ctx.fill();
          ctx.stroke();
          const bOffset = Math.sin(h.bubblePhase) * 6;
          ctx.fillStyle = "#ffb703";
          ctx.beginPath();
          ctx.arc(-h.w * 0.18 + bOffset * 0.4, -2, 3.5, 0, Math.PI * 2);
          ctx.arc(h.w * 0.2 - bOffset * 0.4, -1, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  window.RogueHazards = new HazardSystem();
})();
