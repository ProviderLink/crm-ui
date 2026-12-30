/**
 * Who sees a category: every VA, the VAs of some role types, or only the
 * assignments it is added to.
 */
export type CategoryScope = 'all' | 'roles' | 'assignments';

/** A kind of work VAs can log. */
export interface IWorkCategory {
  _id: string;
  name: string;
  scope: CategoryScope;
  /** For the scope `roles`. */
  roleTypeIds: string[];
}

export type WorkCategoryPayload = Omit<IWorkCategory, '_id'>;

/** A type of VA, such as "Virtual Medical Biller". Each assignment has one. */
export interface IRoleType {
  _id: string;
  name: string;
  /** Open assignments with this role type. */
  assignments: number;
}

export interface WorkCategoryList {
  categories: IWorkCategory[];
  roleTypes: IRoleType[];
}
