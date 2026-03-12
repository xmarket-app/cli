import { getApiKey, getBaseUrl, getOpenApiUrl } from './config.js';

class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

async function request<T>(
  baseUrl: string,
  path: string,
  options: {
    method?: string;
    body?: unknown;
    params?: Record<string, string | number | undefined>;
    authenticated?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, params, authenticated = false } = options;

  const url = new URL(`${baseUrl}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authenticated) {
    const apiKey = getApiKey();
    if (apiKey) {
      headers['x-api-key'] = apiKey;
    }
  }

  const fetchOptions: RequestInit = { method, headers };
  if (body) {
    fetchOptions.body = JSON.stringify(body);
  }

  let retries = 0;
  const maxRetries = 3;

  while (true) {
    try {
      const response = await fetch(url.toString(), fetchOptions);

      if (response.status === 429 && retries < maxRetries) {
        retries++;
        const delay = Math.pow(2, retries) * 1000;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new ApiError(
          (data as { message?: string }).message || `HTTP ${response.status}`,
          response.status,
          data
        );
      }

      return data as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      if (retries < maxRetries) {
        retries++;
        const delay = Math.pow(2, retries) * 1000;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }
}

function publicApi<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  return request<T>(getBaseUrl(), path, { params });
}

function privateApi<T>(
  path: string,
  options?: {
    method?: string;
    body?: unknown;
    params?: Record<string, string | number | undefined>;
  }
): Promise<T> {
  return request<T>(getOpenApiUrl(), path, { ...options, authenticated: true });
}

// ─── Market Types ───────────────────────────────────────────────────────

export interface Outcome {
  id: string;
  name: string;
  price?: number;
  lastPrice?: number;
}

export interface Market {
  id: string;
  name: string;
  description?: string;
  category?: string;
  status?: string;
  outcomes?: Outcome[];
  volume?: number;
  liquidity?: number;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
  resolutionDate?: string;
  imageUrl?: string;
}

export interface MarketsResponse {
  items?: Market[];
  markets?: Market[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

// ─── Orderbook Types ────────────────────────────────────────────────────

export interface OrderbookLevel {
  price: number;
  quantity: number;
  size?: number;
}

export interface OrderbookResponse {
  bids?: OrderbookLevel[];
  asks?: OrderbookLevel[];
  buy?: OrderbookLevel[];
  sell?: OrderbookLevel[];
  outcomeId?: string;
  [key: string]: unknown;
}

// ─── Order Types ────────────────────────────────────────────────────────

export interface Order {
  id: string;
  userId?: string;
  marketId: string;
  outcomeId: string;
  quantity: number;
  amount?: number;
  filledQuantity?: number;
  price: number;
  filledPrice?: number;
  fee?: number;
  side: 'buy' | 'sell';
  type: 'limit' | 'market';
  status: string;
  cancelReason?: string;
  outcomeName?: string;
  marketName?: string;
  createdAt?: string;
  updatedAt?: string;
  expiredAt?: string;
}

export interface OrdersResponse {
  orders?: Order[];
  items?: Order[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface BatchOrderResult {
  order?: Order;
  error?: string;
}

export interface BatchCreateResponse {
  success: boolean;
  results: BatchOrderResult[];
}

export interface BatchCancelResponse {
  success: boolean;
  cancelled?: string[];
  failed?: Array<{ orderId: string; reason: string }>;
}

// ─── Position Types ─────────────────────────────────────────────────────

export interface Position {
  id?: string;
  marketId?: string;
  outcomeId?: string;
  quantity?: number;
  price?: number;
  currentPrice?: number;
  latestPrice?: number;
  pnl?: number;
  unrealizedPnL?: number;
  toWin?: number;
  value?: number;
  market?: {
    id: string;
    name: string;
  };
  outcome?: {
    id?: string;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface PositionsResponse {
  items?: Position[];
  positions?: Position[];
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

// ─── API Methods ────────────────────────────────────────────────────────

export const api = {
  // Markets (public)
  getMarkets(params?: {
    page?: number;
    pageSize?: number;
    search?: string;
    category?: string;
    status?: string;
    sort?: string;
  }): Promise<MarketsResponse> {
    return publicApi<MarketsResponse>('/markets', params as Record<string, string | number | undefined>);
  },

  getMarket(marketId: string): Promise<Market> {
    return publicApi<Market>(`/markets/${encodeURIComponent(marketId)}`);
  },

  // Orderbook (public)
  getOrderbook(outcomeId: string): Promise<OrderbookResponse> {
    return publicApi<OrderbookResponse>(`/orderbook/${encodeURIComponent(outcomeId)}`);
  },

  // Orders (authenticated)
  getMyOrders(params?: {
    status?: string;
    page?: number;
    pageSize?: number;
  }): Promise<OrdersResponse> {
    return privateApi<OrdersResponse>('/order/my-orders', { params: params as Record<string, string | number | undefined> });
  },

  createOrder(order: {
    marketId: string;
    outcomeId: string;
    quantity: number;
    price: number;
    side: 'buy' | 'sell';
    type: 'limit' | 'market';
  }): Promise<Order> {
    return privateApi<Order>('/order', {
      method: 'POST',
      body: { ...order, status: 'open' },
    });
  },

  batchCreateOrders(orders: Array<{
    marketId: string;
    outcomeId: string;
    quantity: number;
    price: number;
    side: 'buy' | 'sell';
    type: 'limit' | 'market';
  }>): Promise<BatchCreateResponse> {
    return privateApi<BatchCreateResponse>('/order/batch', {
      method: 'POST',
      body: { orders: orders.map((o) => ({ ...o, status: 'open' })) },
    });
  },

  cancelOrder(orderId: string): Promise<{ success: boolean }> {
    return privateApi<{ success: boolean }>(`/order/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
    });
  },

  batchCancelOrders(orderIds: string[]): Promise<BatchCancelResponse> {
    return privateApi<BatchCancelResponse>('/order/cancel-batch', {
      method: 'POST',
      body: { orderIds },
    });
  },

  cancelByMarket(marketId: string): Promise<{ success: boolean }> {
    return privateApi<{ success: boolean }>(`/order/cancel-by-market/${encodeURIComponent(marketId)}`, {
      method: 'POST',
    });
  },

  // Positions (authenticated)
  getPositions(params?: {
    status?: string;
    pageSize?: number;
    sort?: string;
    search?: string;
  }): Promise<PositionsResponse> {
    return privateApi<PositionsResponse>('/positions', { params: params as Record<string, string | number | undefined> });
  },
};

export { ApiError };
