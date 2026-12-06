(() => {
  class NuggetSystem {
    constructor() {
      this.items = [];
      this.spawnTimer = 0.55;
    }

    reset() {
      this.items = [];
      this.spawnTimer = 0.55;
    }

    getItems() {
      return this.items;
    }

    spawn(viewW, ceiling, counterTop) {
      const y = ceiling + 36 + Math.random() * Math.max(40, counterTop - ceiling - 90);
      this.items.push({
        x: viewW + 30,
        y,
        r: 15,
        phase: Math.random() * Math.PI * 2
      });
    }

    update(dt, params) {
      const {
        viewW,
        ceiling,
        counterTop,
        worldSpeed,
        player,
        rectsOverlap,
        onCollect
      } = params;

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawn(viewW, ceiling, counterTop);
        this.spawnTimer = 1.05 + Math.random() * 1.05;
      }

      for (let i = this.items.length - 1; i >= 0; i--) {
        const n = this.items[i];
        n.x -= worldSpeed * 0.94 * dt;
        n.phase += dt * 5;
        const drawY = n.y + Math.sin(n.phase) * 7;

        const box = {
          x: n.x - n.r,
          y: drawY - n.r,
          w: n.r * 2,
          h: n.r * 2
        };

        if (rectsOverlap(player, box, 2)) {
          if (onCollect) {
            onCollect(n.x, drawY);
          }
          this.items.splice(i, 1);
          continue;
        }

        if (n.x + n.r < -50) {
          this.items.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      for (const n of this.items) {
        const drawY = n.y + Math.sin(n.phase) * 7;
        ctx.save();
        ctx.translate(n.x, drawY);
        ctx.fillStyle = "#ffb703";
        ctx.strokeStyle = "#fff3b0";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, n.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.RogueNuggets = new NuggetSystem();
})();
