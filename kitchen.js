(() => {
  class KitchenEnvironment {
    constructor() {
      this.scrollBack = 0;
      this.scrollMid = 0;
    }

    reset() {
      this.scrollBack = 0;
      this.scrollMid = 0;
    }

    getCounterTop(viewH) {
      return viewH - Math.max(76, Math.min(115, viewH * 0.15));
    }

    getCeilingTop() {
      return 68;
    }

    update(dt, speed, isPlaying) {
      const effectiveSpeed = isPlaying ? speed : 90;
      this.scrollBack = (this.scrollBack + effectiveSpeed * 0.25 * dt) % 600;
      this.scrollMid = (this.scrollMid + effectiveSpeed * 0.65 * dt) % 400;
    }

    draw(ctx, viewW, viewH, heatLevel = 1) {
      const counterTop = this.getCounterTop(viewH);
      const heatTint = Math.min(0.28, (heatLevel - 1) * 0.035);

      const wallGrad = ctx.createLinearGradient(0, 0, 0, counterTop);
      wallGrad.addColorStop(0, "#241610");
      wallGrad.addColorStop(1, heatTint > 0.08 ? "#4b2315" : "#3b2317");
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, viewW, counterTop);

      if (heatTint > 0) {
        ctx.fillStyle = `rgba(255, 84, 0, ${heatTint * 0.35})`;
        ctx.fillRect(0, 0, viewW, counterTop);
      }

      ctx.strokeStyle = "rgba(255, 214, 165, 0.08)";
      ctx.lineWidth = 2;
      const tileW = 75;
      const tileH = 52;
      const offsetX = -(this.scrollBack % tileW);
      for (let x = offsetX - tileW; x < viewW + tileW; x += tileW) {
        for (let y = 64; y < counterTop; y += tileH) {
          ctx.strokeRect(x, y, tileW, tileH);
        }
      }

      ctx.fillStyle = "rgba(18, 10, 7, 0.45)";
      const shelfSpan = 200;
      const shelfOffset = -(this.scrollMid % shelfSpan);
      for (let x = shelfOffset - shelfSpan; x < viewW + shelfSpan; x += shelfSpan) {
        ctx.fillRect(x + 25, 76, 90, 10);
        ctx.fillRect(x + 48, 86, 6, 26);
        ctx.beginPath();
        ctx.arc(x + 51, 118, 9, 0, Math.PI * 2);
        ctx.fill();
      }

      const counterGrad = ctx.createLinearGradient(0, counterTop, 0, viewH);
      counterGrad.addColorStop(0, "#6e472b");
      counterGrad.addColorStop(0.18, "#4d301c");
      counterGrad.addColorStop(1, "#24150c");
      ctx.fillStyle = counterGrad;
      ctx.fillRect(0, counterTop, viewW, viewH - counterTop);

      ctx.fillStyle = heatLevel >= 4 ? "#ff5400" : "#ff9d2e";
      ctx.fillRect(0, counterTop, viewW, 5);
    }
  }

  window.RogueKitchen = new KitchenEnvironment();
})();
