import test from 'node:test';
import assert from 'node:assert/strict';
import {setMarkerVisibility} from '../src/renderMarkerVisibility.ts';

test('a visible ball overlay does not expose disabled team shapes with inline flex styling',()=>{
 const team={hidden:false,style:{display:'inline-flex'}};
 const ball={hidden:false,style:{display:''}};
 setMarkerVisibility(team,false);
 setMarkerVisibility(ball,true);
 assert.equal(team.hidden,true);
 assert.equal(team.style.display,'none');
 assert.equal(ball.style.display,'inline-flex');
 // Pocket Retro or turning symbols back on restores their layout.
 setMarkerVisibility(team,true);
 assert.equal(team.hidden,false);
 assert.equal(team.style.display,'inline-flex');
 // Leaving Pocket Retro hides them again.
 setMarkerVisibility(team,false);
 assert.equal(team.style.display,'none');
});
