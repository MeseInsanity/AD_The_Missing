import { effectivePurchasedReplicantiGalaxies, effectiveReplicantiGalaxies, galaxyStrengthMultiplier } from "../../../galaxy-strength";
import { DC } from "../../../constants";
import { Fragments } from "../../fragments";

const IP_TIME_STUDY_POWER = 4;
const TS41_GALAXY_MULT = 1.4;
const TS141_BASE_MULT = new Decimal("1e180");
const jStudyUnlocked = (study, challenge) => TimeStudy(study).isBought ||
  EternityChallenge(challenge).completions > 0 || Boolean(Perk[`bypassEC${challenge}Lock`]?.isBought);

const thisInfinityMult = thisInfinity => {
  // All "this inf time" or "best inf time" mults are * 10
  const scaledInfinity = thisInfinity.times(10).add(1);
  const cappedInfinity = Decimal.min(Decimal.pow(scaledInfinity, 0.125), 500);
  return DC.D15.pow(Decimal.log10(scaledInfinity).times(cappedInfinity)).pow(IP_TIME_STUDY_POWER);
};
const passiveIPMult = () => {
  const isEffarigLimited = Effarig.isRunning && Effarig.currentStage === EFFARIG_STAGES.ETERNITY;
  const normalValue = Perk.studyPassive.isBought ? 1e50 : 1e25;
  const baseValue = isEffarigLimited
    ? Math.min(normalValue, Effarig.eternityCap.toNumber())
    : normalValue;
  return Decimal.pow(baseValue, IP_TIME_STUDY_POWER);
};


/**
 * List of time study specifications and attributes
 * {
 *  @property {Number} id                   Numerical ID shown for each time study in code and in-game
 *  @property {Number} cost                 Amount of available time theorems required to purchase
 *  @property {Number} STcost               Amount of available space theorems required to purchase if needed
 *  @property {Object[]} requirement   Array of Numbers or functions which are checked to determine purchasability
 *  @property {Number} reqType              Number specified by enum in TS_REQUIREMENT_TYPE for requirement behavior
 *  @property {Number[]} requiresST    Array of Numbers indicating which other studies will cause this particular
 *    study to also cost space theorems - in all cases this applies if ANY in the array are bought
 *  @property {function: @return String} description  Text to be shown in-game for the time study's effects
 *  @property {function: @return Number} effect       Numerical value for the effects of a study
 *  @property {String[]} cap     Hard-coded cap for studies which don't scale forever
 *  @property {String} formatEffect   Formatting function for effects, if the default formatting isn't appropriate
 * }
 */
