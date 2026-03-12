import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('inquirer', () => ({
  default: {
    prompt: vi.fn(),
  },
}));

vi.mock('../lib/api.js', () => ({
  api: {
    getMyOrders: vi.fn(),
    createOrder: vi.fn(),
    cancelOrder: vi.fn(),
    batchCancelOrders: vi.fn(),
    cancelByMarket: vi.fn(),
  },
  ApiError: class ApiError extends Error {
    status: number;
    body: unknown;
    constructor(message: string, status: number, body: unknown) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.body = body;
    }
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
    toString: () => 'orders-table',
  })),
  formatPrice: vi.fn((p) => `${p}¢`),
  formatSide: vi.fn((s) => s.toUpperCase()),
  formatStatus: vi.fn((s) => s),
  formatDate: vi.fn((d) => d || '—'),
  formatQuantity: vi.fn((q) => String(q ?? '—')),
  emptyState: vi.fn(),
  orderSummaryBox: vi.fn(),
  error: vi.fn(),
  success: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  brand: {
    muted: (s: string) => s,
    secondary: (s: string) => s,
    danger: (s: string) => s,
  },
  truncate: vi.fn((s: string) => s),
}));

import inquirer from 'inquirer';
import { api, ApiError } from '../lib/api.js';
import { hasApiKey } from '../lib/config.js';
import {
  listOrdersCommand,
  createOrderCommand,
  cancelOrderCommand,
  cancelBatchCommand,
  cancelByMarketCommand,
} from './orders.js';
import { emptyState, error, success, warn, info, orderSummaryBox } from '../lib/ui.js';

const mockInquirer = vi.mocked(inquirer.prompt);
const mockHasApiKey = vi.mocked(hasApiKey);

beforeEach(() => {
  vi.clearAllMocks();
  mockHasApiKey.mockReturnValue(true);
  vi.spyOn(console, 'log').mockImplementation(() => {});
});

describe('listOrdersCommand', () => {
  it('requires authentication', async () => {
    mockHasApiKey.mockReturnValue(false);

    await listOrdersCommand({});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'));
    expect(vi.mocked(api.getMyOrders)).not.toHaveBeenCalled();
  });

  it('displays orders in a table', async () => {
    vi.mocked(api.getMyOrders).mockResolvedValue({
      orders: [
        { id: 'o1', side: 'buy', type: 'limit', outcomeId: 'oc1', quantity: 10, price: 45, status: 'open', marketId: 'm1' },
      ],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });

    await listOrdersCommand({});

    expect(vi.mocked(api.getMyOrders)).toHaveBeenCalledWith({
      status: 'all',
      page: 1,
      pageSize: 20,
    });
    expect(info).toHaveBeenCalledWith(expect.stringContaining('Page 1/1'));
  });

  it('shows empty state when no orders', async () => {
    vi.mocked(api.getMyOrders).mockResolvedValue({ orders: [] });

    await listOrdersCommand({});

    expect(emptyState).toHaveBeenCalledWith('No orders found');
  });

  it('handles api errors', async () => {
    vi.mocked(api.getMyOrders).mockRejectedValue(new Error('Timeout'));

    await listOrdersCommand({});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Timeout'));
  });
});

describe('createOrderCommand', () => {
  const validOptions = {
    market: 'm1',
    outcome: 'oc1',
    side: 'buy',
    price: '45',
    quantity: '10',
  };

  it('requires authentication', async () => {
    mockHasApiKey.mockReturnValue(false);

    await createOrderCommand(validOptions);

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'));
  });

  it('validates side', async () => {
    await createOrderCommand({ ...validOptions, side: 'hold' });

    expect(error).toHaveBeenCalledWith('Side must be "buy" or "sell"');
  });

  it('validates type', async () => {
    await createOrderCommand({ ...validOptions, type: 'stop' });

    expect(error).toHaveBeenCalledWith('Type must be "limit" or "market"');
  });

  it('validates price range', async () => {
    await createOrderCommand({ ...validOptions, price: '0' });
    expect(error).toHaveBeenCalledWith('Price must be between 1 and 99');

    vi.clearAllMocks();
    await createOrderCommand({ ...validOptions, price: '100' });
    expect(error).toHaveBeenCalledWith('Price must be between 1 and 99');

    vi.clearAllMocks();
    await createOrderCommand({ ...validOptions, price: 'abc' });
    expect(error).toHaveBeenCalledWith('Price must be between 1 and 99');
  });

  it('validates quantity', async () => {
    await createOrderCommand({ ...validOptions, quantity: '0' });
    expect(error).toHaveBeenCalledWith('Quantity must be a positive integer');

    vi.clearAllMocks();
    await createOrderCommand({ ...validOptions, quantity: '-5' });
    expect(error).toHaveBeenCalledWith('Quantity must be a positive integer');
  });

  it('shows summary and places order when confirmed', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: true });
    vi.mocked(api.createOrder).mockResolvedValue({
      id: 'new-order-1',
      status: 'open',
      marketId: 'm1',
      outcomeId: 'oc1',
      price: 45,
      quantity: 10,
      side: 'buy',
      type: 'limit',
    });

    await createOrderCommand(validOptions);

    expect(orderSummaryBox).toHaveBeenCalled();
    expect(vi.mocked(api.createOrder)).toHaveBeenCalledWith({
      marketId: 'm1',
      outcomeId: 'oc1',
      side: 'buy',
      type: 'limit',
      price: 45,
      quantity: 10,
    });
    expect(success).toHaveBeenCalledWith('Order placed successfully!');
  });

  it('skips confirmation with --yes flag', async () => {
    vi.mocked(api.createOrder).mockResolvedValue({
      id: 'new-order-2',
      status: 'open',
      marketId: 'm1',
      outcomeId: 'oc1',
      price: 45,
      quantity: 10,
      side: 'buy',
      type: 'limit',
    });

    await createOrderCommand({ ...validOptions, yes: true });

    expect(mockInquirer).not.toHaveBeenCalled();
    expect(success).toHaveBeenCalled();
  });

  it('cancels when user declines confirmation', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: false });

    await createOrderCommand(validOptions);

    expect(warn).toHaveBeenCalledWith('Order cancelled');
    expect(vi.mocked(api.createOrder)).not.toHaveBeenCalled();
  });

  it('handles API errors with status hints', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: true });
    const apiErr = new ApiError('Bad params', 400, { message: 'Bad params' });
    vi.mocked(api.createOrder).mockRejectedValue(apiErr);

    await createOrderCommand(validOptions);

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Bad params'));
    expect(info).toHaveBeenCalledWith(expect.stringContaining('Check your parameters'));
  });
});

