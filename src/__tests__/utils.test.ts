import { describe, expect, it } from 'vitest';

import { cx, falsyToString } from '../utils';

describe('class whitespace normalization', () => {
  it.each([
    ' ',
    '\t',
    '\n',
    '\r',
    '\v',
    '\f',
    '\u00A0',
    '\u2003',
    '\uFEFF',
  ])(
    'normalizes leading, trailing, and internal %j whitespace',
    (space) => {
      expect(cx(`${space}flex${space}${space}items-center${space}`)).toBe('flex items-center');
      expect(cx(`flex${space}items-center`)).toBe('flex items-center');
    },
  );

  it('preserves clean classes and empty return values', () => {
    expect(cx('flex items-center', [
      'rounded',
      [false, 'px-2'],
    ])).toBe('flex items-center rounded px-2');
    expect(cx()).toBeUndefined();
    expect(cx(null, false, undefined)).toBeUndefined();
    expect(cx('   ')).toBe('');
    expect(cx(0, 0n)).toBe('0 0');
  });
});

describe('falsyToString', () => {
  it('returns a string when given a boolean', () => {
    expect(falsyToString(true)).toBe('true');
    expect(falsyToString(false)).toBe('false');
  });

  it('returns 0 when given 0', () => {
    expect(falsyToString(0)).toBe('0');
  });

  it('returns the original value when given a value other than 0 or a boolean', () => {
    expect(falsyToString('test')).toBe('test');
    expect(falsyToString(4)).toBe(4);
    expect(falsyToString(null)).toBe(null);
  });
});
