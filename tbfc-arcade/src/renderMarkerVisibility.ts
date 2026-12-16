/** Inline flex styling overrides the browser's default [hidden] rule.
 * Keep display explicit so the ball overlay cannot expose disabled team markers.
 */
export function setMarkerVisibility(
  element: Pick<HTMLElement, 'hidden'> & {style: Pick<CSSStyleDeclaration, 'display'>},
  visible: boolean,
) {
  element.hidden = !visible;
  element.style.display = visible ? 'inline-flex' : 'none';
}
