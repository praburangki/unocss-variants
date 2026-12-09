import type {
  AnyRecord,
  CompiledCompoundSlot,
  CompiledCompoundVariant,
  CompiledVariant,
  ResolvedOptions,
  RuntimeComponent,
  RuntimeResult,
} from './types';
import { cx, falsyToString } from '../utils';
import { compileResolvedOptions } from './resolve-options';

const EMPTY_ARRAY: Array<never> = [];

function applyOverride(core: string | undefined, props?: AnyRecord): string | undefined {
  const classVal = props?.class;
  const classNameVal = props?.className;

  if ((classVal == null || classVal === '') && (classNameVal == null || classNameVal === '')) {
    return core;
  }

  return cx(core, classVal, classNameVal);
}

const variantClassesScratch: Array<any> = [];
const compoundClassesScratch: Array<any> = [];
const slotClassesScratch: Array<any> = [];

/**
 * `record[key]`, with inherited `Object.prototype` members read as unset, so a
 * variant named `toString` or `constructor` resolves like any other. Only
 * function values pay the own-property check.
 */
function readOwn(record: AnyRecord | null | undefined, key: string): any {
  if (record == null) {
    return undefined;
  }

  const value = record[key];

  return typeof value === 'function' && !Object.hasOwn(record, key)
    ? undefined
    : value;
}

function getCompleteProps(defaultVariants: AnyRecord, props?: AnyRecord, slotProps?: AnyRecord): AnyRecord {
  const result: AnyRecord = {};

  for (const key of Object.keys(defaultVariants)) {
    result[key] = defaultVariants[key];
  }

  if (props) {
    for (const key of Object.keys(props)) {
      if (props[key] !== undefined) {
        result[key] = props[key];
      }
    }
  }

  if (slotProps) {
    for (const key of Object.keys(slotProps)) {
      if (slotProps[key] !== undefined) {
        result[key] = slotProps[key];
      }
    }
  }

  return result;
}

/**
 * Option key a variant value selects: `false` / `"false"` / `""` / `null` /
 * unset select `"false"`, `true` selects `"true"`, `1` selects `"1"`.
 */
const toOptionKey = (value: unknown): string => `${falsyToString(value) || 'false'}`;

function isOptionValue(value: unknown): boolean {
  if (value == null) {
    return true;
  }

  const type = typeof value;

  return type === 'string' || type === 'boolean' || type === 'number';
}

/** Compound conditions compare primitives by option key, the same way a variant picks its option. */
function matchesOptionValue(expected: unknown, actual: unknown): boolean {
  if (expected === actual) {
    return true;
  }

  // A non-empty string is its own option key, so two different ones never match.
  // Only `""` normalizes (to `"false"`), so it takes the slow path.
  if (typeof expected === 'string' && typeof actual === 'string' && expected && actual) {
    return false;
  }

  return isOptionValue(expected) && isOptionValue(actual) && toOptionKey(expected) === toOptionKey(actual);
}

function matchesCompoundValue(expected: any, actual: any): boolean {
  if (!Array.isArray(expected)) {
    return matchesOptionValue(expected, actual);
  }

  for (let i = 0; i < expected.length; i++) {
    if (matchesOptionValue(expected[i], actual)) {
      return true;
    }
  }

  return false;
}

function getVariantValue(variant: CompiledVariant, defaultVariants: AnyRecord, props?: AnyRecord, slotProps?: AnyRecord): any {
  if (variant.isEmpty) {
    return null;
  }

  const variantProp = readOwn(slotProps, variant.key) ?? readOwn(props, variant.key);

  if (variantProp === null) {
    return null;
  }

  const variantKey = falsyToString(variantProp);

  if (typeof variantKey === 'object') {
    return null;
  }

  const key = variantKey ?? falsyToString(readOwn(defaultVariants, variant.key));

  return variant.values[key || 'false'];
}

function matchesConditions(compound: CompiledCompoundVariant, completeProps: AnyRecord): boolean {
  const { conditionKeys, source } = compound;

  for (let i = 0; i < conditionKeys.length; i++) {
    const key = conditionKeys[i];

    if (!matchesCompoundValue(source[key], readOwn(completeProps, key))) {
      return false;
    }
  }

  return true;
}

function pushCompoundClassForSlot(result: Array<any>, slotKey: string, classValue: any): void {
  if (typeof classValue === 'string' || Array.isArray(classValue)) {
    if (slotKey === 'base') {
      result.push(classValue);
    }
  } else if (classValue && typeof classValue === 'object' && classValue[slotKey]) {
    result.push(classValue[slotKey]);
  }
}

function getVariantClassNames(variants: Array<CompiledVariant>, defaultVariants: AnyRecord, props?: AnyRecord): Array<any> {
  const result = variantClassesScratch;

  result.length = 0;

  for (let i = 0; i < variants.length; i++) {
    const value = getVariantValue(variants[i], defaultVariants, props);

    if (value) {
      result.push(value);
    }
  }

  return result;
}

