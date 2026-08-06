import { createPlayerMarker } from './PlayerMarker.js';
import { createBallMarker, BALL_OFFSET } from './BallMarker.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEWBOX_MARGIN_M = 2;

export class Field {
  /**
   * @param {HTMLElement} container
   * @param {Record<string, { color: string, label: string }>} playersConfig
   */
  constructor(container) {
    this.container = container;
    this.playersConfig = {};
    this.playerIds = [];
    this.fieldConfig = { widthM: 60, heightM: 35, originX: 0, originY: 0 };

    this.svg = document.createElementNS(SVG_NS, 'svg');
    this.svg.classList.add('field-svg');
    this.container.appendChild(this.svg);

    this.grassRect = null;
    this.markersLayer = null;
    this.playerMarkers = {};
    this.ballMarker = null;

    this.buildStaticLayers();
  }

  buildStaticLayers() {
    this.linesLayer = document.createElementNS(SVG_NS, 'g');
    this.linesLayer.classList.add('field-lines');
    this.svg.appendChild(this.linesLayer);

    this.labelsLayer = document.createElementNS(SVG_NS, 'g');
    this.labelsLayer.classList.add('field-labels');
    this.svg.appendChild(this.labelsLayer);

    this.markersLayer = document.createElementNS(SVG_NS, 'g');
    this.markersLayer.classList.add('field-markers');
    this.svg.appendChild(this.markersLayer);
  }

  setPlayers(playersConfig) {
    this.playersConfig = playersConfig ?? {};
    this.playerIds = Object.keys(this.playersConfig).sort((a, b) => Number(a) - Number(b));
    this.markersLayer.innerHTML = '';
    this.playerMarkers = {};

    for (const id of this.playerIds) {
      const config = this.playersConfig[id];
      if (config) {
        this.playerMarkers[id] = createPlayerMarker(this.markersLayer, id, config);
      }
    }
    this.ballMarker = createBallMarker(this.markersLayer);
  }

  /**
   * @param {{ widthM: number, heightM: number, originX: number, originY: number }} fieldConfig
   */
  setFieldConfig(fieldConfig) {
    this.fieldConfig = fieldConfig;
    const { widthM, heightM, lines = [], verticalGuides = [], direction } = fieldConfig;

    this.svg.setAttribute(
      'viewBox',
      `${-VIEWBOX_MARGIN_M} ${-VIEWBOX_MARGIN_M} ${widthM + VIEWBOX_MARGIN_M * 2} ${heightM + VIEWBOX_MARGIN_M * 2}`
    );
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    this.linesLayer.innerHTML = '';
    this.labelsLayer.innerHTML = '';

    const grass = document.createElementNS(SVG_NS, 'rect');
    grass.setAttribute('width', String(widthM));
    grass.setAttribute('height', String(heightM));
    grass.classList.add('field-grass');
    this.linesLayer.appendChild(grass);

    this.drawLine(0, 0, widthM, 0, 'field-line');
    this.drawLine(0, heightM, widthM, heightM, 'field-line');
    this.drawLine(0, 0, 0, heightM, 'field-line');
    this.drawLine(widthM, 0, widthM, heightM, 'field-line');

    for (const line of lines) {
      this.drawLine(0, line.y, widthM, line.y, line.major ? 'field-line' : 'field-guide');
      const labelY = line.y <= 1 ? line.y + 1.6 : line.y - 0.7;
      this.drawLabel(widthM - 1.5, labelY, line.label, 'end');
    }

    for (const guide of verticalGuides) {
      this.drawLine(guide.x, 0, guide.x, heightM, 'field-dashed-guide');
      this.drawLabel(guide.x, heightM - 1, guide.label, 'middle');
    }

    if (direction) {
      this.drawDirectionArrow(direction);
    }
  }

  drawLine(x1, y1, x2, y2, className) {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('x1', String(x1));
    line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2));
    line.setAttribute('y2', String(y2));
    line.classList.add(className);
    this.linesLayer.appendChild(line);
  }

  drawLabel(x, y, text, anchor) {
    const label = document.createElementNS(SVG_NS, 'text');
    label.setAttribute('x', String(x));
    label.setAttribute('y', String(y));
    label.setAttribute('text-anchor', anchor);
    label.textContent = text;
    this.labelsLayer.appendChild(label);
  }

  drawDirectionArrow(direction) {
    const x = direction.x ?? 5;
    const fromY = direction.fromY ?? this.fieldConfig.heightM - 4;
    const toY = direction.toY ?? 4;

    const arrow = document.createElementNS(SVG_NS, 'g');
    arrow.classList.add('direction-arrow');

    const shaft = document.createElementNS(SVG_NS, 'line');
    shaft.setAttribute('x1', String(x));
    shaft.setAttribute('y1', String(fromY));
    shaft.setAttribute('x2', String(x));
    shaft.setAttribute('y2', String(toY));

    const head = document.createElementNS(SVG_NS, 'path');
    head.setAttribute('d', `M ${x - 1.1} ${toY + 1.6} L ${x} ${toY} L ${x + 1.1} ${toY + 1.6}`);

    const text = document.createElementNS(SVG_NS, 'text');
    text.setAttribute('x', String(x + 1.7));
    text.setAttribute('y', String((fromY + toY) / 2));
    text.textContent = direction.label ?? 'Sens du jeu';

    arrow.appendChild(shaft);
    arrow.appendChild(head);
    arrow.appendChild(text);
    this.labelsLayer.appendChild(arrow);
  }

  /**
   * @param {Record<string, { x: number, y: number }>} playerPositions
   * @param {{ x: number, y: number } | null} ballPosition
   */
  updatePositions(playerPositions, ballPosition) {
    for (const id of this.playerIds) {
      const pos = playerPositions[id];
      if (pos && this.playerMarkers[id]) {
        this.playerMarkers[id].setPosition(pos.x, pos.y);
      }
    }

    if (ballPosition && this.ballMarker) {
      this.ballMarker.setPosition(
        ballPosition.x + BALL_OFFSET.x,
        ballPosition.y + BALL_OFFSET.y
      );
    }
  }
}
