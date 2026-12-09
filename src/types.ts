export type ClassValue = ClassArray | string | null | undefined | 0 | 0n | false;
type ClassArray = ReadonlyArray<ClassValue>;

export type ClassProp<V = ClassValue> =
  | { class?: V; className?: never }
  | { class?: never; className?: V };

type UvBaseName = 'base';
type UvSlots = Record<string, ClassValue> | undefined;
type UvVariantsShape = Record<string, Record<string, unknown>> | undefined;

// Defer inference without requiring TypeScript 5.4's intrinsic in consumer declarations.
type NoInfer<T> = [T][T extends unknown ? 0 : never];

export interface UvReturnTypeLike<V extends UvVariantsShape, S extends UvSlots> {
  (...args: Array<any>): any;
  variants: V;
  slots: S;
}

export type OmitUndefined<T> = T extends undefined ? never : T;
export type StringToBoolean<T> = T extends 'true' | 'false' ? boolean : T;

type VariantValue<V, K> = K extends keyof V ? StringToBoolean<keyof V[K]> : never;
type VariantValueWithBooleanUndefined<V, K> =
  | VariantValue<V, K>
  | (boolean extends VariantValue<V, K> ? undefined : never);

type CnClassValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | CnClassDictionary
  | Array<CnClassValue>;

interface CnClassDictionary {
  [key: string]: any;
}

export type CnOptions = Array<CnClassValue>;
export type CnReturn = string | undefined;

type UvSlotsWithBase<S extends UvSlots, _B extends ClassValue> = keyof S | UvBaseName;

type SlotsClassValue<S extends UvSlots, B extends ClassValue> = {
  [K in UvSlotsWithBase<S, B>]?: ClassValue;
};

type UvVariantsDefault<S extends UvSlots, B extends ClassValue> = S extends undefined
  ? {}
  : {
      [key: string]: {
        [key: string]: S extends UvSlots ? SlotsClassValue<S, B> | ClassValue : ClassValue;
      };
    };

export type UvVariants<
  S extends UvSlots | undefined,
  B extends ClassValue | undefined = undefined,
  EV extends UvVariantsShape = undefined,
  _ES extends UvSlots | undefined = undefined,
> = EV extends undefined
  ? UvVariantsDefault<S, B>
  : | {
    [K in keyof EV]: {
      [K2 in keyof EV[K]]: S extends UvSlots
        ? SlotsClassValue<S, B> | ClassValue
        : ClassValue;
    };
  }
  | UvVariantsDefault<S, B>;

export type UvCompoundVariants<
  V extends UvVariantsShape,
  S extends UvSlots,
  B extends ClassValue,
  EV extends UvVariantsShape,
  ES extends UvSlots,
> = Array<
  {
    [K in keyof V | keyof EV]?:
      | VariantValueWithBooleanUndefined<V, K>
      | VariantValueWithBooleanUndefined<EV, K>
      | Array<VariantValueWithBooleanUndefined<V, K> | VariantValueWithBooleanUndefined<EV, K>>;
  } & ClassProp<SlotsClassValue<UvMergedSlots<S, ES>, B> | ClassValue>
>;

export type UvCompoundSlots<
  V extends UvVariantsShape,
  S extends UvSlots,
  B extends ClassValue,
  EV extends UvVariantsShape = undefined,
  ES extends UvSlots = undefined,
> = Array<
  {
    slots: Array<UvSlotsWithBase<UvMergedSlots<S, ES>, B>>;
  } & {
    [K in keyof V | keyof EV]?:
      | VariantValueWithBooleanUndefined<V, K>
      | VariantValueWithBooleanUndefined<EV, K>
      | Array<VariantValueWithBooleanUndefined<V, K> | VariantValueWithBooleanUndefined<EV, K>>;
  } & ClassProp
>;

export type UvDefaultVariants<
  V extends UvVariantsShape,
  _S extends UvSlots,
  EV extends UvVariantsShape,
  _ES extends UvSlots,
> = {
  [K in keyof V | keyof EV]?: VariantValue<V, K> | VariantValue<EV, K>;
};

export type UvProps<
  V extends UvVariantsShape,
  _S extends UvSlots,
  EV extends UvVariantsShape,
  _ES extends UvSlots,
> = EV extends undefined
  ? V extends undefined
    ? ClassProp<ClassValue>
    : {
      [K in keyof V]?: VariantValue<V, K> | undefined;
    } & ClassProp<ClassValue>
  : V extends undefined ? {
    [K in keyof EV]?: VariantValue<EV, K> | undefined;
  } & ClassProp<ClassValue> : {
    [K in keyof V | keyof EV]?: VariantValue<V, K> | VariantValue<EV, K> | undefined;
  } & ClassProp<ClassValue>;

export type UvVariantKeys<V extends UvVariantsShape, _S extends UvSlots> = V extends undefined
  ? undefined
  : Array<keyof V>;

