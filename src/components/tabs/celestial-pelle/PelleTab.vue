<script>
import CelestialQuoteHistory from "@/components/CelestialQuoteHistory";
import GalaxyGeneratorPanel from "./PelleGalaxyGeneratorPanel";
import PelleBarPanel from "./PelleBarPanel";
import PelleUpgradePanel from "./PelleUpgradePanel";

export default {
  name: "PelleTab",
  components: {
    PelleBarPanel,
    PelleUpgradePanel,
    GalaxyGeneratorPanel,
    CelestialQuoteHistory
  },
  data() {
    return {
      isDoomed: false,
      canEnterPelle: false,
      completedRows: 0,
      cappedResources: 0,
      hasStrike: false,
      hasGalaxyGenerator: false
    };
  },
  computed: {
    symbol() {
      return Pelle.symbol;
    },
    totalRows() {
      return Achievements.prePelleRows.length;
    },
    totalAlchemyResources() {
      return AlchemyResources.all.length;
    }
  },
  methods: {
    update() {
      this.isDoomed = Pelle.isDoomed;
      if (!this.isDoomed) {
        this.completedRows = Achievements.prePelleRows.countWhere(r => r.every(a => a.isUnlocked));
        this.cappedResources = AlchemyResources.all.countWhere(r => r.capped);
        this.canEnterPelle = this.completedRows === this.totalRows &&
          this.cappedResources === this.totalAlchemyResources;
      }
      this.hasStrike = PelleStrikes.all.some(s => s.hasStrike);
      this.hasGalaxyGenerator = PelleRifts.recursion.milestones[2].canBeApplied || GalaxyGenerator.spentGalaxies.gt(0);
    },
    toggleBought() {
      Pelle.cel.showBought = !Pelle.cel.showBought;
      this.$recompute("upgrades");
    },
    showModal() {
      Modal.pelleEffects.show();
    },
    enterDoomModal() {
      Modal.armageddon.show();
    }
  }
};
</script>

<template>
  <div class="l-pelle-celestial-tab">
    <div
      v-if="isDoomed"
      class="l-pelle-all-content-container"
    >
      <CelestialQuoteHistory celestial="pelle" />
      <div class="button-container">
        <button
          class="o-pelle-button"
          @click="showModal"
        >
          Show effects in Doomed Reality
        </button>
      </div>
      <br>
      <GalaxyGeneratorPanel v-if="hasGalaxyGenerator" />
      <PelleBarPanel v-if="hasStrike" />
      <PelleUpgradePanel />
    </div>
    <button
      v-else-if="canEnterPelle"
      class="pelle-doom-button"
      @click="enterDoomModal"
    >
      <span class="pelle-doom-button__title">Empty Throne<br>Waiting You</span>
      <div class="pelle-icon-container">
        <span
          class="pelle-icon"
          :data-symbol="symbol"
        >{{ symbol }}
          <span
            v-for="block in 6"
            :key="block"
            class="pelle-icon__block"
            :data-symbol="symbol"
            aria-hidden="true"
          >{{ symbol }}</span>
        </span>
      </div>
    </button>
    <div
      v-else
      class="pelle-unlock-requirements"
    >
      You must have {{ formatInt(totalRows) }} rows of Achievements
      and all of your Glyph Alchemy Resources capped to unlock Pelle, Celestial of Antimatter.
      <br>
      <br>
      {{ formatInt(completedRows) }} / {{ formatInt(totalRows) }} Achievement rows completed
      <br>
      {{ formatInt(cappedResources) }} / {{ formatInt(totalAlchemyResources) }} capped Alchemy Resources
    </div>
  </div>
</template>

<style scoped>
.l-pelle-celestial-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.l-pelle-all-content-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  align-items: center;
}

.o-pelle-button {
  font-family: Typewriter;
  color: var(--color-text);
  background: var(--color-text-inverted);
  border: 0.1rem solid var(--color-pelle--base);
  border-radius: var(--var-border-radius, 0.5rem);
  margin-bottom: 1rem;
  padding: 1rem;
  transition-duration: 0.12s;
  cursor: pointer;
}

.o-pelle-button:hover {
  box-shadow: 0.1rem 0.1rem 0.3rem var(--color-pelle--base);
}

.o-pelle-quotes-button {
  display: flex;
  width: 7rem;
  height: 7rem;
  justify-content: center;
  align-items: center;
  font-size: 5rem;
  font-weight: 900;
  color: var(--color-pelle--base);
}

.pelle-unlock-requirements {
  width: 50rem;
  padding: 0.5rem;
  font-size: 2.4rem;
  color: var(--color-pelle--base);
  background: black;
  border: var(--var-border-width, 0.2rem) solid var(--color-pelle--base);
  border-radius: var(--var-border-radius, 0.5rem);
}

