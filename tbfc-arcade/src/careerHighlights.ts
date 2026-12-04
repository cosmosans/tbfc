/** Only recorded facts belong in event-level praise. No inferred shot quality or match narrative. */
export const highlightBank = {
  hatTrick: ['Three goals on the scoresheet: a hat trick to take home.', 'You found the net {goals} times, bringing home a hat trick.'],
  manyGoals: ['You scored {goals} goals in a remarkable shift in front of goal.'],
  brace: ['Two goals gave you a brace to remember.', 'You found the net twice, putting a brace on the scoresheet.'],
  goal: ['You found the net at {minute}′.'],
  assist: ['You supplied the assist for {name}’s goal at {minute}′.', 'Your pass set up {name} to score at {minute}′.'],
  assists: ['You set up {assists} goals for your teammates.'],
  tackles: ['With {tackles} tackles won, you made opponents work for their possession.', 'You won the ball in {tackles} tackles—a busy shift in the challenge.'],
  chances: ['You created {chances} chances for your teammates.', 'Your passing produced {chances} chances to score.'],
  perfect: ['You nailed {perfect} perfect passes, giving your distribution a precise touch.'],
  passing: ['You completed {completed} of {attempted} passes, keeping the ball moving.'],
} as const;
type HighlightEvent = {kind:string;minute:number;related?:string};
export function matchHighlights(seed:string, stats:Record<string,number|null>, events:HighlightEvent[]):string[] {
  let hash=Array.from(seed).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
  const lines:string[]=[];
  const say=(key:keyof typeof highlightBank,facts:Record<string,string|number>)=>{
    const bank=highlightBank[key];
    const phrase=bank[hash%bank.length];
    hash=(Math.imul(hash,1664525)+1013904223)>>>0;
    lines.push(phrase.replace(/\{(\w+)\}/g,(_,key)=>String(facts[key]??'')));
  };
  const goals=stats.Goals??0, assists=stats.Assists??0;
  const goal=events.find(e=>e.kind==='Goal');
  const assist=events.find(e=>e.kind==='Assist'&&e.related);
  if(goals>=4)say('manyGoals',{goals});
  else if(goals===3)say('hatTrick',{goals});
  else if(goals===2)say('brace',{});
  else if(goals===1&&goal)say('goal',{minute:Math.floor(goal.minute)});
  else if(goals===1)lines.push('You added a goal to the scoresheet.');
  if(assist)say('assist',{name:assist.related!,minute:Math.floor(assist.minute)});
  else if(assists>1)say('assists',{assists});
  else if(assists===1)lines.push('You supplied the final pass for a teammate to score.');
  if((stats.Tackles??0)>=2)say('tackles',{tackles:stats.Tackles!});
  if(stats['Chances created']===1)lines.push('You created a chance for a teammate to score.');
  else if((stats['Chances created']??0)>1)say('chances',{chances:stats['Chances created']!});
  if(stats['Perfect passes']===1)lines.push('You nailed a perfect pass, getting the timing just right.');
  else if((stats['Perfect passes']??0)>1)say('perfect',{perfect:stats['Perfect passes']!});
  if((stats['Passes completed']??0)>=5&&(stats['Passing accuracy']??0)>=75)
    say('passing',{completed:stats['Passes completed']!,attempted:stats['Passes attempted']!});
  // No invented standout moments when the evidence is thin.
  return lines.slice(0,3);
}
