import test from 'node:test'
import assert from 'node:assert/strict'
import {createCareer,returnToCareerFriday,finishRound,nextWeek,bookRound,opponent,table,otherLeagueTable,simulateMatch,outcome,scoreboardAt,seasonName,calendarTime} from '../src/careerSeason.ts'
import {careerClubNames,careerClubStars,startingClubDivisions} from '../src/careerLeague.ts'
const roster='Meghan Pam Jan Mandy Jeremy Chris Sean Stubbs José Steven Daniel Nelson Nadia'.split(' ')
const women=new Set(['Meghan','Pam','Jan','Mandy','Nadia'])
test('New careers seed six-team divisions by rating with stable variation',()=>{
 for(const division of ['beginnerLeague','liga404','terminusPremier']){
  const seen=new Set()
  for(let seed=1;seed<=40;seed++){
   const c=createCareer('Sean',division,seed,roster,women,6,true,'team')
   assert.equal(c.leagueClubs.length,6)
   assert.equal(new Set(c.leagueClubs).size,6)
   assert.equal(c.leagueClubs[0],0)
   assert.ok(c.leagueClubs.slice(1).every(index=>c.clubDivisions[careerClubNames[index]]===division))
   assert.equal(Object.keys(c.clubDivisions).length,careerClubNames.length-1)
   assert.equal(Object.values(c.clubDivisions).filter(tier=>tier===division).length,5)
   assert.equal(Object.values(c.otherLeagues).reduce((n,league)=>n+league.clubs.length,0),careerClubNames.length-6)
   assert.ok(Object.values(c.otherLeagues).every(league=>league.clubs.length<=6))
   assert.deepEqual(createCareer('Sean',division,seed,roster,women,6,true,'team').clubDivisions,c.clubDivisions)
   seen.add(c.leagueClubs.slice(1).join(','))
  }
  assert.ok(seen.size>1)
 }
 for(let i=1;i<careerClubNames.length;i++)assert.equal(startingClubDivisions[careerClubNames[i]],careerClubNames[i]==='Cleatwood Mac'?'liga404':careerClubStars[i]<=3?'beginnerLeague':careerClubStars[i]<=4?'liga404':'terminusPremier')
})
test('Six-team career has six league weeks and two top-four playoff weeks',()=>{
 for(const mode of ['champion','stay','bottom','random']){
  const c=createCareer('Sean','liga404',123,roster,women,6,true,'team')
  for(let season=0;season<5;season++){
   assert.equal(new Set(c.schedule.slice(0,6).map((_,i)=>opponent({...c,round:i}))).size,5)
   for(let week=0;week<8;week++){
    const stars=c.leagueClubs.map(index=>careerClubStars[index])
    bookRound(c,stars)
    const {starters,bench}=c.week.sheet
    assert.equal(starters[6],'Sean');assert.equal(new Set([...starters,...bench]).size,11)
    assert.ok(starters.filter(n=>women.has(n)).length>=2)
    for(const n of roster){const answer=c.week.events.filter(e=>e.name===n).at(-1).answer;assert.equal(answer!=='No',[...starters,...bench].includes(n))}
    const live=c.schedule[week].filter(g=>g.a&&g.b)
    for(const round of c.schedule)for(const g of round)assert.ok([1200,1230,1250,1310].includes(g.kickoff))
    for(const g of live){
     assert.equal(scoreboardAt(g,g.kickoff-1).score,null)
     assert.equal(scoreboardAt(g,g.kickoff+25).label,'LIVE 25′')
     assert.equal(scoreboardAt(g,g.kickoff+50).label,'FINAL')
    }
    c.day=5;const r=simulateMatch(c,stars,70,['Rival'])
    if(mode!=='random')r.score=(mode==='bottom'&&week<6)?[0,5]:[5,0]
    finishRound(c,r,stars)
    assert.equal(r.stadium,c.seasonStadiums[week])
    if(week===5){
     const topFour=new Set(table(c,6).slice(0,4).map(row=>row.club))
     assert.ok(c.schedule[6].slice(0,2).every(game=>topFour.has(game.a)&&topFour.has(game.b)))
     assert.equal(c.schedule[6].length,3)
    }
    if(c.otherLeagues.beginnerLeague&&week<6)assert.ok(otherLeagueTable(c.otherLeagues.beginnerLeague).some(row=>row.p>0))
    assert.throws(()=>finishRound(c,r,stars))
    for(const g of live)assert.deepEqual(scoreboardAt(g,1500).score,g.score)
    assert.ok(table(c).every(r=>r.p===Math.min(6,week+1)))
    if(week===7){
     const before=structuredClone(c)
     const place=c.schedule[7].flatMap(outcome).indexOf(0)+1
     nextWeek(c,roster,women,mode!=='stay')
     const last=c.history.at(-1)
     assert.equal(new Set(last.reports.map(r=>r.stadium)).size,6)
     assert.equal(c.seasonStadiums,undefined)
     if(place===1&&before.division!=='terminusPremier'){
      assert.equal(last.promotedClub,mode==='stay'?outcome(before.schedule[7][0])[1]:0)
      assert.equal(last.relegatedClub,before.division==='beginnerLeague'?undefined:outcome(before.schedule[7].at(-1))[1])
      if(mode==='stay'&&season===0)assert.equal(c.clubDivisions[careerClubNames[before.leagueClubs[last.promotedClub]]],'terminusPremier')
     }
     if(before.otherLeagues?.beginnerLeague?.schedule[7]?.[0]&&before.division!=='beginnerLeague'){
      const winner=outcome(before.otherLeagues.beginnerLeague.schedule[7][0])[0]
      assert.equal(c.clubDivisions[careerClubNames[winner]],'liga404')
     }
     assert.equal(c.leagueClubs.length,6)
     assert.equal(new Set(c.leagueClubs).size,6)
     assert.ok(['beginnerLeague','liga404','terminusPremier'].includes(c.clubDivisions['Barely United']))
     if(mode==='bottom')assert.ok(place>=5)
     if(mode==='champion')assert.equal(c.division,'terminusPremier')
     if(mode==='stay')assert.equal(c.division,'liga404')
     assert.equal(calendarTime(c,5)-calendarTime(before,5),14*86400000)
     assert.equal(calendarTime(c)-calendarTime(before,5),86400000)
    }else nextWeek(c,roster,women)
   }
  }
  assert.equal(c.history.length,5);assert.equal(seasonName(5),'Spring 2028')
 }
})