.pelle-doom-button {
  --pelle-glitch-color: #ff2020;
  width: 20rem;
  align-self: center;
  font-family: Typewriter;
  font-size: 3rem;
  color: var(--color-pelle--base);
  background: black;
  border: var(--var-border-width, 0.2rem) solid var(--color-pelle--base);
  border-radius: var(--var-border-radius, 0.5rem);
  padding: 1rem;
  transition-duration: 0.4s;
  cursor: pointer;
}

.pelle-doom-button__title {
  display: block;
  line-height: 1.15;
  letter-spacing: 0.06em;
  text-shadow: 0 0 0.7rem color-mix(in srgb, var(--color-pelle--base) 75%, transparent);
}

.pelle-doom-button:hover {
  box-shadow: 0 0 2rem var(--color-pelle--base);
}

.pelle-icon-container {
  overflow: hidden;
  display: flex;
  position: relative;
  width: 15rem;
  height: 15rem;
  justify-content: center;
  align-items: center;
  font-size: 10rem;
  text-shadow: 0 0 1.5rem #9b0101;
  background-color: black;
  background-image: url("../../../../public/images/pelle/corrupted-noise.png");
  background-position: center;
  background-size: 150%;
  border: var(--var-border-width, 0.4rem) solid var(--color-pelle--base);
  border-radius: 50%;
  box-shadow: 0 0 1.5rem #9b0101;
  margin: auto;
  margin-top: 3rem;
  transition-duration: 0.4s;
  animation: a-pelle-noise-drift 2.6s steps(3, end) infinite;
}

.pelle-icon-container::before,
.pelle-icon-container::after {
  width: 120%;
  height: 0.1rem;
  position: absolute;
  left: -10%;
  z-index: 2;
  content: "";
  opacity: 0.28;
  pointer-events: none;
  animation: a-pelle-idle-scanlines 1.1s steps(2, end) infinite;
}

.pelle-icon-container::before {
  top: 36%;
  background: var(--pelle-glitch-color);
  box-shadow: 0 1.3rem 0 var(--pelle-glitch-color), 0 2.4rem 0 var(--pelle-glitch-color),
    0 5.8rem 0 var(--pelle-glitch-color), 0 8.9rem 0 var(--pelle-glitch-color);
}

.pelle-icon-container::after {
  top: 61%;
  background: white;
  box-shadow: 0 -6.4rem 0 white, 0 -4.3rem 0 white, 0 2rem 0 white, 0 4.8rem 0 white;
}

.pelle-doom-button:hover .pelle-icon-container {
  color: var(--color-pelle--base);
  animation: a-pelle-noise-drift 0.45s steps(2, end) infinite, a-pelle-icon-scan 0.42s steps(2, end) infinite;
}

.pelle-doom-button:hover .pelle-icon-container::before,
.pelle-doom-button:hover .pelle-icon-container::after {
  opacity: 0.85;
  animation: a-pelle-scanlines 0.24s steps(2, end) infinite;
}

@keyframes a-roll {
  100% { transform: rotateY(360deg); }
}

.pelle-icon {
  display: inline-block;
  position: relative;
  animation: a-roll infinite 8s linear, a-pelle-idle-flicker 0.8s steps(2, end) infinite;
}

.pelle-icon::before,
.pelle-icon::after {
  position: absolute;
  inset: 0;
  content: attr(data-symbol);
  opacity: 0.38;
  animation: a-pelle-idle-glitch-left 0.92s steps(2, end) infinite;
}

.pelle-icon::before {
  color: #00ffff;
}

.pelle-icon::after {
  color: var(--pelle-glitch-color);
  animation-name: a-pelle-idle-glitch-right;
}

.pelle-icon__block {
  position: absolute;
  inset: 0;
  color: var(--pelle-glitch-color);
  opacity: 0.42;
  pointer-events: none;
  animation: a-pelle-block-noise 1.15s steps(2, end) infinite;
}

.pelle-icon__block:nth-child(1) {
  clip-path: inset(7% 0 81% 0);
  animation-delay: -0.12s;
}

.pelle-icon__block:nth-child(2) {
  color: #00ffff;
  clip-path: inset(23% 0 62% 0);
  animation-delay: -0.71s;
}

.pelle-icon__block:nth-child(3) {
  clip-path: inset(42% 0 43% 0);
  animation-delay: -0.38s;
}

.pelle-icon__block:nth-child(4) {
  color: white;
  clip-path: inset(59% 0 27% 0);
  animation-delay: -0.93s;
}

.pelle-icon__block:nth-child(5) {
  clip-path: inset(75% 0 11% 0);
  animation-delay: -0.54s;
}

.pelle-icon__block:nth-child(6) {
  color: #00ffff;
  clip-path: inset(89% 0 1% 0);
  animation-delay: -0.22s;
}

