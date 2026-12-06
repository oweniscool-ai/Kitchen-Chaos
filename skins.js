(() => {
  const SKIN_CATALOG = [
    {
      id: "classic",
      name: "Matte Black",
      cost: 0,
      body: "#2b2d33",
      trim: "#ff9d2e",
      accent: "#ffd166",
      flame: ["#ff9d2e", "#ffe66d"],
      desc: "Default counter classic"
    },
    {
      id: "chrome",
      name: "Diner Chrome",
      cost: 15,
      body: "#cfd8e3",
      trim: "#4ea8de",
      accent: "#ffffff",
      flame: ["#4ea8de", "#caf0f8"],
      desc: "15 nuggets • Mirror shine"
    },
    {
      id: "lava",
      name: "Jalapeno Red",
      cost: 35,
      body: "#b81d24",
      trim: "#ffb703",
      accent: "#ff5400",
      flame: ["#ff5400", "#ffbd00"],
      desc: "35 nuggets • Extra spicy"
    },
    {
      id: "gold",
      name: "24K Nugget Gold",
      cost: 70,
      body: "#d49b1a",
      trim: "#fff3b0",
      accent: "#ffe066",
      flame: ["#ffe066", "#ffffff"],
      desc: "70 nuggets • Pure flex"
    },
    {
      id: "mint",
      name: "Matcha Air",
      cost: 110,
      body: "#386641",
      trim: "#a7c957",
      accent: "#f2e8cf",
      flame: ["#a7c957", "#f2e8cf"],
      desc: "110 nuggets • Crisp & calm"
    },
    {
      id: "cyber",
      name: "Midnight Neon",
      cost: 160,
      body: "#1e1b4b",
      trim: "#38bdf8",
      accent: "#f472b6",
      flame: ["#38bdf8", "#f472b6"],
      desc: "160 nuggets • Late-night fry"
    }
  ];

  class SkinManager {
    constructor() {
      this.skins = SKIN_CATALOG;
    }

    getAll() {
      return this.skins;
    }

    getById(skinId) {
      return this.skins.find(s => s.id === skinId) || this.skins[0];
    }

    getFlameColors(skinId) {
      const skin = this.getById(skinId);
      return Array.isArray(skin.flame) && skin.flame.length >= 2
        ? skin.flame
        : ["#ff9d2e", "#ffe66d"];
    }

    selectOrUnlock(skinId, saveData) {
      const skin = this.getById(skinId);
      const unlocked = Array.isArray(saveData.unlockedSkins)
        ? saveData.unlockedSkins
        : ["classic"];

      if (unlocked.includes(skin.id)) {
        saveData.selectedSkin = skin.id;
        return {
          ok: true,
          action: "equipped",
          skin,
          message: `${skin.name} equipped`
        };
      }

      const nuggets = Number(saveData.nuggets) || 0;
      if (nuggets >= skin.cost) {
        saveData.nuggets = nuggets - skin.cost;
        unlocked.push(skin.id);
        saveData.unlockedSkins = unlocked;
        saveData.selectedSkin = skin.id;
        return {
          ok: true,
          action: "unlocked",
          skin,
          message: `Unlocked ${skin.name}!`
        };
      }

      return {
        ok: false,
        action: "insufficient",
        skin,
        message: `Need ${skin.cost - nuggets} more nuggets`
      };
    }
  }

  window.RogueSkins = new SkinManager();
})();
