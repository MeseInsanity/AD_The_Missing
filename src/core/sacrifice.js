import { DC } from "./constants";

export class Sacrifice {
  static get hasImprovedFormula() {
    return InfinityChallenge(2).isCompleted || InfinityChallenge(2).isRunning;
  }

  // This is tied to the "buying an 8th dimension" achievement in order to hide it from new players before they reach
  // sacrifice for the first time.
  static get isVisible() {
    return Achievement(18).isUnlocked || PlayerProgress.realityUnlocked();
  }

  static get canSacrifice() {
    const requiredBoosts = 5;
    return !InfinityChallenge(9).isRunning && !InfinityChallenge(11).isRunning &&
      DimBoost.purchasedBoosts.gte(requiredBoosts) &&
      !EternityChallenge(3).isRunning && this.nextBoost.gt(1) &&
      AntimatterDimension(8).totalAmount.gt(0) && Currency.antimatter.lt(Player.infinityLimit) &&
      !Enslaved.isRunning;
  }

  static get disabledCondition() {
    if (InfinityChallenge(9).isRunning) return "Disabled in Infinity Challenge 9";
    if (InfinityChallenge(11).isRunning) return "Infinity Challenge 11";
    if (NormalChallenge(12).isRunning) return "8th Dimensions are disabled";
    if (EternityChallenge(3).isRunning) return "Eternity Challenge 3";
    const requiredBoosts = 5;
    if (DimBoost.purchasedBoosts.lt(requiredBoosts)) {
      return `Requires ${formatInt(requiredBoosts)} Dimension Boosts`;
    }
    if (AntimatterDimension(8).totalAmount.eq(0)) return "No 8th Antimatter Dimensions";
    if (this.nextBoost.lte(1)) return `${formatX(1)} multiplier`;
    if (Player.isInAntimatterChallenge) return "Challenge goal reached";
    return "Need to Crunch";
  }

  static getSacrificeDescription(changes) {
    const f = (name, condition) => (name in changes ? changes[name] : condition);
    let factor = 2;
    let places = 1;
    let base = `(log₁₀(AD1)/${formatInt(10)})`;
    if (f("InfinityChallenge2isCompleted", this.hasImprovedFormula)) {
      factor = 1 / 120;
      places = 3;
      base = "AD1";
    }

    const exponent = (1 +
      (f("Achievement32", Achievement(32).isEffectActive) ? Achievement(32).config.effect : 0) +
      (f("Achievement57", Achievement(57).isEffectActive) ? Achievement(57).config.effect : 0)
    ) * (1 +
      (f("Achievement88", Achievement(88).isEffectActive) ? Achievement(88).config.effect : 0) +
      (f("TimeStudy228", TimeStudy(228).isEffectActive) ? TimeStudy(228).config.effect : 0)
    ) * factor;
    return base + (exponent === 1 ? "" : formatPow(exponent, places, places));
  }

  // The code path for calculating the sacrifice exponent is pretty convoluted, but needs to be structured this way
  // in order to mostly replicate old pre-Reality behavior. There are two key things to note in how sacrifice behaves
  // which are not immediately apparent here; IC2 changes the formula by getting rid of a log10 (and therefore makes
  // sacrifice significantly stronger despite the much smaller exponent) and pre-Reality behavior assumed that the
  // player would already have ach32/57 by the time they complete IC2. As Reality resets achievements, we had to
  // assume that all things boosting sacrifice can be gotten independently, which resulted in some odd effect stacking.
  static get sacrificeExponent() {
    let base;
    // Pre-Reality this was 100; having ach32/57 results in 1.2x, which is brought back in line by changing to 120
    if (this.hasImprovedFormula) base = DC.D1.div(120);
    else base = DC.D2;

    // All the factors which go into the multiplier have to combine this way in order to replicate legacy behavior
    const preIC2 = Effects.sum(Achievement(32), Achievement(57)).add(1);
    const postIC2 = Effects.sum(Achievement(88), TimeStudy(228)).add(1);
    const triad = TimeStudy(304).effectOrDefault(1);

    return base.mul(preIC2).mul(postIC2).mul(triad);
  }

  static get nextBoost() {
    return this.nextTotalBoost.div(this.totalBoost);
  }

  static get nextTotalBoost() {
    return this.totalBoostFor(player.sacrificed.plus(AntimatterDimension(1).amount));
  }