.pelle-doom-button:hover .pelle-icon__block {
  opacity: 0.8;
  animation-name: a-pelle-block-noise-intense;
  animation-duration: 0.26s;
}

.pelle-doom-button:hover .pelle-icon::before {
  opacity: 0.8;
  animation: a-pelle-glitch-left 0.18s steps(2, end) infinite;
}

.pelle-doom-button:hover .pelle-icon::after {
  opacity: 0.85;
  animation: a-pelle-glitch-right 0.21s steps(2, end) infinite;
}

@keyframes a-pelle-icon-scan {
  0%, 100% { transform: translate(0); }
  15% { transform: translate(-0.6rem, 0.2rem) skewX(-4deg); }
  36% { transform: translate(0.75rem, -0.15rem) skewX(5deg); }
  52% { transform: translate(-0.25rem, 0.35rem) scaleY(0.94); }
  73% { transform: translate(0.45rem, -0.28rem) scaleY(1.08); }
}

@keyframes a-pelle-noise-drift {
  0%, 100% { background-position: 48% 52%; }
  24% { background-position: 57% 43%; }
  55% { background-position: 42% 58%; }
  78% { background-position: 53% 49%; }
}

@keyframes a-pelle-idle-flicker {
  0%, 100% { filter: brightness(1); }
  14% { filter: brightness(1.25) contrast(1.2); }
  18% { filter: brightness(0.8); }
  55% { filter: brightness(1.1); }
}

@keyframes a-pelle-idle-scanlines {
  0%, 100% { transform: translateX(-12%) scaleX(0.35); opacity: 0.12; }
  20% { transform: translateX(20%) scaleX(0.75); opacity: 0.45; }
  62% { transform: translateX(-4%) scaleX(1); opacity: 0.24; }
}

@keyframes a-pelle-idle-glitch-left {
  0%, 100% { transform: translate(0); clip-path: inset(15% 0 70% 0); }
  30% { transform: translate(-0.38rem, 0.05rem); clip-path: inset(49% 0 34% 0); }
  34% { transform: translate(0); clip-path: inset(49% 0 34% 0); }
  76% { transform: translate(-0.18rem, -0.05rem); clip-path: inset(79% 0 7% 0); }
}

@keyframes a-pelle-idle-glitch-right {
  0%, 100% { transform: translate(0); clip-path: inset(68% 0 12% 0); }
  42% { transform: translate(0.45rem, -0.04rem); clip-path: inset(28% 0 54% 0); }
  46% { transform: translate(0); clip-path: inset(28% 0 54% 0); }
  88% { transform: translate(0.16rem, 0.07rem); clip-path: inset(5% 0 80% 0); }
}

@keyframes a-pelle-block-noise {
  0%, 100% { transform: translateX(0); opacity: 0; }
  18% { transform: translateX(-0.35rem); opacity: 0.55; }
  25% { transform: translateX(0); opacity: 0; }
  64% { transform: translateX(0.28rem); opacity: 0.4; }
  70% { transform: translateX(0); opacity: 0; }
}

@keyframes a-pelle-block-noise-intense {
  0%, 100% { transform: translateX(0) scaleX(1); opacity: 0; }
  18% { transform: translateX(-1.4rem) scaleX(1.12); opacity: 0.95; }
  36% { transform: translateX(0.85rem) scaleX(0.82); opacity: 0.7; }
  50% { transform: translateX(0); opacity: 0; }
  72% { transform: translateX(1.1rem) scaleX(1.2); opacity: 0.85; }
  83% { transform: translateX(-0.5rem); opacity: 0.3; }
}

@keyframes a-pelle-scanlines {
  0%, 100% { transform: translateX(-35%) scaleX(0.25); }
  45% { transform: translateX(28%) scaleX(1.25); }
  70% { transform: translateX(-12%) scaleX(0.6); }
}

@keyframes a-pelle-glitch-left {
  0%, 100% { transform: translate(0); clip-path: inset(12% 0 66% 0); }
  24% { transform: translate(-1.25rem, 0.18rem) skewX(9deg); clip-path: inset(48% 0 30% 0); }
  51% { transform: translate(0.55rem, -0.2rem) scaleY(1.16); clip-path: inset(76% 0 8% 0); }
  78% { transform: translate(-0.8rem, 0.08rem); clip-path: inset(28% 0 49% 0); }
}

@keyframes a-pelle-glitch-right {
  0%, 100% { transform: translate(0); clip-path: inset(67% 0 10% 0); }
  27% { transform: translate(1.35rem, -0.15rem) skewX(-10deg); clip-path: inset(25% 0 52% 0); }
  54% { transform: translate(-0.5rem, 0.23rem) scaleY(0.82); clip-path: inset(4% 0 76% 0); }
  82% { transform: translate(0.9rem, -0.08rem); clip-path: inset(55% 0 24% 0); }
}
</style>
