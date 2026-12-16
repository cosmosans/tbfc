import { recordVibeEvent } from "./captainVibe.ts";
import type { Career, Report } from './careerSeason.ts';
import { bios } from './lineupRoles.ts';

export type InboxItem = {
  id: string; playerId: string; season: number; round: number; day: number;
  kind: 'availability' | 'growth' | 'opportunity' | 'training';
  trainingOpportunityId?: string;
  text: string; read: boolean;
  response?: 'accept' | 'decline' | 'encourage' | 'acknowledge';
  reply?: string; outcome?: 'fulfilled' | 'unfulfilled' | 'excused' | 'expired';
  followup?: string;
};
export type CaptainInbox = { version: 1; items: InboxItem[]; processed: string[] };
const idFor = (name: string) => `tbfc:${bios[name]?.[0]}`;
export const inboxName = (id: string) => Object.keys(bios).find(name => idFor(name) === id) ?? 'Burner';
export const inboxUnread = (c: Career) => c.captain?.inbox?.items.filter(item => !item.read).length ?? 0;
/** Reading is explicit; a preview never calls this. */
export function markCaptainMessagesRead(c: Career, playerId?: string) {
  let changed = false;
  for (const item of c.captain?.inbox?.items ?? []) {
    if (item.read || (playerId && item.playerId !== playerId)) continue;
    item.read = true;
    changed = true;
  }
  return changed;
}
const confirmed = (c: Career, name: string, day = c.day) =>
  ['Yes', 'Late'].includes(c.week.events.filter(e => e.name === name && e.day <= day).at(-1)?.answer ?? '');
const pending = (item: InboxItem) => item.response === 'accept' && !item.outcome;
export const inboxCommitments = (c: Career, playerId?: string) =>
  c.captain?.inbox?.items.filter(item => pending(item) && (!playerId || item.playerId === playerId)) ?? [];

/** Deterministic catch-up for old saves; no future availability, random rerolls or rewards on view. */
export function syncCaptainInbox(c: Career) {
  if (!c.captain) return false;
  const before = JSON.stringify(c.captain.inbox);
  const box = c.captain.inbox ??= {version: 1, items: [], processed: []};
  const add = (item: InboxItem) => { if (!box.items.some(old => old.id === item.id)) box.items.push(item); };
  c.week.events.forEach((event, index) => {
    if (event.day > c.day || event.name === c.player || !bios[event.name]) return;
    const occurrence = c.week.events.slice(0,index).filter(e => e.name === event.name && e.day === event.day && e.answer === event.answer).length;
    add({id: `availability:${c.season}:${c.round}:${idFor(event.name)}:${event.day}:${event.answer}:${occurrence}`, playerId:idFor(event.name),
      season:c.season, round:c.round, day:event.day, kind:'availability', read:false,
      text:event.message || `Hey ${c.player}, my availability for this match is ${event.answer.toLowerCase()}.`});
  });
  // Two requests at most per fixture; availability never becomes a morale penalty.
  let count = box.items.filter(i => i.kind === 'opportunity' && i.season === c.season && i.round === c.round).length;
  if (c.reports.length === c.round && c.reports.length >= 2) {
    for (const name of Object.keys(bios)) {
      const playerId = idFor(name);
      if (count >= 2) break;
      if (name === c.player || bios[name][1] === 'Goalkeeper' || !confirmed(c,name) ||
          c.reports.slice(-2).some(r => r.played.includes(name)) ||
          box.items.some(i => i.kind === 'opportunity' && i.playerId === playerId && i.season === c.season && (i.round >= c.round - 2 || pending(i)))) continue;
      const history = c.captain.development?.[playerId]?.history;
      const last = history?.at(-1);
      const progress = last ? Object.values(last.changes).reduce((n,x) => n + (x?.earned ?? 0),0) : 0;
      add({id:`opportunity:${c.season}:${c.round}:${playerId}`,playerId,season:c.season,round:c.round,day:c.day,
        kind:'opportunity',read:false,
        text:progress > 0
          ? `Hey ${c.player}, I earned ${progress} attribute notches in my last recorded match. I've missed the last two games and I'm available this week. Could I get some playing time to keep working on it?`
          : `Hey ${c.player}, I'm available this week. I haven't played in the last two games. Any chance I can get some time on the field?`});
      count++;
    }
  }
  return before !== JSON.stringify(box);
}

