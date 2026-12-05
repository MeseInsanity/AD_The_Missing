<script>
import CostDisplay from "@/components/CostDisplay";
import DescriptionDisplay from "@/components/DescriptionDisplay";
import EffectDisplay from "@/components/EffectDisplay";
import HintText from "@/components/HintText";
import { CriticalIdleIncome } from "@/core/break-infinity-upgrades";
import wordShift from "@/core/word-shift";

export default {
  name: "InfinityUpgradeButton",
  components: {
    DescriptionDisplay,
    EffectDisplay,
    HintText,
    CostDisplay,
  },
  props: {
    upgrade: {
      type: Object,
      required: true
    },
    replacementUpgrade: {
      type: Object,
      default: undefined
    }
  },
  data() {
    return {
      showChallengeTime: false,
      challengeTimeString: "",
      isUseless: false,
      canBeBought: false,
      chargePossible: false,
      canBeCharged: false,
      isBought: false,
      isCharged: false,
      isDisabled: false,
      showingCharged: false,
      hasTS31: false,
      ts31Effect: new Decimal(0),
      criticalIdleIncomeActive: false,
      criticalIdleIncomeStatus: "",
      displayName: "",
      isForbiddenGalaxyName: false,
      hasAfterEU: false,
      afterEUText: "",
      reflowInput: new Decimal(1),
      reflowID4Effect: new Decimal(1)
    };
  },
  computed: {
    displayedUpgrade() {
      return this.replacementUpgrade && this.upgrade.isCapped
        ? this.replacementUpgrade
        : this.upgrade;
    },
    isBasedOnInfinities() {
      return /(18|27|36|45)Mult/u.test(this.displayedUpgrade.id) || this.displayedUpgrade.id === "infinitiedMult";
    },
    shiftDown() {
      return ui.view.shiftDown;
    },
    showChargedEffect() {
      return this.chargePossible && (this.isCharged || this.showingCharged || this.shiftDown);
    },
    config() {
      const config = this.displayedUpgrade.config;
      return this.showChargedEffect
        ? config.charged
        : config;
    },
    effectConfig() {
      if (this.displayedUpgrade.id === "criticalIdleIncome" && this.displayedUpgrade.isBought) {
        return this.upgrade.config;
      }
      if (this.isAfterEternityUpgradeBought && this.config.baseEffect && this.displayedUpgrade.id !== "bestIPminAmp") {
        return { ...this.config, effect: this.config.baseEffect, cap: this.config.baseCap ?? this.config.cap };
      }
      return this.config;
    },
    isAfterEternityUpgradeBought() {
      const upgrade = this.config.afterEternityUpgrade;
      return Boolean(upgrade) && EternityUpgrade[upgrade].isBought;
    },
    classObject() {
      return {
        "o-infinity-upgrade-btn": true,
        "o-infinity-upgrade-btn--bought": !this.isUseless && this.isBought,
        "o-infinity-upgrade-btn--available": !this.isUseless && !this.isBought && this.canBeBought,
        "o-infinity-upgrade-btn--unavailable": !this.isUseless && !this.isBought && !this.canBeBought,
        "o-infinity-upgrade-btn--useless": this.isUseless,
        "o-pelle-disabled": this.isUseless,
        "o-infinity-upgrade-btn--chargeable": !this.isCharged && this.chargePossible &&
          (this.showingCharged || this.shiftDown),
        "o-infinity-upgrade-btn--charged": this.isCharged,
        "o-infinity-upgrade-btn--critical-idle-income": this.displayedUpgrade.id === "criticalIdleIncome",
        "o-infinity-upgrade-btn--power-partition": this.displayedUpgrade.id === "bestIPminAmp",
        "o-pelle-disabled-pointer": this.isUseless
      };
    },
    isImprovedByTS31() {
      return this.hasTS31 && this.isBasedOnInfinities && !this.config.ts31Applied && !this.showChargedEffect;
    }
  },
  methods: {
    update() {
      // Note that this component is used by both infinity upgrades and break infinity upgrades
      // (putting this comment here rather than at the top of the component since this function
      // seems more likely to be read).
      const upgrade = this.displayedUpgrade;
      this.isBought = upgrade.isBought || upgrade.isCapped;
      if (upgrade.id === "bestIPminAmp") {
        this.reflowInput.copyFrom(Sacrifice.softcappedReflowInput);
        this.reflowID4Effect.copyFrom(Sacrifice.reflowMultiplierFor(4));
      }
      this.chargePossible = Ra.unlocks.chargedInfinityUpgrades.canBeApplied &&
        upgrade.hasChargeEffect && !Pelle.isDoomed;
      this.canBeBought = upgrade.canBeBought;
      this.canBeCharged = upgrade.canCharge;
      this.isCharged = upgrade.isCharged;
      this.criticalIdleIncomeActive = upgrade.id === "criticalIdleIncome" && CriticalIdleIncome.isActive;
      this.criticalIdleIncomeStatus = this.criticalIdleIncomeActive
        ? `Idle Income is ${format(CriticalIdleIncome.multiplier.times(100), 2, 2)}% for
          ${TimeSpan.fromMilliseconds(new Decimal(CriticalIdleIncome.remaining)).toStringShort()}`
        : "";
      this.isForbiddenGalaxyName = upgrade === InfinityUpgrade.galaxyBoost || upgrade.config.scrambleName;
      if (!upgrade.isBought && upgrade.config.nameCycle) {
        this.displayName = wordShift.wordCycle(upgrade.config.nameCycle);
      } else {
        const shouldScrambleName = !upgrade.isBought && this.isForbiddenGalaxyName && Date.now() % 7000 < 180;
        this.displayName = shouldScrambleName
          ? wordShift.randomCrossWords(upgrade.config.name)
          : upgrade.config.name;
      }
      // A bit hacky, but the offline passive IP upgrade (the one that doesn't work online)
      // should hide its effect value if offline progress is disabled, in order to be
      // consistent with the other offline progress upgrades which hide as well.
      // Also, the IP upgrade that works both online and offline should not
      // show 0 if its value is 0. This is a bit inconvenient because sometimes,
      // like after eternity, it can be bought but have value 0, but not showing the effect
      // in this case doesn't feel too bad. Other upgrades, including the cost scaling
      // rebuyables, should never hide their effect.
      this.isDisabled = upgrade.config.isDisabled && upgrade.config.isDisabled(upgrade.config.effect());
      this.isUseless = Pelle.uselessInfinityUpgrades.includes(upgrade.id) && Pelle.isDoomed;
      this.hasTS31 = TimeStudy(31).canBeApplied;
      if (!this.isDisabled && this.isImprovedByTS31) this.ts31Effect = Decimal.pow(upgrade.config.effect(), 4);
      this.hasAfterEU = Boolean(upgrade.config.afterEU) &&
        (this.isAfterEternityUpgradeBought || upgrade.config.showAfterEUPreview);
      this.afterEUText = this.hasAfterEU
        ? upgrade.config.formatAfterEU(upgrade.config.afterEU())
        : "";
      if (upgrade.id !== "challengeMult") return;
      this.showChallengeTime = upgrade.effectValue !== upgrade.cap &&
        player.challenge.normal.bestTimes.sum().lt(Number.MAX_VALUE);
      this.challengeTimeString = `(Total Time: ${timeDisplayShort(GameCache.challengeTimeSum.value)})`;
    }
  }
};
</script>

