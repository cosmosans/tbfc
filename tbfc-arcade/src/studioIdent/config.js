import {StaticPeachTimeline} from './timeline.js';
// Approved studio configuration. Never read playground localStorage.
const config=structuredClone(StaticPeachTimeline.DEFAULTS);
Object.assign(config,{
 duration:8500,speed:1,
 render:{mode:'arcade-crt',intensity:0.7,crispText:true,overrides:{'arcade-crt':{curvature:0.008,scanWidth:0.43},scanlines:{curvature:0.004,mask:0.25}}},
 disturbances:{big:{times:[6392,6926,7000],duration:500,strength:1},little:{times:[680,3000,4222],duration:370,strength:0.55}},
 audioMode:'mixed'
});
config.cues.mixed={file:'full-score-keys.mp3',start:0,volume:1};
export const StaticPeachConfig=StaticPeachTimeline.validate(config);
