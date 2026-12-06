(() => {
  class ChallengeBuilder {
    constructor() {
      this.lastText = "";
    }

    formatChallenge(stats = {}) {
      const score = Math.max(0, Math.floor(Number(stats.score) || 0));
      const bestScore = Math.max(score, Math.floor(Number(stats.bestScore) || 0));
      const heatLevel = Math.max(1, Math.floor(Number(stats.heatLevel) || 1));
      const maxCombo = Math.max(1, Math.floor(Number(stats.maxCombo) || 1));
      const skinName = stats.skinName || "Matte Black";

      let tier = "Counter Rookie";
      if (score >= 1500 || heatLevel >= 6) tier = "Grease Overlord";
      else if (score >= 700 || heatLevel >= 4) tier = "Crispy Pro";
      else if (score >= 250 || heatLevel >= 2) tier = "Hot Skillet";

      const line = `Rogue Airfryer [${tier}] — Scored ${score} (Best: ${bestScore}, Heat Lv.${heatLevel}, x${maxCombo} combo) in ${skinName}. Beat it if you dare.`;
      this.lastText = line;
      return line;
    }

    async copyToClipboard(text) {
      const payload = text || this.lastText;
      if (!payload) return false;

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(payload);
          return true;
        }
      } catch {}

      try {
        const area = document.createElement("textarea");
        area.value = payload;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(area);
        return Boolean(ok);
      } catch {
        return false;
      }
    }
  }

  window.RogueChallenge = new ChallengeBuilder();
})();
