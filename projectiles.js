(() => {
  const WEAPON_TYPES = {
    crinkle_fry: {
      id: "crinkle_fry",
      name: "Crinkle Fry",
      cooldown: 0.16,
      speed: 780,
      damage: 1,
      radius: 6,
      pierce: 1,
      spreadAngles: [0],
      color: "#ffd166",
      glow: "#ff9f1c"
    },
    tater_tot_spread: {
      id: "tater_tot_spread",
      name: "Tater Tot Burst",
      cooldown: 0.28,
      speed: 700,
      damage: 1,
      radius: 7,
      pierce: 1,
      spreadAngles: [-0.22, 0, 0.22],
      color: "#f4a261",
      glow: "#e76f51"
    },
    spicy_wing: {
      id: "spicy_wing",
      name: "Spicy Wing Fireball",
      cooldown: 0.34,
      speed: 860,
      damage: 3,
      radius: 11,
      pierce: 3,
      spreadAngles: [0],
      color: "#ff3b30",
      glow: "#ff9500"
    },
    onion_ring: {
      id: "onion_ring",
      name: "Mega Onion Ring",
      cooldown: 0.45,
      speed: 620,
      damage: 2,
      radius: 22,
      pierce: 4,
      spreadAngles: [0],
      color: "#ffe66d",
      glow: "#ffbe0b",
      isRing: true
    }
  };

  class ProjectileArsenal {
    constructor() {
      this.activeWeaponId = "crinkle_fry";
      this.shots = [];
      this.cooldownTimer = 0;
    }

    reset() {
      this.shots = [];
      this.cooldownTimer = 0;
      this.activeWeaponId = "crinkle_fry";
    }

    getWeapon() {
      return WEAPON_TYPES[this.activeWeaponId] || WEAPON_TYPES.crinkle_fry;
    }

    getAllWeapons() {
      return Object.values(WEAPON_TYPES);
    }

    setWeapon(id) {
      if (WEAPON_TYPES[id]) {
        this.activeWeaponId = id;
        return true;
      }
      return false;
    }

    cycleWeapon() {
      const keys = Object.keys(WEAPON_TYPES);
      const idx = keys.indexOf(this.activeWeaponId);
      const next = keys[(idx + 1) % keys.length];
      this.activeWeaponId = next;
      return WEAPON_TYPES[next];
    }

    fire(x, y, baseAngle = -Math.PI / 2) {
      if (this.cooldownTimer > 0) return false;
      const w = this.getWeapon();
      this.cooldownTimer = w.cooldown;

      for (const offset of w.spreadAngles) {
        const angle = baseAngle + offset;
        this.shots.push({
          type: w.id,
          x,
          y,
          vx: Math.cos(angle) * w.speed,
          vy: Math.sin(angle) * w.speed,
          radius: w.radius,
          damage: w.damage,
          pierceLeft: w.pierce,
          color: w.color,
          glow: w.glow,
          isRing: Boolean(w.isRing),
          age: 0,
          hitIds: new Set()
        });
      }

      if (window.RogueAudio && typeof window.RogueAudio.playShoot === "function") {
        window.RogueAudio.playShoot(w.id);
      }
      return true;
    }

    update(dt, viewW, viewH) {
      if (this.cooldownTimer > 0) {
        this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
      }

      const margin = 80;
      for (let i = this.shots.length - 1; i >= 0; i--) {
        const s = this.shots[i];
        s.age += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        if (
          s.pierceLeft <= 0 ||
          s.x < -margin ||
          s.x > viewW + margin ||
          s.y < -margin ||
          s.y > viewH + margin
        ) {
          this.shots.splice(i, 1);
        }
      }
    }

    checkHits(hazards = [], onHazardDestroyed) {
      let totalDestroyed = 0;

      for (const s of this.shots) {
        if (s.pierceLeft <= 0) continue;

        for (let hIdx = hazards.length - 1; hIdx >= 0; hIdx--) {
          const h = hazards[hIdx];
          if (!h) continue;
          const uid = h.id !== undefined ? h.id : hIdx;
          if (s.hitIds.has(uid)) continue;

          const hr = Number(h.radius) || (Math.max(Number(h.w) || 24, Number(h.h) || 24) * 0.5);
          const dx = s.x - h.x;
          const dy = s.y - h.y;
          const dist = Math.hypot(dx, dy);

          if (dist <= s.radius + hr) {
            s.hitIds.add(uid);
            s.pierceLeft -= 1;

            if (typeof h.hp === "number") {
              h.hp -= s.damage;
            } else {
              h.hp = 0;
            }

            if (h.hp <= 0) {
              hazards.splice(hIdx, 1);
              totalDestroyed += 1;
              if (typeof onHazardDestroyed === "function") {
                onHazardDestroyed(h, s);
              }
            }

            if (s.pierceLeft <= 0) break;
          }
        }
      }

      return totalDestroyed;
    }

    draw(ctx) {
      if (!this.shots.length) return;
      ctx.save();

      for (const s of this.shots) {
        ctx.shadowColor = s.glow;
        ctx.shadowBlur = 12;

        if (s.isRing) {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius + Math.sin(s.age * 18) * 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (s.type === "crinkle_fry") {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(Math.atan2(s.vy, s.vx));
          ctx.fillStyle = s.color;
          ctx.fillRect(-10, -3.5, 20, 7);
          ctx.restore();
        } else {
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  window.RogueProjectiles = new ProjectileArsenal();
})();
