# unocss-variants

First-class variants, slots, and compound styles for [UnoCSS](https://unocss.dev/). Port of [Tailwind Variants](https://www.tailwind-variants.org/).

```ts
import { uv } from 'unocss-variants';

const button = uv({
  base: 'rounded-md font-medium px-3 py-1.5',
  variants: {
    color: {
      primary: 'bg-blue-500 text-white',
      secondary: 'bg-zinc-200 text-zinc-900'
    }
  },
  defaultVariants: {
    color: 'primary'
  }
});

button({ color: 'secondary' });
```

Classes are **never merged**. Resolve conflicts with an UnoCSS `uv` layer and the `uno-layer-uv:` prefix.

## Options kept apart from `uv()`

A plain object widens `compoundVariants` and `defaultVariants` values to `string`, which `uv()`
rejects. Wrap it in `defineVariants` to keep the literal types and check it where it is written:

```ts
import type { VariantProps } from 'unocss-variants';
import { defineVariants, uv } from 'unocss-variants';

export const buttonTheme = defineVariants({
  base: 'inline-flex items-center',
  variants: {
    size: { sm: 'h-8 px-3', lg: 'h-12 px-6' },
    disabled: { true: 'opacity-50' },
  },
  compoundVariants: [
    { size: 'lg', disabled: true, class: 'cursor-not-allowed' }
  ],
  defaultVariants: { size: 'sm' },
});

export const button = uv(buttonTheme);
export type ButtonProps = VariantProps<typeof buttonTheme>; // same as VariantProps<typeof button>
export const largeButton = uv({
  ...buttonTheme,
  defaultVariants: { size: 'lg' }
});
```

`defineVariants` returns its argument unchanged, so it has no runtime cost.

## Benchmarks

Run `pnpm benchmark --baseline-ref HEAD` to compare the working tree with the
current commit. See [benchmark methodology and commands](benchmark/README.md).

## Install

```bash
pnpm add unocss-variants
```

## Docs

Full guides: [https://vinicunca.dev/unocss-variants/getting-started](https://vinicunca.dev/unocss-variants/getting-started)

- [Variants](https://vinicunca.dev/unocss-variants/concepts/variants)
- [Slots](https://vinicunca.dev/unocss-variants/concepts/slots)
- [Layers](https://vinicunca.dev/unocss-variants/concepts/layers)
- [Migration from Tailwind Variants](https://vinicunca.dev/unocss-variants/guides/migration)
- [API](https://vinicunca.dev/unocss-variants/api)
