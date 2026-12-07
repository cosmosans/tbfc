import { emptyEvidence, type MatchEvidence } from './careerPerformance.ts';
import { developmentConfig as config } from './careerDevelopment.ts';
import { CareerCombinations } from './careerCombinations.ts';

/** Independent actor ledgers. AI and controlled Burners qualify by the same actions. */
export class SquadMatchEvidence {
  evidence: Record<string, MatchEvidence> = {};
  private pairs = new Map<string, number>();
  private resistance = new Map<string, number>();
  private combinations = new Map<string, CareerCombinations>();
  private chance: {sender: string; receiver: string; at: number} | null = null;
  private shot: {name: string; creator?: string} | null = null;
  private halfMinutes: number;
  constructor(halfMinutes: number) { this.halfMinutes = halfMinutes; }
  breakPlay() { this.chance = null; for (const combo of this.combinations.values()) combo.reset(); }
  lostPossession() { this.chance = null; for (const combo of this.combinations.values()) combo.lostPossession(); }
  private get(name: string) { return this.evidence[name] ??= {...emptyEvidence(), halfMinutes: this.halfMinutes}; }
  private combo(name: string) { if (!this.combinations.has(name)) this.combinations.set(name, new CareerCombinations()); return this.combinations.get(name)!; }
  private bonus(name: string, stat: 'Passing'|'Tackling'|'Pace', amount: number) { const bonus = this.get(name).combinationBonus ??= {}; bonus[stat] = (bonus[stat] ?? 0) + amount; }
  private scale() { return 3.5 / Math.max(2, this.halfMinutes); }
  minutes(name: string, minutes: number) { const e = this.get(name); e.minutes += minutes; e.humanMinutes += minutes; }
  passAttempt(name: string) { const e = this.get(name); e.passesAttempted++; e.humanPassAttempts++; this.chance = null; }
  passComplete(sender: string, receiver: string, distance: number, perfect: boolean, kind: string, at: number) {
    const e = this.get(sender); e.passesCompleted++; e.humanPassCompletions++;
    this.chance = {sender, receiver, at};
    const key = [sender, receiver].sort().join(':'); const count = this.pairs.get(key) ?? 0;
    if (distance < config.filtering.minimumPassDistance || count >= config.filtering.maximumPairPasses) return;
    const quality = 1 / (1 + count); this.pairs.set(key, count + 1);
    e.meaningfulPasses += quality;
    if (perfect) e.humanPerfectPasses += quality;
    if (kind === 'through') e.humanThroughBalls += quality;
    const bonus = this.combo(sender).pass(at, quality * (config.sources.meaningfulPass + (perfect ? config.sources.perfectPass : 0) + (kind === 'through' ? config.sources.throughBall : 0)) * this.scale());
    this.bonus(sender, 'Passing', bonus.Passing); this.bonus(sender, 'Tackling', bonus.Tackling);
  }
  beginShot(name: string | null, at: number, delivery?: {sender: string; receiver: string} | null) {
    this.shot = name ? {name, creator: this.chance && delivery?.sender === this.chance.sender && delivery.receiver === name && this.chance.receiver === name && at - this.chance.at <= config.filtering.chanceWindowSeconds ? this.chance.sender : undefined} : null;
    this.chance = null;
    if (name) { const e = this.get(name); e.shots++; e.humanShots++; }
  }
  finishShot(result: string) {
    if (!this.shot) return;
    const e = this.get(this.shot.name);
    if (result === 'Goal' || result === 'Save') { e.onTarget++; e.humanOnTarget++; if (this.shot.creator) this.get(this.shot.creator).humanChances++; }
    if (result === 'Goal') e.humanGoals++;
    this.shot = null;
  }
  regain(name: string, tackle: boolean, at: number, interception = false) {
    if (tackle) { this.get(name).tackles++; this.get(name).humanTackles++; }
    if (interception) { const e = this.get(name); e.interceptions = (e.interceptions ?? 0) + 1; e.humanInterceptions = (e.humanInterceptions ?? 0) + 1; }
    this.bonus(name, 'Pace', this.combo(name).regain(at, (tackle ? config.sources.tackleWon : interception ? config.sources.interception : 0) * this.scale()));
  }
  resisted(name: string, at: number) {
    if (at - (this.resistance.get(name) ?? -Infinity) < config.filtering.resistanceCooldownSeconds) return;
    this.get(name).resisted++; this.resistance.set(name, at);
  }
  movement(name: string, dt: number, burst: number, recovery: boolean, loose: boolean, at: number) {
    const e = this.get(name); e.activeMinutes += dt * 25 / (60 * this.halfMinutes);
    if (burst > 0) { const seconds = burst * 3.5 / this.halfMinutes; e.sprintSeconds += seconds; if (recovery) e.recoverySprintSeconds = (e.recoverySprintSeconds ?? 0) + seconds; if (loose) this.combo(name).sprint(at, seconds); }
  }
}
