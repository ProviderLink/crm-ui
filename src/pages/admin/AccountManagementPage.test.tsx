import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { UserRow } from '@/features/accounts/types';

import AccountManagementPage from './AccountManagementPage';

const row = (id: string, companyName: string, isActive: boolean) =>
  ({
    id,
    name: `Contact ${id}`,
    email: `${id}@example.com`,
    role: 'client',
    isActive,
    companyName,
  }) as UserRow;

vi.mock('@/features/accounts/use-account-rows', () => ({
  useAccountRows: () => ({
    clientRows: [
      row('a', 'Current Clinic', true),
      row('b', 'Former Clinic', false),
    ],
    vaRows: [],
    amRows: [],
    adminRows: [],
    isLoading: false,
    isError: false,
    error: null,
  }),
}));
vi.mock('@/features/accounts/UserDetailSheet', () => ({
  UserDetailSheet: () => null,
}));

describe('AccountManagementPage', () => {
  it('hides inactive accounts until they are asked for', () => {
    render(<AccountManagementPage />);
    expect(screen.getAllByText('Current Clinic').length).toBeGreaterThan(0);
    expect(screen.queryByText('Former Clinic')).toBeNull();
    expect(screen.getByText('1 account')).toBeTruthy();
  });
});