function getCompoundVariantClasses(compoundVariants: Array<CompiledCompoundVariant>, completeProps: AnyRecord): Array<any> {
  const result = compoundClassesScratch;

  result.length = 0;

  for (let i = 0; i < compoundVariants.length; i++) {
    const compoundVariant = compoundVariants[i];

    if (!matchesConditions(compoundVariant, completeProps)) {
      continue;
    }
    if (compoundVariant.source.class) {
      result.push(compoundVariant.source.class);
    }
    if (compoundVariant.source.className) {
      result.push(compoundVariant.source.className);
    }
  }

  return result;
}

function createPlainResolver(resolved: ResolvedOptions): RuntimeComponent {
  const { base } = resolved;
  let core: string | undefined;
  let computed = false;

  return ((props?: AnyRecord): RuntimeResult => {
    if (!computed) {
      core = cx(base);
      computed = true;
    }

    return applyOverride(core, props);
  }) as RuntimeComponent;
}

function createVariantResolver(resolved: ResolvedOptions): RuntimeComponent {
  const { base, defaultVariants, deferredError } = resolved;
  let compiledCompoundVariants = resolved.compiledCompoundVariants;
  let compiledVariants = resolved.compiledVariants;

  const computeCore = (props?: AnyRecord) => {
    const compoundClasses
      = compiledCompoundVariants!.length > 0
        ? getCompoundVariantClasses(
            compiledCompoundVariants!,
            getCompleteProps(defaultVariants, props),
          )
        : undefined;

    return cx(
      base,
      getVariantClassNames(compiledVariants!, defaultVariants, props),
      compoundClasses,
    );
  };

  return ((props?: AnyRecord): RuntimeResult => {
    if (deferredError) {
      throw deferredError;
    }
    if (compiledVariants === null || compiledCompoundVariants === null) {
      compileResolvedOptions(resolved);
      compiledVariants = resolved.compiledVariants!;
      compiledCompoundVariants = resolved.compiledCompoundVariants!;
    }

    return applyOverride(computeCore(props), props);
  }) as RuntimeComponent;
}

type SlotsResult = Record<string, (slotProps?: AnyRecord) => string | undefined>;

/**
 * Prop-dependent values shared by every slot of one invocation, so each slot
 * resolves its classes without redoing the work of the others.
 */
interface InvocationState {
  /** Selected value of each compiled variant, before picking the slot's classes. */
  variantValues: Array<any>;
  /** `undefined` when the component has no compound variants or compound slots. */
  completeProps: AnyRecord | undefined;
  /** Match results by compound index, filled on first check. */
  compoundVariantMatches: Array<boolean>;
  compoundSlotMatches: Array<boolean>;
}

function hasSlotVariantOverride(slotProps: AnyRecord): boolean {
  for (const key of Object.keys(slotProps)) {
    if (key === 'class' || key === 'className') {
      continue;
    }
    if (slotProps[key] !== undefined) {
      return true;
    }
  }

  return false;
}

/** A compound used by several slots is matched once per invocation through `matches`. */
function isMatch(
  compounds: Array<CompiledCompoundVariant>,
  index: number,
  matches: Array<boolean>,
  completeProps: AnyRecord,
): boolean {
  let match = matches[index];

  if (match === undefined) {
    match = matchesConditions(compounds[index], completeProps);
    matches[index] = match;
  }

  return match;
}

// Class values are read at call time (not at compile time) so in-place theme mutations apply.
function pushCompoundVariantClasses(
  result: Array<any>,
  slotKey: string,
  compoundVariants: Array<CompiledCompoundVariant>,
  state: InvocationState,
  completeProps: AnyRecord,
): void {
  for (let i = 0; i < compoundVariants.length; i++) {
    if (!isMatch(compoundVariants, i, state.compoundVariantMatches, completeProps)) {
      continue;
    }

    const { source } = compoundVariants[i];

    pushCompoundClassForSlot(result, slotKey, source.class);
    pushCompoundClassForSlot(result, slotKey, source.className);
  }
}

function pushCompoundSlotClasses(
  result: Array<any>,
  indexes: Array<number>,
  compoundSlots: Array<CompiledCompoundSlot>,
  state: InvocationState,
  completeProps: AnyRecord,
): void {
  for (let i = 0; i < indexes.length; i++) {
    const index = indexes[i];

    if (!isMatch(compoundSlots, index, state.compoundSlotMatches, completeProps)) {
      continue;
    }

    const { source } = compoundSlots[index];

    if (source.class) {
      result.push(source.class);
    }
    if (source.className) {
      result.push(source.className);
    }
  }
}

