import test from 'node:test';
import assert from 'node:assert/strict';
import {teamQualityChallenges} from '../src/achievements/careerTeamQuality.ts';
const create=()=>({careerType:'captain',season:1,round:0,captain:{playerId:'captain',development:{captain:{attributes:{Passing:75}},mate:{attributes:{Passing:75},development:{start:{Passing:75}}}}}});
test('surpassing captain needs actual teammate growth, strict superiority, and valid ratings',()=>{
 const c=create(),p=c.captain.development.mate;
 assert.deepEqual(teamQualityChallenges(c),[]);p.attributes.Passing=76;assert.deepEqual(teamQualityChallenges(c),['CM-078']);
 p.development.start.Passing=76;assert.deepEqual(teamQualityChallenges(c),[]);
 p.development.start.Passing=70;p.attributes.Passing=75;assert.deepEqual(teamQualityChallenges(c),[]);
 p.attributes.Passing=Infinity;assert.deepEqual(teamQualityChallenges(c),[]);
});
test('chemistry uses saved current draft and bonds, rejecting partial or duplicate lineups',()=>{
 const c=create(),names=['Meghan','Felipe','Steven','Chris','Jeremy','Jan','Sean'];
 c.captain.lineupDraft={fixture:'1:0',shape:'1-3-3',starters:names};c.bonds={};
 for(const a of names)for(const b of names)if(a!==b)c.bonds[[a,b].sort().join('|')]=100;
 assert.ok(teamQualityChallenges(c).includes('CM-092'));
 c.captain.lineupDraft.starters=[...names.slice(0,6),''];assert.equal(teamQualityChallenges(c).includes('CM-092'),false);
 c.captain.lineupDraft.starters=[...names.slice(0,6),names[0]];assert.equal(teamQualityChallenges(c).includes('CM-092'),false);
 c.captain.lineupDraft.starters=names;c.captain.lineupDraft.fixture='0:0';assert.equal(teamQualityChallenges(c).includes('CM-092'),false);
 c.captain.lineupDraft.fixture='1:0';c.careerType='player';assert.deepEqual(teamQualityChallenges(c),[]);
});