type UvMergedVariants<V extends UvVariantsShape, EV extends UvVariantsShape> = V extends undefined
  ? EV
  : EV extends undefined
    ? V
    : V & EV;

type UvMergedSlots<S extends UvSlots, ES extends UvSlots> = S extends undefined
  ? ES
  : ES extends undefined
    ? S
    : S & ES;

export interface UvReturnProps<
  V extends UvVariantsShape,
  S extends UvSlots,
  B extends ClassValue,
  EV extends UvVariantsShape,
  ES extends UvSlots,
  E extends UvReturnTypeLike<any, any> | undefined = undefined,
> {
  extend: E;
  base: B;
  slots: UvMergedSlots<S, ES>;
  variants: UvMergedVariants<V, EV>;
  defaultVariants: UvDefaultVariants<V, S, EV, ES>;
  compoundVariants: UvCompoundVariants<V, S, B, EV, ES>;
  compoundSlots: UvCompoundSlots<V, S, B, EV, ES>;
  variantKeys: UvVariantKeys<UvMergedVariants<V, EV>, UvMergedSlots<S, ES>>;
}

type HasSlots<S extends UvSlots, ES extends UvSlots> = S extends undefined
  ? ES extends undefined
    ? false
    : true
  : true;

export interface UvReturnType<
  V extends UvVariantsShape,
  S extends UvSlots,
  B extends ClassValue,
  EV extends UvVariantsShape,
  ES extends UvSlots,
  E extends UvReturnTypeLike<any, any> | undefined = undefined,
> extends UvReturnProps<V, S, B, EV, ES, E> {
  (
    props?: UvProps<V, S, EV, ES>,
  ): HasSlots<S, ES> extends true ? {
    [K in keyof (ES extends undefined ? {} : ES)]: (
      slotProps?: UvProps<V, S, EV, ES>,
    ) => string;
  } & {
    [K in keyof (S extends undefined ? {} : S)]: (slotProps?: UvProps<V, S, EV, ES>) => string;
  } & {
    [K in UvBaseName]: (slotProps?: UvProps<V, S, EV, ES>) => string;
  }
    : string;
}

type Simplify<T> = { [K in keyof T]: T[K] } & {};

/**
 * The options object `uv()` accepts, validated against its own variants and slots.
 * `CS` lets {@link UvDefineVariants} capture `compoundSlots` as written; `uv()`
 * leaves it at the default, so `compoundSlots` is validation-only there.
 */
export interface UvOptions<
  V extends UvVariantsShape,
  CV,
  DV,
  B extends ClassValue,
  S extends UvSlots,
  E,
  EV extends UvVariantsShape,
  ES extends UvSlots,
  CS = UvCompoundSlots<NoInfer<V>, NoInfer<S>, B, NoInfer<EV>, NoInfer<ES>>,
> {
  /**
   * Extend allows for easy composition of components.
   * @see https://vinicunca.dev/unocss-variants/composing-components
   */
  extend?: E;
  /**
   * Base allows you to set a base class for a component.
   */
  base?: B;
  /**
   * Slots allow you to separate a component into multiple parts.
   * @see https://vinicunca.dev/unocss-variants/slots
   */
  slots?: S;
  /**
   * Variants allow you to create multiple versions of the same component.
   * @see https://vinicunca.dev/unocss-variants/variants#adding-variants
   */
  variants?: V;
  /**
   * Compound variants allow you to apply classes to multiple variants at once.
   * @see https://vinicunca.dev/unocss-variants/variants#compound-variants
   */
  compoundVariants?: CV;
  /**
   * Compound slots allow you to apply classes to multiple slots at once.
   */
  compoundSlots?: CS;
  /**
   * Default variants allow you to set default variants for a component.
   * @see https://vinicunca.dev/unocss-variants/variants#default-variants
   */
  defaultVariants?: DV;
}

export type Uv = <
  V extends UvVariants<S, B, EV>,
  CV extends UvCompoundVariants<V, S, B, EV, ES>,
  DV extends UvDefaultVariants<V, S, EV, ES>,
  B extends ClassValue = undefined,
  S extends UvSlots = undefined,
  E extends UvReturnTypeLike<any, any> = UvReturnTypeLike<V, S>,
  EV extends UvVariants<ES, B, E['variants'], ES> = E['variants'],
  ES extends UvSlots = E['slots'] extends UvSlots ? E['slots'] : undefined,
>(
  options: UvOptions<V, CV, DV, B, S, E, EV, ES>,
) => UvReturnType<V, S, B, EV, ES, E>;

/**
 * Type-only marker on what {@link UvDefineVariants} returns (never present at
 * runtime), so `VariantProps` accepts defined options but still rejects `{}`,
 * `object`, and hand-typed option objects.
 */
interface UvDefinedBrand {
  readonly '~uv': 'defineVariants';
}