<template>
  <button
    :class="classObject"
    @mouseenter="showingCharged = canBeCharged"
    @mouseleave="showingCharged = false"
    @click="displayedUpgrade.purchase()"
  >
    <HintText
      v-if="displayName"
      type="realityUpgrades"
      :class="[
        'l-hint-text--reality-upgrade',
        'c-hint-text--reality-upgrade',
        { 'c-infinity-upgrade-btn__name--forbidden-galaxy': isForbiddenGalaxyName }
      ]"
    >
      {{ displayName }}
    </HintText>
    <span :class="{ 'o-pelle-disabled': isUseless }">
      <span v-if="criticalIdleIncomeActive">
        {{ criticalIdleIncomeStatus }}
      </span>
      <DescriptionDisplay
        v-else
        :config="config"
      />
      <span v-if="showChallengeTime">
        <br>
        {{ challengeTimeString }}
      </span>
      <EffectDisplay
        v-if="!isDisabled && !effectConfig.hideEffect && displayedUpgrade.id !== 'bestIPminAmp'"
        br
        :config="effectConfig"
      />
      <template v-if="displayedUpgrade.id === 'bestIPminAmp'">
        <br>
        Input: {{ formatX(reflowInput, 2, 2) }}
        <br>
        Current Effect: {{ formatX(reflowID4Effect, 2, 2) }}
      </template>
      <template v-if="!isDisabled && isImprovedByTS31">
        <br>
        After TS31: {{ formatX(ts31Effect, 2, 2) }}
      </template>
      <template v-if="hasAfterEU && displayedUpgrade.id !== 'bestIPminAmp'">
        <br>
        After EU: {{ afterEUText }}
      </template>
    </span>
    <span
      v-if="!isBought && config.isNYI"
      class="o-infinity-upgrade-btn__nyi"
    >
      <br>NYI
    </span>
    <CostDisplay
      v-if="!isBought && (!config.isNYI || config.showNYICost)"
      br
      :config="config"
      name="Infinity Point"
    />
    <slot />
  </button>
