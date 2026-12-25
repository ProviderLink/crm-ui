import axios from 'axios';

import api from '@/lib/api';
import { LIST_LIMIT, toQueryString } from '@/lib/api-query';
import { withId, type ApiDoc } from '@/lib/with-id';
import type {
  IClientAccount,
  UpdateClientAccountPayload,
} from '@/types/client-account';

export async function getProvisionedClients(): Promise<
  { clientId: string; companyName: string }[]
> {
  const { data } = await api.get<{
    data: { clientId: string; companyName: string }[];
  }>('/crm/client-accounts/provisioned');
  return data.data;
}

export async function getClientAccounts(): Promise<IClientAccount[]> {
  // Backend defaults to limit=20 when omitted, which silently truncates the list;
  // fetch a large page so every row is returned.
  const { data } = await api.get<{ data: ApiDoc<IClientAccount>[] }>(
    `/crm/client-accounts?${toQueryString({ limit: LIST_LIMIT })}`
  );
  return data.data.map(c => withId<IClientAccount>(c));
}

/** One client's CRM profile, or null when it has none yet (the API 404s). */
export async function getClientAccount(
  clientId: string
): Promise<IClientAccount | null> {
  try {
    const { data } = await api.get<{ data: ApiDoc<IClientAccount> }>(
      `/crm/client-accounts/${clientId}`
    );
    return withId<IClientAccount>(data.data);
  } catch (e) {
    if (axios.isAxiosError(e) && e.response?.status === 404) return null;
    throw e;
  }
}

/** A VA's latest ATS hire with a client, used to fill in a new assignment. */
export interface VaHireSummary {
  applicationId: string;
  jobTitle: string | null;
  /** Hire day, YYYY-MM-DD in the company time zone. */
  startDate: string | null;
  employmentType: 'full_time' | 'part_time' | null;
  /** From the ATS office hours; null when none are set. */
  weeklyHours: number | null;
}

export interface HiredVa {
  id: string;
  firstName: string;
  lastName: string;
  /** False once the VA has left. Missing from older servers; treat as true. */
  isCurrent?: boolean;
  /** Missing from older servers; treat as unknown. */
  hire?: VaHireSummary | null;
}

export async function getHiredVasForClient(
  clientId: string
): Promise<HiredVa[]> {
  const { data } = await api.get<{ data: HiredVa[] }>(
    `/crm/client-accounts/${clientId}/hired-vas`
  );
  return data.data;
}

export async function updateClientAccount(
  id: string,
  payload: UpdateClientAccountPayload
): Promise<IClientAccount> {
  const { data } = await api.patch<{ data: IClientAccount }>(
    `/crm/client-accounts/${id}`,
    payload
  );
  return data.data;
}
