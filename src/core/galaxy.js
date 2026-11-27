/* eslint-disable line-comment-position */
/* eslint-disable no-inline-comments */
import { DC } from "./constants";
import { ic5GalaxyRequirements } from "./secret-formula/challenges/infinity-challenges";
import { IC9Annihilation } from "./infinity-challenges";

export const GALAXY_TYPE = {
  NORMAL: 0,
  DISTANT: 1,
  REMOTE: 2
};

class GalaxyRequirement {
  constructor(tier, amount, { cost = null, usesBought = false } = {}) {
    this.tier = tier;
    this.amount = amount;
    this.cost = cost;
    this.usesBought = usesBought;
  }

  get isSatisfied() {
    const dimension = AntimatterDimension(this.tier);
    if (this.cost) return dimension.cost.gte(this.cost);
    const amount = this.usesBought ? dimension.bought : dimension.totalAmount;
    return amount.gte(this.amount);
  }
}

export class Galaxy {
  static get remoteStart() {
    return Decimal.max(800, RealityUpgrade(21).effectOrDefault(0));
  }

  static get requirement() {
    return this.requirementAt(player.galaxies);
  }

  static validateBuyableGalaxies(candidate, currency, minVal) {
    const result = candidate.max(minVal);
    // Keep the existing high-range approximation; exact integer search is bounded to one million Galaxies.
    if (result.gt(1e6) || minVal.gt(1e6) || minVal.neq(minVal.floor())) return result;
    if (currency.gte(this.requirementAt(new Decimal(1e6)).amount)) return result;
    const lastTooExpensive = result.gt(minVal) && this.requirementAt(result.sub(1)).amount.gt(currency);
    const nextAffordable = this.requirementAt(result).amount.lte(currency);
    if (!lastTooExpensive && !nextAffordable) return result;
    const search = bulkBuyBinarySearch(currency, {
      costFunction: x => this.requirementAt(new Decimal(x)).amount,
      cumulative: false,
    }, 0, true);
    return search ? new Decimal(search.quantity).max(minVal) : minVal;
  }

  static remoteBuyableGalaxies(currency, minVal) {
    if (!Decimal.isFinite(currency) || !Decimal.isFinite(minVal) || minVal.lt(0)) return minVal;
    // At extreme magnitudes n - 1 may round to n. In that case checking n itself is conservative.
    const affordable = count => {
      const previous = count.sub(1);
      const index = previous.lt(count) && previous.add(1).eq(count) ? previous : count;
      const requirement = this.requirementAt(index).amount;
      return Decimal.isFinite(requirement) && requirement.gte(0) && requirement.lte(currency);
    };
    let low = minVal;
    let high = minVal.add(1).max(1);
    if (high.eq(low)) high = low.mul(2);
    for (let i = 0; i < 2048 && Decimal.isFinite(high) && high.gt(low); i++) {
      if (!affordable(high)) break;
      low = high;
      high = high.mul(2);
    }
    if (!Decimal.isFinite(high) || high.lte(low) || affordable(high)) return minVal;
    for (let i = 0; i < 2048; i++) {
      const middle = low.add(high).div(2).floor();
      if (middle.lte(low) || middle.gte(high)) break;
      if (affordable(middle)) low = middle;
      else high = middle;
    }
    const candidate = low.floor();
    return candidate.gt(minVal) && affordable(candidate) ? candidate : minVal;
  }

