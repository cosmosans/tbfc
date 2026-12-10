import { padBadge } from './screenUI';

const gameplayKeys: Record<string,string> = {A:'J',B:'Space',X:'K',Y:'U',LB:'Q / Tab',RB:'H',LT:'Q',RT:'Shift',LS:'WASD',RS:'Controller only'};

const escape = (text: string) => text.replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

// A is also an ordinary article. Require button context or explicit (A)/{A}.
export function loadingTipMarkup(text: string): string {
  const buttons = /\(([ABXY]|LB|RB|LT|RT|LS|RS)\)|\{([ABXY]|LB|RB|LT|RT|LS|RS)\}|\b([ABXY]|LB|RB|LT|RT|LS|RS)\b/g;
  let result = '', end = 0;
  for (const match of text.matchAll(buttons)) {
    const at = match.index!, button = match[1] ?? match[2] ?? match[3];
    const before = text.slice(0, at), after = text.slice(at + match[0].length);
    const isButton = button !== 'A' || !!(match[1] || match[2]) ||
      /\b(?:press|tap|hold|release|use|hit|push|double-tap)\s+$/i.test(before) ||
      /[+\/]\s*$/.test(before) || /^\s*(?:[+\/]|button\b|to\s+(?:pass|continue|select|confirm)\b)/i.test(after);
    result += escape(text.slice(end, at)) + (isButton ? padBadge(button, gameplayKeys[button]) : escape(match[0]));
    end = at + match[0].length;
  }
  return result + escape(text.slice(end));
}
