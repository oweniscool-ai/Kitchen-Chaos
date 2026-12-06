(() => {
  const STATS_KEY = "rogue_airfryer_stats_v1";

  const DEFAULT_STATS = {
    totalRuns: 0,
    hazardsDodged: 0,
    nuggetsCollected: 0,
    highestHeat: 1,
    bestCombo: 1,
    milestonesUnlocked: []
  };

  const MILESTONES = [
    { id: "first_fry", label: "First Fry", check: s => s.totalRuns >= 1 },
    { id: "dodge_50", label: "50 Hazards Dodged", check: s => s.hazardsDodged >= 50 },
    { id: "nugget_100", label: "100 Nuggets Grabbed", check: s => s.nuggetsCollected >= 100 },
    { id: "heat_5", label: "Reached Heat Lv.5", check: s => s.highestHeat >= 5 },
    { id: "combo_max", label: "Max x8 Combo", check: s => s.bestCombo >= 8 }
  ];

  function sanitizeStats(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      totalRuns: Math.max(0, Math.floor(Number(src.totalRuns) || 0)),
      hazardsDodged: Math.max(0, Math.floor(Number(src.hazardsDodged) || 0)),
      nuggetsCollected: Math.max(0, Math.floor(Number(src.nuggetsCollected) || 0)),
      highestHeat: Math.max(1, Math.floor(Number(src.highestHeat) || 1)),
      bestCombo: Math.max(1, Math.floor(Number(src.bestCombo) || 1)),
      milestonesUnlocked: Array.isArray(src.milestonesUnlocked) ? src.milestonesUnlocked : []
    };
  }

  class StatsTracker {
    constructor() {
      this.data = this.load();
    }

    load() {
      try {
        const raw = localStorage.getItem(STATS_KEY);
        if (!raw) return sanitizeStats(DEFAULT_STATS);
        return sanitizeStats(JSON.parse(raw));
      } catch {
        return sanitizeStats(DEFAULT_STATS);
      }
    }

    save() {
      this.data = sanitizeStats(this.data);
      try {
        localStorage.setItem(STATS_KEY, JSON.stringify(this.data));
      } catch {}
      return this.data;
    }

    get() {
      return this.data;
    }

    evaluateMilestones() {
      const newlyUnlocked = [];
      for (const m of MILESTONES) {
        if (!this.data.milestonesUnlocked.includes(m.id) && m.check(this.data)) {
          this.data.milestonesUnlocked.push(m.id);
          newlyUnlocked.push(m.label);
        }
      }
      return newlyUnlocked;
    }

    recordHazardDodged(count = 1) {
      this.data.hazardsDodged += Math.max(0, Math.floor(count));
      const unlocked = this.evaluateMilestones();
      this.save();
      return unlocked;
    }

    recordNuggetCollected(count = 1, currentCombo = 1) {
      this.data.nuggetsCollected += Math.max(0, Math.floor(count));
      if (currentCombo > this.data.bestCombo) {
        this.data.bestCombo = currentCombo;
      }
      const unlocked = this.evaluateMilestones();
      this.save();
      return unlocked;
    }

    recordHeatReached(heatLevel) {
      if (heatLevel > this.data.highestHeat) {
        this.data.highestHeat = heatLevel;
      }
      const unlocked = this.evaluateMilestones();
      this.save();
      return unlocked;
    }

    recordRunComplete(heatLevel = 1, maxCombo = 1) {
      this.data.totalRuns += 1;
      if (heatLevel > this.data.highestHeat) {
        this.data.highestHeat = heatLevel;
      }
      if (maxCombo > this.data.bestCombo) {
        this.data.bestCombo = maxCombo;
      }
      const unlocked = this.evaluateMilestones();
      this.save();
      return unlocked;
    }
  }

  window.RogueStats = new StatsTracker();
})();
