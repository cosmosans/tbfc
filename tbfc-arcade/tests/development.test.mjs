import { test } from "node:test";
import assert from "node:assert/strict";
import {
  careerRating,
  careerLevel,
  careerTitle,
} from "../src/careerDevelopment.ts";
test("XP and honorary titles never improve attributes", () => {
  const c = { xp: 0, player: "Meghan", careerType: "player" };
  for (const xp of [0, 99, 100, 400, 9900, 1000000]) {
    c.xp = xp;
    assert.equal(careerRating(c, "Meghan", "Pace", 83), 83);
  }
  assert.equal(careerLevel(99), 1);
  assert.equal(careerLevel(100), 2);
  assert.equal(careerTitle(0), "Rookie");
  assert.equal(careerTitle(400), "Rising Talent");
  assert.equal(careerTitle(9900), "Immortal");
  assert.equal(careerLevel(1000000), 10001);
});
test("permanent attributes are isolated to the player career protagonist", () => {
  const c = {
    xp: 400,
    player: "Meghan",
    careerType: "player",
    attributes: { Pace: 87 },
  };
  assert.equal(careerRating(c, "Meghan", "Pace", 83), 87);
  assert.equal(careerRating(c, "Pam", "Pace", 75), 75);
  assert.equal(
    careerRating({ ...c, careerType: "team" }, "Meghan", "Pace", 83),
    83,
  );
  assert.equal(
    careerRating(JSON.parse(JSON.stringify(c)), "Meghan", "Pace", 83),
    87,
  );
});

