import { api, type Position } from '../lib/api.js';
import { hasApiKey } from '../lib/config.js';
import {
  heading, subheading, spinner, createTable, formatPrice, formatPnL,
  formatQuantity, emptyState, error, info, brand, truncate, probabilityBar,
} from '../lib/ui.js';

export async function listPositionsCommand(options: {
  status?: string;
  pageSize?: string;
  sort?: string;
  search?: string;
}): Promise<void> {
  if (!hasApiKey()) {
    error('Not authenticated. Run `xmarket login` first.');
    return;
  }

  heading('My Positions');

  const spin = spinner('Fetching positions…');
  spin.start();

  try {
    const data = await api.getPositions({
      status: options.status || 'open',
      pageSize: options.pageSize ? parseInt(options.pageSize, 10) : 50,
      sort: options.sort || 'latestTrade',
      search: options.search,
    });

    spin.stop();

    const positions = data.items || data.positions || [];

    if (positions.length === 0) {
      emptyState('No positions found');
      return;
    }

    if (options.search) {
      subheading(`Search: "${options.search}"`);
    }

    // Summary stats
    let totalPnL = 0;
    let totalValue = 0;
    let posCount = 0;

    for (const p of positions) {
      const pnl = p.pnl ?? p.unrealizedPnL ?? 0;
      totalPnL += pnl;
      const qty = p.quantity ?? 0;
      const price = p.currentPrice ?? p.latestPrice ?? 0;
      totalValue += qty * (price >= 1 ? price / 100 : price);
      posCount++;
    }

    subheading(`${posCount} position(s)  |  Value: $${totalValue.toFixed(2)}  |  PnL: ${formatPnL(totalPnL)}`);
    console.log();

    const table = createTable(['Market', 'Outcome', 'Qty', 'Avg Price', 'Current', 'Prob', 'PnL']);

    for (const pos of positions) {
      const marketName = pos.market?.name ?? pos.marketId ?? '—';
      const outcomeName = pos.outcome?.name ?? pos.outcomeId ?? '—';
      const currentPrice = pos.currentPrice ?? pos.latestPrice ?? 0;
      const pnl = pos.pnl ?? pos.unrealizedPnL ?? 0;

      table.push([
        truncate(marketName, 28),
        truncate(outcomeName, 16),
        formatQuantity(pos.quantity),
        formatPrice(pos.price),
        formatPrice(currentPrice),
        probabilityBar(currentPrice, 12),
        formatPnL(pnl),
      ]);
    }

    console.log(table.toString());

    if (data.pagination) {
      info(`Showing ${positions.length} of ${data.pagination.total} positions`);
    }
  } catch (err) {
    spin.stop();
    error(`Failed to fetch positions: ${(err as Error).message}`);
  }
}
