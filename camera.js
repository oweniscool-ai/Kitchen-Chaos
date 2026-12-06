(() => {
  class CameraRig {
    constructor() {
      this.shakeTime = 0;
      this.shakeMagnitude = 0;
      this.flashAlpha = 0;
      this.flashColor = "255, 110, 40";
    }

    reset() {
      this.shakeTime = 0;
      this.shakeMagnitude = 0;
      this.flashAlpha = 0;
      this.flashColor = "255, 110, 40";
    }

    triggerShake(duration = 0.2, magnitude = 8) {
      this.shakeTime = Math.max(this.shakeTime, duration);
      this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    }

    triggerFlash(alpha = 0.35, rgb = "255, 110, 40") {
      this.flashAlpha = Math.max(this.flashAlpha, alpha);
      this.flashColor = rgb;
    }

    update(dt, heatLevel = 1, isPlaying = false) {
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        if (this.shakeTime === 0) {
          this.shakeMagnitude = 0;
        }
      }

      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
      }

      // Subtle engine hum vibration at high heat levels
      if (isPlaying && heatLevel >= 5 && this.shakeTime <= 0) {
        const hum = Math.min(2.2, (heatLevel - 4) * 0.45);
        this.shakeMagnitude = hum;
      } else if (this.shakeTime <= 0) {
        this.shakeMagnitude = 0;
      }
    }

    applyTransform(ctx) {
      if (this.shakeMagnitude > 0) {
        const sx = (Math.random() - 0.5) * this.shakeMagnitude * 2;
        const sy = (Math.random() - 0.5) * this.shakeMagnitude * 2;
        ctx.translate(sx, sy);
      }
    }

    drawOverlay(ctx, viewW, viewH) {
      if (this.flashAlpha > 0) {
        ctx.fillStyle = `rgba(${this.flashColor}, ${this.flashAlpha})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }
    }
  }

  window.RogueCamera = new CameraRig();
})();
