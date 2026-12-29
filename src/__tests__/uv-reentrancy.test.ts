import { describe, expect, it } from 'vitest';

import { uv } from '../index';

describe('uv (nested renders)', () => {
  const inner = uv({
    base: 'inner',
    variants: {
      tone: { muted: 'inner-muted' },
    },
    compoundVariants: [
      { tone: 'muted', class: 'inner-compound' },
    ],
  });
  const innerSlots = uv({
    slots: { base: 'inner' },
    variants: {
      tone: { muted: 'inner-muted' },
    },
    compoundVariants: [
      { tone: 'muted', class: 'inner-compound' },
    ],
  });
  const renderInner = () => {
    expect(inner({ tone: 'muted' })).toBe('inner inner-muted inner-compound');
    expect(innerSlots({ tone: 'muted' }).base()).toBe('inner inner-muted inner-compound');
  };

  it('keeps variant classes when a prop getter renders another component', () => {
    const outer = uv({
      base: 'outer',
      variants: {
        active: { true: 'active' },
        size: { lg: 'large' },
      },
    });

    expect(outer({
      active: true,
      get size() {
        renderInner();

        return 'lg' as const;
      },
    })).toBe('outer active large');
  });

  it('keeps compound classes when a compound class getter renders another component', () => {
    const outer = uv({
      base: 'outer',
      variants: {
        size: { lg: 'large' },
      },
      compoundVariants: [
        { size: 'lg', class: 'first' },
        {
          size: 'lg',
          get class() {
            renderInner();

            return 'second';
          },
        },
      ],
    });

    expect(outer({ size: 'lg' })).toBe('outer large first second');
  });

  it('keeps slot classes when a class object getter renders another component', () => {
    const lazyClass = {
      get large() {
        renderInner();

        return true;
      },
    };
    const outer = uv({
      slots: { base: 'root' },
      variants: {
        size: {
          lg: {
            base: [lazyClass, 'tail'],
          },
        },
        active: { true: 'active' },
      },
    } as any) as any;

    expect(outer({ size: 'lg', active: true }).base()).toBe('root large tail active');
  });
});
