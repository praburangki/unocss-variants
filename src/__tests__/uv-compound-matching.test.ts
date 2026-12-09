import { describe, expect, it } from 'vitest';
import { uv } from '../index';

// Compound conditions select the same option a variant prop does, so a prop
// value that picks a variant's classes also meets the matching compound.
describe('compound conditions match like variant lookup', () => {
  const recipe = uv({
    base: 'b',
    variants: {
      disabled: { true: 'v-dis' },
      size: { 1: 'v-1', 2: 'v-2' },
      tone: { false: 'v-off', on: 'v-on' },
    },
    compoundVariants: [
      { disabled: true, class: 'c-dis' },
      { size: 1 as any, class: 'c-1' },
      { tone: false, class: 'c-off' },
    ],
  });

  it('matches a boolean condition with its string spelling', () => {
    expect(recipe({ disabled: true })).toHaveClass('b v-dis v-off c-dis c-off');
    expect(recipe({ disabled: 'true' as any })).toHaveClass('b v-dis v-off c-dis c-off');
  });

  it('matches a numeric condition with its string spelling', () => {
    expect(recipe({ size: 1 as any })).toHaveClass('b v-1 v-off c-1 c-off');
    expect(recipe({ size: '1' as any })).toHaveClass('b v-1 v-off c-1 c-off');
    expect(recipe({ size: '2' as any })).toHaveClass('b v-2 v-off c-off');
  });

  it('matches a false condition with "", "false", false, and unset', () => {
    for (const tone of [undefined, false, 'false', ''] as Array<any>) {
      expect(recipe({ tone })).toHaveClass('b v-off c-off');
    }
    expect(recipe({ tone: 'on' })).toHaveClass('b v-on');
  });

  it('matches array conditions element by element', () => {
    const r = uv({
      variants: {
        size: { sm: 's', md: 'm', lg: 'l' },
        on: { true: 'o' },
      },
      compoundVariants: [
        {
          size: ['sm', 'md'],
          on: [true],
          class: 'c',
        },
      ],
    });

    expect(r({ size: 'md', on: 'true' as any })).toBe('m o c');
    expect(r({ size: 'lg', on: true })).toBe('l o');
  });

  it('applies the same matching to slot compounds', () => {
    const r = uv({
      slots: { icon: 'i' },
      variants: {
        disabled: {
          true: { icon: 'v-dis' },
        },
      },
      compoundVariants: [
        {
          disabled: true,
          class: { icon: 'c-dis' },
        },
      ],
      compoundSlots: [
        {
          slots: ['base', 'icon'],
          disabled: true,
          class: 's-dis',
        },
      ],
    });
    const result = r({ disabled: 'true' as any });

    expect(result.icon()).toBe('i v-dis c-dis s-dis');
    expect(result.base()).toBe('s-dis');
  });

  it('does not match objects by their string form', () => {
    const r = uv({
      variants: {
        size: { sm: 's' },
      },
      compoundVariants: [
        { size: 'sm', class: 'c' },
      ],
    });

    expect(r({
      size: {
        toString: () => 'sm',
      } as any,
    })).toBeUndefined();
  });
});

describe('variants named after Object.prototype members', () => {
  it('reads an unset prop as unset, not as the inherited method', () => {
    const r = uv({
      base: 'b',
      variants: {
        toString: { true: 'ts', false: 'ts-off' },
      } as any,
      compoundVariants: [
        { toString: false, class: 'c-off' } as any,
      ],
    });

    expect(r()).toBe('b ts-off c-off');
    expect(r({ toString: true } as any)).toBe('b ts');
  });

  it('works in slot mode', () => {
    const r = uv({
      slots: { root: 'r' },
      variants: {
        constructor: {
          true: { root: 'k' },
          false: { root: 'k-off' },
        },
      } as any,
    });

    expect((r() as any).root()).toBe('r k-off');
    expect((r({ constructor: true } as any) as any).root()).toBe('r k');
  });
});
