import type { IWorkCategory } from '@/types/work-category';

/** What is added to and hidden from an assignment, on top of its role type. */
export interface CategoryChanges {
  extraCategoryIds: string[];
  hiddenCategoryIds: string[];
}

/** Whether the VAs of a role type have a category without any changes. */
export const isStandard = (
  category: IWorkCategory,
  roleTypeId: string | null | undefined
): boolean =>
  category.scope === 'all' ||
  (category.scope === 'roles' &&
    !!roleTypeId &&
    category.roleTypeIds.includes(roleTypeId));

/** Whether the VA sees a category in Log Work. Same rule as the server's. */
export const isShown = (
  category: IWorkCategory,
  roleTypeId: string | null | undefined,
  { extraCategoryIds, hiddenCategoryIds }: CategoryChanges
): boolean =>
  !hiddenCategoryIds.includes(category._id) &&
  (extraCategoryIds.includes(category._id) || isStandard(category, roleTypeId));

/** The changes after a category is switched on or off for the assignment. */
export function withCategory(
  category: IWorkCategory,
  on: boolean,
  roleTypeId: string | null | undefined,
  changes: CategoryChanges
): CategoryChanges {
  const others = (ids: string[]) => ids.filter(id => id !== category._id);
  const extra = others(changes.extraCategoryIds);
  const hidden = others(changes.hiddenCategoryIds);
  const standard = isStandard(category, roleTypeId);
  return {
    extraCategoryIds: on && !standard ? [...extra, category._id] : extra,
    hiddenCategoryIds: !on && standard ? [...hidden, category._id] : hidden,
  };
}