  /**
   * Figure out what galaxy number we can buy up to
   * @param {number} currency Either dim 8 or dim 6, depends on current challenge
   * @returns {number} Max number of galaxies (total)
   */
  static buyableGalaxies(currency, minVal = player.galaxies) {
    const alter = GlyphAlteration.isAdded("power") ? getSecondaryGlyphEffect("powerpow") : DC.D1;
    const dis = Galaxy.costScalingStart;
    const scale = Galaxy.costMult;
    let base = Galaxy.baseCost.sub(Effects.sum(InfinityUpgrade.resetBoost));
    if (InfinityChallenge(6).isCompleted) base = base.sub(1);
    // eslint-disable-next-line max-len
    // Plz no ask how exponential math work i dont know i just code, see https://discord.com/channels/351476683016241162/439241762603663370/1210707188964659230m
    const minV = Galaxy.costScalingStart.min(Galaxy.remoteStart); // Take the smallest of the two values
    if (currency.lt(Galaxy.requirementAt(minV).amount /* Pre exponential/quadratic? */)) {
      const estimate = currency.sub(base).div(scale).floor().add(1);
      return this.validateBuyableGalaxies(estimate, currency, minVal);
    }

    if (currency.lt(Galaxy.requirementAt(Galaxy.remoteStart).amount)) {
      // Quadratic equation https://discord.com/channels/351476683016241162/1131505261903880244/1261706311901511691
      const a = DC.D1;
      const b = scale.add(1).sub(dis.mul(2));
      const c = base.add(dis.pow(2)).sub(dis).sub(scale).sub(currency.div(alter));
      const quad = decimalQuadraticSolution(a, b, c).floor();
      return this.validateBuyableGalaxies(quad, currency, minVal);
    }
    // eslint-disable-next-line multiline-comment-style
    /*
    // Might not be perfect but at this point who gives a shit
      - If we can buy more we will loop a bit at the end to go through till we cant
    const delay = minV;
    const remote = Galaxy.remoteStart;
    const inc = Galaxy.costMult;
    const start = Galaxy.baseCost;
    const A = Decimal.ln(1.008);
    const B = (inc.sub(delay.times(2)).add(3)).div(2);
    const C = Decimal.ln(1.008).pow(2).times(Decimal.pow(1.008, inc.add(3).div(2).add(remote).sub(delay).sub(1)));
    const D = Decimal.ln(1.008).pow(2).times(inc.pow(2).sub(inc.times(2).times(delay))
      .add(inc.times(6)).sub(start.times(4).add(1))).div(4);
    let mzz = C.times(currency);

    const convFunc = m => m.sub(((Decimal.ln(m).pow(2).sub(D)).times(m).sub(C).times(C))
      .div(Decimal.ln(m).pow(2).add(Decimal.ln(m).times(2)).sub(D)));
    while (mzz.sub(convFunc(mzz)).abs().lte(0.05)) {
      mzz = convFunc(mzz);
    }
    let pur = Decimal.ln(mzz).div(A).sub(B).floor();
    let rep = 0;
    while (Galaxy.requirementAt(pur).amount.gt(currency) || rep < 25) {
      if (pur.sub(1).neq(pur)) {
        pur = pur.sub(1);
      } else {
        pur.mag /= 1.001;
        pur.normalize();
      }
      rep++;
    }
    while (this.requirementAt(pur.add(1)).amount.lt(currency) && pur.add(1).neq(pur) || rep < 25) {
      pur = pur.add(1);
      rep++;
    }
    if (rep === 25) {
      // eslint-disable-next-line max-len, no-console
      console.log("Repetitions in remote calculations (line 55-80 of galaxy.js)
        repeated far more than expected, logging.");
    }
    return Decimal.max(pur, player.galaxies);
    */

    if (Galaxy.requirementAt(Decimal.max(1e6, Galaxy.remoteStart)).amount.lte(currency)) {
      return this.remoteBuyableGalaxies(currency, minVal);
    }
    // Ignore BBBS' warning, even though its theoretically quite dangerous
    // We can do this because at most, 1e6 galaxies of dimension would be put into this
    // So at most the output is 1e6, less than its 1e15 max, and for higher we use the above equation
    return new Decimal(bulkBuyBinarySearch(new Decimal(currency), {
      costFunction: x => this.requirementAt(new Decimal(x)).amount,
      cumulative: false,
    }, 0, true).quantity).floor().max(minVal);
  }

  static requirementAt(galaxies) {
    if (InfinityChallenge(5).isRunning) {
      // Galaxy 10 remains visible as the natural boundary. The IC5 goal is
      // reached before its matching AD1 requirement can be met.
      if (galaxies.eq(ic5GalaxyRequirements.length)) {
        return new GalaxyRequirement(1, InfinityChallenge(5).goal);
      }
      const index = Decimal.min(galaxies, ic5GalaxyRequirements.length - 1).toNumber();
      const requirement = ic5GalaxyRequirements[index];
      return new GalaxyRequirement(requirement.tier, requirement.amount);
    }
    // Beyond 1e6 (or further if remote is beyond that) the other effects are so small in changes that it doesn't matter
    // This does technically make it slightly weaker than vanilla, but its so minor you would rarely ever notice, and it
    // allows the inverse to be correct beyond 1e6 without using any really annoying math methods that i dont understand
    const equivGal = Decimal.min(Decimal.max(1e6, Galaxy.remoteStart), galaxies);
    let amount = Galaxy.baseCost.add((equivGal.times(Galaxy.costMult)));
    const type = Galaxy.typeAt(galaxies);

    if (type === GALAXY_TYPE.DISTANT || type === GALAXY_TYPE.REMOTE) {
      const galaxyCostScalingStart = this.costScalingStart;
      const galaxiesAfterDistant = Decimal.clampMin(equivGal.sub(galaxyCostScalingStart).add(1), 0);
      amount = amount.add(Decimal.pow(galaxiesAfterDistant, 2).add(galaxiesAfterDistant));
    }

    if (type === GALAXY_TYPE.REMOTE) {
      amount = amount.times(Decimal.pow(1.002, galaxies.sub(Galaxy.remoteStart.sub(1))));
    }

    amount = amount.sub(Effects.sum(InfinityUpgrade.resetBoost));
    if (InfinityChallenge(6).isCompleted) amount = amount.sub(1);

    if (GlyphAlteration.isAdded("power")) amount = amount.mul(getSecondaryGlyphEffect("powerpow"));

    // Only integer-only, non-Remote formulas can be corrected this way; other formulas can genuinely be fractional.
    if (type !== GALAXY_TYPE.REMOTE && !GlyphAlteration.isAdded("power") && amount.abs().lt(1e12) &&
        equivGal.eq(equivGal.floor()) && Galaxy.costScalingStart.eq(Galaxy.costScalingStart.floor()) &&
        Galaxy.baseCost.eq(Galaxy.baseCost.floor()) && Galaxy.costMult.eq(Galaxy.costMult.floor()) &&
        Effects.sum(InfinityUpgrade.resetBoost).eq(Effects.sum(InfinityUpgrade.resetBoost).floor())) {
      amount = amount.round();
    }

    amount = Decimal.floor(amount);
    const tier = Galaxy.requiredTier;
    return new GalaxyRequirement(tier, amount, { usesBought: InfinityChallenge(11).isRunning });
  }

