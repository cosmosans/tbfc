import { developmentConfig } from './careerDevelopment.ts';

/** Coordinates are expressed in the team's attacking direction. */
export function defensiveRecovery(x: number, ballX: number, movingX: number,
  nearestThreatDistance: number, closingThreat: boolean, defending: boolean) {
  if (!defending) return false;
  const trackingBack = movingX < -.4 && x > ballX - 4;
  const coveringRunner = nearestThreatDistance < 10 && closingThreat && x < 8;
  return trackingBack || coveringRunner;
}

/** Football-clock seconds; contributions are normalized before entering this tracker. */
export class CareerCombinations {
  private runs: { at: number; seconds: number }[] = [];
  private secured: { at: number; tackle: number } | null = null;
  private cooldownUntil = -Infinity;
  reset() { this.runs = []; this.secured = null; }
  lostPossession() { this.secured = null; }
  sprint(at: number, seconds: number) {
    this.runs = this.runs.filter(run => at - run.at <= developmentConfig.combinations.windowSeconds);
    if (seconds > 0) this.runs.push({ at, seconds });
  }
  regain(at: number, tackleContribution = 0) {
    const config = developmentConfig.combinations;
    this.secured = null;
    const seconds = Math.min(config.maximumSprintSeconds,
      this.runs.filter(run => at - run.at <= config.windowSeconds).reduce((sum, run) => sum + run.seconds, 0));
    this.runs = [];
    if (at < this.cooldownUntil || seconds < config.minimumSprintSeconds) return 0;
    this.secured = { at, tackle: tackleContribution };
    this.cooldownUntil = at + config.cooldownSeconds;
    return seconds * developmentConfig.sources.sprintSecond * (config.multiplier - 1);
  }
  pass(at: number, contribution: number) {
    const secured = this.secured;
    this.secured = null;
    if (!secured || at - secured.at > developmentConfig.combinations.windowSeconds || contribution <= 0)
      return { Passing: 0, Tackling: 0 };
    const bonus = developmentConfig.combinations.multiplier - 1;
    return { Passing: contribution * bonus, Tackling: secured.tackle * bonus };
  }
}
