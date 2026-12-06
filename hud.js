(() => {
  class HudEnhancer {
    constructor() {
      this.timerPill = null;
      this.bannerEl = null;
      this.bannerTimer = 0;
      this.lastHeat = 1;
      this.lastShield = false;
      this.lastMagnet = false;
    }

    init() {
      const hudLeft = document.querySelector(".hud .hud-group");
      if (hudLeft && !this.timerPill) {
        const pill = document.createElement("div");
        pill.className = "pill";
        pill.id = "runTimerHud";
        pill.textContent = "TIME: 0.0s";
        hudLeft.appendChild(pill);
        this.timerPill = pill;
      }

      if (!this.bannerEl) {
        const banner = document.createElement("div");
        banner.id = "statusBanner";
        banner.style.position = "fixed";
        banner.style.top = "82px";
        banner.style.left = "50%";
        banner.style.transform = "translateX(-50%)";
        banner.style.padding = "6px 14px";
        banner.style.borderRadius = "999px";
        banner.style.background = "rgba(24, 16, 11, 0.88)";
        banner.style.border = "2px solid rgba(255, 184, 77, 0.5)";
        banner.style.color = "#ffd07b";
        banner.style.fontWeight = "900";
        banner.style.fontSize = "12px";
        banner.style.letterSpacing = "0.6px";
        banner.style.pointerEvents = "none";
        banner.style.zIndex = "12";
        banner.style.opacity = "0";
        banner.style.transition = "opacity 0.18s ease";
        document.body.appendChild(banner);
        this.bannerEl = banner;
      }
    }

    flashBanner(text, borderColor = "#ff9d2e", textColor = "#ffd07b", duration = 1.3) {
      this.init();
      if (!this.bannerEl) return;
      this.bannerEl.textContent = text;
      this.bannerEl.style.borderColor = borderColor;
      this.bannerEl.style.color = textColor;
      this.bannerEl.style.opacity = "1";
      this.bannerTimer = duration;
    }

    update(dt, info = {}) {
      this.init();
      const {
        state = "menu",
        runElapsed = 0,
        heatLevel = 1,
        shieldActive = false,
        magnetActive = false
      } = info;

      if (this.timerPill) {
        this.timerPill.textContent = `TIME: ${runElapsed.toFixed(1)}s`;
      }

      if (state !== "playing") {
        this.lastHeat = heatLevel;
        this.lastShield = shieldActive;
        this.lastMagnet = magnetActive;
      } else {
        if (heatLevel > this.lastHeat) {
          this.lastHeat = heatLevel;
          this.flashBanner(
            `HEAT LEVEL ${heatLevel} — SPEED & HAZARDS RAMPING UP`,
            "#ff5400",
            "#ffbe55",
            1.5
          );
        }
        if (shieldActive && !this.lastShield) {
          this.flashBanner("GREASE SHIELD ARMED — 1 HIT BLOCKED", "#38bdf8", "#bae6fd", 1.35);
        }
        if (magnetActive && !this.lastMagnet) {
          this.flashBanner("NUGGET MAGNET ACTIVE — PULLING NUGGETS", "#f43f5e", "#fecdd3", 1.35);
        }
        this.lastShield = shieldActive;
        this.lastMagnet = magnetActive;
      }

      if (this.bannerTimer > 0 && this.bannerEl) {
        this.bannerTimer = Math.max(0, this.bannerTimer - dt);
        if (this.bannerTimer === 0) {
          this.bannerEl.style.opacity = "0";
        }
      }
    }
  }

  window.RogueHud = new HudEnhancer();
})();
