import inquirer from 'inquirer';
import { api, type Order, ApiError } from '../lib/api.js';
import { hasApiKey } from '../lib/config.js';
import {
  heading, subheading, spinner, createTable, formatPrice, formatSide,
  formatStatus, formatDate, formatQuantity, emptyState, orderSummaryBox,
  error, success, warn, info, brand, truncate,
} from '../lib/ui.js';

function requireAuth(): boolean {
  if (!hasApiKey()) {
    error('Not authenticated. Run `xmarket login` first.');
    return false;
  }
  return true;
}

export async function listOrdersCommand(options: {
  status?: string;
  page?: string;
  pageSize?: string;
}): Promise<void> {
  if (!requireAuth()) return;

  heading('My Orders');

  const spin = spinner('Fetching orders…');
  spin.start();

  try {
    const data = await api.getMyOrders({
      status: options.status || 'all',
      page: options.page ? parseInt(options.page, 10) : 1,
      pageSize: options.pageSize ? parseInt(options.pageSize, 10) : 20,
    });

    spin.stop();

    const orders = data.orders || data.items || [];

    if (orders.length === 0) {
      emptyState('No orders found');
      return;
    }

    if (options.status && options.status !== 'all') {
      subheading(`Filter: ${options.status}`);
    }

    const table = createTable(['Side', 'Type', 'Outcome', 'Qty', 'Price', 'Filled', 'Status', 'Created']);

    for (const order of orders) {
      table.push([
        formatSide(order.side),
        order.type,
        truncate(order.outcomeName || order.outcomeId, 20),
        formatQuantity(order.quantity),
        formatPrice(order.price),
        formatQuantity(order.filledQuantity),
        formatStatus(order.status),
        formatDate(order.createdAt),
      ]);
    }

    console.log(table.toString());

    if (data.pagination) {
      const { page, totalPages, total } = data.pagination;
      info(`Page ${page}/${totalPages} (${total} total orders)`);
    }
  } catch (err) {
    spin.stop();
    error(`Failed to fetch orders: ${(err as Error).message}`);
  }
}

export async function createOrderCommand(options: {
  market: string;
  outcome: string;
  side: string;
  type?: string;
  price: string;
  quantity: string;
  yes?: boolean;
}): Promise<void> {
  if (!requireAuth()) return;

  heading('Create Order');

  const side = options.side.toLowerCase();
  if (side !== 'buy' && side !== 'sell') {
    error('Side must be "buy" or "sell"');
    return;
  }

  const type = (options.type || 'limit').toLowerCase();
  if (type !== 'limit' && type !== 'market') {
    error('Type must be "limit" or "market"');
    return;
  }

  const price = parseFloat(options.price);
  const quantity = parseInt(options.quantity, 10);

  if (isNaN(price) || price < 1 || price > 99) {
    error('Price must be between 1 and 99');
    return;
  }

  if (isNaN(quantity) || quantity < 1) {
    error('Quantity must be a positive integer');
    return;
  }

  const cost = ((price / 100) * quantity).toFixed(2);

  orderSummaryBox({
    'Market ID': options.market,
    'Outcome ID': options.outcome,
    'Side': side.toUpperCase(),
    'Type': type,
    'Price': `${price}¢`,
    'Quantity': String(quantity),
    'Est. Cost': `$${cost}`,
  });

  if (!options.yes) {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Confirm ${side.toUpperCase()} order for ${quantity} shares at ${price}¢?`,
        default: false,
      },
    ]);
    if (!confirm) {
      warn('Order cancelled');
      return;
    }
  }

  const spin = spinner('Placing order…');
  spin.start();

  try {
    const order = await api.createOrder({
      marketId: options.market,
      outcomeId: options.outcome,
      side: side as 'buy' | 'sell',
      type: type as 'limit' | 'market',
      price,
      quantity,
    });

    spin.stop();
    success('Order placed successfully!');
    info(`Order ID: ${brand.secondary(order.id)}`);
    info(`Status: ${formatStatus(order.status)}`);
  } catch (err) {
    spin.stop();
    if (err instanceof ApiError) {
      error(`Order failed: ${err.message}`);
      if (err.status === 400) info('Check your parameters and try again');
      if (err.status === 401) info('Your API key may be invalid — run `xmarket login`');
    } else {
      error(`Order failed: ${(err as Error).message}`);
    }
  }
}

export async function cancelOrderCommand(orderId: string, options: { yes?: boolean }): Promise<void> {
  if (!requireAuth()) return;

  heading('Cancel Order');

  if (!options.yes) {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Cancel order ${orderId}?`,
        default: false,
      },
    ]);
    if (!confirm) {
      warn('Cancellation aborted');
      return;
    }
  }

  const spin = spinner('Cancelling order…');
  spin.start();

  try {
    await api.cancelOrder(orderId);
    spin.stop();
    success(`Order ${brand.muted(orderId)} cancelled`);
  } catch (err) {
    spin.stop();
    error(`Failed to cancel order: ${(err as Error).message}`);
  }
}

export async function cancelBatchCommand(orderIds: string[], options: { yes?: boolean }): Promise<void> {
  if (!requireAuth()) return;

  heading('Batch Cancel Orders');

  if (orderIds.length === 0) {
    error('No order IDs provided');
    return;
  }

  info(`Cancelling ${orderIds.length} order(s):`);
  for (const id of orderIds) {
    console.log(brand.muted(`    • ${id}`));
  }

  if (!options.yes) {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Cancel ${orderIds.length} order(s)?`,
        default: false,
      },
    ]);
    if (!confirm) {
      warn('Cancellation aborted');
      return;
    }
  }

  const spin = spinner('Cancelling orders…');
  spin.start();

  try {
    const result = await api.batchCancelOrders(orderIds);
    spin.stop();

    if (result.cancelled && result.cancelled.length > 0) {
      success(`${result.cancelled.length} order(s) cancelled`);
    }
    if (result.failed && result.failed.length > 0) {
      warn(`${result.failed.length} order(s) failed to cancel:`);
      for (const f of result.failed) {
        console.log(brand.danger(`    • ${f.orderId}: ${f.reason}`));
      }
    }
  } catch (err) {
    spin.stop();
    error(`Batch cancel failed: ${(err as Error).message}`);
  }
}

export async function cancelByMarketCommand(marketId: string, options: { yes?: boolean }): Promise<void> {
  if (!requireAuth()) return;

  heading('Cancel All Orders for Market');

  info(`Market: ${brand.muted(marketId)}`);

  if (!options.yes) {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: `Cancel ALL open orders for market ${marketId}?`,
        default: false,
      },
    ]);
    if (!confirm) {
      warn('Cancellation aborted');
      return;
    }
  }

  const spin = spinner('Cancelling all market orders…');
  spin.start();

  try {
    await api.cancelByMarket(marketId);
    spin.stop();
    success('All orders for this market cancelled');
  } catch (err) {
    spin.stop();
    error(`Failed to cancel: ${(err as Error).message}`);
  }
}
