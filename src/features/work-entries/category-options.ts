import type { IWorkEntry } from '@/types/work-entry';

/**
 * Categories to filter a list by: those in the list, which can include ones
 * since removed, plus the one picked now.
 */
export function categoryOptions(
  entries: Pick<IWorkEntry, 'taskCategory'>[],
  selected: string
): string[] {
  const names = new Set(entries.map(e => e.taskCategory));
  if (selected !== 'all') names.add(selected);
  return [...names].sort((a, b) => a.localeCompare(b));
}