  static get costMult() {
    if (InfinityChallenge(3).isRunning) return DC.D50;
    const baseScaling = (NormalChallenge(12).isRunning ? 90 : 60) - InfinityChallenge(3).reward.effectOrDefault(0);
    // TS42 is a flat reduction, not a cap. This lets it stack with the IC3 reward.
    const ts42Reduction = TimeStudy(42).isBought ? 8 : 0;
    return new Decimal(baseScaling - ts42Reduction);
  }

  static get baseCost() {
    if (InfinityChallenge(3).isRunning) return DC.D70;
    return NormalChallenge(12).isRunning ? DC.D99 : DC.D80;
  }

  static get requiredTier() {
    return NormalChallenge(12).isRunning ? 6 : 8;
  }

  static get canBeBought() {
    if (EternityChallenge(6).isRunning && !Enslaved.isRunning) return false;
    if (NormalChallenge(8).isRunning) {
      return false;
    }
    // IC9 Galaxies are awarded exclusively by the manual Annihilate conversion.
    if (InfinityChallenge(9).isRunning) return false;
    if (InfinityChallenge(2).isRunning && player.galaxies.gte(1)) return false;
    if (InfinityChallenge(5).isRunning && player.galaxies.gte(ic5GalaxyRequirements.length + 1)) return false;
    if (player.records.thisInfinity.maxAM.gt(Player.infinityGoal) &&
       (!player.break || Player.isInAntimatterChallenge)) return false;
    return true;
  }

  static get canBulkBuy() {
    return !InfinityChallenge(4).isRunning && !InfinityChallenge(5).isRunning &&
      BreakInfinityUpgrade.galaxyBulk.isBought;
  }

  static get lockText() {
    if (this.canBeBought) return null;
    if (EternityChallenge(6).isRunning) return "Locked (Eternity Challenge 6)";
    if (InfinityChallenge(2).isRunning) return "Locked (Infinity Challenge 2: 1 Galaxy limit)";
    if (InfinityChallenge(5).isRunning && player.galaxies.gte(ic5GalaxyRequirements.length + 1)) {
      return "Locked (IC5 maximum Galaxy reached)";
    }
    if (InfinityChallenge(9).isRunning) return "Locked (IC9: use Annihilate)";
    if (InfinityChallenge(1).isRunning) return "Locked (Infinity Challenge 1)";
    if (NormalChallenge(8).isRunning) return "Locked (Normal Challenge 8)";
    return null;
  }

  static get costScalingStart() {
    if (EternityChallenge(5).isRunning) return DC.D0;
    return DC.E2.plusEffectsOf(
      TimeStudy(223),
      TimeStudy(224),
      TimeStudy(302),
      EternityChallenge(5).reward
    ).add(GlyphInfo.power.sacrificeInfo.effect());
  }

  static get type() {
    return this.typeAt(player.galaxies);
  }

  static typeAt(galaxies) {
    if (galaxies.gte(Galaxy.remoteStart)) {
      return GALAXY_TYPE.REMOTE;
    }
    if (galaxies.gte(this.costScalingStart)) {
      return GALAXY_TYPE.DISTANT;
    }
    return GALAXY_TYPE.NORMAL;
  }
}

