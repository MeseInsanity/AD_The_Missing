import { DC } from "../../constants";

export function refinedTranslationExponent(level) {
  if (level.lte(7)) return level.times(0.1).add(1);
  return level.sub(7).div(3).add(1).ln().times(0.3).add(1.7);
}

export function galacticThresholdDelay(level) {
  // Finite levels approach 120 without reaching it, even when Decimal rounds the ratio.
  return level.times(120).div(level.add(15)).floor().clampMax(119);
}

export const condensateRepeatMilestones = [
  {
    id: "fragmentEfficiency",
    title: "Refined Translation",
    description: level => {
      const preTranslation = format(Decimal.pow(level.add(1), 2), 2, 2);
      const translated = format(refinedTranslationExponent(level), 3, 3);
      return `Fragment gain x${preTranslation} before Translation; translated gain ^${translated}.`;
    }
  },
  {
    id: "condensationFormula",
    base: 5,
    startsAtOne: true,
    title: "Condensation Theory",
    description: level => {
      const reduction = level.clampMax(16).times(64).toNumber();
      const multiplier = Decimal.pow(1.5, level.sub(16).clampMin(0));
      return `Condensate divisor: /${formatInt(2048 - reduction)}; gain ×${format(multiplier, 2, 2)} after softcaps.`;
    }
  },
  {
    id: "rgScalingStart",
    base: 16,
    startsAtOne: true,
    title: "Galactic Threshold",
    description: level => `Replicanti Galaxy scaling starts ${formatInt(galacticThresholdDelay(level))} later.`
  },
];

// Each row groups the single-purchase upgrades which affect the same system.
// This lets new Drains add their own row without changing the grid's column count.
export const condensateMilestoneRows = [
  [
    {
      id: "infiniteResonance",
      title: "Infinite Resonance",
      requirement: new Decimal(10),
      isImplemented: true,
      description: "Time Study 21 uses Effective Replicanti."
    },
    {
      id: "infinityErosion",
      title: "Infinity Erosion",
      requirement: new Decimal(25),
      isImplemented: true,
      description: "Time Study 31 uses stronger effective Infinities based on current Condensate."
    },
    {
      id: "galaxyErosion",
      title: "Galaxy Erosion",
      requirement: new Decimal(40),
      isImplemented: true,
      description: "Time Study 41 gains extra Galaxies based on Condensate Milestones and preferred Dimension paths."
    }
  ],
  [
    {
      id: "antimatterResonance",
      title: "Antimatter Resonance",
      requirement: new Decimal(250),
      isImplemented: true,
      description: "Time Study 101 uses Effective Replicanti."
    },
    {
      id: "replicantiErosion",
      title: "Replicanti Erosion",
      requirement: new Decimal(350),
      isImplemented: true,
      description: "Time Study 102 uses purchased Replicanti Galaxies strengthened by Galaxy power."
    },
    {
      id: "temporalConstellation",
      title: "Temporal Constellation",
      requirement: new Decimal(500),
      isImplemented: true,
      description: "Time Study 103's Replicanti Galaxies are strengthened by Galaxy power."
    }
  ],
  [
    { id: "activeErosion", title: "Active Erosion", requirement: new Decimal(3000), isImplemented: true,
      description: "Time Study 131 is strengthened based on total Drain progress." },
    { id: "passiveErosion", title: "Passive Erosion", requirement: new Decimal(4500), isImplemented: true,
      description: "Time Study 132 is strengthened based on total Drain progress." },
    { id: "idleErosion", title: "Idle Erosion", requirement: new Decimal(6000), isImplemented: true,
      description: "Time Study 133 is strengthened based on total Drain progress." }
  ],
  [
    {
      id: "preserveStabilizeDecay",
      title: "Decay Anchor",
      requirement: DC.D3,
      isImplemented: true,
      description: "Retain Stabilize Decay progress when condensing."
    },
    {
      id: "allDrainChance",
      title: "Convergent Chance",
      requirement: new Decimal(75),
      isImplemented: true,
      description: "Stabilize Decay's Replicanti Chance uses all Drain progress."
    },
    {
      id: "decayDuration",
      title: "Lingering Decay",
      requirement: new Decimal(200),
      isImplemented: true,
      description: "Fragment Decay lasts 5 times longer."
    }
  ],
  [
    {
      id: "preservePowerThroughTime",
      title: "Power Anchor",
      requirement: new Decimal(128),
      isImplemented: true,
      description: "Retain Power Through Time progress when condensing."
    },
    {
      id: "allDrainPower",
      title: "Convergent Power",
      requirement: new Decimal(256),
      isImplemented: true,
      description: "Power Through Time's Infinity Dimension purchase-cap multiplier is increased by 5% per EC tier."
    },
    {
      id: "improveTickspeedTransfer",
      title: "Temporal Conduction",
      requirement: new Decimal(2048),
      isImplemented: true,
      description: "Power Through Time's Tickspeed transfer uses log base 4."
    }
  ],
  [
    {
      id: "preserveThirdDrain",
      title: "Eternity Anchor",
      requirement: new Decimal(1000),
      isImplemented: true,
      description: "Retain third Drain progress when condensing."
    },
    {
      id: "allDrainEternity",
      title: "Convergent Eternity",
      requirement: new Decimal(10000),
      isImplemented: true,
      description: "Power of Eternity's Banked Infinity percentage increases by 0.1% per highest normal Time Study number purchased."
    },
    {
      id: "autoFragments",
      title: "Fragment Automation",
      requirement: new Decimal(1e6),
      isImplemented: true,
      description: "Automatically gain 1% of current Big Crunch Fragment gain per second."
    }
  ]
];