// Variants and slots an `extend` contributes. Without one, `uv()` falls back to
// the recipe's own variants and slots, so these do too.
type ExtendVariantsOf<E, V> = E extends UvReturnTypeLike<any, any> ? E['variants'] : V;
type ExtendSlotsOf<E, S> = E extends UvReturnTypeLike<any, any>
  ? E['slots'] extends UvSlots ? E['slots'] : undefined
  : S;

/**
 * The defaults written in `defaultVariants`, each typed as any value its variant
 * accepts, so app code can read one back (`theme.defaultVariants.size`).
 */
type UvDefinedDefaults<
  V extends UvVariantsShape,
  DV,
  S extends UvSlots,
  EV extends UvVariantsShape,
  ES extends UvSlots,
> = {
  [K in keyof DV]: K extends keyof UvDefaultVariants<V, S, EV, ES>
    ? Exclude<UvDefaultVariants<V, S, EV, ES>[K], undefined>
    : DV[K];
};

/**
 * What {@link UvDefineVariants} returns: the fields that were written, as
 * required keys with their literal types kept, so passing them to `uv()`
 * infers the same recipe as writing them inline.
 */
type UvDefinedOptions<
  V extends UvVariantsShape,
  CV,
  DV,
  B extends ClassValue,
  S extends UvSlots,
  E,
  EV extends UvVariantsShape,
  ES extends UvSlots,
  CS,
> = Simplify<
  ([B] extends [undefined] ? {} : { base: B })
  & ([S] extends [undefined] ? {} : { slots: S })
  & (keyof V extends never ? {} : { variants: V })
  & ([CV] extends [readonly []] ? {} : { compoundVariants: CV })
  & ([CS] extends [readonly []] ? {} : { compoundSlots: CS })
  & (keyof DV extends never ? {} : { defaultVariants: UvDefinedDefaults<V, DV, S, EV, ES> })
  & ([E] extends [undefined] ? {} : { extend: E })
  & UvDefinedBrand
>;

/**
 * Identity helper that checks a `uv()` options object where it is written, for
 * options kept apart from the `uv()` call (a theme file, a shared preset, an
 * object an app overrides). Same checks as `uv()`.
 */
export type UvDefineVariants = <
  // `never` when `variants` is not written; `VV` reads that as `{}`. A `{}`
  // default would not satisfy this constraint, which `uv()` shares.
  V extends UvVariants<S, B, EV> = never,
  CV extends UvCompoundVariants<VV, S, B, EV, ES> = [],
  DV extends UvDefaultVariants<VV, S, EV, ES> = {},
  B extends ClassValue = undefined,
  S extends UvSlots = undefined,
  E extends UvReturnTypeLike<any, any> | undefined = undefined,
  VV extends UvVariantsShape = [V] extends [never] ? {} : V,
  EV extends UvVariantsShape = ExtendVariantsOf<E, VV>,
  ES extends UvSlots = ExtendSlotsOf<E, S>,
  CS extends UvCompoundSlots<NoInfer<VV>, NoInfer<S>, B, NoInfer<EV>, NoInfer<ES>> = [],
>(
  options: UvOptions<V, CV, DV, B, S, E, EV, ES, CS>,
) => UvDefinedOptions<VV, CV, DV, B, S, E, EV, ES, CS>;

// One field of options returned by `defineVariants`, or `D` when it was not written.
type UvDefinedField<T, K extends PropertyKey, C, D extends C> = T extends { [P in K]: infer X extends C }
  ? X
  : D;

// The recipe `uv()` builds from options returned by `defineVariants`, with the
// same `extend` fallbacks as `uv()`, so `VariantProps` reads both the same way.
type UvDefinedRecipe<
  V extends UvVariantsShape,
  S extends UvSlots,
  B extends ClassValue,
  E,
> = E extends UvReturnTypeLike<any, any>
  ? UvReturnType<V, S, B, ExtendVariantsOf<E, V>, ExtendSlotsOf<E, S>, E>
  : UvReturnType<V, S, B, V, S, UvReturnTypeLike<V, S>>;

type UvRecipeOf<T> = T extends (...args: any) => any
  ? T
  : UvDefinedRecipe<
    UvDefinedField<T, 'variants', UvVariantsShape, {}>,
    UvDefinedField<T, 'slots', UvSlots, undefined>,
    UvDefinedField<T, 'base', ClassValue, undefined>,
    UvDefinedField<T, 'extend', UvReturnTypeLike<any, any> | undefined, undefined>
  >;

/**
 * Variant props of a recipe returned by `uv()`, or of options returned by
 * `defineVariants`, without calling `uv()` on them first.
 * @example
 * type ButtonProps = VariantProps<typeof button>;
 * type ButtonProps = VariantProps<typeof buttonTheme>; // same type
 */
export type VariantProps<Component extends ((...args: any) => any) | UvDefinedBrand> = Omit<
  OmitUndefined<Parameters<UvRecipeOf<Component>>[0]>,
  'class' | 'className'
>;
