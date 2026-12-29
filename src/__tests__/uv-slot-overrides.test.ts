import { describe, expect, it } from 'vitest';

import { uv } from '../index';

describe('uv (slot overrides)', () => {
  it('supports slots and compoundVariants', () => {
    const menu = uv({
      base: 'text-3xl font-bold underline',
      slots: {
        title: 'text-2xl',
        item: 'text-xl',
        list: 'list-none',
        wrapper: 'flex flex-col',
      },
      variants: {
        color: {
          primary: 'color--primary',
          secondary: {
            base: 'color--secondary-base',
            title: 'color--secondary-title',
            item: 'color--secondary-item',
            list: 'color--secondary-list',
            wrapper: 'color--secondary-wrapper',
          },
        },
        size: {
          xs: 'size--xs',

          sm: 'size--sm',
          md: {
            title: 'size--md-title',
          },
        },
        isDisabled: {
          true: {
            title: 'disabled--title',
          },
          false: {
            item: 'enabled--item',
          },
        },
      },
      defaultVariants: {
        color: 'primary',
        size: 'sm',
        isDisabled: false,
      },
      compoundVariants: [
        {
          color: 'secondary',
          size: 'md',
          class: {
            base: 'compound--base',
            title: 'compound--title',
            item: 'compound--item',
            list: 'compound--list',
            wrapper: 'compound--wrapper',
          },
        },
      ],
    });

    const { base, title, item, list, wrapper } = menu({
      color: 'secondary',
      size: 'md',
    });

    expect(base()).toHaveClass([
      'text-3xl',
      'font-bold',
      'underline',
      'color--secondary-base',
      'compound--base',
    ]);
    expect(title()).toHaveClass([
      'text-2xl',
      'size--md-title',
      'color--secondary-title',
      'compound--title',
    ]);
    expect(item()).toHaveClass([
      'text-xl',
      'color--secondary-item',
      'enabled--item',
      'compound--item',
    ]);
    expect(list()).toHaveClass(['list-none', 'color--secondary-list', 'compound--list']);
    expect(wrapper()).toHaveClass([
      'flex',
      'flex-col',
      'color--secondary-wrapper',
      'compound--wrapper',
    ]);
  });

  it('preserves defaultVariants when slot props explicitly contain undefined', () => {
    const component = uv({
      slots: {
        root: '',
      },
      variants: {
        variant: {
          solid: {},
        },
        orientation: {
          horizontal: {
            root: '',
          },
        },
      },
      compoundVariants: [
        {
          orientation: 'horizontal',
          variant: 'solid',
          className: {
            root: 'border-b',
          },
        },
      ],
      defaultVariants: {
        orientation: 'horizontal',
        variant: 'solid',
      },
    });

    const { root } = component();

    expect(root({})).toBe('border-b');
    expect(root({ orientation: undefined, variant: undefined })).toBe('border-b');
    expect(root({ orientation: null, variant: null } as any)).toBeUndefined();
  });

  it('preserves defaultVariants for compoundSlots when slot props contain undefined', () => {
    const component = uv({
      slots: {
        root: '',
      },
      variants: {
        orientation: {
          horizontal: {},
        },
      },
      compoundSlots: [
        {
          slots: ['root'],
          orientation: 'horizontal',
          class: 'border-b',
        },
      ],
      defaultVariants: {
        orientation: 'horizontal',
      },
    });

    const { root } = component();

    expect(root({ orientation: undefined })).toBe('border-b');
  });

  it('supports slot-level variant overrides', () => {
    const menu = uv({
      base: 'text-3xl',
      slots: {
        title: 'text-2xl',
      },
      variants: {
        color: {
          primary: {
            base: 'color--primary-base',
            title: 'color--primary-title',
          },
          secondary: {
            base: 'color--secondary-base',
            title: 'color--secondary-title',
          },
        },
      },
      defaultVariants: {
        color: 'primary',
      },
    });

    const { base, title } = menu();

    expect(base()).toHaveClass(['text-3xl', 'color--primary-base']);
    expect(title()).toHaveClass(['text-2xl', 'color--primary-title']);
    expect(base({ color: 'secondary' })).toHaveClass(['text-3xl', 'color--secondary-base']);
    expect(title({ color: 'secondary' })).toHaveClass(['text-2xl', 'color--secondary-title']);
  });

  it('applies slot-level overrides to compoundSlots', () => {
    const menu = uv({
      base: 'text-3xl',
      slots: {
        title: 'text-2xl',
        subtitle: 'text-xl',
      },
      variants: {
        color: {
          primary: {
            base: 'color--primary-base',
            title: 'color--primary-title',
            subtitle: 'color--primary-subtitle',
          },
          secondary: {
            base: 'color--secondary-base',
            title: 'color--secondary-title',
            subtitle: 'color--secondary-subtitle',
          },
        },
      },
      compoundSlots: [
        {
          slots: ['title', 'subtitle'],
          color: 'secondary',
          class: ['truncate'],
        },
      ],
      defaultVariants: {
        color: 'primary',
      },
    });

    const { base, title, subtitle } = menu();

    expect(base()).toHaveClass(['text-3xl', 'color--primary-base']);
    expect(title()).toHaveClass(['text-2xl', 'color--primary-title']);
    expect(subtitle()).toHaveClass(['text-xl', 'color--primary-subtitle']);
    expect(base({ color: 'secondary' })).toHaveClass(['text-3xl', 'color--secondary-base']);
    expect(title({ color: 'secondary' })).toHaveClass([
      'text-2xl',
      'color--secondary-title',
      'truncate',
    ]);
    expect(subtitle({ color: 'secondary' })).toHaveClass([
      'text-xl',
      'color--secondary-subtitle',
      'truncate',
    ]);
  });

  it('applies scalar and array variant overrides to compoundSlots', () => {
    const menu = uv({
      slots: {
        base: 'flex flex-wrap',
        cursor: ['absolute', 'flex', 'overflow-visible'],
      },
      variants: {
        size: {
          xs: {},
          sm: {},
        },
      },
      compoundSlots: [
        {
          slots: ['base'],
          size: ['xs', 'sm'],
          class: 'w-7 h-7 text-xs',
        },
      ],
    });

    const { base, cursor } = menu();

    expect(base()).toEqual('flex flex-wrap');
    expect(base({ size: 'xs' })).toEqual('flex flex-wrap w-7 h-7 text-xs');
    expect(base({ size: 'sm' })).toEqual('flex flex-wrap w-7 h-7 text-xs');
    expect(cursor()).toEqual('absolute flex overflow-visible');
  });

  it('preserves default classes when compoundSlots variants do not match', () => {
    const tabs = uv({
      slots: {
        base: 'inline-flex',
        tabList: ['flex'],
        tab: [
          'z-0',
          'w-full',
          'px-3',
          'py-1',
          'flex',
          'group',
          'relative',
        ],
        tabContent: [
          'relative',
          'z-10',
          'text-inherit',
          'whitespace-nowrap',
        ],
        cursor: ['absolute', 'z-0', 'bg-white'],
        panel: ['py-3', 'px-1', 'outline-none'],
      },
      variants: {
        variant: {
          solid: {},
          light: {},
          underlined: {},
          bordered: {},
        },
        color: {
          default: {},
          primary: {},
          secondary: {},
          success: {},
          warning: {},
          danger: {},
        },
        size: {
          sm: {
            tabList: 'rounded-md',
            tab: 'h-7 text-xs rounded-sm',
            cursor: 'rounded-sm',
          },
          md: {
            tabList: 'rounded-md',
            tab: 'h-8 text-sm rounded-sm',
            cursor: 'rounded-sm',
          },
          lg: {
            tabList: 'rounded-lg',
            tab: 'h-9 text-md rounded-md',
            cursor: 'rounded-md',
          },
        },
        radius: {
          none: {
            tabList: 'rounded-none',
            tab: 'rounded-none',
            cursor: 'rounded-none',
          },
          sm: {
            tabList: 'rounded-md',
            tab: 'rounded-sm',
            cursor: 'rounded-sm',
          },
          md: {
            tabList: 'rounded-md',
            tab: 'rounded-sm',
            cursor: 'rounded-sm',
          },
          lg: {
            tabList: 'rounded-lg',
            tab: 'rounded-md',
            cursor: 'rounded-md',
          },
          full: {
            tabList: 'rounded-full',
            tab: 'rounded-full',
            cursor: 'rounded-full',
          },
        },
      },
      defaultVariants: {
        color: 'default',
        variant: 'solid',
        size: 'md',
      },
      compoundSlots: [
        {
          variant: 'underlined',
          slots: ['tab', 'tabList', 'cursor'],
          class: ['rounded-none'],
        },
      ],
    });

    const { tab, tabList, cursor } = tabs();

    expect(tab()).toHaveClass([
      'z-0',
      'w-full',
      'px-3',
      'py-1',
      'h-8',
      'flex',
      'group',
      'relative',
      'text-sm',
      'rounded-sm',
    ]);
    expect(tabList()).toHaveClass(['flex', 'rounded-md']);
    expect(cursor()).toHaveClass([
      'absolute',
      'z-0',
      'bg-white',
      'rounded-sm',
    ]);
  });

  it('overrides default classes when compoundSlots variants match', () => {
    const tabs = uv({
      slots: {
        base: 'inline-flex',
        tabList: ['flex'],
        tab: [
          'z-0',
          'w-full',
          'px-3',
          'py-1',
          'flex',
          'group',
          'relative',
        ],
        tabContent: [
          'relative',
          'z-10',
          'text-inherit',
          'whitespace-nowrap',
        ],
        cursor: ['absolute', 'z-0', 'bg-white'],
        panel: ['py-3', 'px-1', 'outline-none'],
      },
      variants: {
        variant: {
          solid: {},
          light: {},
          underlined: {},
          bordered: {},
        },
        color: {
          default: {},
          primary: {},
          secondary: {},
          success: {},
          warning: {},
          danger: {},
        },
        size: {
          sm: {
            tabList: 'rounded-md',
            tab: 'h-7 text-xs rounded-sm',
            cursor: 'rounded-sm',
          },
          md: {
            tabList: 'rounded-md',
            tab: 'h-8 text-sm rounded-sm',
            cursor: 'rounded-sm',
          },
          lg: {
            tabList: 'rounded-lg',
            tab: 'h-9 text-md rounded-md',
            cursor: 'rounded-md',
          },
        },
        radius: {
          none: {
            tabList: 'rounded-none',
            tab: 'rounded-none',
            cursor: 'rounded-none',
          },
          sm: {
            tabList: 'rounded-md',
            tab: 'rounded-sm',
            cursor: 'rounded-sm',
          },
          md: {
            tabList: 'rounded-md',
            tab: 'rounded-sm',
            cursor: 'rounded-sm',
          },
          lg: {
            tabList: 'rounded-lg',
            tab: 'rounded-md',
            cursor: 'rounded-md',
          },
          full: {
            tabList: 'rounded-full',
            tab: 'rounded-full',
            cursor: 'rounded-full',
          },
        },
      },
      defaultVariants: {
        color: 'default',
        variant: 'solid',
        size: 'md',
      },
      compoundSlots: [
        {
          variant: 'underlined',
          slots: ['tab', 'tabList', 'cursor'],
          class: ['rounded-none'],
        },
      ],
    });

    const { tab, tabList, cursor } = tabs({ variant: 'underlined' });

    expect(tab()).toHaveClass([
      'z-0',
      'w-full',
      'px-3',
      'py-1',
      'h-8',
      'flex',
      'group',
      'relative',
      'text-sm',
      'rounded-sm',
      'rounded-none',
    ]);
    expect(tabList()).toHaveClass(['flex', 'rounded-md', 'rounded-none']);
    expect(cursor()).toHaveClass([
      'absolute',
      'z-0',
      'bg-white',
      'rounded-sm',
      'rounded-none',
    ]);
  });

  it('applies slot-level overrides to compoundVariants', () => {
    const menu = uv({
      base: 'text-3xl',
      slots: {
        title: 'text-2xl',
      },
      variants: {
        color: {
          primary: {
            base: 'color--primary-base',
            title: 'color--primary-title',
          },
          secondary: {
            base: 'color--secondary-base',
            title: 'color--secondary-title',
          },
        },
      },
      compoundVariants: [
        {
          color: 'secondary',
          class: {
            title: 'truncate',
          },
        },
      ],
      defaultVariants: {
        color: 'primary',
      },
    });

    const { base, title } = menu();

    expect(base()).toHaveClass(['text-3xl', 'color--primary-base']);
    expect(title()).toHaveClass(['text-2xl', 'color--primary-title']);
    expect(base({ color: 'secondary' })).toHaveClass(['text-3xl', 'color--secondary-base']);
    expect(title({ color: 'secondary' })).toHaveClass([
      'text-2xl',
      'color--secondary-title',
      'truncate',
    ]);
  });

  it('supports variant objects with native prototypes', () => {
    const avatar = uv({
      slots: {
        concat: 'bg-white',
        link: 'cursor-pointer',
        map: 'bg-black',
      },
      variants: {
        size: {
          md: {
            concat: 'size-10',
            link: 'size-10',
            map: 'size-10',
          },
        },
      },
    });

    const { concat, link, map } = avatar({ size: 'md' });

    expect(concat()).toBe('bg-white size-10');
    expect(link()).toBe('cursor-pointer size-10');
    expect(map()).toBe('bg-black size-10');
  });

  it('drops a variant when a slot function receives null', () => {
    const button = uv({
      slots: { base: 'base', icon: 'icon' },
      variants: {
        color: {
          red: { base: 'text-red-500', icon: 'fill-red-500' },
          blue: { base: 'text-blue-500' },
        },
      },
      compoundVariants: [
        {
          color: 'red',
          class: { base: 'font-bold' },
        },
      ],
      defaultVariants: { color: 'red' },
    });

    const { base, icon } = button();

    expect(base()).toBe('base text-red-500 font-bold');
    expect(base({ color: undefined })).toBe('base text-red-500 font-bold');
    // Same as passing null to the component itself.
    expect(base({ color: null } as any)).toBe('base');
    expect(base({ color: null } as any)).toBe(button({ color: null } as any).base());
    expect(icon({ color: null } as any)).toBe('icon');
    expect(button({ color: 'blue' }).base({ color: null } as any)).toBe('base');
  });

  it('distinguishes null from undefined when another slot variant changes', () => {
    const button = uv({
      slots: { base: 'base', icon: 'icon' },
      variants: {
        color: {
          red: { base: 'text-red-500' },
          blue: { base: 'text-blue-500', icon: 'fill-blue-500' },
        },
        size: { sm: 'p-2', lg: 'p-4' },
      },
      defaultVariants: { color: 'red', size: 'sm' },
      compoundVariants: [
        {
          color: 'blue',
          size: 'lg',
          class: { base: 'font-bold' },
        },
      ],
      compoundSlots: [
        {
          color: 'blue',
          size: 'lg',
          slots: ['base'],
          class: 'rounded',
        },
      ],
    });
    const { base, icon } = button({ color: 'blue' });

    expect(base({ color: undefined, size: 'lg' })).toBe('base text-blue-500 p-4 font-bold rounded');
    expect(base({ color: null, size: 'lg', className: 'extra' } as any)).toBe('base p-4 extra');
    expect(base()).toBe('base text-blue-500 p-2');
    expect(icon()).toBe('icon fill-blue-500');

    const cleared = button({ color: null } as any);

    expect(cleared.base({ color: undefined, size: 'lg' })).toBe('base p-4');
    expect(cleared.base({ color: 'blue' })).toBe('base text-blue-500 p-2');
  });

  it('drops the boolean variant but keeps false-matching compounds on null', () => {
    const button = uv({
      slots: { base: 'base' },
      variants: {
        active: {
          true: { base: 'on' },
          false: { base: 'off' },
        },
      },
      defaultVariants: { active: true },
      compoundVariants: [
        {
          active: false,
          class: { base: 'inactive' },
        },
      ],
      compoundSlots: [
        {
          active: false,
          slots: ['base'],
          class: 'muted',
        },
      ],
    });
    const { base } = button();

    expect(base({ active: false })).toBe('base off inactive muted');
    expect(base({ active: null } as any)).toBe('base inactive muted');
    expect(base()).toBe('base on');
  });
});
