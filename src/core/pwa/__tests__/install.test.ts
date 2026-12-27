import { expect, it } from 'vitest';
import { isIosDevice } from '../install';

it('reconoce iPhone y iPad, y no los confunde con una Mac', () => {
  expect(isIosDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)', 'iPhone', 5)).toBe(true);
  expect(isIosDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5)).toBe(true);
  expect(isIosDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)).toBe(false);
  expect(isIosDevice('Mozilla/5.0 (Linux; Android 15)', 'Linux armv8l', 5)).toBe(false);
});
