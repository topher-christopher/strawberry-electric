/**
 * Option suffix for shareable seed codes (see `src/utils/shareCode.ts`).
 * One character per option, in `optionDefs` order: the first letter of the
 * chosen value (`E`asy, `H`ard, `9`x9, `P`uzzle…), or its 1-based index when
 * first letters collide. Default options encode to '' so codes stay short.
 */
import type { GameEngine, GameOptions, OptionDef } from './types';

function codesFor(def: OptionDef): string[] {
  const firsts = def.choices.map((c) => c.value.charAt(0).toUpperCase());
  return new Set(firsts).size === firsts.length ? firsts : def.choices.map((_, i) => String(i + 1));
}

export function encodeOptions<S, O extends GameOptions>(engine: GameEngine<S, O>, options: O): string {
  const defs = engine.optionDefs ?? [];
  if (defs.every((d) => options[d.key] === engine.defaultOptions[d.key])) return '';
  return defs
    .map((d) => {
      const idx = d.choices.findIndex((c) => c.value === options[d.key]);
      return codesFor(d)[Math.max(0, idx)];
    })
    .join('');
}

/**
 * `{}` for an empty suffix (defaults), `null` when the suffix doesn't fit this game.
 * A shorter suffix is a code from before an option was added (v1.10 Cafe Fizz
 * mode): the newer options take their defaults.
 */
export function decodeOptions<S, O extends GameOptions>(engine: GameEngine<S, O>, code: string): Partial<O> | null {
  const defs = engine.optionDefs ?? [];
  if (!code) return {};
  if (code.length > defs.length) return null;
  const out: GameOptions = {};
  for (let i = 0; i < code.length; i++) {
    const idx = codesFor(defs[i]).indexOf(code.charAt(i).toUpperCase());
    if (idx < 0) return null;
    out[defs[i].key] = defs[i].choices[idx].value;
  }
  return out as Partial<O>;
}
