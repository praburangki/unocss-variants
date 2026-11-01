import assert from 'node:assert/strict';

export function createScenarios({ uv, cn }) {
  const base = 'inline-flex items-center font-medium';
  const variants = {
    size: { sm: 'text-sm px-2', lg: 'text-lg px-4' },
    color: { primary: 'bg-blue-500 text-white', secondary: 'bg-gray-200 text-black' },
    disabled: { true: 'opacity-50', false: 'cursor-pointer' },
  };
  const defaultVariants = { size: 'sm', color: 'primary', disabled: false };
  const inputs = [
    { size: 'sm', color: 'primary', disabled: false },
    { size: 'lg', color: 'secondary', disabled: true },
    { size: 'lg', color: 'primary', disabled: false },
    { size: 'sm', color: 'secondary', disabled: true },
  ];
  const options = { base, variants, defaultVariants };
  const compoundVariants = [
    { size: 'sm', color: 'primary', class: 'rounded-sm' },
    { size: 'lg', disabled: true, class: 'pointer-events-none' },
    {
      color: ['primary', 'secondary'],
      disabled: false,
      class: 'hover:underline',
    },
    { size: 'lg', color: 'primary', class: 'shadow-lg' },
  ];
  const compoundOptions = { ...options, compoundVariants };
  const plain = uv({ base });
  const button = uv(options);
  const compound = uv(compoundOptions);
  const slots = uv({
    slots: { base, icon: 'shrink-0', label: 'truncate' },
    variants: {
      size: {
        sm: { base: 'text-sm', icon: 'size-4' },
        lg: { base: 'text-lg', icon: 'size-6' },
      },
      disabled: {
        true: { base: 'opacity-50' },
        false: { base: 'cursor-pointer' },
      },
    },
    defaultVariants: { size: 'sm', disabled: false },
    compoundVariants: [
      {
        size: 'lg',
        disabled: true,
        class: { base: 'pointer-events-none', label: 'select-none' },
      },
      {
        disabled: false,
        class: { base: 'hover:underline', label: 'font-semibold' },
      },
    ],
    compoundSlots: [
      {
        slots: ['icon', 'label'],
        size: 'lg',
        class: 'transition-all',
      },
    ],
  });
  const held = slots({ size: 'lg', disabled: true });
  const arraySlots = uv({
    slots: { base: 'flex', label: 'truncate' },
    variants: {
      size: {
        sm: [
          'text-sm',
          ['px-2', false],
        ],
        lg: ['text-lg', 'px-4'],
      },
    },
    compoundVariants: [
      {
        size: 'sm',
        class: [
          'rounded',
          ['shadow-sm'],
        ],
      },
    ],
  });

  function expectedButton(props, withCompounds = false) {
    const result = [
      base,
      variants.size[props.size],
      variants.color[props.color],
      variants.disabled[props.disabled],
    ];
    if (withCompounds) {
      if (props.size === 'sm' && props.color === 'primary') {
        result.push('rounded-sm');
      }
      if (props.size === 'lg' && props.disabled) {
        result.push('pointer-events-none');
      }
      if (!props.disabled) {
        result.push('hover:underline');
      }
      if (props.size === 'lg' && props.color === 'primary') {
        result.push('shadow-lg');
      }
    }
    return result.join(' ');
  }

  function checkButton(recipe, withCompounds = false) {
    assert.equal(recipe(), expectedButton(defaultVariants, withCompounds));
    for (const props of inputs) {
      assert.equal(recipe(props), expectedButton(props, withCompounds));
    }
  }

  function expectedLabel(props) {
    const label = ['truncate'];
    if (props.size === 'lg' && props.disabled) {
      label.push('select-none');
    }
    if (!props.disabled) {
      label.push('font-semibold');
    }
    if (props.size === 'lg') {
      label.push('transition-all');
    }
    return label.join(' ');
  }

  function checkSlots() {
    for (const props of inputs) {
      const result = slots(props);
      const large = props.size === 'lg';
      const expectedBase = [
        base,
        large ? 'text-lg' : 'text-sm',
        props.disabled ? 'opacity-50' : 'cursor-pointer',
      ];
      if (large && props.disabled) {
        expectedBase.push('pointer-events-none');
      }
      if (!props.disabled) {
        expectedBase.push('hover:underline');
      }
      assert.equal(result.base(), expectedBase.join(' '));
      assert.equal(result.icon(), `shrink-0 ${large ? 'size-6 transition-all' : 'size-4'}`);
      assert.equal(result.label(), expectedLabel(props));
      assert.equal(result.base({ class: 'rounded' }), `${expectedBase.join(' ')} rounded`);
    }
    assert.equal(slots().icon({ size: 'lg' }), 'shrink-0 size-6 transition-all');
    assert.equal(held.label({ class: 'custom' }), 'truncate select-none transition-all custom');
  }

  return [
    {
      id: 'construct/plain',
      run: () => uv({ base })(),
      check: () => assert.equal(uv({ base })(), base),
    },
    {
      id: 'construct/variants',
      run: (i) => uv(options)(inputs[i & 3]),
      check: () => checkButton(uv(options)),
    },
    {
      id: 'invoke/plain',
      run: () => plain({ class: 'rounded' }),
      check: () => assert.equal(plain({ class: 'rounded' }), `${base} rounded`),
    },
    {
      id: 'invoke/variants-default',
      run: () => button(),
      check: () => checkButton(button),
    },
    {
      id: 'invoke/variants-changing',
      run: (i) => button(inputs[i & 3]),
      check: () => checkButton(button),
    },
    {
      id: 'invoke/compound-default',
      run: () => compound(),
      check: () => checkButton(compound, true),
    },
    {
      id: 'invoke/compound-changing',
      run: (i) => compound(inputs[i & 3]),
      check: () => checkButton(compound, true),
    },
    {
      id: 'slots/one',
      run: (i) => slots(inputs[i & 3]).base(),
      check: checkSlots,
    },
    {
      id: 'slots/all',
      run: (i) => {
        const result = slots(inputs[i & 3]);
        return result.base() + result.icon() + result.label();
      },
      check: checkSlots,
    },
    {
      id: 'slots/variant-override',
      run: (i) => slots(inputs[i & 3]).icon({ size: 'lg' }),
      check: checkSlots,
    },
    {
      id: 'slots/held-class-override',
      run: () => held.label({ class: 'custom' }),
      check: checkSlots,
    },
    {
      id: 'slots/array-base',
      run: () => arraySlots({ size: 'sm' }).base(),
      check: () => assert.equal(arraySlots({ size: 'sm' }).base(), 'flex text-sm px-2 rounded shadow-sm'),
      // Old implementations drop these classes. Their timings are not equivalent work.
      requiresArrayBase: true,
    },
    {
      id: 'cn/nested',
      run: () => cn('flex', [
        'items-center',
        [false, 'px-2'],
      ], { rounded: true }),
      check: () => assert.equal(cn('flex', [
        'items-center',
        [false, 'px-2'],
      ], { rounded: true }), 'flex items-center px-2 rounded'),
    },
    {
      id: 'cn/whitespace',
      run: () => cn(' \tflex  items-center\n', ['  px-2  ', null], { rounded: true }),
      check: () => assert.equal(cn(' \tflex  items-center\n', ['  px-2  ', null], { rounded: true }), 'flex items-center px-2 rounded'),
    },
  ];
}
