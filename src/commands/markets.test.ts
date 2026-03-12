import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock api
vi.mock('../lib/api.js', () => ({
  api: {
    getMarkets: vi.fn(),
    getMarket: vi.fn(),
  },
}));

// Mock ui — create table returns an object with push and toString
vi.mock('../lib/ui.js', () => {
  const rows: unknown[][] = [];
  return {
    heading: vi.fn(),
    subheading: vi.fn(),
    spinner: vi.fn(() => ({ start: vi.fn(), stop: vi.fn() })),
    createTable: vi.fn(() => ({
      push: (...args: unknown[]) => rows.push(...(args as unknown[][])),
      toString: () => 'table-output',
    })),
    formatPrice: vi.fn((p) => p !== undefined && p !== null ? `${p}¢` : '—'),
    probabilityBar: vi.fn((p) => `[${p}%]`),
    emptyState: vi.fn(),
    kvPair: vi.fn(),
    truncate: vi.fn((s: string, n: number) => s?.slice(0, n)),
    error: vi.fn(),
    info: vi.fn(),
    brand: {
      muted: (s: string) => s,
      primary: (s: string) => s,
      secondary: (s: string) => s,
    },
    formatDate: vi.fn((d) => d || '—'),
  };
});

import { api } from '../lib/api.js';
import { listMarketsCommand, viewMarketCommand } from './markets.js';
import { emptyState, error, info, kvPair, subheading } from '../lib/ui.js';

const mockGetMarkets = vi.mocked(api.getMarkets);
const mockGetMarket = vi.mocked(api.getMarket);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('listMarketsCommand', () => {
  it('displays markets in a table', async () => {
    mockGetMarkets.mockResolvedValue({
      items: [
        { id: 'market-1', name: 'Bitcoin > 100k?', outcomes: [{ id: 'oc1', name: 'Yes', price: 65 }], status: 'live' },
        { id: 'market-2', name: 'Election 2024', outcomes: [], status: 'live' },
      ],
      pagination: { page: 1, pageSize: 20, total: 2, totalPages: 1 },
    });

    await listMarketsCommand({});

    expect(mockGetMarkets).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
      search: undefined,
      category: undefined,
      status: 'live',
      sort: undefined,
    });
    expect(console.log).toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith(expect.stringContaining('Page 1/1'));
  });

  it('shows empty state when no markets found', async () => {
    mockGetMarkets.mockResolvedValue({ items: [] });

    await listMarketsCommand({});

    expect(emptyState).toHaveBeenCalledWith('No markets found');
  });

  it('shows search subtitle when searching', async () => {
    mockGetMarkets.mockResolvedValue({
      items: [{ id: 'm1', name: 'BTC', outcomes: [] }],
    });

    await listMarketsCommand({ search: 'bitcoin' });

    expect(subheading).toHaveBeenCalledWith('Search: "bitcoin"');
  });

  it('parses page and pageSize options', async () => {
    mockGetMarkets.mockResolvedValue({ items: [] });

    await listMarketsCommand({ page: '3', pageSize: '5' });

    expect(mockGetMarkets).toHaveBeenCalledWith(expect.objectContaining({
      page: 3,
      pageSize: 5,
    }));
  });

  it('handles api errors gracefully', async () => {
    mockGetMarkets.mockRejectedValue(new Error('Connection refused'));

    await listMarketsCommand({});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Connection refused'));
  });

  it('works with markets key instead of items', async () => {
    mockGetMarkets.mockResolvedValue({
      markets: [{ id: 'm1', name: 'Market 1', outcomes: [] }],
    });

    await listMarketsCommand({});

    expect(emptyState).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalled();
  });
});

describe('viewMarketCommand', () => {
  it('displays market details and outcomes', async () => {
    mockGetMarket.mockResolvedValue({
      id: 'market-abc',
      name: 'Will it rain?',
      category: 'weather',
      status: 'live',
      description: 'A weather market',
      volume: 5000,
      liquidity: 1200,
      outcomes: [
        { id: 'oc-yes', name: 'Yes', price: 70 },
        { id: 'oc-no', name: 'No', price: 30 },
      ],
    });

    await viewMarketCommand('market-abc');

    expect(mockGetMarket).toHaveBeenCalledWith('market-abc');
    expect(kvPair).toHaveBeenCalledWith('ID', 'market-abc');
    expect(kvPair).toHaveBeenCalledWith('Name', 'Will it rain?');
    expect(kvPair).toHaveBeenCalledWith('Category', 'weather');
    expect(console.log).toHaveBeenCalled();
  });

  it('handles market with no outcomes', async () => {
    mockGetMarket.mockResolvedValue({
      id: 'market-empty',
      name: 'No outcomes',
    });

    await viewMarketCommand('market-empty');

    expect(kvPair).toHaveBeenCalledWith('Name', 'No outcomes');
  });

  it('handles api errors gracefully', async () => {
    mockGetMarket.mockRejectedValue(new Error('Not found'));

    await viewMarketCommand('bad-id');

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not found'));
  });
});
