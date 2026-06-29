const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * @param {SVGElement} parent
 */
export function createBallMarker(parent) {
  const g = document.createElementNS(SVG_NS, 'g');
  g.classList.add('ball-marker');

  const ellipse = document.createElementNS(SVG_NS, 'ellipse');
  ellipse.setAttribute('rx', '0.55');
  ellipse.setAttribute('ry', '0.35');

  g.appendChild(ellipse);
  parent.appendChild(g);

  return {
    setPosition(x, y) {
      g.setAttribute('transform', `translate(${x}, ${y})`);
    },
  };
}

export const BALL_OFFSET = { x: 0.6, y: 0.3 };
