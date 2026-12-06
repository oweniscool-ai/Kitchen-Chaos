(() => {
  const POWERUP_TYPES = {
    shield: {
      id: "shield",
      label: "GREASE SHIELD",
      color: "#38bdf8",
      glow: "#bae6fd",
      duration: 0 // active until hit or replaced
    },
    magnet: {
      id: "magnet",
      label: "NUGGET MAGNET",
      color: "#f43f5e",
      glow: "#fecdd3",
      duration: 7.5
    }
  };

  class PowerupSystem {
    constructor() {
      this.items = [];
      this.spawnTimer = 5.5;
      this.shieldActive = false;
      this.magnetTimer = 0;
      this.invulnTimer = 0;
    }

    reset() {
      this.items = [];
      this.spawnTimer = 4.5 + Math.random() * 2.5;
      this.shieldActive = false;
      this.magnetTimer = 0;
      this.invulnTimer = 0;
    }

    isInvulnerable() {
      return this.invulnTimer > 0;
    }

    update(dt, ctxData) {
      const {
        viewW,
        ceiling,
        counterTop,
        worldSpeed,
        heatLevel,
        player,
        nuggets,
        rectsOverlap,
        onCollect,
        onNotify,
        onBurst
      } = ctxData;

      if (this.invulnTimer > 0) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      }

      if (this.magnetTimer > 0) {
        this.magnetTimer = Math.max(0, this.magnetTimer - dt);
        const pullRadius = 230;
        const px = player.x + player.w * 0.5;
        const py = player.y + player.h * 0.5;

        for (const n of nuggets) {
          const dx = px - n.x;
          const dy = py - n.y;
          const dist = Math.hypot(dx, dy);
          if (dist < pullRadius && dist > 1) {
            const pullSpeed = 460 + worldSpeed * 0.65;
            n.x += (dx / dist) * pullSpeed * dt;
            n.y += (dy / dist) * pullSpeed * dt;
          }
        }
      }

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const y = ceiling + 44 + Math.random() * Math.max(40, counterTop - ceiling - 100);
        const pickShield = !this.shieldActive && (this.magnetTimer > 0 || Math.random() < 0.52);
        const typeKey = pickShield ? "shield" : "magnet";
        const spec = POWERUP_TYPES[typeKey];

        this.items.push({
          type: spec.id,
          label: spec.label,
          color: spec.color,
          glow: spec.glow,
          x: viewW + 34,
          y,
          r: 16,
          phase: Math.random() * Math.PI * 2
        });

        const heatFactor = Math.min(3.5, (heatLevel - 1) * 0.35);
        this.spawnTimer = 7.5 + heatFactor + Math.random() * 4.5;
      }

      for (let i = this.items.length - 1; i >= 0; i--) {
        const item = this.items[i];
        item.x -= worldSpeed * 0.9 * dt;
        item.phase += dt * 4.5;
        const drawY = item.y + Math.sin(item.phase) * 8;

        const box = {
          x: item.x - item.r,
          y: drawY - item.r,
          w: item.r * 2,
          h: item.r * 2
        };

        if (rectsOverlap(player, box, 2)) {
          if (item.type === "shield") {
            this.shieldActive = true;
            if (onNotify) onNotify(item.x, drawY - 14, "GREASE SHIELD!", item.glow);
          } else if (item.type === "magnet") {
            this.magnetTimer = POWERUP_TYPES.magnet.duration;
            if (onNotify) onNotify(item.x, drawY - 14, "MAGNET ON!", item.glow);
          }

          if (onBurst) {
            onBurst(item.x, drawY, 14, [item.color, item.glow, "#ffffff"], 70, 210);
          }
          if (onCollect) {
            onCollect(item.type);
          }

          this.items.splice(i, 1);
          continue;
        }

        if (item.x + item.r < -60) {
          this.items.splice(i, 1);
        }
      }
    }

    tryAbsorbHit(player, onAbsorb, onBurst) {
      if (this.invulnTimer > 0) {
        return true;
      }
      if (this.shieldActive) {
        this.shieldActive = false;
        this.invulnTimer = 1.15;
        const cx = player.x + player.w * 0.5;
        const cy = player.y + player.h * 0.5;
        if (onBurst) {
          onBurst(cx, cy, 22, ["#38bdf8", "#bae6fd", "#ff9d2e"], 80, 260);
        }
        if (onAbsorb) {
          onAbsorb(cx, cy - 16, "SHIELD SAVED!", "#38bdf8");
        }
        return true;
      }
      return false;
    }

    draw(ctx, player) {
      // Draw active shield bubble around the airfryer
      if (this.shieldActive || this.invulnTimer > 0) {
        const cx = player.x + player.w * 0.5;
        const cy = player.y + player.h * 0.5;
        const radius = Math.max(player.w, player.h) * 0.72;
        const pulse = 0.85 + Math.sin(performance.now() * 0.01) * 0.12;

        ctx.save();
        ctx.strokeStyle = this.shieldActive ? "#38bdf8" : "#bae6fd";
        ctx.fillStyle = this.shieldActive
          ? "rgba(56, 189, 248, 0.16)"
          : "rgba(186, 230, 253, 0.12)";
        ctx.lineWidth = 3 * pulse;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw collectible power-up orbs
      for (const item of this.items) {
        const drawY = item.y + Math.sin(item.phase) * 8;
        ctx.save();
        ctx.translate(item.x, drawY);

        ctx.fillStyle = item.color;
        ctx.strokeStyle = item.glow;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, item.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        ctx.font = "900 13px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.type === "shield" ? "S" : "M", 0, 1);

        ctx.restore();
      }

      // Draw active magnet timer bar near top-center
      if (this.magnetTimer > 0) {
        const ratio = Math.max(0, Math.min(1, this.magnetTimer / POWERUP_TYPES.magnet.duration));
        const barW = 140;
        const barH = 8;
        const bx = (ctx.canvas.clientWidth || window.innerWidth) * 0.5 - barW * 0.5;
        const by = 64;

        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(bx, by, barW * ratio, barH);
        ctx.strokeStyle = "#fecdd3";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, by, barW, barH);
        ctx.restore();
      }
    }
  }

  window.RoguePowerups = new PowerupSystem();
})();
