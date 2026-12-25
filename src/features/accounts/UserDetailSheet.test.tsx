import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { UserRow } from './types';
import { UserDetailSheet } from './UserDetailSheet';

vi.mock('./VaProfileSection', () => ({ VaProfileSection: () => null }));
vi.mock('./ClientProfileSection', () => ({ ClientProfileSection: () => null }));

const va: UserRow = {
  id: '1',
  name: 'Fake Person',
  email: 'fake@example.com',
  role: 'va',
  isActive: true,
  candidateRef: 'c1',
};

describe('UserDetailSheet', () => {
  it("shows a VA's phone number when there is one", () => {
    const { rerender } = render(
      <UserDetailSheet
        user={{ ...va, phone: '+63 900 000 0000' }}
        open
        onClose={() => {}}
      />
    );
    expect(screen.getByText('+63 900 000 0000')).toBeTruthy();
    rerender(
      <UserDetailSheet user={{ ...va, phone: null }} open onClose={() => {}} />
    );
    expect(screen.queryByText('+63 900 000 0000')).toBeNull();
  });
});
