(() => {
  class ComboTracker {
    constructor() {
      this.combo = 1;
      this.maxCombo = 1;
      this.timer = 0;
      this.duration = 3.5;
    }

    reset() {
      this.combo = 1;
      this.maxCombo = 1;
      this.timer = 0;
    }

    getMultiplier() {
      return this.combo;
    }

    getMaxCombo() {
      return this.maxCombo;
    }

    getProgress() {
      if (this.combo <= 1 || this.duration <= 0) return 0;
      return Math.max(0, Math.min(1, this.timer / this.duration));
    }

    collectNugget(basePoints = 25) {
      this.combo = Math.min(8, this.combo + 1);
      if (this.combo > this.maxCombo) {
        this.maxCombo = this.combo;
      }
      this.timer = this.duration;

      let milestoneBonus = 0;
      if (this.combo === 4) {
        milestoneBonus = 50;
      } else if (this.combo === 8) {
        milestoneBonus = 150;
      }

      return {
        combo: this.combo,
        points: basePoints * this.combo + milestoneBonus,
        milestoneBonus
      };
    }

    hazardPassPoints(heatLevel = 1, basePoints = 10) {
      const heatMult = Math.min(4, Math.ceil(heatLevel / 2));
      return basePoints * this.combo * heatMult;
    }

    update(dt) {
      if (this.combo > 1) {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.combo = 1;
          this.timer = 0;
          return true;
        }
      }
      return false;
    }
  }

  window.RogueCombo = new ComboTracker();
})();
