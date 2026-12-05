// Versioned SVG composition is saved with the post, so future layouts cannot rewrite history.
export type SnapkickTemplate = 'victory' | 'defeat' | 'draw' | 'thriller' | 'clean-sheet' | 'comeback' | 'promotion' | 'championship';
export const escapeMarkup = (value: unknown) => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
export type GraphicInput = {
  template: SnapkickTemplate; headline: string; seasonLabel: string; division: string; matchday: number;
  stage: string; home: {name:string;crest:string}; away:{name:string;crest:string};
  score: [number,number]; pens?: [number,number]; variation:number;
};
export function snapkickGraphic(p: GraphicInput): string {
  const festive = p.template === 'championship' || p.template === 'promotion';
  const accent = festive ? '#f5ce68' : p.template === 'clean-sheet' ? '#9bdbc5' : p.template === 'draw' ? '#c8b7e8' : '#f27849';
  const bg = p.template === 'defeat' ? '#272835' : '#1c2427';
  const text = (x:number,y:number,size:number,value:string,fill='#fff5e7',font='Upheaval, monospace') => `<text x="${x}" y="${y}" fill="${fill}" font-family="${font}" font-size="${size}" text-anchor="middle">${escapeMarkup(value)}</text>`;
  const team = (side:'home'|'away',x:number) => {
    const t=p[side], words=t.name.split(' '), lines:string[]=[];
    for(const word of words){if(!lines.length||`${lines.at(-1)} ${word}`.length>19)lines.push(word);else lines[lines.length-1]+=' '+word;}
    return `<rect x="${x-70}" y="169" width="140" height="140" rx="70" fill="#ffffff" fill-opacity=".06"/>${t.crest?`<image href="snapkick-asset:${escapeMarkup(t.crest)}" x="${x-58}" y="181" width="116" height="116" preserveAspectRatio="xMidYMid meet"/>`:''}${lines.map((line,i)=>text(x,340+i*24,21,line)).join('')}`;
  };
  const decoration = festive
    ? Array.from({length:22},(_,i)=>`<rect x="${18+(i*79)%604}" y="${32+(i*117)%480}" width="7" height="16" fill="${accent}" opacity=".3" transform="rotate(${i*17} ${18+(i*79)%604} ${32+(i*117)%480})"/>`).join('')
    : p.template==='comeback'||p.template==='thriller'
      ? `<path d="M-60 540 360 120H470L50 540ZM170 640 650 160V270L280 640Z" fill="${accent}" opacity=".13"/>`
      : p.template==='clean-sheet'
        ? `<path d="M320 100 570 185V385Q570 520 320 600Q70 520 70 385V185Z" fill="none" stroke="${accent}" stroke-width="3" opacity=".2"/>`
        : `<path d="M${p.variation?0:640} 0 320 320 ${p.variation?640:0} 640" fill="none" stroke="${accent}" stroke-width="160" opacity=".06"/>`;
  const label=`${p.home.name} ${p.score[0]}–${p.score[1]} ${p.away.name}${p.pens?`, penalties ${p.pens.join('–')}`:''}. ${p.headline}. ${p.seasonLabel}, ${p.division}, matchday ${p.matchday}.`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" role="img" aria-label="${escapeMarkup(label)}"><rect width="640" height="640" fill="${bg}"/>${decoration}<path d="M0 0H640V10H0Z" fill="${accent}"/>${text(320,47,17,'TURF BURNERS FOOTBALL CLUB',accent)}${text(320,112,p.headline.length>19?33:45,p.headline)}${text(320,145,15,'FULL TIME',accent)}${team('home',166)}${team('away',474)}${text(320,440,100,p.score.join(' – '))}${p.pens?text(320,478,20,`${p.pens.join(' – ')} ON PENALTIES`,accent):text(320,478,17,p.stage,accent)}<path d="M48 526H592" stroke="${accent}" opacity=".45"/>${text(320,561,21,`${p.seasonLabel} · ${p.division}`)}${text(320,593,17,`MATCHDAY ${p.matchday}  /  #TasteTheTurf`,accent)}</svg>`;
}
