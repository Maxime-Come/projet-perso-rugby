const SVG_NS = 'http://www.w3.org/2000/svg';
const PLAYER_RADIUS = 1.2;

/**
 * @param {SVGElement} parent
 * @param {string} id
 * @param {{ color: string, label: string }} config
 */
export function createPlayerMarker(parent, id, config) {
  const g = document.createElementNS(SVG_NS, 'g');
  g.classList.add('player-marker');
  g.dataset.playerId = id;

  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('r', String(PLAYER_RADIUS));
  circle.setAttribute('fill', config.color);

  const text = document.createElementNS(SVG_NS, 'text');
  text.textContent = config.label;

  g.appendChild(circle);
  g.appendChild(text);
  parent.appendChild(g);

  return {
    setPosition(x, y) {
      g.setAttribute('transform', `translate(${x}, ${y})`);
    },
  };
}

export { PLAYER_RADIUS };
