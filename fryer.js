(() => {
  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  class FryerPlayer {
    constructor() {
      this.x = 120;
      this.y = 260;
      this.vy = 0;
      this.w = 58;
      this.h = 46;
      this.tilt = 0;
      this.jetSoundCooldown = 0;
    }

    reset(viewW, viewH, ceilingTop) {
      this.x = Math.max(82, Math.min(165, viewW * 0.2));
      this.y = Math.max(ceilingTop + 60, viewH * 0.45);
      this.vy = 0;
      this.tilt = 0;
      this.jetSoundCooldown = 0;
    }

    triggerAction(controlMode, audio, fx, worldSpeed, flameColors) {
      if (controlMode === "tap") {
        this.vy = -450;
        if (audio) audio.playHop();
        if (fx) {
          fx.spawnBurst(
            this.x + 12,
            this.y + this.h,
            8,
            ["#ffb703", "#ff7b1c", "#fff3b0"],
            50,
            150
          );
        }
        return true;
      }

      if (this.jetSoundCooldown <= 0) {
        if (audio) audio.playJet();
        this.jetSoundCooldown = 0.085;
      }
      if (fx && Math.random() < 0.65) {
        fx.spawnJetFlame(this.x + 12, this.y + this.h, worldSpeed, flameColors);
      }
      return false;
    }

    update(dt, params) {
      const {
        controlMode,
        inputHeld,
        ceiling,
        counterTop,
        worldSpeed,
        audio,
        fx,
        flameColors
      } = params;

      if (this.jetSoundCooldown > 0) {
        this.jetSoundCooldown = Math.max(0, this.jetSoundCooldown - dt);
      }

      if (controlMode === "hold") {
        if (inputHeld) {
          this.vy -= 1580 * dt;
          if (this.jetSoundCooldown <= 0) {
            if (audio) audio.playJet();
            this.jetSoundCooldown = 0.085;
          }
          if (fx && Math.random() < 0.75) {
            fx.spawnJetFlame(this.x + 12, this.y + this.h, worldSpeed, flameColors);
          }
        } else {
          this.vy += 1180 * dt;
        }
        this.vy = Math.max(-520, Math.min(540, this.vy));
      } else {
        this.vy += 1320 * dt;
        this.vy = Math.max(-540, Math.min(560, this.vy));
      }

      this.y += this.vy * dt;
      this.tilt = Math.max(-0.42, Math.min(0.45, this.vy * 0.00085));

      if (this.y < ceiling) {
        this.y = ceiling;
        if (this.vy < 0) this.vy = 0;
      }

      if (this.y + this.h >= counterTop) {
        this.y = counterTop - this.h;
        if (controlMode === "hold" && !inputHeld) {
          this.vy = 0;
        } else if (controlMode === "tap" && this.vy > 0) {
          this.vy = 0;
        }
      }
    }

    draw(ctx, skin) {
      const activeSkin = skin || {
        body: "#2b2d33",
        trim: "#ff9d2e",
        accent: "#ffd166"
      };

      ctx.save();
      ctx.translate(this.x + this.w * 0.5, this.y + this.h * 0.5);
      ctx.rotate(this.tilt);

      ctx.fillStyle = activeSkin.body;
      ctx.strokeStyle = activeSkin.trim;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -this.w * 0.5, -this.h * 0.5, this.w, this.h, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      drawRoundedRect(ctx, -this.w * 0.36, -this.h * 0.24, this.w * 0.56, this.h * 0.58, 6);
      ctx.fill();

      ctx.fillStyle = activeSkin.accent;
      ctx.beginPath();
      ctx.arc(this.w * 0.31, -2, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff8ee";
      ctx.beginPath();
      ctx.arc(this.w * 0.02, -4, 4.5, 0, Math.PI * 2);
      ctx.arc(this.w * 0.2, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#140f0c";
      ctx.beginPath();
      ctx.arc(this.w * 0.035, -3.5, 2.1, 0, Math.PI * 2);
      ctx.arc(this.w * 0.215, -3.5, 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  window.RogueFryer = new FryerPlayer();
})();
