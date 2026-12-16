import {eligible, type Context} from './eligibility.ts';
import {readState, storageKey, type Storage} from './engine.ts';
import type {TutorialProgress} from '../tutorial/progress.ts';
export function syncTutorialChallenge(storage:Storage, context:Context, progress:TutorialProgress) {
  try {
    if(!progress.completed || !eligible(context,{class:'training'}))return {unlocked:[],saved:true};
    const state=readState(storage);
    if(state.unlocked['ACH-111'])return {unlocked:[],saved:true};
    state.unlocked['ACH-111']=new Date().toISOString();
    storage.setItem(storageKey,JSON.stringify(state));
    return {unlocked:['ACH-111'],saved:true};
  } catch(error) {return {unlocked:[],saved:false,error:String(error)};}
}
