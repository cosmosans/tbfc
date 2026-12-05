import { bios } from "./lineupRoles.ts";
const authored: Record<
  string,
  { archetype: string; text: string; tags: string[] }
> = {
  // Sean
  "tbfc:1": {
    archetype: "Shot Stopper",
    text: "Sean offers a link between defense and attack.",
    tags: ["Versatile", "Supportive"],
  },
  "tbfc:3": {
    archetype: "Engine",
    text: "A dependable midfield presence, Jeremy works tirelessly to bring a little order to the chaos.",
    tags: ["Dependable", "Hard-Working", "Composed"],
  },

  // Jan
  "tbfc:4": {
    archetype: "Ball Winner",
    text: "Jan offers a defensive option, looking to win possession and find the next pass.",
    tags: ["Defensive", "Supportive"],
  },
  "tbfc:6": {
    archetype: "Bulldog",
    text: "Meghan brings energy and persistence, running tirelessly to support both defense and attack.",
    tags: ["Energetic", "Persistent", "Attacking"],
  },
  // Nelson
  "tbfc:7": {
    archetype: "Playmaker",
    text: "Nelson offers an attacking option, looking for space and chances around goal.",
    tags: ["Attacking", "Direct"],
  },
  "tbfc:8": {
    archetype: "Bulldog",
    text: "An utilitarian defender who occasionally remembers defending, Chris dives headfirst into both challenges and chances.",
    tags: ["Adventurous", "Versatile", "Team-Minded"],
  },
  "tbfc:9": {
    archetype: "Bulldog",
    text: "An utilitarian defender who occasionally remembers defending, Chris dives headfirst into both challenges and chances.",
    tags: ["Adventurous", "Versatile", "Team-Minded"],
  },
  "tbfc:10": {
    archetype: "Live Wire",
    text: "Quick and direct, Steven looks for space, a defender to beat, and a route up the right wing to goal.",
    tags: ["Quick", "Direct", "Dangerous"],
  },

  // Bjorn
  "tbfc:11": {
    archetype: "Anchor",
    text: "Bjorn offers a defensive option, looking to win possession and find the next pass.",
    tags: ["Defensive", "Supportive"],
  },
  "tbfc:12": {
    archetype: "All-Rounder",
    text: "Stubbs always looks to exploit space, and is just as likely to perfectly set up one of his teammates as he is to score himself.",
    tags: ["High IQ", "Energetic", "Team-Minded"],
  },

  "tbfc:15": {
    archetype: "Craftsman",
    text: "Daniel Lee brings technical quality, creative ideas and a powerful left-footed shot.",
    tags: ["Technical", "Creative", "Dangerous"],
  },

  "tbfc:16": {
    archetype: "Warrior",
    text: "Daniel Lee brings technical quality, creative ideas and a powerful shot.",
    tags: ["Technical", "Creative", "Dangerous"],
  },
  // Spencer
  "tbfc:17": {
    archetype: "Poacher",
    text: "Spencer offers an attacking option, looking for space and chances around goal.",
    tags: ["Attacking", "Direct"],
  },
  "tbfc:27": {
    archetype: "All-Rounder",
    text: "Composed on the ball and relentless in a challenge, José combines creative playmaking with the versatility to contribute end to end.",
    tags: ["Versatile", "Creative", "Competitive"],
  },  // Mandy
  "tbfc:47": {
    archetype: "Defensive Rock",
    text: "Mandy offers a defensive option, looking to win possession and find the next pass.",
    tags: ["Defensive", "Supportive"],
  },

};
export function careerBiography(name: string) {
  const number = bios[name]?.[0];
  const role = bios[name]?.[1] ?? "Attacker";
  const id = `tbfc:${number}`;
  return {
    id,
    draft: !authored[id],
    ...(authored[id] ?? {
      archetype:
        role === "Defender"
          ? "Defensive Presence"
          : role === "Attacker"
            ? "Attacking Option"
            : "Team Player",
      text:
        role === "Defender"
          ? `${name} offers a defensive option, looking to win possession and find the next pass.`
          : role === "Attacker"
            ? `${name} offers an attacking option, looking for space and chances around goal.`
            : `${name} offers a link between defense and attack.`,
      tags:
        role === "Defender"
          ? ["Defensive", "Supportive"]
          : role === "Attacker"
            ? ["Attacking", "Direct"]
            : ["Versatile", "Supportive"],
    }),
  };
}
