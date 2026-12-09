import type { UvDefineVariants } from './types';

/**
 * Returns `uv()` options unchanged, checking them where they are written.
 * Use it for options kept apart from the `uv()` call: a plain object widens
 * `compoundVariants` and `defaultVariants` values to `string`, which `uv()`
 * then rejects.
 * @example
 * const buttonTheme = defineVariants({ base: 'font-semibold', variants: { size: { sm: 'text-sm' } } });
 * const button = uv(buttonTheme);
 */
export const defineVariants = ((options: unknown) => options) as UvDefineVariants;
