import { careerTitle } from "./careerDevelopment";
import type { Career } from "./careerSeason";
import { bios } from "./lineupRoles";
import { xpFlameTemplate } from "./careerXpFlame";

/** Player card at the top of Player Development's Season Growth panel. */
export function careerPlayerHeaderTemplate(career: Career, portrait: string) {
  const name = career.player;
  const [number, position] = bios[name];
  const level = 1 + Math.floor(career.xp / 100);
  const levelXp = career.xp % 100;
  const xpToNextLevel = 100 - levelXp;

  return `
    <div style="display:flex;align-items:center; flex-direction:row;" class="cr-attribute-player">
      <span class="cr-dev-avatar">
        <span class="cr-dev-sprite" style="background-image:url('${portrait}')" aria-hidden="true"></span>
      </span>
      ${xpFlameTemplate(levelXp, name, level + 1)}
      <div class="cr-player-card-details">
      <div style="display:flex; align-items:center; margin-bottom: .5vw;">
        <div class="player-card-level-number">
          <span>${level}</span>
        </div>

        <h3><div>${name}</div>
           <small class="cr-details-text-number">#${number} · ${careerTitle(career.xp)} ${position}</small>
           </h3>

      </div>
        <small class="cr-details-text-xp">${career.xp}<i>XP</i>Career</span></small>
        <small class="cr-details-text-xp">${xpToNextLevel}<i>XP</i><span>To Next Level</span></small>
      </div>
    </div>`;
}
