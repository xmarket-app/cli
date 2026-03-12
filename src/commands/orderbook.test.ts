import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/api.js', () => ({
  api: {
    getOrderbook: vi.fn(),
  },
}));

vi.mock('../lib/ui.js', () => ({
  heading: vi.fn(),
  spinner: vi.fn(() => ({ start: vi.fn(), stop: vi.fn() })),
  createTable: vi.fn(() => ({
    push: vi.fn(),
    toString: () => 'orderbook-table',
  })),
  depthBar: vi.fn(() => '█░░'),
  formatPrice: vi.fn((p) => `${p}¢`),
  emptyState: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  brand: {
    muted: (s: string) => s,
    buy: (s: string) => s,
    sell: (s: string) => s,
  },
}));

import { api } from '../lib/api.js';
import { orderbookCommand } from './orderbook.js';
import { emptyState, error, info } from '../lib/ui.js';

const mockGetOrderbook = vi.mocked(api.getOrderbook);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('orderbookCommand', () => {
  it('displays orderbook with bids and asks', async () => {
    mockGetOrderbook.mockResolvedValue({
      bids: [
        { price: 45, quantity: 10 },
        { price: 43, quantity: 20 },
      ],
      asks: [
        { price: 55, quantity: 8 },
        { price: 57, quantity: 15 },
      ],
    });

    await orderbookCommand('outcome-1');

    expect(mockGetOrderbook).toHaveBeenCalledWith('outcome-1');
    expect(info).toHaveBeenCalledWith(expect.stringContaining('outcome-1'));
    expect(info).toHaveBeenCalledWith(expect.stringContaining('2 bid(s), 2 ask(s)'));
    expect(console.log).toHaveBeenCalled();
  });

  it('shows empty state when no bids or asks', async () => {
    mockGetOrderbook.mockResolvedValue({ bids: [], asks: [] });

    await orderbookCommand('outcome-empty');

    expect(emptyState).toHaveBeenCalledWith('Orderbook is empty');
  });

  it('handles buy/sell keys instead of bids/asks', async () => {
    mockGetOrderbook.mockResolvedValue({
      buy: [{ price: 40, quantity: 5 }],
      sell: [{ price: 60, quantity: 3 }],
    });

    await orderbookCommand('outcome-alt');

    expect(info).toHaveBeenCalledWith(expect.stringContaining('1 bid(s), 1 ask(s)'));
  });

  it('handles api errors gracefully', async () => {
    mockGetOrderbook.mockRejectedValue(new Error('Server error'));

    await orderbookCommand('bad-outcome');

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Server error'));
  });

  it('handles orderbook with only bids', async () => {
    mockGetOrderbook.mockResolvedValue({
      bids: [{ price: 30, quantity: 25 }],
      asks: [],
    });

    await orderbookCommand('outcome-bids-only');

    expect(emptyState).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith(expect.stringContaining('1 bid(s), 0 ask(s)'));
  });

  it('handles orderbook with only asks', async () => {
    mockGetOrderbook.mockResolvedValue({
      bids: [],
      asks: [{ price: 70, quantity: 12 }],
    });

    await orderbookCommand('outcome-asks-only');

    expect(emptyState).not.toHaveBeenCalled();
  });
});
