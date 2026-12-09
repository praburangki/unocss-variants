import type { VariantProps } from '../index';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { defineVariants, uv } from '../index';

describe('defineVariants', () => {
  it('returns its argument unchanged', () => {
    const options = {
      base: 'b',
      variants: {
        size: { sm: 's' },
      },
    };

    expect(defineVariants(options)).toBe(options);
  });

  it('builds the same recipe as the options written inline', () => {
    const buttonTheme = defineVariants({
      base: 'inline-flex',
      variants: {
        size: { sm: 'h-8', lg: 'h-12' },
        disabled: { true: 'opacity-50' },
      },
      compoundVariants: [
        { size: 'lg', disabled: true, class: 'cursor-not-allowed' },
      ],
      defaultVariants: { size: 'sm' },
    });
    const defined = uv(buttonTheme);
    const inline = uv({
      base: 'inline-flex',
      variants: {
        size: { sm: 'h-8', lg: 'h-12' },
        disabled: { true: 'opacity-50' },
      },
      compoundVariants: [
        { size: 'lg', disabled: true, class: 'cursor-not-allowed' },
      ],
      defaultVariants: { size: 'sm' },
    });

    expect(defined()).toBe(inline());
    expect(defined({ size: 'lg', disabled: true })).toBe('inline-flex h-12 opacity-50 cursor-not-allowed');

    expectTypeOf<VariantProps<typeof defined>>().toEqualTypeOf<VariantProps<typeof inline>>();
    expectTypeOf<VariantProps<typeof buttonTheme>>().toEqualTypeOf<VariantProps<typeof inline>>();
    expectTypeOf<VariantProps<typeof buttonTheme>['size']>().toEqualTypeOf<'sm' | 'lg' | undefined>();
  });

  it('keeps written fields required and types defaults as any accepted value', () => {
    const theme = defineVariants({
      base: 'b',
      variants: {
        size: { sm: 's', lg: 'l' },
      },
      defaultVariants: { size: 'sm' },
    });

    expectTypeOf(theme.defaultVariants.size).toEqualTypeOf<'sm' | 'lg'>();
    expectTypeOf<Exclude<keyof typeof theme, '~uv'>>().toEqualTypeOf<'base' | 'variants' | 'defaultVariants'>();
  });

  it('can be spread to override one field', () => {
    const theme = defineVariants({
      variants: {
        size: { sm: 's', lg: 'l' },
      },
      defaultVariants: { size: 'sm' },
    });
    const large = uv({
      ...theme,
      defaultVariants: { size: 'lg' },
    });

    expect(uv(theme)()).toBe('s');
    expect(large()).toBe('l');
  });

  it('supports slots and compound slots', () => {
    const cardTheme = defineVariants({
      slots: { root: 'card', icon: 'shrink-0' },
      variants: {
        size: {
          sm: { root: 'p-2', icon: 'size-3' },
          lg: { root: 'p-4' },
        },
        loading: {
          true: { icon: 'animate-spin' },
        },
      },
      compoundVariants: [
        {
          size: 'sm',
          loading: true,
          class: { root: 'opacity-75' },
        },
      ],
      compoundSlots: [
        {
          slots: ['root', 'icon'],
          size: 'lg',
          class: 'gap-2',
        },
      ],
      defaultVariants: { size: 'sm' },
    });
    const card = uv(cardTheme);

    expect(card({ loading: true }).root()).toBe('card p-2 opacity-75');
    expect(card({ loading: true }).icon()).toBe('shrink-0 size-3 animate-spin');
    expect(card({ size: 'lg' }).icon()).toBe('shrink-0 gap-2');

    expectTypeOf<keyof ReturnType<typeof card>>().toEqualTypeOf<'base' | 'root' | 'icon'>();
    expectTypeOf<VariantProps<typeof cardTheme>>().toEqualTypeOf<VariantProps<typeof card>>();
  });

  it('supports extend', () => {
    const base = uv({
      variants: {
        tone: { neutral: 'n', brand: 'b' },
      },
    });
    const theme = defineVariants({
      extend: base,
      variants: {
        size: { sm: 's' },
      },
      compoundVariants: [
        { tone: 'brand', size: 'sm', class: 'c' },
      ],
      defaultVariants: { tone: 'brand' },
    });
    const recipe = uv(theme);

    expect(recipe({ size: 'sm' })).toHaveClass('b s c');
    expectTypeOf<VariantProps<typeof theme>>().toEqualTypeOf<VariantProps<typeof recipe>>();
    expectTypeOf<VariantProps<typeof theme>['tone']>().toEqualTypeOf<'neutral' | 'brand' | undefined>();
  });

  it('supports extend without own variants, and options without variants', () => {
    const parent = uv({
      variants: {
        tone: { neutral: 'n', brand: 'b' },
      },
    });
    const onlyExtend = defineVariants({
      extend: parent,
      base: 'x',
      defaultVariants: { tone: 'brand' },
    });
    const inlineExtend = uv({
      extend: parent,
      base: 'x',
      defaultVariants: { tone: 'brand' },
    });
    const baseOnly = defineVariants({ base: 'x' });
    const _inlineBase = uv({ base: 'x' });

    expect(uv(onlyExtend)()).toBe(inlineExtend());
    expect(uv(baseOnly)()).toBe('x');

    expectTypeOf<VariantProps<typeof onlyExtend>>().toEqualTypeOf<VariantProps<typeof inlineExtend>>();
    expectTypeOf<VariantProps<typeof baseOnly>>().toEqualTypeOf<VariantProps<typeof _inlineBase>>();
  });

  it('checks compound slots against extended slots', () => {
    const parent = uv({
      slots: { icon: 'i' },
      variants: {
        size: {
          sm: { icon: 's' },
        },
      },
    });
    const child = defineVariants({
      extend: parent,
      slots: { label: 'l' },
      compoundSlots: [
        {
          slots: ['icon', 'label'],
          size: 'sm',
          class: 'c',
        },
      ],
    });
    const recipe = uv(child);

    expect(recipe({ size: 'sm' }).label()).toBe('l c');
    expectTypeOf<keyof ReturnType<typeof recipe>>().toEqualTypeOf<'base' | 'icon' | 'label'>();
  });

  it('reports invalid options where they are written', () => {
    defineVariants({
      variants: {
        size: { sm: 's' },
      },
      compoundVariants: [
        // @ts-expect-error unknown variant value
        { size: 'xl', class: 'z' },
      ],
    });
    defineVariants({
      variants: {
        size: { sm: 's' },
      },
      // @ts-expect-error unknown variant value
      defaultVariants: { size: 'xl' },
    });
    defineVariants({
      slots: { icon: 'x' },
      variants: {
        size: {
          // @ts-expect-error unknown slot inside a variant
          sm: { nope: 'y' },
        },
      },
    });
    defineVariants({
      slots: { icon: 'x' },
      compoundSlots: [
        {
          // @ts-expect-error unknown slot in a compound slot
          slots: ['nope'],
          class: 'z',
        },
      ],
    });
  });

  it('variantProps rejects objects that did not come from defineVariants', () => {
    // @ts-expect-error a plain object is not a recipe or defined options
    type _Plain = VariantProps<{ variants: { size: { sm: 's' } } }>;
  });
});
