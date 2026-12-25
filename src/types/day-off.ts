export const DAY_OFF_TYPES = ['holiday', 'leave', 'excused'] as const;
export type DayOffType = (typeof DAY_OFF_TYPES)[number];

export const DAY_OFF_LABELS: Record<DayOffType, string> = {
  holiday: 'Holiday',
  leave: 'Leave',
  excused: 'Excused',
};

export interface NamedRef {
  _id: string;
  name: string;
}

/** Days no EOD is due. Both ends are company days, `YYYY-MM-DD`, included. */
export interface IDayOff {
  _id: string;
  type: DayOffType;
  from: string;
  to: string;
  /** Holidays only; empty means every client. */
  clients: NamedRef[];
  /** The VA, for leave and excused days. */
  va: NamedRef | null;
  note: string;
}

export interface DayOffPayload {
  type: DayOffType;
  from: string;
  to: string;
  clientIds?: string[];
  candidateId?: string;
  note: string;
}

export interface DayOffList {
  daysOff: IDayOff[];
  /** Who a day off can be set for. */
  clients: NamedRef[];
  vas: NamedRef[];
}
