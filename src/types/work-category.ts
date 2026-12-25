/** A kind of work VAs can log. No roles means every role sees it. */
export interface IWorkCategory {
  _id: string;
  name: string;
  roles: string[];
}

export type WorkCategoryPayload = Omit<IWorkCategory, '_id'>;

export interface WorkCategoryList {
  categories: IWorkCategory[];
  /** Every job role a category can be limited to. */
  roles: string[];
}
