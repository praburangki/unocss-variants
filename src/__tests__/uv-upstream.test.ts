import { describe, expect, it } from 'vitest';
import { uv } from '../index';

describe('upstream slot class compatibility', () => {
  it('does not treat an array as a map for numeric or length slot names', () => {
    const recipe = uv({
      slots: { 0: 'zero-slot', length: 'length-slot' },
      variants: {
        active: {
          true: ['flex', 'rounded'],
        },
      },
      compoundVariants: [
        {
          active: true,
          class: ['shadow-sm'],
        },
      ],
    });
    const result = recipe({ active: true });
    expect(result.base()).toBe('flex rounded shadow-sm');
    expect(result[0]()).toBe('zero-slot');
    expect(result.length()).toBe('length-slot');
  });

  it('applies nested array variant classes only to the base slot', () => {
    const recipe = uv({
      slots: { label: 'truncate' },
      variants: {
        size: {
          sm: [
            'text-sm',
            [false, 'px-2', null],
          ],
          lg: ['text-lg'],
        },
      },
      defaultVariants: { size: 'sm' },
    });

    expect(recipe().base()).toBe('text-sm px-2');
    expect(recipe().label()).toBe('truncate');
    expect(recipe({ size: 'lg' }).base()).toBe('text-lg');
    expect(recipe().base({ size: 'lg', class: 'custom' })).toBe('text-lg custom');
  });

  it('applies compound class and className arrays to base alongside slot maps', () => {
    const recipe = uv({
      slots: { label: 'truncate' },
      variants: {
        active: { true: '', false: '' },
      },
      compoundVariants: [
        {
          active: true,
          class: [
            'rounded',
            [false, 'shadow-sm'],
          ],
        },
        {
          active: true,
          className: [
            'ring-1',
            [null, 'ring-blue-500'],
          ],
        },
        {
          active: true,
          class: { label: 'font-bold' },
        },
      ],
    });

    expect(recipe({ active: true }).base()).toBe('rounded shadow-sm ring-1 ring-blue-500');
    expect(recipe({ active: true }).label()).toBe('truncate font-bold');
    expect(recipe({ active: false }).base()).toBeUndefined();
  });

  it('accepts the implicit base slot in variants and compound slots', () => {
    const recipe = uv({
      slots: { label: 'truncate' },
      variants: {
        active: {
          true: { base: 'flex' },
        },
      },
      compoundSlots: [
        {
          slots: ['base'],
          active: true,
          class: 'rounded',
        },
      ],
    });

    expect(recipe({ active: true }).base()).toBe('flex rounded');
    expect(recipe({ active: true }).label()).toBe('truncate');
  });

  it('supports inherited variant arrays, slots, and slot-shaped compound classes', () => {
    const parent = uv({
      slots: { icon: 'shrink-0' },
      variants: {
        size: {
          sm: { icon: 'size-4' },
          lg: { icon: 'size-6' },
        },
      },
    });
    const recipe = uv({
      extend: parent,
      compoundVariants: [
        {
          size: ['sm', 'lg'],
          class: { icon: 'rounded' },
        },
      ],
      compoundSlots: [
        {
          slots: ['icon', 'base'],
          size: ['sm', 'lg'],
          class: 'transition-all',
        },
      ],
    });

    expect(recipe({ size: 'sm' }).icon()).toBe('shrink-0 size-4 rounded transition-all');
    expect(recipe({ size: 'lg' }).base()).toBe('transition-all');
  });

  it('preserves numeric variant keys and rejects invalid inherited conditions', () => {
    const parent = uv({
      variants: {
        gap: { 0: 'gap-0', 2: 'gap-2' },
      },
    });
    const recipe = uv({
      extend: parent,
      compoundVariants: [
        {
          gap: [0, 2],
          class: 'flex',
        },
      ],
    });
    expect(recipe({ gap: 0 })).toBe('gap-0 flex');
    expect(recipe({ gap: 2 })).toBe('gap-2 flex');

    uv({
      slots: { label: '' },
      variants: {
        size: { sm: '', lg: '' },
      },
      compoundSlots: [
        {
          slots: ['label'],
          // @ts-expect-error compounds cannot widen the inferred variant options
          size: 'typo',
          class: 'flex',
        },
      ],
    });

    uv({
      extend: parent,
      compoundVariants: [
        {
          // @ts-expect-error inherited array conditions reject unknown option values
          gap: [3],
          class: 'flex',
        },
      ],
    });
    uv({
      slots: { label: '' },
      compoundSlots: [
        {
          // @ts-expect-error the implicit base slot does not allow arbitrary slot names
          slots: ['typo'],
          class: 'flex',
        },
      ],
    });
  });
});
