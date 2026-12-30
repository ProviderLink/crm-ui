import { describe, expect, it } from 'vitest';

import type { IWorkCategory } from '@/types/work-category';

import { isShown, withCategory } from './work-categories';

const shared: IWorkCategory = {
  _id: 'other',
  name: 'Other',
  scope: 'all',
  roleTypeIds: [],
};
const posting: IWorkCategory = {
  _id: 'posting',
  name: 'Payment Posting',
  scope: 'roles',
  roleTypeIds: ['biller'],
};
const none = { extraCategoryIds: [], hiddenCategoryIds: [] };

describe('work categories of an assignment', () => {
  it('come from the role type', () => {
    expect(isShown(shared, null, none)).toBe(true);
    expect(isShown(posting, 'biller', none)).toBe(true);
    expect(isShown(posting, 'admin', none)).toBe(false);
  });

  it('can be added and taken back without a trace', () => {
    const added = withCategory(posting, true, 'admin', none);
    expect(added).toEqual({ ...none, extraCategoryIds: ['posting'] });
    expect(isShown(posting, 'admin', added)).toBe(true);
    expect(withCategory(posting, false, 'admin', added)).toEqual(none);
  });

  it('can be hidden and brought back without a trace', () => {
    const hidden = withCategory(shared, false, 'admin', none);
    expect(hidden).toEqual({ ...none, hiddenCategoryIds: ['other'] });
    expect(isShown(shared, 'admin', hidden)).toBe(false);
    expect(withCategory(shared, true, 'admin', hidden)).toEqual(none);
  });
});
