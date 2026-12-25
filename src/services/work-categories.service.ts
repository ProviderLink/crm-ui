import api from '@/lib/api';
import type {
  IWorkCategory,
  WorkCategoryList,
  WorkCategoryPayload,
} from '@/types/work-category';

const PATH = '/crm/work-categories';

export async function getWorkCategories(): Promise<WorkCategoryList> {
  const { data } = await api.get<{ data: WorkCategoryList }>(PATH);
  return data.data;
}

/** Names of the categories a VA may use on one of their assignments. */
export async function getAssignmentCategories(
  assignmentId: string
): Promise<string[]> {
  const { data } = await api.get<{ data: string[] }>(
    `${PATH}/for-assignment/${assignmentId}`
  );
  return data.data;
}

/** Adds a category, or changes the one with this id. */
export async function saveWorkCategory({
  id,
  ...payload
}: WorkCategoryPayload & { id?: string }): Promise<IWorkCategory> {
  const { data } = id
    ? await api.patch<{ data: IWorkCategory }>(`${PATH}/${id}`, payload)
    : await api.post<{ data: IWorkCategory }>(PATH, payload);
  return data.data;
}

export async function deleteWorkCategory(id: string): Promise<void> {
  await api.delete(`${PATH}/${id}`);
}