export function galaxyReset() {
  EventHub.dispatch(GAME_EVENT.GALAXY_RESET_BEFORE);
  player.galaxies = player.galaxies.add(1);
  if (NormalChallenge(5).isRunning) {
    player.chall5Sacrifices = 0;
    player.chall5Pow = DC.D1;
  }
  if (InfinityChallenge(5).isRunning || !Achievement(143).isUnlocked ||
    (Pelle.isDoomed && !PelleUpgrade.galaxyNoResetDimboost.canBeApplied)) {
    player.dimensionBoosts = DC.D0;
  }
  softReset(0);
  if (Notations.current === Notation.emoji) player.requirementChecks.permanent.emojiGalaxies =
  player.requirementChecks.permanent.emojiGalaxies.add(1);
  // This is specifically reset here because the check is actually per-galaxy and not per-infinity
  player.requirementChecks.infinity.noSacrifice = true;
  EventHub.dispatch(GAME_EVENT.GALAXY_RESET_AFTER);
}

export function ic9Annihilate() {
  if (!IC9Annihilation.canAnnihilate) return false;

  const continuum = IC9Annihilation.continuumValue;
  const galaxies = IC9Annihilation.galaxyCountForContinuum(continuum);
  if (galaxies.lte(player.galaxies)) return false;

  player.challenge.infinity.ic9PreviousContinuum = continuum;
  IC9Annihilation.captureResidualImbalance();
  IC9Annihilation.divideCurrencies();
  // GalaxyReset() adds one; set the pre-reset count so fractional IC9 Galaxy credit survives the reset.
  player.galaxies = galaxies.sub(1);
  galaxyReset();
  // Galaxy reset initializes Antimatter but not Matter. Keep both resources able to restart;
  // the prior imbalance is retained separately as the IC9 production exponent.
  Currency.matter.bumpTo(Currency.antimatter.value);
  return true;
}

export function manualRequestGalaxyReset(bulk) {
  if (!Galaxy.canBeBought || !Galaxy.requirement.isSatisfied) return;
  if (GameEnd.creditsEverClosed) return;
  if (RealityUpgrade(7).isLockingMechanics && player.galaxies.gt(0)) {
    RealityUpgrade(7).tryShowWarningModal();
    return;
  }
  if (player.options.confirmations.antimatterGalaxy) {
    Modal.antimatterGalaxy.show({
      bulk: bulk && Galaxy.canBulkBuy
    });
    return;
  }
  requestGalaxyReset(bulk);
}

// All galaxy reset requests, both automatic and manual, eventually go through this function; therefore it suffices
// to restrict galaxy count for RUPG7's requirement here and nowhere else
export function requestGalaxyReset(bulk, limit = Number.MAX_VALUE) {
  const challengeLimit = NormalChallenge(8).isRunning ? DC.D0 : InfinityChallenge(2).isRunning ? DC.D1 : limit;
  const restrictedLimit = RealityUpgrade(7).isLockingMechanics ? DC.D1 : challengeLimit;
  if (Galaxy.canBulkBuy && bulk) {
    return maxBuyGalaxies(restrictedLimit);
  }
  if (player.galaxies.gte(restrictedLimit) || !Galaxy.canBeBought || !Galaxy.requirement.isSatisfied) return false;
  Tutorial.turnOffEffect(TUTORIAL_STATE.GALAXY);
  galaxyReset();
  return true;
}

function maxBuyGalaxies(limit = DC.BEMAX) {
  if (player.galaxies.gte(limit) || !Galaxy.canBeBought || !Galaxy.requirement.isSatisfied) return false;
  // Check for ability to buy one galaxy (which is pretty efficient)
  const req = Galaxy.requirement;
  if (!req.isSatisfied) return false;
  const dim = AntimatterDimension(req.tier);
  const dimensionAmount = req.usesBought ? dim.bought : dim.totalAmount;
  if (Galaxy.buyableGalaxies(dimensionAmount).lte(player.galaxies)) return false;
  const newGalaxies = Decimal.min(
    Galaxy.buyableGalaxies(dimensionAmount), limit);
  const beforeReset = newGalaxies.sub(1);
  if (!beforeReset.add(1).eq(newGalaxies)) return false;
  const boughtGalaxies = newGalaxies.sub(player.galaxies);
  if (Notations.current === Notation.emoji) {
    player.requirementChecks.permanent.emojiGalaxies = player.requirementChecks.permanent.emojiGalaxies
      .add(newGalaxies.sub(player.galaxies));
  }
  // Galaxy count is incremented by galaxyReset(), so add one less than we should:
  player.galaxies = beforeReset;
  galaxyReset();
  if (Enslaved.isRunning && player.galaxies.gt(1)) EnslavedProgress.c10.giveProgress();
  Tutorial.turnOffEffect(TUTORIAL_STATE.GALAXY);
  return true;
}