import {
  startingAttributes,
  initializeDevelopment,
  awardDevelopment,
  developmentThreshold,
} from "../src/careerDevelopment.ts";
import { ratingLabels } from "../src/playerRatings.ts";
import { createCareer, finishRound, nextWeek } from "../src/careerSeason.ts";
import { emptyEvidence, finalizeIndividual } from "../src/careerPerformance.ts";
import {
  tackleProbability,
  perfectPassWindow,
  sprintBonus,
} from "../src/attributeRules.ts";
const values = (n) => Object.fromEntries(ratingLabels.map((key) => [key, n]));
test("starting handicap uses one multiplier and never handicaps twice", () => {
  const strong = { ...values(90), Passing: 80 };
  const a = startingAttributes(strong);
  assert.equal(a.multiplier, 0.875);
  assert.equal(a.attributes.Passing, 70);
  assert.equal(a.attributes.Pace, 79);
  assert.equal(startingAttributes({ ...values(90), Pace: 60 }).multiplier, 1);
  const c = { careerType: "player", player: "José" };
  initializeDevelopment(c, strong, "tbfc:27");
  const snapshot = structuredClone(c);
  initializeDevelopment(c, values(99), "tbfc:27");
  assert.deepEqual(c, snapshot);
});
test("development carries remainder, caps at 99 and is idempotent after reload", () => {
  const c = { careerType: "player", player: "José" };
  initializeDevelopment(c, values(80), "tbfc:27");
  c.attributes.Passing = 98;
  const threshold = developmentThreshold(98);
  awardDevelopment(c, "fixture:1", { Passing: threshold + 999, Pace: 1 });
  assert.equal(c.attributes.Passing, 99);
  assert.equal(c.development.progress.Passing, 0);
  const loaded = JSON.parse(JSON.stringify(c));
  assert.equal(awardDevelopment(loaded, "fixture:1", { Pace: 999 }), null);
  assert.equal(loaded.development.progress.Pace, 1);
});
test("fresh player careers start in BEGINNER’S LEAGUE, managers retain their division", () => {
  const roster = [
    "José",
    "Meghan",
    "Pam",
    "Jan",
    "Mandy",
    "Jeremy",
    "Chris",
    "Sean",
    "Steven",
    "Daniel",
    "Nadia",
    "Nelson",
    "Stubbs",
  ];
  const women = new Set(["Meghan", "Pam", "Jan", "Mandy", "Nadia"]);
  const player = createCareer(
    "José",
    "terminusPremier",
    123,
    roster,
    women,
    6,
    false,
    "player",
  );
  const manager = createCareer(
    "José",
    "terminusPremier",
    123,
    roster,
    women,
    6,
    false,
    "team",
  );
  assert.equal(player.division, "beginnerLeague");
  assert.equal(manager.division, "terminusPremier");
  assert.ok(player.development);
  assert.equal(manager.development, undefined);
  const baseline = structuredClone(player.development.start);
  player.day = 5;
  const report = {
    score: [0, 0],
    goals: [],
    shots: [0, 0],
    played: [],
    simulated: true,
    mode: "sim",
  };
  finishRound(player, report, [3, 3, 3, 3, 3, 3]);
  const after = structuredClone(player.attributes);
  assert.equal(report.individual.stars, null);
  assert.equal(report.individual.stats["Distance (metres)"], null);
  assert.throws(() => finishRound(player, report, [3, 3, 3, 3, 3, 3]));
  nextWeek(player, roster, women, false);
  assert.deepEqual(player.development.start, baseline);
  assert.deepEqual(player.attributes, after);
});
test("filtered timeline excludes teammate goals and substitutions, counts own goals separately", () => {
  const c = {
    careerType: "player",
    player: "José",
    id: "test",
    season: 1,
    round: 0,
    division: "liga404",
  };
  initializeDevelopment(c, values(80), "tbfc:27");
  const evidence = {
    ...emptyEvidence(),
    minutes: 25,
    humanMinutes: 25,
    passesAttempted: 10,
    passesCompleted: 9,
    meaningfulPasses: 4,
    chances: 1,
    distance: 123.4,
  };
  const r = {
    score: [2, 1],
    goals: [
      { club: 0, player: "José", minute: 1 },
      { club: 0, player: "Meghan", assist: "José", minute: 2 },
      { club: 1, player: "José", ownGoal: true, minute: 3 },
    ],
    events: [
      {
        kind: "substitution",
        club: 0,
        player: "José",
        incoming: "Chris",
        minute: 25,
      },
    ],
    played: ["José"],
    evidence,
  };
  finalizeIndividual(c, r);
  assert.deepEqual(
    r.individual.events.map((e) => e.kind),
    ["Goal", "Assist", "Own goal"],
  );
  assert.equal(r.individual.stats.Goals, 1);
  assert.equal(r.individual.stats["Chances Created"], 1);
  assert.equal(r.individual.stats["Distance (metres)"], 123);
  assert.ok(!("Red cards" in r.individual.stats));
  assert.equal(r.individual.multiplier, 1.1);
  const snapshot = structuredClone(c);
  finalizeIndividual(c, r);
  assert.deepEqual(c, snapshot);
});
test("individual match report keeps fouls committed and drawn separate", () => {
  const c = developmentCareer();
  const r = developmentFixture({
    evidence: {
      ...emptyEvidence(),
      minutes: 25,
      humanMinutes: 25,
      fouls: 2,
      foulsDrawn: 3,
    },
  });
  finalizeIndividual(c, r);
  assert.equal(r.individual.stats.Fouls, 2);
  assert.equal(r.individual.stats["Fouls drawn"], 3);
  assert.equal(
    JSON.parse(JSON.stringify(r)).individual.stats["Fouls drawn"],
    3,
  );
});
test("ability curves are monotonic and bounded over seeded trials", () => {
  assert.ok(sprintBonus(99) > sprintBonus(50));
  assert.ok(perfectPassWindow(99) > perfectPassWindow(50));
  let seed = 17;
  let weak = 0,
    strong = 0,
    resistant = 0;
  for (let i = 0; i < 10000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const draw = seed / 4294967296;
    weak += draw < tackleProbability(50, 70);
    strong += draw < tackleProbability(95, 70);
    resistant += draw < tackleProbability(95, 95);
  }
  assert.ok(strong > weak + 1000);
  assert.ok(strong > resistant + 500);
  assert.ok(tackleProbability(0, 99) > 0);
  assert.ok(tackleProbability(99, 0) < 1);
});

