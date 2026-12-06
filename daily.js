(() => {
  const DAILY_KEY = "rogue_airfryer_daily_v1";

  function todayStamp() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function yesterdayStamp() {
    const d = new Date(Date.now() - 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  const DEFAULT_DAILY = {
    date: todayStamp(),
    streakDays: 1,
    dailyGoal: 25,
    nuggetsToday: 0,
    goalClaimed: false
  };

  class DailyGoalTracker {
    constructor() {
      this.data = this.load();
      this.syncDay();
    }

    load() {
      try {
        const raw = localStorage.getItem(DAILY_KEY);
        if (!raw) return { ...DEFAULT_DAILY };
        const parsed = JSON.parse(raw);
        return {
          date: typeof parsed.date === "string" ? parsed.date : todayStamp(),
          streakDays: Math.max(1, Math.floor(Number(parsed.streakDays) || 1)),
          dailyGoal: Math.max(10, Math.floor(Number(parsed.dailyGoal) || 25)),
          nuggetsToday: Math.max(0, Math.floor(Number(parsed.nuggetsToday) || 0)),
          goalClaimed: Boolean(parsed.goalClaimed)
        };
      } catch {
        return { ...DEFAULT_DAILY };
      }
    }

    save() {
      try {
        localStorage.setItem(DAILY_KEY, JSON.stringify(this.data));
      } catch {}
      return this.data;
    }

    syncDay() {
      const today = todayStamp();
      if (this.data.date === today) return this.data;

      if (this.data.date === yesterdayStamp()) {
        this.data.streakDays += 1;
      } else {
        this.data.streakDays = 1;
      }
      this.data.date = today;
      this.data.nuggetsToday = 0;
      this.data.goalClaimed = false;
      return this.save();
    }

    get() {
      this.syncDay();
      return this.data;
    }

    recordNugget(count = 1) {
      this.syncDay();
      this.data.nuggetsToday += Math.max(0, Math.floor(count));

      let justCompleted = false;
      const rewardBonus = 15;
      if (!this.data.goalClaimed && this.data.nuggetsToday >= this.data.dailyGoal) {
        this.data.goalClaimed = true;
        justCompleted = true;
        if (window.RogueSave) {
          window.RogueSave.addNuggets(rewardBonus);
        }
      }

      this.save();
      return {
        justCompleted,
        rewardBonus,
        nuggetsToday: this.data.nuggetsToday,
        dailyGoal: this.data.dailyGoal,
        streakDays: this.data.streakDays
      };
    }
  }

  window.RogueDaily = new DailyGoalTracker();
})();
