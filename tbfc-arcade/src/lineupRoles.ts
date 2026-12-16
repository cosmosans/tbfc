import {burnerPositionPreferences, positionPreferenceCost} from './burnerPositions.ts'
import {streetFormations} from './matchRules.ts'
export const classicFormations = {
  "1-3-3": [
    ["LW", "ST", "RW"],
    ["LB", "CDM", "RB"],
  ],
  "1-3-1-2": [["ST", "ST"], ["CAM"], ["LB", "CDM", "RB"]],
  "1-2-1-3": [["LW", "ST", "RW"], ["CAM"], ["LCB", "RCB"]],
  "1-2-3-1": [["ST"], ["LW", "CAM", "RW"], ["LCB", "RCB"]],
};
export const formations = {...classicFormations, ...Object.fromEntries(Object.entries(streetFormations).map(([id,f])=>[id,f.rows]))} as typeof classicFormations & Record<keyof typeof streetFormations, readonly (readonly string[])[]>;
export type Shape = keyof typeof formations;

export type PlayerRole = "Defender" | "Attacker" | "Goalkeeper";
export const bios: Record<string, [number, PlayerRole]> = {
    Bjorn: [11, "Defender"],
    Nadia: [16, "Attacker"],
    Felipe: [18, "Attacker"],
    Nelson: [7, "Attacker"],
    Daniel: [15, "Attacker"],
    Steven: [10, "Attacker"],
    José: [27, "Attacker"],
    Meghan: [6, "Attacker"],
    Pam: [8, "Attacker"],
    Jan: [4, "Defender"],
    Mandy: [47, "Defender"],
    Jeremy: [3, "Defender"],
    Chris: [9, "Defender"],
    Sean: [1, "Goalkeeper"],
    Stubbs: [12, "Attacker"],
    Spencer: [17, "Attacker"],
  };

const roleGroups:Record<string,string>={
 LW:'Attacker',ST:'Attacker',RW:'Attacker',CAM:'Attacker',CDM:'Defender',
 CB:'Defender',CM:'Attacker',LM:'Attacker',RM:'Attacker',LB:'Defender',RB:'Defender',LCB:'Defender',RCB:'Defender',GK:'Goalkeeper'
}
export function outOfPosition(club:string,name:string|null,role:string){
 if(club!=='Turf Burners FC'||!name)return false
 if(burnerPositionPreferences[name])return positionPreferenceCost(name,role)>21
 return !!bios[name]&&bios[name][1]!==roleGroups[role]
}