test("new match evidence initializes every accumulator to a finite value", () => {
  const evidence = emptyEvidence();
  assert.deepEqual(evidence.positionMinutes, {});
  for (const [key, value] of Object.entries(evidence))
    if (key !== "positionMinutes" && key !== "audit")
      assert.equal(
        value,
        key === "halfMinutes" ? 3.5 : key === "auditEnabled" ? false : 0,
        key,
      );
  evidence.positionMinutes.Midfielder =
    (evidence.positionMinutes.Midfielder ?? 0) + 1;
  evidence.activeMinutes += 1;
  assert.equal(evidence.positionMinutes.Midfielder, 1);
  assert.equal(evidence.activeMinutes, 1);
});
const developmentFixture = (overrides = {}) => ({
  score: [1, 0],
  goals: [],
  events: [],
  played: ["José"],
  simulated: false,
  mode: "burner",
  ...overrides,
});
const developmentCareer = () => {
  const c = {
    careerType: "player",
    player: "José",
    id: "fixture-tests",
    season: 1,
    round: 0,
    division: "beginnerLeague",
  };
  initializeDevelopment(c, values(80), "tbfc:27");
  return c;
};
test("one finalized fixture awards multiple attributes together and survives reload once", () => {
  const c = developmentCareer();
  const r = developmentFixture({
    evidence: {
      ...emptyEvidence(),
      minutes: 50,
      humanMinutes: 50,
      activeMinutes: 30,
      meaningfulPasses: 10,
      humanChances: 2,
      humanPassAttempts: 12,
      humanPassCompletions: 10,
      humanShots: 3,
      humanOnTarget: 2,
      humanGoals: 1,
      humanTackles: 3,
      sprintSeconds: 80,
      resisted: 2,
    },
  });
  finalizeIndividual(c, r);
  for (const stat of ratingLabels)
    assert.ok(c.development.progress[stat] > 0, stat);
  const loaded = JSON.parse(JSON.stringify({ c, r }));
  const before = structuredClone(loaded.c);
  finalizeIndividual(loaded.c, loaded.r);
  assert.deepEqual(loaded.c, before);
});
test("AI-only appearances and full simulation cannot generate development", () => {
  for (const simulated of [false, true]) {
    const c = developmentCareer();
    const before = structuredClone(c.attributes);
    const r = developmentFixture({
      simulated,
      evidence: {
        ...emptyEvidence(),
        minutes: 50,
        shots: 9,
        onTarget: 8,
        tackles: 9,
        passesCompleted: 50,
        passesAttempted: 50,
        distance: 1000,
      },
    });
    finalizeIndividual(c, r);
    assert.deepEqual(c.attributes, before);
    assert.ok(Object.values(c.development.progress).every((n) => n === 0));
    if (simulated) assert.equal(r.individual.stars, null);
  }
});
test("simulated remainder goals do not inflate the played performance rating", () => {
  const e = { ...emptyEvidence(), minutes: 10, humanMinutes: 10 };
  const played = developmentFixture({ evidence: e, simulatedFrom: 10 });
  const simulated = developmentFixture({
    evidence: structuredClone(e),
    simulatedFrom: 10,
    goals: [
      { club: 0, player: "José", minute: 20, simulated: true },
      { club: 0, player: "José", minute: 30, simulated: true },
      { club: 0, player: "José", minute: 40, simulated: true },
    ],
  });
  finalizeIndividual(developmentCareer(), played);
  finalizeIndividual(developmentCareer(), simulated);
  assert.equal(played.individual.stars, simulated.individual.stars);
  assert.deepEqual(
    played.individual.feedbackProfiles,
    simulated.individual.feedbackProfiles,
  );
  assert.equal(simulated.individual.stats.Goals, 3);
});
import { opponentAttributes } from "../src/opponentAttributes.ts";
test("every opponent has six bounded ratings and a unique stable roster identity", () => {
  const seen = new Set();
  let count = 0;
  assert.equal(Object.keys(opponentAttributes).length, 17);
  for (const team of Object.values(opponentAttributes)) {
    assert.equal(Object.keys(team).length, 11);
    for (const player of Object.values(team)) {
      assert.ok(!seen.has(player.id));
      seen.add(player.id);
      count++;
      assert.equal(player.ratings.length, 6);
      assert.ok(
        player.ratings.every((n) => Number.isInteger(n) && n >= 0 && n <= 99),
      );
    }
  }
  assert.equal(count, 187);
});