describe('cancelOrderCommand', () => {
  it('requires authentication', async () => {
    mockHasApiKey.mockReturnValue(false);

    await cancelOrderCommand('order-1', {});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'));
  });

  it('cancels order with confirmation', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: true });
    vi.mocked(api.cancelOrder).mockResolvedValue({ success: true });

    await cancelOrderCommand('order-123', {});

    expect(vi.mocked(api.cancelOrder)).toHaveBeenCalledWith('order-123');
    expect(success).toHaveBeenCalledWith(expect.stringContaining('order-123'));
  });

  it('skips confirmation with --yes', async () => {
    vi.mocked(api.cancelOrder).mockResolvedValue({ success: true });

    await cancelOrderCommand('order-456', { yes: true });

    expect(mockInquirer).not.toHaveBeenCalled();
    expect(success).toHaveBeenCalled();
  });

  it('aborts when user declines', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: false });

    await cancelOrderCommand('order-789', {});

    expect(warn).toHaveBeenCalledWith('Cancellation aborted');
    expect(vi.mocked(api.cancelOrder)).not.toHaveBeenCalled();
  });

  it('handles cancel errors', async () => {
    vi.mocked(api.cancelOrder).mockRejectedValue(new Error('Not found'));

    await cancelOrderCommand('bad-id', { yes: true });

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not found'));
  });
});

describe('cancelBatchCommand', () => {
  it('requires authentication', async () => {
    mockHasApiKey.mockReturnValue(false);

    await cancelBatchCommand(['o1', 'o2'], {});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'));
  });

  it('rejects empty order list', async () => {
    await cancelBatchCommand([], {});

    expect(error).toHaveBeenCalledWith('No order IDs provided');
  });

  it('batch cancels with confirmation', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: true });
    vi.mocked(api.batchCancelOrders).mockResolvedValue({
      success: true,
      cancelled: ['o1', 'o2'],
    });

    await cancelBatchCommand(['o1', 'o2'], {});

    expect(vi.mocked(api.batchCancelOrders)).toHaveBeenCalledWith(['o1', 'o2']);
    expect(success).toHaveBeenCalledWith(expect.stringContaining('2'));
  });

  it('reports partial failures', async () => {
    vi.mocked(api.batchCancelOrders).mockResolvedValue({
      success: false,
      cancelled: ['o1'],
      failed: [{ orderId: 'o2', reason: 'Already filled' }],
    });

    await cancelBatchCommand(['o1', 'o2'], { yes: true });

    expect(success).toHaveBeenCalledWith(expect.stringContaining('1'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('1'));
  });
});

describe('cancelByMarketCommand', () => {
  it('requires authentication', async () => {
    mockHasApiKey.mockReturnValue(false);

    await cancelByMarketCommand('m1', {});

    expect(error).toHaveBeenCalledWith(expect.stringContaining('Not authenticated'));
  });

  it('cancels all orders for a market', async () => {
    vi.mocked(api.cancelByMarket).mockResolvedValue({ success: true });

    await cancelByMarketCommand('market-abc', { yes: true });

    expect(vi.mocked(api.cancelByMarket)).toHaveBeenCalledWith('market-abc');
    expect(success).toHaveBeenCalledWith('All orders for this market cancelled');
  });

  it('aborts when user declines', async () => {
    mockInquirer.mockResolvedValueOnce({ confirm: false });

    await cancelByMarketCommand('market-abc', {});

    expect(warn).toHaveBeenCalledWith('Cancellation aborted');
  });
});
