/** Keep the career's 3840 × 2160 composition at every game-frame size.
 * Normalize lengths together: scaling only fonts leaves padding, minimum sizes,
 * and clamp() limits fighting the smaller viewport. No DOM transforms, so cursor
 * hit testing and native dialog positioning continue using screen coordinates.
 */
export function careerCanvasCss(source: string): string {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(source);
  const lengths = (value: string) => value.replace(
    /url\([^)]*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|(-?(?:\d*\.)?\d+)(dvh|vh|vw|px|rem)\b/g,
    (token, number, unit) => {
      if (number === undefined) return token;
      const factor = unit === 'px' ? 1 : unit === 'rem' ? 16 : unit === 'vw' ? 38.4 : 21.6;
      return `calc(${Number(number) * factor} * var(--career-pixel))`;
    },
  );
  const rules = (list: CSSRuleList): string => Array.from(list).map(rule => {
    if (rule instanceof CSSMediaRule) {
      // A console layout must not switch to phone/tablet arrangements as it
      // shrinks. Keep non-size queries (including reduced motion) live.
      const condition = rule.conditionText.replace(
        /\((min|max)-(width|height):\s*([\d.]+)px\)/g,
        (_, bound, axis, size) => {
          const reference = axis === 'width' ? 3840 : 2160;
          const matches = bound === 'min' ? reference >= Number(size) : reference <= Number(size);
          return matches ? '(min-width: 0px)' : '(max-width: 0px)';
        },
      );
      return `@media ${condition} {${rules(rule.cssRules)}}`;
    }
    if (rule instanceof CSSStyleRule || rule instanceof CSSKeyframeRule) {
      const selector = rule instanceof CSSStyleRule ? rule.selectorText : rule.keyText;
      // Keep shorthand declarations intact. Variable-bearing shorthands have
      // pending longhand values in CSSOM; enumerating them drops font families,
      // backgrounds, and borders before their variables can be resolved.
      let declarations = lengths(rule.style.cssText);
      const fontSize = rule.style.getPropertyValue('font-size') ||
        rule.style.getPropertyValue('font').match(/(?:^|\s)([\d.]+(?:px|rem|vw|vh))(?:\s|\/)/)?.[1];
      if (fontSize && /[\d(]/.test(fontSize)) {
        const priority = rule.style.getPropertyPriority('font-size') || rule.style.getPropertyPriority('font');
        // Keep the laptop readability boost, easing to the original .55vw
        // supporting-text size on 4K. Larger authored sizes remain untouched.
        const minimum = 'min(calc(28.8 * var(--career-pixel)), max(16px, calc(21.12 * var(--career-pixel))))';
        declarations += `font-size:max(${minimum}, ${lengths(fontSize)})${priority ? ' !important' : ''};`;
      }
      return `${selector}{${declarations}}`;
    }
    if (rule instanceof CSSKeyframesRule) return `@keyframes ${rule.name}{${rules(rule.cssRules)}}`;
    return rule.cssText;
  }).join('\n');
  return rules(sheet.cssRules);
}