test("exceptional defenders can earn five-star Player of the Match without scoring", () => {
  const c = { ...developmentCareer(), player: "Jan" };
  const r = developmentFixture({
    played: ["Jan"],
    evidence: {
      ...emptyEvidence(),
      positionMinutes: { Defender: 50 },
      distance: 650,
      minutes: 50,
      humanMinutes: 50,
      passesAttempted: 20,
      passesCompleted: 20,
      tackles: 8,
    },
  });
  finalizeIndividual(c, r);
  assert.equal(r.individual.stars, 5);
  assert.equal(r.individual.label, "Player of the Match");
  assert.equal(r.individual.stats.Goals, 0);
});
test("ordinary quiet appearances remain neutral and no appearance is N/A", () => {
  const quiet = developmentFixture({
    evidence: { ...emptyEvidence(), minutes: 2 },
  });
  finalizeIndividual(developmentCareer(), quiet);
  assert.equal(quiet.individual.stars, 2.5);
  const absent = developmentFixture({ played: [], evidence: emptyEvidence() });
  finalizeIndividual(developmentCareer(), absent);
  assert.equal(absent.individual.stars, null);
});
import { developmentContributions } from "../src/careerPerformance.ts";
import { developmentConfig } from "../src/careerDevelopment.ts";
import { matchFeedback } from "../src/careerFeedback.ts";
test("development normalizes event volume across match lengths and caps after division bonuses", () => {
  const short = {
    ...emptyEvidence(),
    halfMinutes: 2,
    humanMinutes: 50,
    humanTackles: 2,
  };
  const long = { ...short, halfMinutes: 5, humanTackles: 5 };
  assert.equal(
    developmentContributions(short, 1).earned.Tackling,
    developmentContributions(long, 1).earned.Tackling,
  );
  const huge = { ...short, humanTackles: 1000 };
  assert.equal(
    developmentContributions(huge, 1.2).breakdown.Tackling.creditedContribution,
    developmentConfig.limits.Tackling,
  );
  assert.notEqual(
    developmentConfig.xpDivision,
    developmentConfig.developmentDivision,
  );
});
test("feedback is stable, avoids AI-only execution criticism and never fabricates a brief simulated appearance", () => {
  const e = {
    ...emptyEvidence(),
    minutes: 50,
    humanMinutes: 0,
    shots: 25,
    onTarget: 1,
    passesAttempted: 20,
    passesCompleted: 2,
  };
  const a = matchFeedback("id", e, 0, 0, 0, false, true);
  assert.deepEqual(a, matchFeedback("id", e, 0, 0, 0, false, true));
  assert.ok(!a.profiles.includes("Low shooting accuracy"));
  assert.ok(!a.profiles.includes("Poor passing accuracy"));
  const simulated = matchFeedback("sim", undefined, 3, 0, 0, true, true);
  assert.ok(simulated.paragraphs.every((text) => !text.includes("brief")));
  assert.ok(!simulated.profiles.includes("Hat trick"));
});