const {seasonConditions, careerConditions} = await import('../src/careerSeason.ts')
test('eight-week weather plans enforce seasonal minimums across years and seeds', () => {
 for(let season=1;season<=16;season++)for(let seed=0;seed<200;seed++){
  const plan=seasonConditions(seed,season), quarter=(season-1)%4
  assert.equal(plan.length,8)
  assert.deepEqual(plan,seasonConditions(seed,season))
  const rain=plan.filter(w=>w.weather==='Rain').length
  const snow=plan.filter(w=>w.weather==='Snow')
  if(quarter===0)assert.ok(rain>=3)
  if(quarter===1)assert.ok(rain>=1)
  if(quarter===2)assert.equal(rain,0)
  if(quarter===3){assert.ok(snow.length>=2);assert.ok(snow.some(w=>w.time==='Night'))}
  else assert.equal(snow.length,0)
 }
 assert.notDeepEqual(seasonConditions(1,4),seasonConditions(2,4))
})
test('career weather survives changing random state and save round trips',()=>{
 const c=createCareer('Sean','liga404',123,roster,women,6,true,'team')
 const plan=structuredClone(c.seasonConditions), seed=c.seed
 assert.deepEqual(c.week.conditions,plan[0])
 for(let round=0;round<8;round++){
  c.round=round;c.seed+=100
  const restored=JSON.parse(JSON.stringify(c))
  assert.deepEqual(careerConditions(restored),plan[round])
  assert.equal(restored.seed,c.seed)
 }
 assert.notEqual(c.seed,seed)
})


test('completion XP requires reaching full time without simulation, including watching from the bench',()=>{
 for(const scenario of [
  {name:'played to full time',simulated:false,mode:'burner',played:['José'],completion:10},
  {name:'subbed off and watched to full time',simulated:false,mode:'burner',played:['José'],events:[{kind:'substitution',minute:20,club:0,player:'José',incoming:'Chris'}],completion:10},
  {name:'watched from bench without appearing',simulated:false,mode:'burner',played:[],completion:10},
  {name:'simulated remainder after appearance',simulated:false,mode:'burner',simulatedFrom:20,played:['José'],completion:0},
  {name:'simulated immediately at kickoff',simulated:false,mode:'burner',simulatedFrom:0,played:[],completion:0},
  {name:'fully simulated',simulated:true,mode:'sim',played:['José'],completion:0},
 ]){
  const c=createCareer('José','beginnerLeague',123,roster,women,6,true,'player');
  c.day=5;
  const report={score:[0,1],goals:[],shots:[0,1],...scenario};
  const before=c.xp;
  finishRound(c,report,c.leagueClubs.map(index=>careerClubStars[index]));
  assert.equal(report.experience.completion,scenario.completion,scenario.name);
  assert.equal(report.experience.appearance,scenario.played.length?10:0,scenario.name);
  assert.equal(c.xp-before,scenario.completion+(scenario.played.length?10:0),scenario.name);
  assert.equal(report.xpEarned,c.xp-before,scenario.name);
  const awarded=c.xp;
  assert.throws(()=>finishRound(c,report,c.leagueClubs.map(index=>careerClubStars[index])));
  assert.equal(c.xp,awarded);
 }
})

test('returning after a match opens Friday once and preserves the completed recap',()=>{
 const c=createCareer('Jan','beginnerLeague',123,roster,women,6,true,'player');
 c.day=5;
 const thursday=calendarTime(c);
 const report={score:[0,1],goals:[],shots:[0,1],simulated:true,mode:'sim',played:['Jan']};
 finishRound(c,report,c.leagueClubs.map(index=>careerClubStars[index]));
 const xp=c.xp;
 assert.equal(returnToCareerFriday(c,roster,women),true);
 assert.equal(c.round,1);
 assert.equal(c.day,-1);
 assert.equal(calendarTime(c)-thursday,86400000);
 assert.equal(new Date(calendarTime(c)).getUTCDay(),5);
 assert.equal(c.reports.at(-1),report);
 assert.equal(c.xp,xp);
 const saved=JSON.stringify(c);
 assert.equal(returnToCareerFriday(c,roster,women),false);
 assert.equal(JSON.stringify(c),saved);
 for(const day of [0,2,5]){
  c.day=day;
  assert.equal(returnToCareerFriday(c,roster,women),false);
  assert.equal(c.day,day);
 }
});
