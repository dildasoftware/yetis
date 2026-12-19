import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import health from '@contracts/health_demo.json';
import { ApiError, getHealth } from '../api/client';
import type { HealthResponse } from '../api/types';
import { strings } from '../lib/strings';
import { ModeBadge } from './ModeBadge';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getHealth: vi.fn(),
}));

const mockedHealth = vi.mocked(getHealth);
const demo = health as HealthResponse;

describe('ModeBadge', () => {
  it('says there is no connection when /health fails', async () => {
    mockedHealth.mockImplementation(() => Promise.reject(new ApiError('NETWORK_ERROR', 'down')));
    render(<ModeBadge />);
    expect(await screen.findByText(strings.mode.unknown)).toBeInTheDocument();
  });

  it('shows "Demo modu" for the demo health fixture', async () => {
    mockedHealth.mockImplementation(() => Promise.resolve(demo));
    render(<ModeBadge />);
    expect(await screen.findByText(strings.mode.demo)).toBeInTheDocument();
  });

  it('shows "Canlı" in live mode', async () => {
    mockedHealth.mockImplementation(() => Promise.resolve({ ...demo, mode: 'LIVE' }));
    render(<ModeBadge />);
    expect(await screen.findByText(strings.mode.live)).toBeInTheDocument();
  });
});
