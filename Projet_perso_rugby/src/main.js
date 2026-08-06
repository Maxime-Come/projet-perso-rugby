import { loadConfig, getVariant } from './config/loader.js';
import { Field } from './field/Field.js';
import { AnimationRunner } from './animation/runner.js';

const fieldContainer = document.getElementById('field-container');
const categorySelect = document.getElementById('category-select');
const comboSelect = document.getElementById('combo-select');
const variantSelect = document.getElementById('variant-select');
const playbackModeSelect = document.getElementById('playback-mode-select');
const playPauseBtn = document.getElementById('play-pause-btn');
const replayBtn = document.getElementById('replay-btn');
const timelineRange = document.getElementById('timeline-range');
const timeOutput = document.getElementById('time-output');

const { modes } = loadConfig();

const field = new Field(fieldContainer);

let currentCategory = modes[0] ?? null;
let currentCombination = currentCategory?.combinations[0] ?? null;
let currentVariantId = null;
let currentVariant = null;
let playbackMode = 'auto';
let isScrubbing = false;

const runner = new AnimationRunner((state, elapsedMs) => {
  field.updatePositions(state.players, state.ball);
  syncTimeline(elapsedMs);
  syncPlayPauseButton();
});

function loadVariant(combination, variantId) {
  if (!combination) return;

  field.setPlayers(combination.players);
  field.setFieldConfig(combination.field);
  const variant = getVariant(combination, variantId);
  currentVariantId = variantId;
  currentVariant = variant ?? null;
  setupTimeline(currentVariant);
  runner.load(currentVariant, { autoplay: playbackMode === 'auto' });
  syncPlayPauseButton();
}

function fillSelect(select, items, selectedId) {
  select.innerHTML = '';
  for (const item of items) {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = item.label;
    option.selected = item.id === selectedId;
    select.appendChild(option);
  }
}

function onCategoryChange(categoryId) {
  currentCategory = modes.find((mode) => mode.id === categoryId) ?? null;
  if (!currentCategory) return;

  const comboItems = currentCategory.combinations.map((c) => ({ id: c.id, label: c.name }));
  fillSelect(comboSelect, comboItems, comboItems[0]?.id);
  onCombinationChange(comboSelect.value);
}

function onCombinationChange(comboId) {
  currentCombination = currentCategory?.combinations.find((c) => c.id === comboId) ?? null;
  if (!currentCombination) return;

  const variantItems = currentCombination.variants.map((v) => ({
    id: v.id,
    label: v.name,
  }));

  fillSelect(variantSelect, variantItems, variantItems[0]?.id);
  onVariantChange(variantSelect.value);
}

function onVariantChange(variantId) {
  if (currentCombination) {
    loadVariant(currentCombination, variantId);
  }
}

function setupTimeline(variant) {
  const duration = variant?.durationMs ?? 0;
  timelineRange.max = String(duration);
  timelineRange.value = '0';
  timelineRange.step = '50';
  syncTimeline(0);
}

function syncTimeline(elapsedMs) {
  if (!currentVariant || isScrubbing) return;
  timelineRange.value = String(Math.round(elapsedMs));
  timeOutput.value = formatTimeLabel(elapsedMs, currentVariant.durationMs);
}

function formatTimeLabel(elapsedMs, durationMs) {
  return `${(elapsedMs / 1000).toFixed(1)} s / ${(durationMs / 1000).toFixed(1)} s`;
}

function syncPlayPauseButton() {
  playPauseBtn.textContent = runner.isRunning() ? 'Pause' : 'Lire';
}

categorySelect.addEventListener('change', () => onCategoryChange(categorySelect.value));
comboSelect.addEventListener('change', () => onCombinationChange(comboSelect.value));
variantSelect.addEventListener('change', () => onVariantChange(variantSelect.value));

playbackModeSelect.addEventListener('change', () => {
  playbackMode = playbackModeSelect.value;
  if (playbackMode === 'manual') {
    runner.pause();
  } else {
    runner.play();
  }
  syncPlayPauseButton();
});

playPauseBtn.addEventListener('click', () => {
  if (runner.isRunning()) {
    runner.pause();
  } else {
    runner.play();
  }
  syncPlayPauseButton();
});

replayBtn.addEventListener('click', () => runner.replay());

timelineRange.addEventListener('input', () => {
  isScrubbing = true;
  playbackMode = 'manual';
  playbackModeSelect.value = playbackMode;
  runner.seek(Number(timelineRange.value), { pause: true });
  timeOutput.value = formatTimeLabel(Number(timelineRange.value), currentVariant?.durationMs ?? 0);
  syncPlayPauseButton();
});

timelineRange.addEventListener('change', () => {
  isScrubbing = false;
  runner.seek(Number(timelineRange.value), { pause: true });
  syncPlayPauseButton();
});

if (modes.length > 0) {
  fillSelect(categorySelect, modes.map((mode) => ({ id: mode.id, label: mode.name })), modes[0].id);
  onCategoryChange(modes[0].id);
}
