import {LEVELS, equation, generate, shuffle} from './arithmetic-core.js';

export function islandMathQuestions(data, rng = Math.random) {
  if (!Array.isArray(data?.rules) || !data.rules.length) return [];
  const rules = new Set(data.rules), configs = [];
  for (const max of LEVELS) {
    for (const operation of ['add', 'sub']) {
      for (const skill of ['basic', 'regroup']) {
        if (rules.has([max, operation, skill].join(':'))) configs.push({max, operation, skill, count: 5});
      }
    }
  }
  if (rules.size !== configs.length) return [];
  for (const config of shuffle(configs, rng)) {
    try {
      return generate(config, rng).slice(0, 3).map(q => ({q, max: config.max, prompt: equation(q) + ' ＝ ？'}));
    } catch (error) {
      if (error.message !== 'scope_too_small') throw error;
    }
  }
  return [];
}

export function islandMathChoices(answer, max, rng = Math.random) {
  const start = Math.max(0, Math.min(max - 10, answer - Math.floor(rng() * 11)));
  return Array.from({length: 11}, (_, i) => String(start + i));
}
