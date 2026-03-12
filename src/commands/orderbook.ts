import { api } from '../lib/api.js';
import {
  heading, spinner, createTable, depthBar, error, info, emptyState, brand, formatPrice,
} from '../lib/ui.js';

export async function orderbookCommand(outcomeId: string): Promise<void> {
  heading('Orderbook');

  const spin = spinner('Fetching orderbook…');
  spin.start();

  try {
    const data = await api.getOrderbook(outcomeId);
    spin.stop();

    info(`Outcome: ${brand.muted(outcomeId)}`);

    const bids = data.bids || data.buy || [];
    const asks = data.asks || data.sell || [];

    if (bids.length === 0 && asks.length === 0) {
      emptyState('Orderbook is empty');
      return;
    }

    const maxBidQty = Math.max(...bids.map((b) => b.quantity || b.size || 0), 1);
    const maxAskQty = Math.max(...asks.map((a) => a.quantity || a.size || 0), 1);

    // Display asks (reversed so highest is at top)
    const sortedAsks = [...asks].sort((a, b) => b.price - a.price).slice(0, 15);
    const sortedBids = [...bids].sort((a, b) => b.price - a.price).slice(0, 15);

    const table = createTable(['Depth', 'Bid Qty', 'Price', 'Ask Qty', 'Depth']);

    // Asks (sell orders) - shown top, sorted high to low
    for (const ask of sortedAsks) {
      const qty = ask.quantity || ask.size || 0;
      table.push([
        '',
        '',
        brand.sell(formatPrice(ask.price)),
        brand.sell(String(qty)),
        depthBar(qty, maxAskQty, 15, 'ask'),
      ]);
    }

    // Spread line
    if (sortedBids.length > 0 && sortedAsks.length > 0) {
      const bestBid = sortedBids[0].price;
      const bestAsk = sortedAsks[sortedAsks.length - 1].price;
      const spread = bestAsk - bestBid;
      table.push([
        { colSpan: 5, content: brand.muted(`  ─── Spread: ${formatPrice(spread)} ───`), hAlign: 'center' },
      ] as any);
    }

    // Bids (buy orders) - sorted high to low
    for (const bid of sortedBids) {
      const qty = bid.quantity || bid.size || 0;
      table.push([
        depthBar(qty, maxBidQty, 15, 'bid'),
        brand.buy(String(qty)),
        brand.buy(formatPrice(bid.price)),
        '',
        '',
      ]);
    }

    console.log(table.toString());

    info(`${bids.length} bid(s), ${asks.length} ask(s)`);
  } catch (err) {
    spin.stop();
    error(`Failed to fetch orderbook: ${(err as Error).message}`);
  }
}