export const normalTimeStudies = [
  {
    id: 11,
    cost: DC.D1,
    // All requirements of an empty array will always evaluate to true, so this study is always purchasable
    requirement: [],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Tickspeed affects 1st Time Dimension with reduced effect",
    effect: () => {
      const tickspeed = Tickspeed.current.dividedBy(1000);
      const firstPart = tickspeed.pow(0.005).times(0.95);
      const secondPart = tickspeed.pow(0.0003).times(0.05);
      return firstPart.plus(secondPart).reciprocate();
    },
    cap: DC.E2500,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 21,
    cost: DC.D3,
    requirement: [11],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => {
      const source = Fragments.hasCondensateMilestone("infiniteResonance")
        ? "Effective Replicanti" : "Replicanti";
      return `Improve Replicanti multiplier formula to
        (log2(x)${formatPow(2)})+${source}${formatPow(0.032, 3, 3)}`;
    },
    effect: () => (Fragments.hasCondensateMilestone("infiniteResonance")
      ? Fragments.effectiveReplicanti : Replicanti.amount).pow(0.032),
    // This is a special case because the study itself is *added* to the existing formula, but it makes more sense
    // to display a multiplicative increase just like every other study. We need to do the calculation in here in order
    // to properly show only the effect of this study and nothing else
    formatEffect: value => {
      const oldVal = Decimal.pow(Decimal.log2(Fragments.effectiveReplicanti.clampMin(1)), 2).clampMin(1);
      const newVal = oldVal.plus(value);
      return formatX(newVal.div(oldVal).clampMin(1), 2, 2);
    }
  },
  {
    id: 22,
    cost: DC.D2,
    requirement: [11],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `You gain Replicanti ${formatInt(3)} times faster`,
    effect: 3
  },
  {
    id: 34,
    cost: DC.D2,
    requirement: [21],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Time Shards delay Replicanti slowdown",
    effect: () => {
      const logTimeShards = Currency.timeShards.value.max(1).log2();
      const progress = logTimeShards.div(8192).clamp(0, 1).toNumber();
      return 8 ** Math.sqrt(progress);
    },
    formatEffect: value => formatX(value, 2, 2)
  },
  {
    id: 31,
    cost: DC.D3,
    requirement: [21],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `Powers up multipliers that are based on your Infinities (Bonuses${formatPow(4)})${
      Fragments.hasCondensateMilestone("infinityErosion") ? "; effective Infinities are boosted by Condensate" : ""}`,
    effect: 4
  },
  {
    id: 32,
    cost: DC.D2,
    requirement: [22],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: `You gain more Infinities based on Dimension Boosts`,
    effect: () => Decimal.max(DimBoost.totalBoosts, 1),
    formatEffect: value => formatX(value, 2)
  },
  {
    id: 33,
    cost: DC.D2,
    requirement: [22],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Replicanti slowdown start is squared",
    effect: 2,
    formatEffect: value => `^${formatInt(value)}`,
    hideEffect: true
  },
  {
    id: 41,
    cost: DC.D4,
    requirement: [31],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `Galaxies boost IP by ${formatX(TS41_GALAXY_MULT, 1, 1)} each${
      Fragments.hasCondensateMilestone("galaxyErosion")
        ? "; preferred paths add Galaxies based on Condensate Milestones" : ""}`,
    effect: () => {
      const counts = [new Decimal(player.galaxies), Replicanti.galaxies.total, player.dilation.totalTachyonGalaxies];
      let total = counts.reduce((sum, count) => sum.add(count), DC.D0);
      if (Fragments.hasCondensateMilestone("galaxyErosion")) {
        const milestones = Fragments.attainedCondensateMilestones;
        const multiplier = Decimal.max(Math.log10(2), milestones.div(12).add(1).log10());
        for (const path of TimeStudy.preferredPaths.dimension.path) {
          const count = counts[path - 1];
          if (count?.gt(0)) total = total.add(count.times(multiplier));
        }
      }
      return Decimal.pow(TS41_GALAXY_MULT, total);
    },
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 42,
    cost: new Decimal(6),
    requirement: [32],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `Increment of Antimatter Galaxy requirement is reduced by ${formatInt(8)}`,
    effect: 52
  },
  {
    id: 51,
    cost: DC.D3,
    requirement: [41, 42],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `You gain ${formatX(1e50)} more Infinity Points`,
    effect: 1e50
  },
  {
    id: 61,
    cost: DC.D3,
    requirement: [51],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `You gain ${formatX(15)} more Eternity Points`,
    effect: 15
  },
  {
    id: 62,
    displayId: "41j",
    unlocked: () => jStudyUnlocked(62, 5),
    cost: DC.D3,
    requirement: [42, () => Perk.bypassEC5Lock.isBought || EternityChallenge(5).completions > 0],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Replicanti grows faster based on your Decayed Fragments",
    effect: () => Fragments.decayedAmount.log2().div(3).clampMin(1).log2().div(3).add(1),
    formatEffect: value => formatX(value, 2, 2)
  },
  {
    id: 71,
    cost: DC.D4,
    requirement: [61, () => Perk.studyECRequirement.isBought || !EternityChallenge(12).isUnlocked],
    reqType: TS_REQUIREMENT_TYPE.DIMENSION_PATH,
    description: "Dimensional Sacrifice affects all other Antimatter Dimensions with reduced effect",
    effect: () => Sacrifice.totalBoost.pow(0.25).clampMin(1),
    cap: DC.E210000,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 72,
    cost: new Decimal(6),
    requirement: [61,
      () => Perk.studyECRequirement.isBought ||
        (!EternityChallenge(11).isUnlocked && !EternityChallenge(12).isUnlocked)],
    reqType: TS_REQUIREMENT_TYPE.DIMENSION_PATH,
    description: "Power Partition also strengthens 8th Infinity Dimension, with a reduced effect on 4th",
    effect: () => Sacrifice.reflowMultiplierFor(8, true),
    formatEffect: value => `ID4: ${formatX(Sacrifice.reflowMultiplierFor(4, true), 2, 2)}, ID8: ${formatX(value, 2, 2)}`
  },
  {
    id: 73,
    cost: DC.D5,
    requirement: [61, () => Perk.studyECRequirement.isBought || !EternityChallenge(11).isUnlocked],
    reqType: TS_REQUIREMENT_TYPE.DIMENSION_PATH,
    description: "Dimensional Sacrifice affects 3rd Time Dimension with greatly reduced effect",
    effect: () => Sacrifice.totalBoost.pow(0.005).clampMin(1),
    cap: DC.E1300,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 81,
    cost: DC.D4,
    requirement: [71],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `Base Dimension Boost power becomes ${formatX(10)}`,
    effect: 10
  },
  {
    id: 82,
    cost: new Decimal(6),
    requirement: [72],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Dimension Boosts affect Infinity Dimensions",
    effect: () => DC.D1_0000109.pow(Decimal.pow(DimBoost.totalBoosts, 2)),
    cap: DC.E1E7,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 83,
    cost: DC.D5,
    requirement: [73],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Dimension Boost multiplier based on tick upgrades gained from TDs",
    effect: () => DC.D1_0004.pow(player.totalTickGained),
    cap: DC.E30,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 91,
    cost: DC.D4,
    requirement: [81],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Antimatter Dimension multiplier based on time spent in this Eternity",
    effect: () => Decimal.pow10(Decimal.min(Time.thisEternity.totalMinutes, 20).times(15)),
    cap: DC.E300,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 92,
    cost: DC.D5,
    requirement: [82],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Infinity Dimension multiplier based on fastest Eternity time",
    effect: () => DC.D2.pow(new Decimal(60).div(Decimal.max(Time.bestEternity.totalSeconds, 2))),
    cap: DC.C2P30,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 93,
    cost: new Decimal(7),
    requirement: [83],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Time Dimension multiplier based on tick upgrades gained",
    effect: () => Decimal.pow(player.totalTickGained, 0.25).clampMin(1),
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 101,
    cost: DC.D4,
    requirement: [91],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => (Fragments.hasCondensateMilestone("antimatterResonance")
      ? "Antimatter Dimension multiplier equal to Effective Replicanti"
      : "Antimatter Dimension multiplier equal to Replicanti amount"),
    effect: () => Decimal.max(Fragments.hasCondensateMilestone("antimatterResonance")
      ? Fragments.effectiveReplicanti : Replicanti.amount, 1),
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 102,
    cost: new Decimal(6),
    requirement: [92],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => (Fragments.hasCondensateMilestone("replicantiErosion")
      ? "Purchased Replicanti Galaxies, affected by Galaxy strength, boost Replicanti multiplier"
      : "Replicanti Galaxies boost Replicanti multiplier"),
    effect: () => DC.D5.pow(Fragments.hasCondensateMilestone("replicantiErosion")
      ? effectivePurchasedReplicantiGalaxies().times(galaxyStrengthMultiplier()) : player.replicanti.galaxies),
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 103,
    cost: new Decimal(6),
    requirement: [93],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => (Fragments.hasCondensateMilestone("temporalConstellation")
      ? "Time Dimension multiplier equal to Replicanti Galaxies strengthened by Galaxy power"
      : "Time Dimension multiplier equal to Replicanti Galaxy amount"),
    effect: () => Decimal.max(Fragments.hasCondensateMilestone("temporalConstellation")
      ? effectiveReplicantiGalaxies().times(galaxyStrengthMultiplier()) : Replicanti.galaxies.total, 1),
    formatEffect: value => formatX(value, 2, 2)
  },
  {
    id: 111,
    cost: new Decimal(12),
    requirement: [101, 102, 103],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => (Achievement(123).canBeApplied
      ? `Make the Infinity Point formula better log(x)/${formatFloat(307.8, 1)} ➜ log(x)/${formatInt(285)}`
      : `Make the Infinity Point formula better log(x)/${formatInt(308)} ➜ log(x)/${formatInt(285)}`),
    effect: 285
  },
  {
    id: 112,
    displayId: "13j",
    unlocked: () => jStudyUnlocked(112, 2),
    cost: DC.D8,
    requirement: [73, () => jStudyUnlocked(112, 2)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Time Shard requirement for Free Tickspeed upgrades is reduced by Condensation Theory",
    effect: 1,
    hideEffect: true
  },
  {
    id: 113,
    displayId: "12j",
    unlocked: () => jStudyUnlocked(113, 1),
    cost: DC.D8,
    requirement: [72, () => jStudyUnlocked(113, 1)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Infinity Power conversion rate is multiplied based on Refined Translation",
    effect: () => Fragments.infinityConversionJMultiplier,
    formatEffect: value => formatX(value, 3, 3)
  },
  {
    id: 114,
    displayId: "11j",
    unlocked: () => jStudyUnlocked(114, 3),
    cost: DC.D8,
    requirement: [71, () => jStudyUnlocked(114, 3)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Antimatter Galaxies bought with 8th Antimatter Dimensions are strengthened by Galactic Threshold",
    effect: 1,
    hideEffect: true
  },
  {
    id: 121,
    cost: new Decimal(9),
    STCost: 2,
    requirement: [111],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [122, 123],
    description: () => (Perk.studyActiveEP.isBought
      ? `You gain ${formatX(50)} more Eternity Points`
      : `You gain more EP based on how fast your last ten Eternities
      were${PlayerProgress.realityUnlocked() ? " (real time)" : ""}`),
    effect: () => (Perk.studyActiveEP.isBought
      ? new Decimal(50)
      : new Decimal(250).div(Player.averageRealTimePerEternity).min(50).max(1)),
    formatEffect: value => (Perk.studyActiveEP.isBought ? undefined : formatX(value, 1, 1)),
    cap: 50
  },
  {
    id: 122,
    cost: new Decimal(9),
    STCost: 2,
    requirement: [111],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [121, 123],
    description: () => (Perk.studyPassive.isBought
      ? `You gain ${formatX(50)} more Eternity Points`
      : `You gain ${formatX(35)} more Eternity Points`),
    effect: () => (Perk.studyPassive.isBought ? 50 : 35)
  },
  {
    id: 123,
    cost: new Decimal(9),
    STCost: 2,
    requirement: [111],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [121, 122],
    description: "You gain more Eternity Points based on time spent this Eternity",
    effect: () => {
      const perkEffect = TimeSpan.fromMinutes(Perk.studyIdleEP.effectOrDefault(0));
      const totalSeconds = Time.thisEternity.plus(perkEffect).totalSeconds;
      return Decimal.pow(totalSeconds.times(1.39), 0.5);
    },
    formatEffect: value => formatX(value, 1, 1)
  },
  {
    id: 131,
    cost: DC.D5,
    STCost: 8,
    requirement: [121],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [132, 133],
    description: () => (Achievement(138).isUnlocked
      ? `You can get ${formatPercents(0.5 * (Fragments.hasCondensateMilestone("activeErosion") ? Fragments.paceErosionMultiplier : 1))} more Replicanti Galaxies`
      : `Automatic Replicanti Galaxies are disabled, but you can get ${formatPercents(0.5 * (Fragments.hasCondensateMilestone("activeErosion") ? Fragments.paceErosionMultiplier : 1))} more`),
    effect: () => Decimal.floor(player.replicanti.boughtGalaxyCap.div(2).times(
      Fragments.hasCondensateMilestone("activeErosion") ? Fragments.paceErosionMultiplier : 1))
  },
  {
    id: 132,
    cost: DC.D5,
    STCost: 8,
    requirement: [122],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [131, 133],
    description: () => (Pelle.isDoomed
      ? `Replicanti Galaxies are ${formatPercents(0.4 * (Fragments.hasCondensateMilestone("passiveErosion") ? Fragments.paceErosionMultiplier : 1))} stronger`
      : `Replicanti Galaxies are ${formatPercents(0.4 * (Fragments.hasCondensateMilestone("passiveErosion") ? Fragments.paceErosionMultiplier : 1))} stronger and Replicanti are
        ${formatX((Perk.studyPassive.isBought ? 3 : 1.5) * (Fragments.hasCondensateMilestone("passiveErosion") ? Fragments.paceErosionMultiplier : 1), 2, 2)} faster`),
    effect: () => 0.4 * (Fragments.hasCondensateMilestone("passiveErosion") ? Fragments.paceErosionMultiplier : 1)
  },
  {
    id: 133,
    cost: DC.D5,
    STCost: 8,
    requirement: [123],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [131, 132],
    description: () => (Achievement(138).isUnlocked
      ? `Replicanti Galaxies are ${formatPercents(0.5 * (Fragments.hasCondensateMilestone("idleErosion") ? Fragments.paceErosionMultiplier : 1))} stronger`
      : `Replicanti are ${formatX(10)} slower until ${format(Number.MAX_VALUE, 2)}` +
    `, but Replicanti Galaxies are ${formatPercents(0.5 * (Fragments.hasCondensateMilestone("idleErosion") ? Fragments.paceErosionMultiplier : 1))} stronger`),
    effect: () => 0.5 * (Fragments.hasCondensateMilestone("idleErosion") ? Fragments.paceErosionMultiplier : 1)
  },
  {
    id: 141,
    cost: DC.D4,
    STCost: 2,
    requirement: [131],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [142, 143],
    description: () => (Perk.studyActiveEP.isBought
      ? `You gain ${formatX(TS141_BASE_MULT)} more Infinity Points`
      : "Multiplier to Infinity Points, which decays over this Infinity"),
    effect: () => (Perk.studyActiveEP.isBought
      ? TS141_BASE_MULT
      : TS141_BASE_MULT.divide(thisInfinityMult(Time.thisInfinity.totalSeconds)).clampMin(1)),
    formatEffect: value => (Perk.studyActiveEP.isBought ? undefined : formatX(value, 2, 1))
  },
  {
    id: 142,
    cost: DC.D4,
    STCost: 2,
    requirement: [132],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [141, 143],
    description: () => `You gain ${formatX(passiveIPMult())} more Infinity Points`,
    effect: passiveIPMult,
    cap: () => (Effarig.eternityCap === undefined ? undefined : Effarig.eternityCap.pow(IP_TIME_STUDY_POWER))
  },
  {
    id: 143,
    cost: DC.D4,
    STCost: 2,
    requirement: [133],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [141, 142],
    description: "Multiplier to Infinity Points, which increases over this Infinity",
    effect: () => {
      const perkEffect = TimeSpan.fromMinutes(Perk.studyIdleEP.effectOrDefault(0));
      const totalSeconds = Time.thisInfinity.plus(perkEffect).totalSeconds;
      return thisInfinityMult(totalSeconds);
    },
    formatEffect: value => formatX(value, 2, 1),
    cap: () => (Effarig.eternityCap === undefined ? undefined : Effarig.eternityCap.pow(IP_TIME_STUDY_POWER))
  },
  {
    id: 151,
    cost: new Decimal(8),
    requirement: [141, 142, 143],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `${formatX(1e4)} multiplier on all Time Dimensions`,
    effect: 1e4
  },
  {
    id: 152,
    displayId: "21j",
    unlocked: () => jStudyUnlocked(152, 6),
    cost: new Decimal(16),
    requirement: [131, () => jStudyUnlocked(152, 6)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Fragment's Replicanti effect softcap is 75% weaker, but Fragment Decay lasts 2500 times shorter",
    effect: 0.25,
    hideEffect: true
  },
  {
    id: 153,
    displayId: "22j",
    unlocked: () => jStudyUnlocked(153, 8),
    cost: new Decimal(16),
    requirement: [122, () => jStudyUnlocked(153, 8)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Fragment's Replicanti effect softcap is halved",
    effect: 0.5,
    hideEffect: true
  },
  {
    id: 154,
    displayId: "23j",
    unlocked: () => jStudyUnlocked(154, 4),
    cost: new Decimal(16),
    requirement: [143, () => jStudyUnlocked(154, 4)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Fragment's Replicanti effect softcap starts later over this Eternity",
    effect: () => 16 ** Time.thisEternity.totalSeconds.div(8 * 60 * 60).clamp(0, 1).toNumber(),
    formatEffect: value => `^${format(value, 2, 2)}`
  },
  {
    id: 155,
    displayId: "31j",
    unlocked: () => jStudyUnlocked(155, 7),
    cost: new Decimal(35),
    requirement: [111, () => jStudyUnlocked(155, 7)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "1xj effects count their corresponding Condensate Milestone levels twice",
    effect: 2,
    hideEffect: true
  },
  {
    id: 156,
    displayId: "32j",
    unlocked: () => jStudyUnlocked(156, 9),
    cost: new Decimal(35),
    requirement: [151, () => jStudyUnlocked(156, 9)],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "21j and 22j weaken the third Fragment softcap, fading with distance; 23j delays its start",
    effect: 1,
    hideEffect: true
  },
  {
    id: 161,
    cost: new Decimal(7),
    requirement: [151],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `${formatX(DC.E616)} multiplier on all Antimatter Dimensions`,
    effect: () => DC.E616
  },
  {
    id: 162,
    cost: new Decimal(7),
    requirement: [151],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `${formatX(1e11)} multiplier on all Infinity Dimensions`,
    effect: 1e11
  },
  {
    id: 171,
    cost: new Decimal(15),
    requirement: [161, 162],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `Time Shard requirement for the next Tickspeed upgrade goes up slower
      ${formatX(1.33, 0, 2)} ➜ ${formatX(1.25, 0, 2)}`,
    effect: () => 1.25
  },
  {
    id: 172,
    cost: new Decimal(25),
    requirement: [161],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Eternity Challenge completions improve the Eternity Point formula divisor",
    effect: () => {
      const completions = EternityChallenges.completions;
      if (completions <= 72) return 2880 - completions * 5;
      return 1030 + 1490 / (1 + 5 * (completions - 72) / 1490);
    },
    formatEffect: value => `2880 → ${value.toFixed(0)}`
  },
  {
    id: 173,
    cost: new Decimal(25),
    requirement: [162],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Eternity Challenge completions strengthen all Time Dimensions",
    effect: () => Decimal.pow(2, EternityChallenges.completions / 3),
    formatEffect: value => formatX(value, 2, 2)
  },
  {
    id: 181,
    hiddenInTree: true,
    cost: new Decimal(200),
    requirement: [171,
      () => EternityChallenge(1).completions > 0 || Perk.bypassEC1Lock.isBought,
      () => EternityChallenge(2).completions > 0 || Perk.bypassEC2Lock.isBought,
      () => EternityChallenge(3).completions > 0 || Perk.bypassEC3Lock.isBought],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: () => `You gain ${formatPercents(0.01)} of your Infinity Points gained on crunch each second`,
    effect: () => gainedInfinityPoints().times(Time.deltaTime.div(100))
      .timesEffectOf(Ra.unlocks.continuousTTBoost.effects.autoPrestige)
  },
  {
    id: 191,
    cost: new Decimal(400),
    requirement: [() => EternityChallenge(10).completions > 0],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: () => `After Eternity you permanently keep ${formatPercents(0.05)}
    of your Infinities as Banked Infinities`,
    effect: () => Currency.infinities.value.times(0.05).floor()
  },
  {
    id: 192,
    cost: new Decimal(730),
    requirement: [() => EternityChallenge(10).completions > 0, () => !Enslaved.isRunning],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: () => (Enslaved.isRunning
      ? "There is not enough space in this Reality"
      : "Effective Fragments delay Replicanti slowdown, which is 25% weaker")
  },
  {
    id: 193,
    cost: new Decimal(300),
    requirement: [() => EternityChallenge(10).completions > 0],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    description: "Antimatter Dimension multiplier based on Eternities",
    effect: () => (DC.E13000.pow(Currency.eternities.value.div(1e6).clampMax(1))),
    cap: DC.E13000,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 201,
    cost: new Decimal(900),
    requirement: [192],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Pick a second path from the Dimension Split"
  },
  {
    id: 211,
    cost: new Decimal(120),
    requirement: [191],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `Dimension Boost requirement scaling is reduced by ${formatInt(5)}`,
    effect: 5
  },
  {
    id: 212,
    cost: new Decimal(150),
    requirement: [191],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "All Galaxies are stronger based on your Time Shards",
    effect: () => Decimal.pow(Currency.timeShards.value.clampMin(2).log2(), 0.005),
    cap: new Decimal(1.1),
    formatEffect: value => `+${formatPercents(value.sub(1), 3)}`
  },
  {
    id: 213,
    cost: new Decimal(200),
    requirement: [193],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: () => `You gain Replicanti ${formatInt(20)} times faster`,
    effect: 20
  },
  {
    id: 214,
    cost: new Decimal(120),
    requirement: [193],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    description: "Dimensional Sacrifice boosts the 8th Antimatter Dimension even more",
    effect: () => {
      const totalBoost = Sacrifice.totalBoost;
      const firstPart = totalBoost.pow(7.6).clampMaxExponent(44000);
      const secondPart = totalBoost.pow(1.05).clampMaxExponent(120000);
      return firstPart.times(secondPart);
    },
    cap: DC.E164000,
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 221,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [211],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [222],
    description: "Time Dimension multiplier based on Dimension Boosts",
    effect: () => DC.D1_0025.pow(DimBoost.totalBoosts),
    formatEffect: value => formatX(value, 2, 1)
  },
  {
    id: 222,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [211],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [221],
    description: () => `Dimension Boost costs scale by another ${formatInt(2)} less`,
    effect: 2
  },
  {
    id: 223,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [212],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [224],
    description: () => `Distant Galaxy cost scaling starts ${formatInt(7)} Galaxies later`,
    effect: 7
  },
  {
    id: 224,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [212],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [223],
    description() {
      const effect = TimeStudy(224).effectValue;
      return `Distant Galaxy cost scaling starts ${quantifyInt("Galaxy", effect)} later
        (${formatInt(1)} per ${formatInt(2000)} Dim Boosts)`;
    },
    effect: () => Decimal.floor(DimBoost.totalBoosts.div(2000))
  },
  {
    id: 225,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [213],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [226],
    description: "You gain extra Replicanti Galaxies based on Replicanti amount",
    effect: () => Decimal.floor(Replicanti.amount.clampMin(1).log10().div(1000)),
    formatEffect: value => `+${formatInt(value)} RG`
  },
  {
    id: 226,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [213],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [225],
    description: "You gain extra Replicanti Galaxies based on their max",
    effect: () => Decimal.floor(player.replicanti.boughtGalaxyCap.div(15)),
    formatEffect: value => `+${formatInt(value)} RG`
  },
  {
    id: 227,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [214],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [228],
    description: "Dimensional Sacrifice affects 4th Time Dimension with reduced effect",
    effect: () => Decimal.max(Decimal.pow(Sacrifice.totalBoost.absLog10(), 10), 1),
    formatEffect: value => formatX(value, 2, 2)
  },
  {
    id: 228,
    cost: new Decimal(900),
    STCost: 4,
    requirement: [214],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [227],
    description: () => `Dimensional Sacrifice formula scales better
      ${Sacrifice.getSacrificeDescription({ "TimeStudy228": false })} ➜
      ${Sacrifice.getSacrificeDescription({ "TimeStudy228": true })}`,
    effect: 0.2
  },
  {
    id: 231,
    cost: new Decimal(500),
    STCost: 5,
    requirement: [221, 222],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [232],
    description: "Dimension Boosts are stronger based on their amount",
    effect: () => Decimal.pow(DimBoost.totalBoosts, 0.3).clampMin(1),
    formatEffect: value => formatX(value, 2, 2)
  },
  {
    id: 232,
    cost: new Decimal(500),
    STCost: 5,
    requirement: [223, 224],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [231],
    description: "All Galaxies are stronger based on Antimatter Galaxies",
    effect: () => Decimal.pow(player.galaxies.div(1000).add(1), 0.2),
    formatEffect: value => `+${formatPercents(value.sub(1), 3)}`
  },
  {
    id: 233,
    cost: new Decimal(500),
    STCost: 5,
    requirement: [225, 226],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [234],
    description: "Max Replicanti Galaxy upgrade is cheaper based on current Replicanti",
    effect: () => Replicanti.amount.pow(0.3),
    formatEffect: value => `/ ${format(value, 1, 2)}`
  },
  {
    id: 234,
    cost: new Decimal(500),
    STCost: 5,
    requirement: [227, 228],
    reqType: TS_REQUIREMENT_TYPE.AT_LEAST_ONE,
    requiresST: [233],
    description: "Dimensional Sacrifice applies to 1st Antimatter Dimension",
    effect: () => Sacrifice.totalBoost,
  },
  // Note: These last 4 entries are the triad studies
  {
    id: 301,
    cost: DC.D0,
    STCost: 12,
    requirement: [() => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 1, 221, 222, 231],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    requiresST: [221, 222, 231],
    description: "Time Study 231 improves the effect of Time Study 221",
    effect: () => TimeStudy(221).effectValue.pow(TimeStudy(231).effectValue.minus(1)).clampMin(1),
    formatEffect: value => formatX(value, 2, 1),
    unlocked: () => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 1
  },
  {
    id: 302,
    cost: DC.D0,
    STCost: 12,
    requirement: [() => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 2, 223, 224, 232],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    requiresST: [223, 224, 232],
    description: () => `Distant Galaxy scaling threshold starts another ${formatInt(3000)} Antimatter Galaxies later`,
    effect: 3000,
    unlocked: () => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 2
  },
  {
    id: 303,
    cost: DC.D0,
    STCost: 12,
    requirement: [() => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 3, 225, 226, 233],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    requiresST: [225, 226, 233],
    description: () => `Gain ${formatPercents(0.5)} more extra Replicanti Galaxies from Time Studies 225 and 226,
      and from Effarig's Infinity`,
    effect: 1.5,
    unlocked: () => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 3
  },
  {
    id: 304,
    cost: DC.D0,
    STCost: 12,
    requirement: [() => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 4, 227, 228, 234],
    reqType: TS_REQUIREMENT_TYPE.ALL,
    requiresST: [227, 228, 234],
    description: "Dimensional Sacrifice multiplier is squared",
    effect: 2,
    unlocked: () => Ra.unlocks.unlockHardV.effectOrDefault(0) >= 4
  }
];