const repeatMilestoneById = id => condensateRepeatMilestones.find(milestone => milestone.id === id);
const milestoneById = id => condensateMilestoneRows.flat().find(milestone => milestone.id === id);
const refinedTranslationLevelCache = [];

function repeatMilestoneRequirement(base, exponent) {
  const maxExactExponent = Math.floor(Math.log(Number.MAX_SAFE_INTEGER) / Math.log(base));
  return exponent.lte(maxExactExponent)
    ? new Decimal(Math.pow(base, exponent.toNumber()))
    : Decimal.pow(base, exponent);
}

function refinedTranslationRequirement(level) {
  if (level.lte(1)) return DC.D1;
  if (level.lte(14)) {
    // Exact integer multiplication avoids pow's rounding at the early thresholds.
    let requirement = DC.D1;
    for (let i = 1; i < level.toNumber(); i++) requirement = requirement.times(level);
    return requirement;
  }
  return level.pow(level.sub(1));
}

function refinedTranslationLevel(total) {
  if (total.lt(1)) return DC.D0;
  if (total.lt(2)) return DC.D1;
  const cached = refinedTranslationLevelCache.find(entry => entry.total.eq(total));
  if (cached) return cached.level;
  const target = total.ln();
  let level = target.div(target.ln().clampMin(1)).add(1).clampMin(2);
  // Solve (level - 1) * ln(level) = ln(total), then check integer thresholds.
  for (let i = 0; i < 12; i++) {
    const logLevel = level.ln();
    const step = level.sub(1).times(logLevel).sub(target)
      .div(logLevel.add(1).sub(DC.D1.div(level)));
    level = level.sub(step).clampMin(2);
  }
  level = level.floor();
  if (refinedTranslationRequirement(level).gt(total)) level = level.sub(1);
  if (refinedTranslationRequirement(level.add(1)).lte(total)) level = level.add(1);
  refinedTranslationLevelCache.unshift({ total: new Decimal(total), level });
  if (refinedTranslationLevelCache.length > 3) refinedTranslationLevelCache.pop();
  return level;
}

export function condensateRepeatMilestoneLevel(id, total) {
  const milestone = repeatMilestoneById(id);
  if (!milestone || total.lt(1)) return DC.D0;
  if (id === "fragmentEfficiency") return refinedTranslationLevel(total);
  let level = total.log10().div(Math.log10(milestone.base)).floor();
  if (repeatMilestoneRequirement(milestone.base, level).gt(total)) level = level.sub(1);
  if (repeatMilestoneRequirement(milestone.base, level.add(1)).lte(total)) level = level.add(1);
  return milestone.startsAtOne ? level.add(1) : level;
}

export function condensateRepeatMilestoneNextRequirement(id, level) {
  const milestone = repeatMilestoneById(id);
  if (id === "fragmentEfficiency") return refinedTranslationRequirement(level.add(1));
  return repeatMilestoneRequirement(milestone.base, milestone.startsAtOne ? level : level.add(1));
}

export function hasCondensateMilestone(id, total) {
  const milestone = milestoneById(id);
  return milestone?.requirement ? total.gte(milestone.requirement) : false;
}
