import { UpgradeableAutobuyerState } from "./autobuyer";

export class BigCrunchAutobuyerState extends UpgradeableAutobuyerState {
  get isLogPeakMode() {
    return this.mode === AUTO_CRUNCH_MODE.LOG_PEAK_TIME || this.mode === AUTO_CRUNCH_MODE.LOG_PEAK_RATIO;
  }

  get logPeakTime() { return this.data.logPeakTime ?? 10; }
  set logPeakTime(value) { this.data.logPeakTime = Number.isFinite(value) ? Math.max(0, value) : 10; }
  get logPeakRatio() { return this.data.logPeakRatio ?? 0.5; }
  set logPeakRatio(value) {
    this.data.logPeakRatio = Number.isFinite(value) ? Math.clamp(value, Number.MIN_VALUE, 1) : 0.5;
  }

  get currentLogRate() {
    const minutes = Time.thisInfinityRealTime.totalMinutes;
    if (!Player.canCrunch || minutes.lte(0)) return new Decimal(0);
    const pending = gainedInfinityPoints();
    return pending.lt(1) ? new Decimal(0) : pending.div(minutes);
  }

  get peakLogRate() { return this._peakLogRate ?? new Decimal(0); }

  get timeSinceLogPeakRemaining() {
    const elapsed = Time.thisInfinityRealTime.totalSeconds.toNumber() - (this._peakLogTime ?? 0);
    return Math.max(0, this.logPeakTime - elapsed);
  }

  resetLogPeak() {
    this._peakLogRate = new Decimal(0);
    this._peakLogTime = 0;
  }

  updateLogPeak() {
    if (this._offlineSimulation || !this.isLogPeakMode || !Achievement(117).isUnlocked) return;
    const rate = this.currentLogRate;
    if (rate.gt(this.peakLogRate)) {
      this._peakLogRate = rate;
      this._peakLogTime = Time.thisInfinityRealTime.totalSeconds.toNumber();
    }
  }

  startLogPeakOffline() {
    this._offlineSimulation = true;
  }

  finishLogPeakOffline() {
    this._offlineSimulation = false;
    this.resetLogPeak();
    this.updateLogPeak();
  }

  get data() {
    const data = player.auto.bigCrunch;
    if (this._lastData === data) return data;
    this._lastData = data;

    // Existing saves retain the former 150-second starting interval. Preserve
    // their number of upgrades while converting them to the new 100-second curve.
    const oldBaseInterval = 150000;
    const upgradeCount = Math.round(Math.log(data.interval / oldBaseInterval) / Math.log(this.intervalReduction));
    const legacyInterval = Math.max(100, oldBaseInterval * this.intervalReduction ** upgradeCount);
    const isLegacyInterval = upgradeCount >= 0 && Math.abs(data.interval - legacyInterval) < 1e-6;
    if (isLegacyInterval) {
      data.interval = Math.max(100, this.baseInterval * this.intervalReduction ** upgradeCount);
    }
    if (data.interval <= 100) data.cost = Math.min(data.cost, 16384);
    return data;
  }

  get name() {
    return `Infinity`;
  }

  get isUnlocked() {
    return Pelle.isDoomed
      ? PelleStrikes.infinity.hasStrike
      : this.canBeUpgraded;
  }

  get canBeUpgraded() {
    return NormalChallenge(12).isCompleted;
  }

  get baseInterval() {
    return Player.defaultStart.auto.bigCrunch.interval;
  }

  get mode() {
    return this.data.mode;
  }

  set mode(value) {
    this.data.mode = value;
  }

  get hasAdditionalModes() {
    return EternityMilestone.bigCrunchModes.isReached;
  }

  get increaseWithMult() {
    return this.data.increaseWithMult;
  }

  set increaseWithMult(value) {
    this.data.increaseWithMult = value;
  }

  get amount() {
    return this.data.amount;
  }

  // This is unused mechanically, but should be zero to suppress the "Current bulk:" text
  get bulk() {
    return 0;
  }

  set amount(value) {
    this.data.amount = value;
  }

  get time() {
    return this.data.time;
  }

  set time(value) {
    this.data.time = value;
  }

  get xHighest() {
    return this.data.xHighest;
  }

  set xHighest(value) {
    this.data.xHighest = value;
  }

  autoInfinitiesAvailable(considerMilestoneReached) {
    return (considerMilestoneReached || EternityMilestone.autoInfinities.isReached) &&
      !EternityChallenge(4).isRunning && !EternityChallenge(12).isRunning && !Player.isInAntimatterChallenge &&
      player.auto.autobuyersOn && this.data.isActive &&
      !Autobuyer.eternity.isActive && this.mode === AUTO_CRUNCH_MODE.TIME && this.time <= 5 &&
      !Autobuyer.eternity.autoEternitiesAvailable();
  }

  upgradeInterval(free) {
    super.upgradeInterval(free);
    TabNotification.breakInfinity.tryTrigger();
  }

  bumpAmount(mult) {
    if (this.isUnlocked && this.increaseWithMult) {
      this.amount = this.amount.times(mult);
    }
  }

  get canTick() {
    return Player.canCrunch && super.canTick;
  }

  get resetTickOn() {
    return PRESTIGE_EVENT.ETERNITY;
  }

  get highestPrevPrestige() {
    return player.records.thisEternity.maxIP;
  }

  get timeToNextTick() {
    return Math.clampMin(this.time - Time.thisInfinityRealTime.totalSeconds.toNumber(), 0);
  }

  get willInfinity() {
    if (this.isLogPeakMode) {
      if (this._offlineSimulation || !Achievement(117).isUnlocked || !player.break) {
        return false;
      }
      this.updateLogPeak();
      if (this.peakLogRate.lte(0)) return false;
      if (this.mode === AUTO_CRUNCH_MODE.LOG_PEAK_TIME) {
        return Time.thisInfinityRealTime.totalSeconds.toNumber() - this._peakLogTime >= this.logPeakTime;
      }
      return this.currentLogRate.lt(this.peakLogRate.times(this.logPeakRatio));
    }
    if (!player.break || Player.isInAntimatterChallenge) return true;

    switch (this.mode) {
      case AUTO_CRUNCH_MODE.AMOUNT:
        return gainedInfinityPoints().gte(this.amount);
      case AUTO_CRUNCH_MODE.TIME:
        return Time.thisInfinityRealTime.totalSeconds.toNumber() > this.time;
      case AUTO_CRUNCH_MODE.X_HIGHEST:
      default:
        return gainedInfinityPoints().gte(this.highestPrevPrestige.times(this.xHighest));
    }
  }

  tick() {
    super.tick();
    if (this.willInfinity) bigCrunchResetRequest(true);
  }

  reset() {
    super.reset();
    if (EternityMilestone.bigCrunchModes.isReached || Achievement(117).isUnlocked && this.isLogPeakMode) return;
    this.mode = AUTO_CRUNCH_MODE.AMOUNT;
  }
}
