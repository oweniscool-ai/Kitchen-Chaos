(() => {
  const STORAGE_KEY = "rogue_airfryer_save_v2";

  const DEFAULT_DATA = {
    bestScore: 0,
    nuggets: 0,
    unlockedSkins: ["classic"],
    selectedSkin: "classic",
    controlMode: "hold",
    soundEnabled: true
  };

  function sanitize(raw) {
    const data = raw && typeof raw === "object" ? raw : {};
    const validSkinIds = window.RogueSkins
      ? window.RogueSkins.getAll().map(s => s.id)
      : ["classic", "chrome", "lava", "gold", "mint", "cyber"];

    const unlocked = Array.isArray(data.unlockedSkins)
      ? data.unlockedSkins.filter(id => validSkinIds.includes(id))
      : ["classic"];

    if (!unlocked.includes("classic")) {
      unlocked.unshift("classic");
    }

    const selected = validSkinIds.includes(data.selectedSkin) && unlocked.includes(data.selectedSkin)
      ? data.selectedSkin
      : "classic";

    return {
      bestScore: Math.max(0, Math.floor(Number(data.bestScore) || 0)),
      nuggets: Math.max(0, Math.floor(Number(data.nuggets) || 0)),
      unlockedSkins: unlocked,
      selectedSkin: selected,
      controlMode: data.controlMode === "tap" ? "tap" : "hold",
      soundEnabled: data.soundEnabled !== false
    };
  }

  class SaveStore {
    constructor() {
      this.state = this.load();
    }

    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return sanitize(DEFAULT_DATA);
        return sanitize(JSON.parse(raw));
      } catch {
        return sanitize(DEFAULT_DATA);
      }
    }

    get() {
      return this.state;
    }

    save() {
      this.state = sanitize(this.state);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch {}
      return this.state;
    }

    recordRun(scoreValue) {
      const cleanScore = Math.max(0, Math.floor(Number(scoreValue) || 0));
      if (cleanScore > this.state.bestScore) {
        this.state.bestScore = cleanScore;
      }
      return this.save();
    }

    addNuggets(amount) {
      const add = Math.max(0, Math.floor(Number(amount) || 0));
      this.state.nuggets += add;
      return this.save();
    }

    setControlMode(mode) {
      this.state.controlMode = mode === "tap" ? "tap" : "hold";
      return this.save();
    }

    toggleSound() {
      this.state.soundEnabled = !this.state.soundEnabled;
      return this.save();
    }
  }

  window.RogueSave = new SaveStore();
})();
