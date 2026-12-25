import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { EodContext } from '@/types/eod-submission';

import { EodNotice } from './EodNotice';

let data: EodContext | undefined;
vi.mock('@/hooks/queries', () => ({ useEodContextQuery: () => ({ data }) }));

const text = () => screen.getByRole('note').textContent;

describe('EodNotice', () => {
  it('names the company time zone and the reminder time from the server', () => {
    data = {
      dateKey: '2027-01-04',
      timezone: 'America/Chicago',
      reminderHour: 17,
    };
    render(<EodNotice />);
    expect(text()).toContain('before midnight Central Time');
    expect(text()).toContain('not in by 5:00 PM Central Time');
  });

  it('follows a changed setting', () => {
    data = {
      dateKey: '2027-01-04',
      timezone: 'America/New_York',
      reminderHour: 9,
    };
    render(<EodNotice />);
    expect(text()).toContain('9:00 AM Eastern Time');
  });

  it('shows nothing until the times are known', () => {
    data = undefined;
    const { container } = render(<EodNotice />);
    expect(container.textContent).toBe('');
  });
});