</template>

<style scoped>
.o-infinity-upgrade-btn {
  position: relative;
}

.o-infinity-upgrade-btn--power-partition {
  height: auto;
  min-height: 9rem;
  max-width: calc(100vw - 2rem);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard {
  color: #d9f3ff;
  background-color: #0e2d43;
  border-color: #4ca9dc;
  box-shadow: inset 0 0 0.8rem #2d98d433;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard.o-infinity-upgrade-btn--available {
  color: #f5fcff;
  background-color: #12628f;
  border-color: #83d9ff;
  box-shadow: inset 0 0 1.1rem #71d3ff88, 0 0 0.45rem #56c5ff66;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard.o-infinity-upgrade-btn--available:hover {
  color: #fff;
  background-color: #1a83bb;
  box-shadow: inset 0 0 1.3rem #9be2ffbb, 0 0 0.7rem #62c5ffaa;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard.o-infinity-upgrade-btn--unavailable {
  color: #81909a;
  background-color: #151c21;
  border-color: #35434c;
  box-shadow: inset 0 0 0.5rem #53616a22;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard.o-infinity-upgrade-btn--unavailable:hover {
  color: #b8c6cd;
  background-color: #26333a;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard.o-infinity-upgrade-btn--bought {
  color: #a9c6d4;
  background-color: #12384e;
  border-color: #31637a;
  box-shadow: inset 0 0 0.7rem #3c789933;
}

.o-infinity-upgrade-btn.c-break-infinity-upgrade-grid__cell--standard.o-infinity-upgrade-btn--bought:hover {
  background-color: #12384e;
}

.o-infinity-upgrade-btn:is(.c-break-infinity-upgrade-grid__cell--standard):is(
  .o-infinity-upgrade-btn--critical-idle-income
) {
  color: #fff3c4;
  background-color: #49380d;
  border-color: #d5a630;
  box-shadow: inset 0 0 0.9rem #dcae2877, 0 0 0.5rem #e7b82c55;
}

.o-infinity-upgrade-btn:is(.c-break-infinity-upgrade-grid__cell--standard):is(
  .o-infinity-upgrade-btn--critical-idle-income
):is(.o-infinity-upgrade-btn--available) {
  color: #fffbe8;
  background-color: #9a6810;
  border-color: #ffdd6b;
  box-shadow: inset 0 0 1.2rem #ffe078bb, 0 0 0.85rem #f3ba32cc;
}

.o-infinity-upgrade-btn:is(.c-break-infinity-upgrade-grid__cell--standard):is(
  .o-infinity-upgrade-btn--critical-idle-income
):is(.o-infinity-upgrade-btn--available):hover {
  background-color: #bd8618;
  box-shadow: inset 0 0 1.4rem #ffed9dcc, 0 0 1.1rem #ffd65baa;
}

.o-infinity-upgrade-btn:is(.c-break-infinity-upgrade-grid__cell--standard):is(
  .o-infinity-upgrade-btn--critical-idle-income
):is(.o-infinity-upgrade-btn--bought) {
  color: #ead98a;
  background-color: #473c1c;
  border-color: #9f8434;
  box-shadow: inset 0 0 0.8rem #c7a44455;
}

.c-infinity-upgrade-btn__name--forbidden-galaxy {
  color: #ff6b6b;
  text-shadow: 0 0 0.4rem #ff3838aa;
}

.o-infinity-upgrade-btn__nyi {
  color: #ff8080;
}
</style>
