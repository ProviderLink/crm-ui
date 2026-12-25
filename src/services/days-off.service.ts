import api from '@/lib/api';
import type { DayOffList, DayOffPayload } from '@/types/day-off';

const PATH = '/crm/days-off';

/** Every day off, with who one can be set for (admin only). */
export async function getDaysOff(): Promise<DayOffList> {
  const { data } = await api.get<{ data: DayOffList }>(PATH);
  return data.data;
}

/** The days off in a range for each of the caller's active assignments. */
export async function getDaysOffByAssignment(range: {
  from: string;
  to: string;
}): Promise<Record<string, string[]>> {
  const { data } = await api.get<{ data: Record<string, string[]> }>(
    `${PATH}/by-assignment`,
    { params: range }
  );
  return data.data;
}

/** Adds a day off, or changes the one with this id. */
export async function saveDayOff({
  id,
  ...payload
}: DayOffPayload & { id?: string }): Promise<{ _id: string }> {
  const { data } = id
    ? await api.patch<{ data: { _id: string } }>(`${PATH}/${id}`, payload)
    : await api.post<{ data: { _id: string } }>(PATH, payload);
  return data.data;
}

export async function deleteDayOff(id: string): Promise<void> {
  await api.delete(`${PATH}/${id}`);
}
