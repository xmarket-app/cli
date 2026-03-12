import { api, type Market, type Outcome } from '../lib/api.js';
import {
  heading, subheading, spinner, createTable, formatPrice,
  probabilityBar, emptyState, kvPair, truncate, error, info, brand, formatDate,
} from '../lib/ui.js';

export async function listMarketsCommand(options: {
  page?: string;
  pageSize?: string;
  search?: string;
  category?: string;
  status?: string;
  sort?: string;
}): Promise<void> {
  heading('Prediction Markets');

  const spin = spinner('Fetching markets…');
  spin.start();

  try {
    const data = await api.getMarkets({
      page: options.page ? parseInt(options.page, 10) : 1,
      pageSize: options.pageSize ? parseInt(options.pageSize, 10) : 20,
      search: options.search,
      category: options.category,
      status: options.status || 'live',
      sort: options.sort,
    });

    spin.stop();

    const markets = data.items || data.markets || [];

    if (markets.length === 0) {
      emptyState('No markets found');
      return;
    }

    if (options.search) {
      subheading(`Search: "${options.search}"`);
    }

    const table = createTable(['#', 'Market', 'Outcomes', 'Status', 'Expires']);

    markets.forEach((m: Market, i: number) => {
      const outcomes = (m.outcomes || [])
        .map((o: Outcome) => {
          const price = o.price ?? o.lastPrice;
          return `${truncate(o.name, 16)} ${price !== undefined ? formatPrice(price) : ''}`;
        })
        .join('\n') || brand.muted('—');

      table.push([
        brand.muted(String(i + 1)),
        truncate(m.name || m.id, 40) + '\n' + brand.muted(m.id.slice(0, 12) + '…'),
        outcomes,
        m.status || '—',
        m.expiresAt ? formatDate(m.expiresAt) : brand.muted('—'),
      ]);
    });

    console.log(table.toString());

    if (data.pagination) {
      const { page, totalPages, total } = data.pagination;
      info(`Page ${page}/${totalPages} (${total} total markets)`);
    }
  } catch (err) {
    spin.stop();
    error(`Failed to fetch markets: ${(err as Error).message}`);
  }
}

export async function viewMarketCommand(marketId: string): Promise<void> {
  heading('Market Details');

  const spin = spinner('Fetching market…');
  spin.start();

  try {
    const market = await api.getMarket(marketId);
    spin.stop();

    kvPair('ID', market.id);
    kvPair('Name', market.name);
    kvPair('Category', market.category);
    kvPair('Status', market.status);
    kvPair('Description', market.description);
    kvPair('Volume', market.volume?.toString());
    kvPair('Liquidity', market.liquidity?.toString());
    kvPair('Expires', market.expiresAt ? formatDate(market.expiresAt) : undefined);
    kvPair('Created', market.createdAt ? formatDate(market.createdAt) : undefined);

    if (market.outcomes && market.outcomes.length > 0) {
      console.log();
      subheading('Outcomes');

      const table = createTable(['Outcome', 'Price', 'Probability', 'ID']);

      for (const outcome of market.outcomes) {
        const price = outcome.price ?? outcome.lastPrice ?? 0;
        table.push([
          outcome.name,
          formatPrice(price),
          probabilityBar(price),
          brand.muted(outcome.id.slice(0, 12) + '…'),
        ]);
      }

      console.log(table.toString());
    }
  } catch (err) {
    spin.stop();
    error(`Failed to fetch market: ${(err as Error).message}`);
  }
}
