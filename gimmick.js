(() => {
  const VIP_EXPIRES_KEY = "rogue_airfryer_vip_expires_v1";
  const VIP_DURATION_MS = 30 * 60 * 1000; // 30 minutes

  class MonetizationGimmick {
    constructor() {
      this.basketCount = 0;
      this.basketTarget = 5;
      this.unbankedBonus = 0;
      this.reviveUsedThisRun = false;
      this.vipExpiresAt = this.loadVipExpiry();
      this.adHandler = null;
    }

    loadVipExpiry() {
      try {
        const raw = Number(localStorage.getItem(VIP_EXPIRES_KEY) || 0);
        return Number.isFinite(raw) && raw > Date.now() ? raw : 0;
      } catch {
        return 0;
      }
    }

    isVipActive() {
      if (this.vipExpiresAt <= Date.now()) {
        if (this.vipExpiresAt !== 0) {
          this.vipExpiresAt = 0;
          try {
            localStorage.removeItem(VIP_EXPIRES_KEY);
          } catch {}
        }
        return false;
      }
      return true;
    }

    getVipRemainingMs() {
      return Math.max(0, this.vipExpiresAt - Date.now());
    }

    getVipRemainingText() {
      const ms = this.getVipRemainingMs();
      if (ms <= 0) return "00:00";
      const totalSec = Math.ceil(ms / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    activateTimedVip(durationMs = VIP_DURATION_MS) {
      const base = this.isVipActive() ? this.vipExpiresAt : Date.now();
      this.vipExpiresAt = base + Math.max(1000, durationMs);
      try {
        localStorage.setItem(VIP_EXPIRES_KEY, String(this.vipExpiresAt));
      } catch {}
      return this.vipExpiresAt;
    }

    registerRewardedAdProvider(fn) {
      if (typeof fn === "function") {
        this.adHandler = fn;
      }
    }

    resetRun() {
      this.basketCount = 0;
      this.unbankedBonus = 0;
      this.reviveUsedThisRun = false;
    }

    onNuggetCollected(heatLevel = 1) {
      const mult = this.isVipActive() ? 2 : 1;
      this.basketCount += 1;

      if (this.basketCount >= this.basketTarget) {
        this.basketCount = 0;
        const payout = (10 + heatLevel * 2) * mult;
        this.unbankedBonus += payout;
        return {
          basketFilled: true,
          payout,
          unbankedBonus: this.unbankedBonus
        };
      }

      return {
        basketFilled: false,
        progress: this.basketCount,
        target: this.basketTarget,
        unbankedBonus: this.unbankedBonus
      };
    }

    bankOnSafeMilestone() {
      if (this.unbankedBonus <= 0) return 0;
      const banked = this.unbankedBonus;
      this.unbankedBonus = 0;
      if (window.RogueSave) {
        window.RogueSave.addNuggets(banked);
      }
      return banked;
    }

    canOfferRescue() {
      return !this.reviveUsedThisRun || this.isVipActive();
    }

    async triggerRescueOrDouble(onSuccess, onFallback) {
      // Active 30-min $3 pass gives instant revives with zero ads
      if (this.isVipActive()) {
        const rescued = this.bankOnSafeMilestone();
        if (onSuccess) {
          onSuccess({
            source: "vip_30m",
            rescuedNuggets: rescued,
            remainingText: this.getVipRemainingText()
          });
        }
        return true;
      }

      if (this.reviveUsedThisRun) {
        if (onFallback) onFallback("Rescue already used this run");
        return false;
      }

      if (this.adHandler) {
        try {
          const watched = await this.adHandler();
          if (watched) {
            this.reviveUsedThisRun = true;
            const rescued = this.bankOnSafeMilestone();
            if (onSuccess) onSuccess({ source: "rewarded_ad", rescuedNuggets: rescued });
            return true;
          }
        } catch {}
        if (onFallback) onFallback("Ad skipped — bonus lost");
        return false;
      }

      this.reviveUsedThisRun = true;
      const rescued = this.bankOnSafeMilestone();
      if (onSuccess) onSuccess({ source: "demo_ad", rescuedNuggets: rescued });
      return true;
    }

    getBasketStatus() {
      return {
        count: this.basketCount,
        target: this.basketTarget,
        unbankedBonus: this.unbankedBonus,
        isVip: this.isVipActive(),
        vipRemainingText: this.getVipRemainingText(),
        canRescue: this.canOfferRescue()
      };
    }
  }

  window.RogueGimmick = new MonetizationGimmick();
})();
