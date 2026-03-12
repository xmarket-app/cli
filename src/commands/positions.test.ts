import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/api.js', () => ({
  api: {
    getPositions: vi.fn(),
  },
}));

vi.mock('../lib/config.js', () => ({
  hasApiKey: vi.fn(() => true),
}));

vi.mock('../lib/ui.js', () => ({
  heading: vi.fn(),
  subheading: vi.fn(),
  spinner: vi.fn(() => ({ start: vi.fn(), stop: vi.fn() })),
  createTable: vi.fn(() => ({
    push: vi.fn(),
    toString: () => 'positions-table',
  })),
  formatPrice: vi.fn((p) => `${p}¢`),
  formatPnL: vi.fn((p) => `${p >= 0 ? '+' : ''}${p?.toFixed(2)}`),
  formatQuantity: vi.fn((q) => String(q ?? '—')),
  probabilityBar: vi.fn((p) => `[${p}%]`),
  emptyState: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  brand: {
    muted: (s: string) => s,
  },
  truncate: vi.fn((s: string) => s),
}));

import { api } from '../lib/api.js';
import { hasApiKey } from '../lib/config.js';
import { listPositionsCommand } from './positions.js';
import { emptyState, error, info, subheading } from '../lib/ui.js';

const mockGetPositions = vi.mocked(api.getPositions);
const mockHasApiKey = vi.mocked(hasApiKey);

beforeEach(() => {
  vi.clearAllMocks();
  mockHasApiKey.mockReturnValue(true);
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('listPositionsCommand', () => {
  it('requires authentication', async () => {
    mockHasApiKey.mockReturnValue(false);

    await listPositionsCommand({});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'));
    expect(mockGetPositions).not.toHaveBeenCalled();
  });

  it('displays positions with summary stats', async () => {
    mockGetPositions.mockResolvedValue({
      items: [
        {
          marketId: 'm1',
          outcomeId: 'oc1',
          quantity: 20,
          price: 40,
          currentPrice: 55,
          pnl: 3.0,
          market: { id: 'm1', name: 'Bitcoin > 100k?' },
          outcome: { name: 'Yes' },
        },
        {
          marketId: 'm2',
          outcomeId: 'oc2',
          quantity: 10,
          price: 60,
          currentPrice: 45,
          pnl: -1.5,
          market: { id: 'm2', name: 'Election' },
          outcome: { name: 'No' },
        },
      ],
      pagination: { page: 1, pageSize: 50, total: 2, totalPages: 1 },
    });

    await listPositionsCommand({});

    expect(mockGetPositions).toHaveBeenCalledWith({
      status: 'open',
      pageSize: 50,
      sort: 'latestTrade',
      search: undefined,
    });
    expect(subheading).toHaveBeenCalled();
    expect(console.log).toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith(expect.stringContaining('2'));
  });

  it('shows empty state when no positions', async () => {
    mockGetPositions.mockResolvedValue({ items: [] });

    await listPositionsCommand({});

    expect(emptyState).toHaveBeenCalledWith('No positions found');
  });

  it('shows search subtitle when searching', async () => {
    mockGetPositions.mockResolvedValue({
      items: [{
        marketId: 'm1',
        outcomeId: 'oc1',
        quantity: 5,
        price: 30,
        currentPrice: 40,
        pnl: 0.5,
        market: { id: 'm1', name: 'Crypto' },
        outcome: { name: 'Yes' },
      }],
    });

    await listPositionsCommand({ search: 'crypto' });

    expect(subheading).toHaveBeenCalledWith(expect.stringContaining('crypto'));
  });

  it('passes options correctly', async () => {
    mockGetPositions.mockResolvedValue({ items: [] });

    await listPositionsCommand({ status: 'closed', pageSize: '10', sort: 'pnl' });

    expect(mockGetPositions).toHaveBeenCalledWith({
      status: 'closed',
      pageSize: 10,
      sort: 'pnl',
      search: undefined,
    });
  });

  it('handles api errors gracefully', async () => {
    mockGetPositions.mockRejectedValue(new Error('Service down'));

    await listPositionsCommand({});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Service down'));
  });

  it('works with positions key instead of items', async () => {
    mockGetPositions.mockResolvedValue({
      positions: [{
        marketId: 'm1',
        outcomeId: 'oc1',
        quantity: 15,
        price: 50,
        currentPrice: 60,
        pnl: 1.5,
        market: { id: 'm1', name: 'Test' },
        outcome: { name: 'Yes' },
      }],
    });

    await listPositionsCommand({});

    expect(emptyState).not.toHaveBeenCalled();
  });
});