export function respondToInbox(c: Career, id: string, response: NonNullable<InboxItem['response']>) {
  const item = c.captain?.inbox?.items.find(i => i.id === id);
  if (!item || item.response || item.outcome) return false;
  const allowed = item.kind === 'opportunity' ? ['accept','decline'] : item.kind === 'growth' ? ['encourage'] : ['acknowledge'];
  if (!allowed.includes(response)) return false;
  if (item.kind === 'opportunity' && (item.season !== c.season || item.round !== c.round || c.reports.length > c.round)) return false;
  if (response === 'accept' && !confirmed(c,inboxName(item.playerId))) return false;
  item.read = true;
  item.response = response;
  item.reply = response === 'accept' ? "I'll get you on the field this match if you're available."
    : response === 'decline' ? "I hear you. I can't promise playing time this week, but thanks for checking in."
    : response === 'encourage' ? "That work is showing. Keep it going — glad you're part of this team."
    : "Thanks for letting me know.";
  return true;
}

const progressGreetings = (captain: string) => [
  `Hey ${captain}`, "Hey Cap", "Hola Cap", "Hey Captain", `Hola ${captain}`,
  "Great game Cap!", "That was quite a night.", "Glad to be home.",
  "Late games mean no traffic home!",
];
const progressOpenings = [
  "some progress from that match: ",
  "I really found my footing that match: ",
  "wanted to share my progress: ",
  "check it out: ",
  "here's a progress breakdown for me: ",
  "hard work has been paying off: ",
];
const progressClosings = [
  "Feels good to see the work adding up!",
  "Feels great!",
  "I'm definitely growing as a player.",
  "I almost feel like a new player.",
  "I'm proud of myself!",
  "I'm pretty proud of that performance.",
  "That was playtime well spent.",
];
const randomPhrase = (phrases: string[]) => phrases[Math.floor(Math.random() * phrases.length)];

/** Called once the match report and actual growth are final, before the fixture rolls forward. */
export function settleCaptainInbox(c: Career, report: Report) {
  if (!c.captain) return;
  const box = c.captain.inbox ??= {version:1,items:[],processed:[]};
  const key = `${c.season}:${c.round}`;
  if (box.processed.includes(key)) return;
  for (const item of box.items) {
    if (item.kind !== 'opportunity' || item.season !== c.season || item.round !== c.round || item.outcome) continue;
    if (pending(item)) {
      const name = inboxName(item.playerId);
      item.outcome = report.played.includes(name) ? 'fulfilled' : !confirmed(c,name,5) ? 'excused' : 'unfulfilled';
      item.followup = item.outcome === 'fulfilled' ? 'Thanks for getting me out there, Captain. I appreciate the opportunity.'
        : item.outcome === 'excused' ? "I couldn't make this one after all. Let's leave that playing-time plan for another day."
        : "I didn't get on the field this time. Can we keep that in mind when we plan the next one?";
      if(item.outcome==='fulfilled') recordVibeEvent(c,item.playerId,`playing-time:${key}:${item.id}`,'fulfilled-playing-time');
      if(item.outcome==='unfulfilled') recordVibeEvent(c,item.playerId,`playing-time:${key}:${item.id}`,'broken-promise');
      item.read = false;
    } else if (!item.response) { item.outcome = 'expired'; item.followup = 'Match finished before a playing-time commitment was made.'; if(confirmed(c,inboxName(item.playerId),5)) recordVibeEvent(c,item.playerId,`playing-time:${key}:${item.id}`,'unmet-request'); }
  }
  for (const [name,growth] of Object.entries(report.squadGrowth ?? {})) {
    if (name === c.player || !bios[name]) continue;
    const earned = Object.entries(growth.changes).filter(([,change]) => change && change.earned > 0);
    if (!earned.length) continue;
    const details = earned.map(([label,change]) => `+${change!.earned} ${label}`).join(', ');
    const greeting = randomPhrase(progressGreetings(c.player));
    const opening = randomPhrase(progressOpenings);
    const intro = /[.!]$/.test(greeting)
      ? `${greeting} ${opening.charAt(0).toUpperCase()}${opening.slice(1)}`
      : `${greeting}, ${opening}`;
    box.items.push({id:`growth:${key}:${idFor(name)}`,playerId:idFor(name),season:c.season,round:c.round,day:5,
      kind:'growth',read:false,text:`${intro}${details}. ${randomPhrase(progressClosings)}`});
  }
  box.processed.push(key);
}
