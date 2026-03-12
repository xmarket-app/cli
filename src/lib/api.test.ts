import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock config module
vi.mock('./config.js', () => ({
  getApiKey: vi.fn(() => 'test-api-key'),
  getBaseUrl: vi.fn(() => 'https://api.test.com/api/v1'),
  getOpenApiUrl: vi.fn(() => 'https://api.test.com/openapi/v1'),
}));

import { api, ApiError } from './api.js';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function jsonResponse(data: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
  });
}

beforeEach(() => {
  mockFetch.mockReset();
});

describe('api.getMarkets', () => {
  it('fetches markets with default params', async () => {
    const mockData = {
      items: [{ id: 'm1', name: 'Test Market' }],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    };
    mockFetch.mockReturnValue(jsonResponse(mockData));

    const result = await api.getMarkets();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/api/v1/markets');
    expect(result.items).toHaveLength(1);
    expect(result.items![0].name).toBe('Test Market');
  });

  it('passes search params', async () => {
    mockFetch.mockReturnValue(jsonResponse({ items: [] }));

    await api.getMarkets({ search: 'bitcoin', page: 2, pageSize: 10 });

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('search=bitcoin');
    expect(url).toContain('page=2');
    expect(url).toContain('pageSize=10');
  });
});

describe('api.getMarket', () => {
  it('fetches a single market by id', async () => {
    const mockMarket = { id: 'abc123', name: 'Election Market', outcomes: [] };
    mockFetch.mockReturnValue(jsonResponse(mockMarket));

    const result = await api.getMarket('abc123');

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/markets/abc123');
    expect(result.name).toBe('Election Market');
  });
});

describe('api.getOrderbook', () => {
  it('fetches orderbook for an outcome', async () => {
    const mockOb = { bids: [{ price: 45, quantity: 10 }], asks: [{ price: 55, quantity: 5 }] };
    mockFetch.mockReturnValue(jsonResponse(mockOb));

    const result = await api.getOrderbook('outcome-1');

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/orderbook/outcome-1');
    expect(result.bids).toHaveLength(1);
    expect(result.asks).toHaveLength(1);
  });
});

describe('api.getMyOrders', () => {
  it('fetches user orders via private api', async () => {
    const mockOrders = { orders: [{ id: 'o1', side: 'buy', price: 50, quantity: 10, status: 'open', marketId: 'm1', outcomeId: 'oc1', type: 'limit' }] };
    mockFetch.mockReturnValue(jsonResponse(mockOrders));

    const result = await api.getMyOrders({ status: 'open' });

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/openapi/v1/order/my-orders');
    expect(url).toContain('status=open');
    expect(result.orders).toHaveLength(1);

    // Verify API key header is set
    const headers = mockFetch.mock.calls[0][1].headers;
    expect(headers['x-api-key']).toBe('test-api-key');
  });
});

describe('api.createOrder', () => {
  it('sends POST with order body', async () => {
    const mockOrder = { id: 'new-order', status: 'open', marketId: 'm1', outcomeId: 'oc1', price: 45, quantity: 10, side: 'buy', type: 'limit' };
    mockFetch.mockReturnValue(jsonResponse(mockOrder));

    const result = await api.createOrder({
      marketId: 'm1',
      outcomeId: 'oc1',
      side: 'buy',
      type: 'limit',
      price: 45,
      quantity: 10,
    });

    expect(mockFetch.mock.calls[0][1].method).toBe('POST');
    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.marketId).toBe('m1');
    expect(body.price).toBe(45);
    expect(body.status).toBe('open');
    expect(result.id).toBe('new-order');
  });
});

describe('api.batchCreateOrders', () => {
  it('sends batch of orders', async () => {
    const mockResponse = { success: true, results: [{ order: { id: 'o1' } }, { order: { id: 'o2' } }] };
    mockFetch.mockReturnValue(jsonResponse(mockResponse));

    const result = await api.batchCreateOrders([
      { marketId: 'm1', outcomeId: 'oc1', side: 'buy', type: 'limit', price: 40, quantity: 5 },
      { marketId: 'm1', outcomeId: 'oc1', side: 'buy', type: 'limit', price: 42, quantity: 3 },
    ]);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.orders).toHaveLength(2);
    expect(body.orders[0].status).toBe('open');
    expect(result.success).toBe(true);
    expect(result.results).toHaveLength(2);
  });
});

describe('api.cancelOrder', () => {
  it('sends POST to cancel endpoint', async () => {
    mockFetch.mockReturnValue(jsonResponse({ success: true }));

    const result = await api.cancelOrder('order-123');

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/order/order-123/cancel');
    expect(mockFetch.mock.calls[0][1].method).toBe('POST');
    expect(result.success).toBe(true);
  });
});

describe('api.batchCancelOrders', () => {
  it('sends batch cancel request', async () => {
    mockFetch.mockReturnValue(jsonResponse({ success: true, cancelled: ['o1', 'o2'] }));

    const result = await api.batchCancelOrders(['o1', 'o2']);

    const body = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(body.orderIds).toEqual(['o1', 'o2']);
    expect(result.cancelled).toEqual(['o1', 'o2']);
  });
});

describe('api.cancelByMarket', () => {
  it('sends cancel-by-market request', async () => {
    mockFetch.mockReturnValue(jsonResponse({ success: true }));

    const result = await api.cancelByMarket('market-abc');

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/order/cancel-by-market/market-abc');
    expect(result.success).toBe(true);
  });
});

describe('api.getPositions', () => {
  it('fetches positions', async () => {
    const mockData = {
      items: [{ marketId: 'm1', outcomeId: 'oc1', quantity: 10, price: 50 }],
    };
    mockFetch.mockReturnValue(jsonResponse(mockData));

    const result = await api.getPositions({ status: 'open' });

    const url = mockFetch.mock.calls[0][0];
    expect(url).toContain('/positions');
    expect(url).toContain('status=open');
    expect(result.items).toHaveLength(1);
  });
});

describe('error handling', () => {
  it('throws ApiError on non-OK response', async () => {
    mockFetch.mockReturnValue(jsonResponse({ message: 'Unauthorized' }, 401));

    await expect(api.getMarket('x')).rejects.toThrow(ApiError);
    await expect(api.getMarket('x')).rejects.toThrow('Unauthorized');
  });

  it('ApiError includes status and body', async () => {
    mockFetch.mockReturnValue(jsonResponse({ message: 'Bad request', details: 'invalid' }, 400));

    try {
      await api.getMarket('x');
      expect.unreachable('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as InstanceType<typeof ApiError>;
      expect(apiErr.status).toBe(400);
      expect(apiErr.body).toEqual({ message: 'Bad request', details: 'invalid' });
    }
  });

  it('retries on 429 rate limit', async () => {
    mockFetch
      .mockReturnValueOnce(jsonResponse({}, 429))
      .mockReturnValueOnce(jsonResponse({ id: 'ok', name: 'Market' }));

    const result = await api.getMarket('m1');

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(result.name).toBe('Market');
  }, 10000);

  it('retries on network errors', async () => {
    mockFetch
      .mockRejectedValueOnce(new Error('Network failed'))
      .mockReturnValueOnce(jsonResponse({ id: 'ok', name: 'Recovered' }));

    const result = await api.getMarket('m1');

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(result.name).toBe('Recovered');
  }, 10000);

  it('throws after max retries on persistent network error', async () => {
    mockFetch.mockRejectedValue(new Error('Network down'));

    await expect(api.getMarket('x')).rejects.toThrow('Network down');
    // 1 initial + 3 retries = 4 calls
    expect(mockFetch).toHaveBeenCalledTimes(4);
  }, 30000);
});
