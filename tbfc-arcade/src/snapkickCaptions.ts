import type { SnapkickTemplate } from './snapkickGraphic.ts';

export type SnapkickContext = {
  result: 'win'|'loss'|'draw'; goals:number; conceded:number; knockout:boolean; penalties:boolean;
  completeGoals:boolean; comeback:boolean; lateWinner:boolean; hatTrick?:string; firstGoal?:string;
  shortHanded:boolean; championship:boolean; promotion:boolean;
};
export type CaptionProfile = {
  id:string; results:SnapkickContext['result'][]; priority:number;
  requires?: ('completeGoals'|'hatTrick'|'firstGoal'|'comeback'|'lateWinner'|'championship'|'promotion')[];
  when?:(context:SnapkickContext)=>boolean; exclude?:(context:SnapkickContext)=>boolean;
  variables?:('player'|'goals')[]; phrases:string[];
};
// Outcome eligibility and evidence requirements live beside the copy, not in the view.
export const captionProfiles: CaptionProfile[] = [
  {id:'championship',results:['win'],priority:100,requires:['championship'],phrases:[
    'From Thursday night kickabouts to champions. Let\'s go, Burners!',
    "CHAMPIONS. Has a nice ring to it, doesn't it?", 'What a team. What a season.',
    'Someone get the trophy graphic ready. Oh, wait.']},
  {id:'promotion',results:['win'],priority:99,requires:['promotion'],phrases:[
    'WE ARE GOING UP! What a season from this lot.', 'Another division conquered. Let\'s go, Burners!',
    'Started at the bottom. Look at us now.', 'Next division, here we come.']},
  {id:'comeback',results:['win'],priority:90,requires:['completeGoals','comeback'],phrases:[
    'From the depths of despair to a win. Classic Burners.', 'Never write this lot off.',
    'Somehow, somehow, we got ourselves out of that one.', "What a response from the team. That's what the Burners are about."]},
  {id:'late-winner',results:['win'],priority:85,requires:['completeGoals','lateWinner'],phrases:[
    "Left it ridiculously late, didn't we?", 'Apparently we enjoy making everyone nervous.',
    'Right at the end! What a finish.', 'Worth every stressful minute of that one.']},
  {id:'hat-trick-win',results:['win'],priority:80,requires:['completeGoals','hatTrick'],variables:['player'],phrases:[
    '{player} with THREE tonight. Have yourself a Thursday!', 'A hat trick for {player}! Save that match ball.',
    "Three goals from {player}. Someone's having a good evening.", 'Take a bow, {player}. Three goals and a win!']},
  {id:'hat-trick-loss',results:['loss'],priority:80,requires:['completeGoals','hatTrick'],variables:['player'],phrases:[
    "Three awesome goals from {player} tonight. Shame we couldn't get the result to match.",
    'A hat trick for {player}, but a tough night for the team. We go again.',
    'Three from {player}. Plenty to admire, plenty to work on.', 'A match ball for {player}. Wish it came with a better result.']},
  {id:'hat-trick-draw',results:['draw'],priority:80,requires:['completeGoals','hatTrick'],variables:['player'],phrases:[
    'Three from {player} in a game neither side could quite finish off.',
    'A hat trick for {player}, a point for the Burners.', '{player} takes the match ball. We share the points.',
    'Honours even, but three cheers for {player}.']},
  {id:'first-goal',results:['win','draw','loss'],priority:75,requires:['completeGoals','firstGoal'],variables:['player'],phrases:[
    'A first career goal for {player}! A moment worth keeping.', 'One to remember for {player} tonight: a first career goal.',
    'The first of hopefully many for {player}.', "Get in, {player}! That's the first one on the board."]},
  {id:'short-handed',results:['win'],priority:70,when:c=>c.shortHanded,phrases:[
    'Barely enough players to field a team. Still got it done.', 'Small squad, massive effort.',
    'Everyone who made it tonight put in an absolute shift.', 'Proof that sometimes turning up is half the battle.']},
  {id:'penalties-win',results:['win'],priority:65,when:c=>c.penalties,phrases:[
    'Settled from the spot. Nobody check our heart rates.', 'Through on penalties! That was quite enough suspense.',
    'Cool heads from the spot. Sweaty palms everywhere else.', 'A shootout win for the Burners. Deep breaths, everyone.']},
  {id:'penalties-loss',results:['loss'],priority:65,when:c=>c.penalties,phrases:[
    'Beaten on penalties. A cruel way to finish a proper team effort.', 'Nothing between us until the shootout. Heads up, Burners.',
    'Not our night from the spot. Still proud of this lot.', 'Penalties decided it. We go again.']},
  {id:'high-scoring-win',results:['win'],priority:60,when:c=>c.goals+c.conceded>=7&&c.conceded>=2,phrases:[
    'Defending is apparently optional, but a win is a win.', 'Another completely normal Thursday night of soccer.',
    'Plenty of goals. Questionable defending. Excellent entertainment.', 'That was a soccer game and a cardiovascular event.']},
  {id:'high-scoring-loss',results:['loss'],priority:60,when:c=>c.goals>=3&&c.goals+c.conceded>=7,variables:['goals'],phrases:[
    'We scored {goals} goals and somehow still lost. Thursday soccer, everybody.',
    'The offense looked great. We should probably discuss the other end.',
    'Goals were not the problem tonight.', 'A great evening for the neutral. Less great for us.']},
  {id:'clean-sheet',results:['win'],priority:55,when:c=>c.conceded===0,exclude:c=>c.penalties,phrases:[
    'A clean sheet! Frame it. Put it on the wall.', 'Goals at one end, absolutely nothing at the other. Beautiful.',
    'Defending actually happened tonight. Remarkable scenes.', 'Big performance from the entire team tonight.']},
  {id:'comfortable-win',results:['win'],priority:20,when:c=>c.goals-c.conceded>=2,phrases:[
    'Beautiful soccer tonight. More of that, please. 🔥', "That's more like it, Burners.",
    'Good soccer, good company, a win. Pretty great Thursday.', 'Everything clicked tonight. Let\'s go, Burners!',
    'Productive night at the office. The office is a soccer field.', 'Same again next week, please.',
    'Everyone did their bit tonight. Love to see it.', 'A result to take home with a smile.',
    'This team played some great soccer tonight.', 'Thursday night done right.']},
  {id:'narrow-win',results:['win'],priority:10,phrases:[
    'Never in doubt. Apart from all the bits where it was.', "Made that considerably harder than it needed to be, didn't we?",
    "Not particularly good for the heart, but we'll take the win.", 'A win is a win. Nobody look too closely at how we got there.',
    'Just enough. Exactly enough, actually.', 'One of those wins you feel in your knees tomorrow.',
    'The Burners got it done. Eventually.', 'A close one. Feels good to pull that off.',
    'A little nerve-racking. A lot to like.', 'No spare goals tonight. We used every one.']},
  {id:'heavy-loss',results:['loss'],priority:20,when:c=>c.conceded-c.goals>=3,phrases:[
    'Well. That happened. We go again next Thursday.', 'The less said about that one, the better.',
    'Thursday night soccer builds character. Apparently.', 'Not the result we wanted. Still love this team.',
    'Alright. On to the next one.', 'Sometimes the game gets the better of us. Tonight was one of those nights.',
    'A rough scoreline. Stick together, Burners.', 'A night to learn from, then put behind us.',
    'Plenty for us to work on after that one.', 'Not much went our way. Thanks to everyone who turned up.']},
  {id:'narrow-loss',results:['loss'],priority:10,phrases:[
    'A frustrating one tonight. Plenty to build on though.', 'Not quite our night, but we go again.',
    'Fine margins tonight. Heads up, Burners.', "We'll get them next time.",
    'Close, but not quite. Still proud of the effort.', 'One that got away from us.',
    'The result stings. The team spirit stays.', 'A tough one to take home tonight.',
    'Kept going until the end. On to the next.', 'Could have been our night. Keep at it, Burners.']},
  {id:'scoreless-draw',results:['draw'],priority:20,when:c=>c.goals===0,phrases:[
    'A point, a clean sheet, and several sore knees.', 'Neither net particularly troubled tonight.',
    "A defensive masterclass. Let's go with that.", 'Not one for the highlights reel, perhaps.',
    'No goals. Plenty of running. A point each.', 'Both nets remain in excellent condition.',
    'A clean sheet we can all agree on.', 'The scoreboard had a quiet evening.',
    'Honours even. Goals conspicuously absent.', 'A point earned the hard, scoreless way.']},
  {id:'scoring-draw',results:['draw'],priority:10,phrases:[
    'Honours even tonight.', 'A point each. Probably fair enough.', 'Absolutely no idea how to explain that match.',
    "Could have won it. Could have lost it. Didn't do either.", 'Shared points after a proper contest.',
    'Nothing between the teams at the end of that one.', 'A bit of everything. One point to show for it.',
    'Neither side giving much away in the end.', 'We take the point and keep going.', 'All square. See you next Thursday.']},
];

export function eligibleCaptions(c:SnapkickContext):CaptionProfile[] {
  return captionProfiles.filter(p=>p.results.includes(c.result)&&(!p.when||p.when(c))&&
    !p.exclude?.(c)&&(!p.requires||p.requires.every(key=>Boolean(c[key])))).sort((a,b)=>b.priority-a.priority);
}
export function graphicTemplate(c:SnapkickContext):SnapkickTemplate {
  if(c.championship&&c.result==='win')return 'championship';
  if(c.promotion&&c.result==='win')return 'promotion';
  if(c.comeback&&c.result==='win')return 'comeback';
  if(c.goals+c.conceded>=7&&c.goals>=2&&c.conceded>=2)return 'thriller';
  if(c.result==='win'&&c.conceded===0&&!c.penalties)return 'clean-sheet';
  return c.result==='win'?'victory':c.result==='loss'?'defeat':'draw';
}