  static totalBoostFor(sacrificedDimensions) {
    if (sacrificedDimensions.eq(0)) return DC.D1;
    const sacrificed = sacrificedDimensions.clampMin(1);
    const effectiveSacrificed = sacrificed.times(EternityUpgrade.theoremSacrifice.effectOrDefault(1));
    let prePowerSacrificeMult;
    if (this.hasImprovedFormula) {
      prePowerSacrificeMult = AntimatterDimension(1).amount.plus(effectiveSacrificed)
        .dividedBy(effectiveSacrificed);
    } else {
      prePowerSacrificeMult = new Decimal(
        AntimatterDimension(1).amount.plus(effectiveSacrificed).max(1).log10().div(10)
          .div(Decimal.max(effectiveSacrificed.max(1).log10().div(10), 1))
      );
    }

    let tickspeedSacrifice = Effects.product(
      InfinityUpgrade.currentInfinityTickspeedSacrifice,
      InfinityUpgrade.currentInfinityTickspeedSacrifice.chargedEffect
    );
    tickspeedSacrifice = tickspeedSacrifice.timesEffectOf(BreakInfinityUpgrade.previousAMSacrifice);
    if (NormalChallenge.isRuleBreaking) tickspeedSacrifice = tickspeedSacrifice.pow(DC.D0_5);
    let prePowerBoost;

    if (this.hasImprovedFormula) {
      prePowerBoost = effectiveSacrificed.times(tickspeedSacrifice);
    } else {
      // This is equivalent to applying Total Tickspeed to AD1 when sacrificing: it contributes log10(Tickspeed)
      // before the pre-IC2 logarithm, rather than applying Tickspeed directly to the finished Sacrifice multiplier.
      prePowerBoost = effectiveSacrificed.max(1).times(tickspeedSacrifice).log10().div(10);
    }

    return prePowerBoost.clampMin(1).pow(this.sacrificeExponent).powEffectOf(InfinityChallenge(12).reward);
  }

  static get totalBoost() {
    return this.totalBoostFor(player.sacrificed);
  }

  static get reflowInput() {
    return this.totalBoost.div(DC.E10).clampMin(1);
  }

  static get softcappedReflowInput() {
    const input = this.reflowInput;
    if (input.gt("1e100000")) {
      const logInput = input.log10().min(1e15);
      const logOutput = logInput.sub(100000).times((1e9 - 100000) / (1e15 - 100000)).add(100000);
      return Decimal.pow(10, logOutput);
    }
    return input;
  }

  static reflowFactor(rate, capInput = false) {
    if (rate.eq(0)) return DC.D1;
    return (capInput ? this.softcappedReflowInput : this.reflowInput).pow(rate);
  }

  static get reflowDrainMultiplier() {
    const upgrade = BreakInfinityUpgrade.bestIPminAmp;
    if (!upgrade.isBought) return DC.D1;
    const rate = upgrade.config.sacrificeDrainRate;
    return this.reflowFactor(typeof rate === "function" ? rate() : (rate ?? DC.D0));
  }

  static get reflowMultiplier() {
    return this.reflowMultiplierFor(4);
  }

  static reflowMultiplierFor(tier, hasStudy = TimeStudy(72).canBeApplied) {
    const upgrade = BreakInfinityUpgrade.bestIPminAmp;
    if (!upgrade.isBought) return DC.D1;
    const configRate = upgrade.config.id4ReflowRate;
    const rate = typeof configRate === "function" ? configRate() : (configRate ?? DC.D0);
    if (tier === 4) return this.reflowFactor(hasStudy ? rate.times(0.9) : rate, true);
    if (tier === 8 && hasStudy) return this.reflowFactor(rate.times(0.2), true);
    return DC.D1;
  }
}

export function sacrificeReset() {
  if (!Sacrifice.canSacrifice) return false;
  if ((!player.break || (!InfinityChallenge.isRunning && NormalChallenge.isRunning)) &&
    Currency.antimatter.gt(DC.NUMMAX)) return false;
  EventHub.dispatch(GAME_EVENT.SACRIFICE_RESET_BEFORE);
  const nextBoost = Sacrifice.nextBoost;
  player.sacrificed = player.sacrificed.plus(AntimatterDimension(1).amount);
  if (NormalChallenge(5).isRunning) {
    player.chall5Pow = DC.D0;
    player.chall5Sacrifices = (player.chall5Sacrifices ?? 0) + 1;
  }
  const isAch118Unlocked = Achievement(127).canBeApplied;
  if (!isAch118Unlocked) {
    AntimatterDimensions.resetAmountUpToTier(7);
  }
  player.requirementChecks.infinity.noSacrifice = false;
  EventHub.dispatch(GAME_EVENT.SACRIFICE_RESET_AFTER);
  return true;
}

export function sacrificeBtnClick() {
  if (!Sacrifice.isVisible || !Sacrifice.canSacrifice) return;
  if (player.options.confirmations.sacrifice) {
    Modal.sacrifice.show();
  } else {
    sacrificeReset();
  }
}