test("a lone goal is acknowledged with and without detailed match evidence", () => {
  const e = { ...emptyEvidence(), minutes: 30, humanMinutes: 30 };
  const played = matchFeedback("one-goal", e, 1, 0, 0, false, true);
  assert.equal(played.profiles[0], "Goal scored");
  const simulated = matchFeedback(
    "one-goal-sim",
    undefined,
    1,
    0,
    0,
    false,
    true,
  );
  assert.match(simulated.paragraphs[0], /scored 1 goal/);
});
test("feedback turns controlled execution counts into rates, and highlights compare substantial matches", async () => {
  const { matchHighlights } = await import("../src/careerHighlights.ts");
  const shots = {
    ...emptyEvidence(),
    minutes: 45,
    humanMinutes: 45,
    humanShots: 8,
    humanOnTarget: 2,
  };
  const shotFeedback = matchFeedback("shot-rates", shots, 0, 0, 0, false, true);
  assert.equal(shotFeedback.profiles[1], "Low shooting accuracy");
  assert.match(shotFeedback.paragraphs[1], /25%/);
  assert.doesNotMatch(shotFeedback.paragraphs[1], /2 of 8/);
  const passes = {
    ...emptyEvidence(),
    minutes: 45,
    humanMinutes: 45,
    humanPassAttempts: 10,
    humanPassCompletions: 4,
  };
  const passFeedback = matchFeedback(
    "pass-rates",
    passes,
    0,
    0,
    0,
    false,
    true,
  );
  assert.equal(passFeedback.profiles[1], "Poor passing accuracy");
  assert.match(passFeedback.paragraphs[1], /40%/);
  const current = {
    Minutes: 40,
    Tackles: 5,
    Shots: 6,
    "Shots on target": 3,
    "Passing accuracy": 80,
    "Passes attempted": 10,
  };
  const previous = {
    Minutes: 42,
    Tackles: 2,
    Shots: 6,
    "Shots on target": 1,
    "Passing accuracy": 60,
    "Passes attempted": 10,
  };
  const highlights = matchHighlights("improved", current, [], previous);
  assert.ok(
    highlights.some((line) => /won more than twice as many tackles/.test(line)),
  );
  assert.ok(
    matchHighlights("shot-rate", current, []).some((line) =>
      /50% of your shots/.test(line),
    ),
  );
  assert.ok(
    !matchHighlights("short-cameo", current, [], {
      ...previous,
      Minutes: 8,
    }).some((line) => /last match/.test(line)),
  );
});
test("typical qualifying play earns roughly one point per eight fixtures in every attribute", () => {
  const c = developmentCareer();
  const evidence = {
    ...emptyEvidence(),
    humanMinutes: 50,
    activeMinutes: 30,
    meaningfulPasses: 10,
    humanPassAttempts: 10,
    humanPassCompletions: 10,
    sprintSeconds: 32,
    humanTackles: 3,
    humanShots: 2,
    humanOnTarget: 2,
    resisted: 1,
  };
  const before = { ...c.attributes };
  for (let i = 0; i < 8; i++)
    awardDevelopment(
      c,
      `normal-${i}`,
      developmentContributions(evidence, 1, c.attributes).earned,
    );
  for (const stat of ratingLabels)
    assert.equal(c.attributes[stat] - before[stat], 1, stat);
});
test("eight good games grow a high attribute; idle fixtures do not count", () => {
  const c = developmentCareer();
  c.attributes.Tackling = 95;
  const evidence = { ...emptyEvidence(), humanMinutes: 10, humanTackles: 3 };
  for (let i = 0; i < 8; i++)
    awardDevelopment(
      c,
      `modest-${i}`,
      developmentContributions(evidence, 1, c.attributes).earned,
    );
  assert.equal(c.attributes.Tackling, 96);
  const idle = developmentContributions(
    { ...emptyEvidence(), humanMinutes: 50 },
    1,
    c.attributes,
  );
  assert.ok(Object.values(idle.earned).every((n) => n === 0));
});
test("eight qualifying matches earn one Finishing attribute point", () => {
  const c = developmentCareer(),
    before = c.attributes.Finishing;
  for (let i = 0; i < 8; i++) {
    const goals = i < 3 ? 4 : 3;
    const evidence = {
      ...emptyEvidence(),
      humanMinutes: 50,
      humanGoals: goals,
      humanShots: 5,
      humanOnTarget: 5,
    };
    awardDevelopment(
      c,
      `banger-${i}`,
      developmentContributions(evidence, 1, c.attributes).earned,
    );
  }
  assert.equal(c.attributes.Finishing - before, 1);
});
import { careerAudit } from "../src/careerAudit.ts";
test("career audit exports current and archived evidence without chat or mutating the save", () => {
  const c = developmentCareer();
  c.xp = 123;
  c.history = [{ season: 0, division: "beginnerLeague", reports: [] }];
  c.reports = [];
  c.chat = [{ text: "not included" }];
  const r = developmentFixture({
    evidence: {
      ...emptyEvidence(),
      minutes: 50,
      humanMinutes: 50,
      humanTackles: 2,
    },
  });
  finalizeIndividual(c, r);
  c.reports.push(r);
  const before = JSON.stringify(c);
  const exported = JSON.parse(JSON.stringify(careerAudit(c)));
  assert.equal(exported.seasons.length, 2);
  assert.equal(exported.format, "tbfc-career-audit");
  assert.ok(exported.seasons[1].reports[0].individual.developmentBreakdown);
  assert.ok(!JSON.stringify(exported).includes("not included"));
  assert.equal(JSON.stringify(c), before);
});

