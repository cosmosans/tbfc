import {liveCareerChallenges} from './careerLive.ts';
import {teamQualityChallenges} from './careerTeamQuality.ts';
import {routineChallenges} from './careerRoutine.ts';
import {lineupChallenges} from './careerLineups.ts';
import {promiseChallenges} from './careerPromises.ts';
import {trainingChallenges} from './careerTraining.ts';
import {cultureChallenges} from './careerCulture.ts';
import {seasonChallenges, originalSeasonChallenges} from './careerSeasons.ts';
import {careerMatchChallenges} from './careerMatches.ts';
import {recognitionChallenges} from './careerRecognition.ts';
import {ratingLabels} from '../playerRatings.ts';
import type {Career} from '../careerSeason.ts';
import {careerLevel, type Attribute} from '../careerDevelopment.ts';
import {readState, storageKey, type Storage} from './engine.ts';

// Evaluate persisted evidence, never increment counters on load or replay.
export function syncCareerChallenges(storage: Storage, career: Career) {
  const unlocked: string[] = [];
  try {
    const state = readState(storage);
    const countersBefore = JSON.stringify(state.counters);
    const candidates = new Set<string>(originalSeasonChallenges(career,state));
    if (career.careerType !== 'player' && career.careerType !== 'captain') {
      for(const id of candidates)if(!state.unlocked[id]){
        state.unlocked[id]=new Date().toISOString();unlocked.push(id);
      }
      if(unlocked.length || JSON.stringify(state.counters)!==countersBefore)storage.setItem(storageKey,JSON.stringify(state));
      return {unlocked,saved:true};
    }
    if (career.careerType === 'player') {
    candidates.add('CM-001');
    if (career.development && Object.entries(career.development.start).some(([key, start]) => (career.attributes?.[key as Attribute] ?? start) > start)) candidates.add('CM-007');
    // Use this career's earned ratings, never stock roster ratings or XP.
    const ratings = ratingLabels.map(key => career.attributes?.[key]);
    const validRating = (value: number | undefined): value is number =>
      typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 99;
    for (const [index, value] of ratings.entries())
      if (validRating(value) && value >= 90) candidates.add(`CM-${String(13 + index).padStart(3, '0')}`);
    const maxed = ratings.filter(value => validRating(value) && value >= 99).length;
    if (maxed >= 1) candidates.add('CM-019');
    if (maxed >= 2) candidates.add('CM-020');
    if (ratings.every(value => validRating(value) && value >= 90)) candidates.add('CM-021');
    const starting = ratingLabels.map(key => career.development?.start?.[key]);
    if (starting.every(validRating) && ratings.every(validRating)) {
      if (ratings.reduce((sum, value, index) => sum + value - starting[index], 0) >= 10) candidates.add('CM-022');
      const lowest = Math.min(...starting);
      if (starting.some((value, index) => value === lowest && ratings[index] - value >= 15)) candidates.add('CM-023');
    }
    const reports = [...[...career.history].sort((a,b) => a.season-b.season).flatMap(season => season.reports), ...career.reports];
    let appearances = 0, goals = 0, assists = 0, ratingStreak = 0;
    for (const report of reports) {
      if (!report.played.includes(career.player)) continue;
      appearances++;
      candidates.add('CM-002');
      const stars = report.simulated ? null : report.individual?.stars;
      const rated = typeof stars === 'number' && Number.isFinite(stars) && stars >= 0 && stars <= 5;
      if (rated && stars >= 3.5) candidates.add('CM-005');
      if (rated && stars === 5) candidates.add('CM-006');
      ratingStreak = rated && stars >= 4 ? ratingStreak + 1 : 0;
      if (ratingStreak >= 5) candidates.add('CM-034');
      if (rated && stars >= 4 && !report.goals.some(goal => !goal.ownGoal && goal.club === 0 && (goal.player === career.player || goal.assist === career.player))) candidates.add('CM-041');
      for (const goal of report.goals) {
        if (goal.ownGoal || goal.club !== 0) continue;
        if (goal.player === career.player) { goals++; candidates.add('CM-003'); }
        if (goal.assist === career.player) { assists++; candidates.add('CM-004'); }
      }
    }
    for (const [id, total, threshold] of [
      ['CM-025', goals, 10], ['CM-026', goals, 25],
      ['CM-027', goals, 50], ['CM-028', goals, 100],
      ['CM-029', assists, 25], ['CM-030', assists, 50],
      ['CM-031', appearances, 15], ['CM-032', appearances, 30],
    ] as const) if (total >= threshold) candidates.add(id);
    const level = careerLevel(career.xp);
    for (const [id, threshold] of [['CM-008',5], ['CM-009',10], ['CM-010',15], ['CM-011',20]] as const)
      if (level >= threshold) candidates.add(id);
    } else {
      candidates.add('CM-047');
      for (const id of recognitionChallenges(career)) candidates.add(id);
      const captainXp = career.captain?.leadershipXp;
      if (typeof captainXp === 'number' && Number.isFinite(captainXp)) {
        const level = careerLevel(captainXp);
        for (const [id, threshold] of [['CM-053',5], ['CM-054',10], ['CM-055',15], ['CM-056',20]] as const)
          if (level >= threshold) candidates.add(id);
      }
      let squadGrowth = 0, superstars = 0;
      for (const [id, player] of Object.entries(career.captain?.development ?? {})) {
        let reached90 = false;
        for (const attribute of ratingLabels) {
          const start = player.development?.start?.[attribute], value = player.attributes?.[attribute];
          if (typeof start !== 'number' || typeof value !== 'number' || !Number.isFinite(start) || !Number.isFinite(value) || value > 99 || start < 0) continue;
          squadGrowth += value - start;
          if (id === career.captain?.playerId || value <= start) continue;
          if (value >= 90) { reached90 = true; candidates.add('CM-089'); }
          if (value >= 99) candidates.add('CM-090');
        }
        if (reached90) superstars++;
      }
      if (squadGrowth >= 25) candidates.add('CM-087');
      if (squadGrowth >= 50) candidates.add('CM-088');
      if (superstars >= 5) candidates.add('CM-091');
      const trainedAttributes = new Set<Attribute>();
      const seen = new Set<string>();
      let completed = 0, led = 0;
      for (const week of career.captain?.training?.weeks ?? []) {
        let weekly = 0, excellent = 0;
        for (const session of week.sessions) {
          const result = session.result;
          if (session.status !== 'completed' || !session.completed || !result || result.valid === false || result.tier === 'Failed' || seen.has(session.opportunityId)) continue;
          seen.add(session.opportunityId);
          completed++; weekly++;
          const opportunity = week.opportunities?.find(item => item.id === session.opportunityId);
          if (opportunity && ratingLabels.includes(opportunity.attribute)) trainedAttributes.add(opportunity.attribute);
          if (session.mode === 'lead' && !result.simulated) {
            led++;
            if (result.tier === 'Excellent Session') { excellent++; candidates.add('CM-079'); }
          }
          if (Object.entries(result.changes).some(([id, changes]) => id !== career.captain?.playerId && Object.values(changes).some(change => change.after > change.before))) candidates.add('CM-073');
        }
        if (weekly >= 3) candidates.add('CM-072');
        if (excellent >= 3) candidates.add('CM-080');
      }
      if (trainedAttributes.size === ratingLabels.length) candidates.add('CM-077');
      if (completed >= 1) candidates.add('CM-069');
      if (led >= 10) candidates.add('CM-074');
      if (completed >= 25) candidates.add('CM-075');
      if (completed >= 50) candidates.add('CM-076');
    }
    for (const id of careerMatchChallenges(career)) candidates.add(id);
    for (const id of seasonChallenges(career, state)) candidates.add(id);
    for (const id of cultureChallenges(career)) candidates.add(id);
    for (const id of trainingChallenges(career)) candidates.add(id);
    for (const id of promiseChallenges(career)) candidates.add(id);
    for (const id of lineupChallenges(career)) candidates.add(id);
    for (const id of routineChallenges(career)) candidates.add(id);
    for (const id of teamQualityChallenges(career)) candidates.add(id);
    for (const id of liveCareerChallenges(career)) candidates.add(id);
    const now = new Date().toISOString();
    for (const id of candidates) if (!state.unlocked[id]) {
      state.unlocked[id] = now;
      unlocked.push(id);
    }
    if (unlocked.length || JSON.stringify(state.counters) !== countersBefore) storage.setItem(storageKey, JSON.stringify(state));
    return {unlocked, saved:true};
  } catch (error) {
    // A challenge-storage failure must not invalidate a successfully saved career.
    // The next load/save retries using the same persisted evidence.
    return {unlocked:[] as string[], saved:false, error:String(error)};
  }
}
