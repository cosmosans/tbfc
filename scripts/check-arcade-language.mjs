import {readFileSync} from 'node:fs';
const files=['careerPhrases.ts','careerConversation.ts','careerMilestones.ts','careerFeedbackBank.ts','careerBiographies.ts','careerHighlights.ts','snapkickCaptions.ts','captainBrief.ts','loadingScreenData.json','tutorial/script.json'];
// Advisory only: words such as babysitter, booked appointments, feature names and code identifiers need context.
const review=/\b(colour|favourite|defence|centre|judgement|towards|knackered|lads|footballer)\b|\b(you lot|these lot|on the bounce|right at the death|between the sticks)\b/ig;
let count=0;
for(const name of files){const file=`tbfc-arcade/src/${name}`;readFileSync(file,'utf8').split('\n').forEach((line,i)=>{review.lastIndex=0;if(review.test(line)){console.log(`${file}:${i+1}: ${line.trim()}`);count++;}});}
console.log(count?`${count} passages to review (advisory; proper names may be intentional).`:'No flagged regional-language passages in authored narrative banks.');
