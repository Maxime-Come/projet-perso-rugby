const combinationModules = import.meta.glob('../../data/modes/*/*.json', {
  eager: true,
});

export function loadConfig() {
  const modeMap = new Map();

  for (const mod of Object.values(combinationModules)) {
    const combination = mod.default ?? mod;
    if (!combination.id || !combination.name || !combination.mode?.id) continue;

    const modeId = combination.mode.id;
    if (!modeMap.has(modeId)) {
      modeMap.set(modeId, {
        id: modeId,
        name: combination.mode.name,
        combinations: [],
      });
    }

    modeMap.get(modeId).combinations.push(combination);
  }

  const modes = [...modeMap.values()]
    .map((mode) => ({
      ...mode,
      combinations: mode.combinations.sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { modes };
}

export function getVariant(combination, variantId) {
  return combination.variants.find((v) => v.id === variantId);
}