test("rounded event minutes do not erase a goal scored just before simulation starts", () => {
  const r = developmentFixture({
    simulatedFrom: 21.4,
    goals: [{ club: 0, player: "José", minute: 22 }],
    evidence: { ...emptyEvidence(), minutes: 21.4, humanMinutes: 21.4 },
  });
  finalizeIndividual(developmentCareer(), r);
  assert.ok(
    r.individual.feedbackProfiles.includes("Goal scored") ||
      r.individual.feedbackProfiles.includes("Decisive winning goal"),
  );
});

test("performance grades award exactly zero or one whole notch", () => {
  for (const [tackles, notches] of [
    [0, 0],
    [3, 1],
    [5, 1],
  ]) {
    const result = developmentContributions(
      { ...emptyEvidence(), humanMinutes: 50, humanTackles: tackles },
      1,
    );
    assert.equal(result.earned.Tackling, notches);
    assert.equal(
      result.breakdown.Tackling.grade,
      tackles === 5 ? 3 : notches + 1,
    );
  }
  assert.equal(developmentThreshold(70), 8);
  assert.equal(developmentThreshold(98), 8);
});

test("Player of the Match label and feedback begin at four and a half stars", async () => {
  const { ratingLabelsByHalf } = await import("../src/careerPerformance.ts");
  for (const stars of [4, 4.5, 5]) {
    assert.equal(
      ratingLabelsByHalf[stars * 2] === "Player of the Match",
      stars >= 4.5,
    );
    const feedback = matchFeedback(
      "rating-boundary",
      { ...emptyEvidence(), minutes: 50 },
      0,
      0,
      0,
      true,
      true,
      { stars },
    );
    assert.equal(
      feedback.profiles.includes("Player of the Match"),
      stars >= 4.5,
    );
  }
  const c = { ...developmentCareer(), player: "Jan" };
  const r = developmentFixture({
    played: ["Jan"],
    evidence: {
      ...emptyEvidence(),
      positionMinutes: { Defender: 50 },
      distance: 300,
      minutes: 50,
      humanMinutes: 50,
      passesAttempted: 20,
      passesCompleted: 20,
      tackles: 8,
    },
  });
  finalizeIndividual(c, r);
  assert.equal(r.individual.stars, 4.5);
  assert.equal(r.individual.label, "Player of the Match");
  assert.ok(r.individual.feedbackProfiles.includes("Player of the Match"));
});

test("Pace rewards observed sprint effort at 26 and 50 qualifying seconds", () => {
  for (const [seconds, notches] of [
    [0, 0],
    [25.9, 0],
    [26, 1],
    [33, 1],
    [49.9, 1],
    [50, 1],
    [100, 1],
  ]) {
    const e = { ...emptyEvidence(), humanMinutes: 40, sprintSeconds: seconds };
    assert.equal(
      developmentContributions(e, 1, { Pace: 71 }).earned.Pace,
      notches,
      `${seconds} seconds`,
    );
  }
  const e = { ...emptyEvidence(), humanMinutes: 40, sprintSeconds: 26 };
  assert.equal(
    developmentContributions({ ...e, humanMinutes: 0 }, 1).earned.Pace,
    0,
  );
  assert.equal(developmentContributions(e, 1, { Pace: 99 }).earned.Pace, 0);
});
