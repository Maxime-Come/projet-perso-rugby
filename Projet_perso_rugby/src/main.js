import { loadConfig, getVariant } from './config/loader.js';
import { Field } from './field/Field.js';
import { ScrollPicker } from './pickers/ScrollPicker.js';
import { AnimationRunner } from './animation/runner.js';

const fieldContainer = document.getElementById('field-container');
const modePickerEl = document.getElementById('mode-picker');
const comboPickerEl = document.getElementById('combo-picker');
const variantPickerEl = document.getElementById('variant-picker');
const replayBtn = document.getElementById('replay-btn');

const { modes } = loadConfig();

const field = new Field(fieldContainer);

let currentMode = modes[0] ?? null;
let currentCombination = currentMode?.combinations[0] ?? null;
let currentVariantId = null;

const runner = new AnimationRunner((state) => {
  field.updatePositions(state.players, state.ball);
});

function loadVariant(combination, variantId) {
  if (!combination) return;

  field.setPlayers(combination.players);
  field.setFieldConfig(combination.field);
  const variant = getVariant(combination, variantId);
  currentVariantId = variantId;
  runner.load(variant ?? null);
}

function onModeChange(modeId) {
  currentMode = modes.find((mode) => mode.id === modeId) ?? null;
  if (!currentMode) return;

  const comboItems = currentMode.combinations.map((c) => ({ id: c.id, label: c.name }));
  comboPicker.setItems(comboItems, comboItems[0]?.id);
}

function onCombinationChange(comboId) {
  currentCombination = currentMode?.combinations.find((c) => c.id === comboId) ?? null;
  if (!currentCombination) return;

  const variantItems = currentCombination.variants.map((v) => ({
    id: v.id,
    label: v.name,
  }));

  variantPicker.setItems(variantItems, variantItems[0]?.id);
}

function onVariantChange(variantId) {
  if (currentCombination) {
    loadVariant(currentCombination, variantId);
  }
}

const modeItems = modes.map((mode) => ({ id: mode.id, label: mode.name }));

const modePicker = new ScrollPicker(modePickerEl, modeItems, onModeChange);

const comboPicker = new ScrollPicker(
  comboPickerEl,
  currentMode?.combinations.map((c) => ({ id: c.id, label: c.name })) ?? [],
  onCombinationChange
);

const variantPicker = new ScrollPicker(
  variantPickerEl,
  currentCombination?.variants.map((v) => ({ id: v.id, label: v.name })) ?? [],
  onVariantChange
);

replayBtn.addEventListener('click', () => runner.replay());

if (modes.length > 0) {
  onModeChange(modes[0].id);
}
