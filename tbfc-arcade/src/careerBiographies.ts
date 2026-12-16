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
    archetype: "The Engine Room",
    text: "Jeremy is the connective tissue of the Turf Burners midfield, winning possession, collecting second balls, and keeping the team moving. He understands that a great attack often begins with a well-timed interception and a simple, intelligent pass. His presence gives more adventurous teammates the confidence to push forward without leaving the team exposed. A championship team needs someone like Jeremy doing the important work in the middle.",
    tags: ["Dependable", "Hard-Working", "Composed"],
  },

  // Jan
  "tbfc:4": {
    archetype: "The Lockdown",
    text: "A dependable defender who understands the importance of maintaining the team's shape, Jan makes life difficult for anyone trying to get past her. She excels at breaking up attacks, protecting her flank, and giving her teammates the freedom to push forward. Her contributions don't always make the highlight reel, but sometimes the best player on the field is the reason the other team never gets a chance.",
    tags: ["Disciplined", "Dependable", "Composed"],
  },
  "tbfc:6": {
    archetype: "The Bulldog",
    text: "A relentless competitor with an engine that never seems to run out of fuel, Meghan is just as comfortable chasing down an opponent as she is leading an attack. Her persistence makes her a nightmare for defenders, particularly when she has room to operate down the left wing. She believes every ball is worth chasing and every teammate deserves support. If there's still time on the clock, Meghan is still running.",
    tags: ["Energetic", "Persistent", "Fearless"],
  },
  // Nelson
  "tbfc:7": {
    archetype: "The Heartbeat",
    text: "Nelson combines attacking creativity with a natural enthusiasm for everything Turf Burners FC represents. Comfortable operating centrally or out wide, he enjoys getting involved in combinations, creating opportunities, and contributing goals himself. His encouragement and appreciation for his teammates help reinforce the sense of community that defines the club. For Nelson, the beautiful game is at its best when everyone is enjoying it together.",
    tags: ["Attacking", "Team-Minded", "Inspirational"],
  },
  "tbfc:8": {
    archetype: "The Wild Card",
    text: "Bringing roller-derby toughness to the squad and never forgetting to bring sour candy refreshments on Thursday nights, Pam is an undeniable force. Whether attacking down the wing or covering a defensive position, she's always capable of changing the rhythm of a match and bringing out the best in her teammates. Known for her tackling, heading, and stamina, she consistently makes an impact on and off the field.",
    tags: ["Adventurous", "Versatile", "Team-Minded"],
  },
  "tbfc:9": {
    archetype: "The Architect",
    text: "A student of the game with an eye for tactics, Chris approaches soccer as both a competitor and a problem solver. Primarily operating down the left flank, he enjoys breaking up attacks, building possession from the back, and finding opportunities to join the attack himself. He's a versatile player who can adapt to different roles and situations, while always thinking about how the Burners can move, combine, and play better together.",
    tags: ["Adventurous", "Versatile", "Team-Minded"],
  },
  "tbfc:10": {
    archetype: "The Assassin",
    text: "With blistering pace, remarkable stamina, and a natural instinct for finding the back of the net, Steven is a constant threat to opposing defenses. His ability to steal possession and turn an innocent-looking situation into a goal makes him particularly dangerous down the right wing, with a habit of making spectacular runs and finishing decisively. Off the field, he brings an understated sense of humor and a genuine commitment to the team.",
    tags: ["Clinical", "Tireless", "Dangerous"],
  },

  // Bjorn
  "tbfc:11": {
    archetype: "The Shield",
    text: "Bjorn brings structure and stability to the Burners, particularly when operating in deeper midfield or defensive positions. His role is to help the team maintain its shape, protect vulnerable spaces, and provide a foundation for more adventurous teammates. He represents the kind of player whose value becomes apparent when a match starts getting chaotic. Every great attack benefits from having someone keeping things together behind it.",
    tags: ["Steady", "Disciplined", "Supportive"],
  },
  "tbfc:12": {
    archetype: "The Instigator",
    text: "A left-footed attacker with a knack for unsettling defenders, Stubbs thrives when cutting inside from the wing or driving the team forward on the counterattack. His game combines intelligent movement, relentless pressure, and a willingness to take on difficult opponents. A founding Burner and guardian of the club's history, he understands what makes this team special. His philosophy is simple: find space, call for the ball, and make something happen.",
    tags: ["Composed", "Competitive", "Dedicated"],
  },

  "tbfc:15": {
    archetype: "The Maestro",
    text: "Technically gifted and exceptionally difficult to dispossess, Daniel is the creative engine of the Burners' attack. He combines intelligent movement, powerful dribbling, excellent ball retention, and devastating finishing to dictate play in the attacking third. Whether threading a pass through a crowded defense or taking matters into his own hands, he makes complicated soccer look effortless. Give Daniel the ball in space and something interesting is about to happen.",
    tags: ["Creative", "Intelligent", "Explosive"],
  },
  "tbfc:18": {
    archetype: "Rising Star",
    text: "An emerging attacking threat on the right wing, Felipe represents the excitement of watching a Burner establish himself within the team. His growing partnership with José and Nadia offers the potential for some dangerous attacking combinations. Having already experienced the joy of scoring his first Turf Burners goal, he's building a story of his own. The best chapters of Felipe's journey may still be ahead of him.",
    tags: ["Pacey", "Promising", "Attack-Minded"],
  },

  "tbfc:16": {
    archetype: "The Live Wire",
    text: "Nadia brings an attacking option to the left side of the Burners, where movement and intelligent combinations can open up even stubborn defenses. Her ability to work alongside creative midfielders and forwards makes her an exciting piece of the team's attacking puzzle. With opportunities to develop her game and establish new partnerships, there's plenty of potential waiting to be unlocked. Nadia is a Burner with an exciting road ahead.",
    tags: ["Dynamic", "Technical", "Attack-Minded"],
  },
  // Spencer
  "tbfc:17": {
    archetype: "The All-Rounder",
    text: "Spencer is the answer to one of recreational soccer's most common questions: who's going to play there tonight? Comfortable operating in defensive midfield and capable of covering multiple positions, he gives the Burners flexibility when their lineup takes an unexpected turn. His value comes from his ability to contribute wherever the team needs him most. Every captain appreciates having Spencer in the available player pool.",
    tags: ["Versatile", "Powerful", "Team-Minded"],
  },
  "tbfc:27": {
    archetype: "The Magician",
    text: "Combining physical strength with exceptional vision and technical ability, José can influence a match from almost anywhere on the field. Give him freedom in the attacking midfield and he'll find passing lanes, turn away from defenders, and unleash spectacular shots that seem to bend around the impossible. He's equally willing to drop deeper, win possession, or even step into goal when the team needs him. There's always a little extra magic when José is on the field.",
    tags: ["Technical", "Powerful", "Expressive"],
  }, // Mandy
  "tbfc:47": {
    archetype: "The Anchor",
    text: "Mandy embraces the unpredictable nature of recreational soccer, stepping into whatever role the team needs her to fill. She's equally willing to get involved in the attack, support her teammates on the wing, or put on the gloves when the Burners need a goalkeeper. Her versatility makes her particularly valuable when match-night availability throws the lineup into chaos. Having Mandy available always gives the captain another option.",
    tags: ["Defensive", "Versatile", "Adaptable"],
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

// Add new artwork here as it becomes available; other archetypes remain text-only.
const archetypeIcons: Record<string, string> = {
  "The Instigator": new URL("./art/archetypes/instigator.png", import.meta.url)
    .href,
  "The Engine Room": new URL("./art/archetypes/engineroom.png", import.meta.url)
    .href,
  "The All-Rounder": new URL("./art/archetypes/allrounder.png", import.meta.url)
    .href,
  "The Anchor": new URL("./art/archetypes/anchor.png", import.meta.url).href,
  "The Architect": new URL("./art/archetypes/architect.png", import.meta.url)
    .href,
  "The Assassin": new URL("./art/archetypes/assassin.png", import.meta.url)
    .href,
  "The Live Wire": new URL("./art/archetypes/livewire.png", import.meta.url)
    .href,
  "The Maestro": new URL("./art/archetypes/maestro.png", import.meta.url).href,
  "Rising Star": new URL("./art/archetypes/risingstar.png", import.meta.url)
    .href,
  "The Shield": new URL("./art/archetypes/shield.png", import.meta.url).href,
  "The Bulldog": new URL("./art/archetypes/bulldog.png", import.meta.url).href,
  "The Heartbeat": new URL("./art/archetypes/heartbeat.png", import.meta.url)
    .href,
  "The Lockdown": new URL("./art/archetypes/lockdown.png", import.meta.url)
    .href,
  "The Magician": new URL("./art/archetypes/magician.png", import.meta.url)
    .href,
  "The Wild Card": new URL("./art/archetypes/wildcard.png", import.meta.url)
    .href,
};
export function careerArchetype(name: string) {
  const { archetype } = careerBiography(name);
  const icon = archetypeIcons[archetype];
  return `${icon ? `<img src="${icon}" width="32" height="32" alt="">` : ""}<span>${archetype}</span>`;
}