function createSlotsResolver(resolved: ResolvedOptions): RuntimeComponent {
  const { defaultVariants, deferredError, slots } = resolved;

  let slotKeys: Array<string> | null = null;
  /** Positions in `compoundSlots` of the entries targeting each slot, by slot position. */
  let compoundSlotIndexes: Array<Array<number>> = EMPTY_ARRAY;
  let variants: Array<CompiledVariant> = EMPTY_ARRAY;
  let compoundVariants: Array<CompiledCompoundVariant> = EMPTY_ARRAY;
  let compoundSlots: Array<CompiledCompoundSlot> = EMPTY_ARRAY;
  let hasCompounds = false;

  const ensureCompiled = () => {
    if (slotKeys !== null) {
      return;
    }

    if (
      resolved.compiledVariants === null
      || resolved.compiledCompoundVariants === null
      || resolved.compiledCompoundSlots === null
      || resolved.compiledCompoundSlotsBySlot === null
      || resolved.slotKeys === null
    ) {
      compileResolvedOptions(resolved);
    }

    variants = resolved.compiledVariants!;
    compoundVariants = resolved.compiledCompoundVariants!;
    compoundSlots = resolved.compiledCompoundSlots!;
    hasCompounds = compoundVariants.length > 0 || compoundSlots.length > 0;

    const compoundSlotsBySlot = resolved.compiledCompoundSlotsBySlot!;
    const keys = resolved.slotKeys!;

    compoundSlotIndexes = keys.map((slotKey) =>
      (compoundSlotsBySlot[slotKey] ?? EMPTY_ARRAY).map((compoundSlot) => compoundSlots.indexOf(compoundSlot)));
    slotKeys = keys;
  };

  // Reads every prop the slots depend on, so later slot reads never touch `props` again.
  const createState = (props?: AnyRecord, slotProps?: AnyRecord): InvocationState => {
    const variantValues: Array<any> = [];

    for (let i = 0; i < variants.length; i++) {
      variantValues.push(getVariantValue(variants[i], defaultVariants, props, slotProps));
    }

    return {
      variantValues,
      completeProps: hasCompounds
        ? getCompleteProps(defaultVariants, props, slotProps)
        : undefined,
      compoundVariantMatches: [],
      compoundSlotMatches: [],
    };
  };

  const computeSlot = (slot: number, state: InvocationState): string | undefined => {
    const slotKey = slotKeys![slot];
    const { variantValues, completeProps } = state;
    const result = slotClassesScratch;

    result.length = 0;
    result.push(slots[slotKey]);

    for (let i = 0; i < variantValues.length; i++) {
      const variantValue = variantValues[i];
      const value
        = typeof variantValue === 'string' || Array.isArray(variantValue)
          ? slotKey === 'base' && variantValue
          : variantValue && variantValue[slotKey];

      if (value) {
        result.push(value);
      }
    }

    if (completeProps) {
      pushCompoundVariantClasses(result, slotKey, compoundVariants, state, completeProps);
      pushCompoundSlotClasses(result, compoundSlotIndexes[slot], compoundSlots, state, completeProps);
    }

    return cx(result);
  };

  const createSlotFunction = (slot: number, state: InvocationState, props?: AnyRecord) => {
    let core: string | undefined;
    let computed = false;

    return (slotProps?: AnyRecord) => {
      // Slot-level variant props change the classes, so they never share the cached result.
      if (slotProps != null && hasSlotVariantOverride(slotProps)) {
        return applyOverride(computeSlot(slot, createState(props, slotProps)), slotProps);
      }

      // Resolved on first read: a render rarely reads every slot.
      if (!computed) {
        core = computeSlot(slot, state);
        computed = true;
      }

      return applyOverride(core, slotProps);
    };
  };

  const createSlotsResult = (props?: AnyRecord): SlotsResult => {
    const keys = slotKeys!;
    const state = createState(props);
    const result: SlotsResult = {};

    for (let i = 0; i < keys.length; i++) {
      result[keys[i]] = createSlotFunction(i, state, props);
    }

    return result;
  };

  return ((props?: AnyRecord): RuntimeResult => {
    if (deferredError) {
      throw deferredError;
    }

    ensureCompiled();

    return createSlotsResult(props);
  }) as RuntimeComponent;
}

export function createClassResolver(resolved: ResolvedOptions): RuntimeComponent {
  if (resolved.mode === 'plain') {
    return createPlainResolver(resolved);
  }

  let resolver: RuntimeComponent | undefined;

  // Defer slots/variants resolver setup until first call so tv() construction stays cheap.
  return ((props?: AnyRecord): RuntimeResult => {
    resolver
      ??= resolved.mode === 'slots'
        ? createSlotsResolver(resolved)
        : createVariantResolver(resolved);

    return resolver(props);
  }) as RuntimeComponent;
}
