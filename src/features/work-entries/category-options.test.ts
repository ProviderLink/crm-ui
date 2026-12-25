import { describe, expect, it } from 'vitest';

import { categoryOptions } from './category-options';

const entries = ['Research', 'Data Entry', 'Research'].map(taskCategory => ({
  taskCategory,
}));

describe('categoryOptions', () => {
  it('lists each category in the entries once, by name', () => {
    expect(categoryOptions(entries, 'all')).toEqual(['Data Entry', 'Research']);
  });

  it('keeps the picked category when no entry has it any more', () => {
    expect(categoryOptions([], 'Billing')).toEqual(['Billing']);
  });
});
