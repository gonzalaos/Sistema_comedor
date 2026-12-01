import { describe, it, expect } from 'vitest';
import { normalizeForSearch } from './normalizeText';

describe('normalizeForSearch (frontend)', () => {
  it('folds NFD accents and converts to lowercase', () => {
    expect(normalizeForSearch('Comedor Unión')).toBe('comedor union');
    expect(normalizeForSearch('Café de París')).toBe('cafe de paris');
    expect(normalizeForSearch('ÁÉÍÓÚ ñ áéíóú Ñ')).toBe('aeiou n aeiou n');
  });

  it('collapses repeated whitespace runs into single space', () => {
    expect(normalizeForSearch('  Comedor    Norte   ')).toBe('comedor norte');
  });

  it('preserves hyphens, numbers, and punctuation literally', () => {
    expect(normalizeForSearch('Local-1 - Comedor #4 (Norte)!')).toBe('local-1 - comedor #4 (norte)!');
  });

  it('handles empty and blank strings gracefully', () => {
    expect(normalizeForSearch('')).toBe('');
    expect(normalizeForSearch('   ')).toBe('');
  });
});
