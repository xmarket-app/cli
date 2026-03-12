import inquirer from 'inquirer';
import { api, type Market, type Outcome } from '../lib/api.js';
import { hasApiKey } from '../lib/config.js';
import {
  heading, subheading, spinner, info, warn, error, success,
  brand, formatPrice, formatSide, formatStatus, formatPnL,
  probabilityBar, truncate, createTable, formatQuantity, orderSummaryBox,
} from '../lib/ui.js';

async function browseMarkets(): Promise<void> {
  const { search } = await inquirer.prompt([
    {
      type: 'input',
      name: 'search',
      message: 'Search markets (or press Enter to browse all):',
    },
  ]);

  const spin = spinner('Fetching markets…');
  spin.start();

  try {
    const data = await api.getMarkets({
      search: search || undefined,
      pageSize: 15,
      status: 'live',
    });
    spin.stop();

    const markets = data.items || data.markets || [];
    if (markets.length === 0) {
      warn('No markets found');
      return;
    }

    const choices = markets.map((m: Market, i: number) => {
      const outcomes = (m.outcomes || [])
        .map((o: Outcome) => {
          const p = o.price ?? o.lastPrice;
          return p !== undefined ? `${o.name} ${p}¢` : o.name;
        })
        .join(' | ');
      return {
        name: `${brand.secondary(`[${i + 1}]`)} ${truncate(m.name, 50)} ${brand.muted(outcomes)}`,
        value: m,
        short: m.name,
      };
    });

    choices.push({ name: brand.muted('← Back'), value: null as any, short: 'Back' });

    const { market } = await inquirer.prompt([
      {
        type: 'list',
        name: 'market',
        message: 'Select a market:',
        choices,
        pageSize: 20,
      },
    ]);

    if (!market) return;

    await viewMarketInteractive(market);
  } catch (err) {
    spin.stop();
    error(`Failed: ${(err as Error).message}`);
  }
}

async function viewMarketInteractive(market: Market): Promise<void> {
  heading(market.name);

  if (market.description) {
    subheading(market.description);
  }

  const outcomes = market.outcomes || [];
  if (outcomes.length === 0) {
    warn('No outcomes available');
    return;
  }

  console.log();
  for (const outcome of outcomes) {
    const price = outcome.price ?? outcome.lastPrice ?? 0;
    console.log(`    ${brand.bright(outcome.name.padEnd(20))} ${formatPrice(price)}  ${probabilityBar(price, 20)}`);
  }
  console.log();

  const actions = [
    { name: `${brand.buy('BUY')}  shares on an outcome`, value: 'buy' },
    { name: `${brand.sell('SELL')} shares on an outcome`, value: 'sell' },
    { name: `${brand.secondary('VIEW')} orderbook for an outcome`, value: 'orderbook' },
    { name: brand.muted('← Back to markets'), value: 'back' },
  ];

  const { action } = await inquirer.prompt([
    {
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: actions,
    },
  ]);

  if (action === 'back') return;

  // Pick outcome
  const outcomeChoices = outcomes.map((o: Outcome) => ({
    name: `${o.name} (${formatPrice(o.price ?? o.lastPrice ?? 0)})`,
    value: o,
    short: o.name,
  }));

  const { outcome } = await inquirer.prompt([
    {
      type: 'list',
      name: 'outcome',
      message: 'Select outcome:',
      choices: outcomeChoices,
    },
  ]);

  if (action === 'orderbook') {
    await viewOrderbookInteractive(outcome.id);
    return;
  }

  // Buy or sell
  await placeOrderInteractive(market, outcome, action as 'buy' | 'sell');
}

async function viewOrderbookInteractive(outcomeId: string): Promise<void> {
  const spin = spinner('Fetching orderbook…');
  spin.start();

  try {
    const data = await api.getOrderbook(outcomeId);
    spin.stop();

    const bids = data.bids || data.buy || [];
    const asks = data.asks || data.sell || [];

    if (bids.length === 0 && asks.length === 0) {
      warn('Orderbook is empty');
      return;
    }

    const table = createTable(['Bid Qty', 'Price', 'Ask Qty']);
    const sortedAsks = [...asks].sort((a, b) => b.price - a.price).slice(0, 10);
    const sortedBids = [...bids].sort((a, b) => b.price - a.price).slice(0, 10);

    for (const ask of sortedAsks) {
      table.push(['', brand.sell(formatPrice(ask.price)), brand.sell(String(ask.quantity || ask.size || 0))]);
    }
    for (const bid of sortedBids) {
      table.push([brand.buy(String(bid.quantity || bid.size || 0)), brand.buy(formatPrice(bid.price)), '']);
    }

    console.log(table.toString());
  } catch (err) {
    spin.stop();
    error(`Failed: ${(err as Error).message}`);
  }
}

async function placeOrderInteractive(market: Market, outcome: Outcome, side: 'buy' | 'sell'): Promise<void> {
  if (!hasApiKey()) {
    error('Not authenticated. Run `xmarket login` first.');
    return;
  }

  const currentPrice = outcome.price ?? outcome.lastPrice ?? 50;

  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'type',
      message: 'Order type:',
      choices: [
        { name: 'Limit order (set your own price)', value: 'limit' },
        { name: 'Market order (execute immediately)', value: 'market' },
      ],
    },
    {
      type: 'number',
      name: 'price',
      message: `Price in cents (1-99, current: ${currentPrice}¢):`,
      default: currentPrice,
      validate: (input: number) => {
        if (!input || input < 1 || input > 99) return 'Price must be between 1 and 99';
        return true;
      },
    },
    {
      type: 'number',
      name: 'quantity',
      message: 'Quantity (number of shares):',
      default: 1,
      validate: (input: number) => {
        if (!input || input < 1) return 'Quantity must be at least 1';
        if (!Number.isInteger(input)) return 'Quantity must be a whole number';
        return true;
      },
    },
  ]);

  const cost = ((answers.price / 100) * answers.quantity).toFixed(2);

  orderSummaryBox({
    'Market': truncate(market.name, 40),
    'Outcome': outcome.name,
    'Side': side.toUpperCase(),
    'Type': answers.type,
    'Price': `${answers.price}¢`,
    'Quantity': String(answers.quantity),
    'Est. Cost': `$${cost}`,
  });

  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: `Confirm ${side.toUpperCase()} order?`,
      default: false,
    },
  ]);

  if (!confirm) {
    warn('Order cancelled');
    return;
  }

  const spin = spinner('Placing order…');
  spin.start();

  try {
    const order = await api.createOrder({
      marketId: market.id,
      outcomeId: outcome.id,
      side,
      type: answers.type,
      price: answers.price,
      quantity: answers.quantity,
    });
    spin.stop();
    success('Order placed!');
    info(`Order ID: ${brand.secondary(order.id)}`);
    info(`Status: ${formatStatus(order.status)}`);
  } catch (err) {
    spin.stop();
    error(`Order failed: ${(err as Error).message}`);
  }
}

async function viewPositions(): Promise<void> {
  if (!hasApiKey()) {
    error('Not authenticated. Run `xmarket login` first.');
    return;
  }

  const spin = spinner('Fetching positions…');
  spin.start();

  try {
    const data = await api.getPositions({ status: 'open', pageSize: 50 });
    spin.stop();

    const positions = data.items || data.positions || [];
    if (positions.length === 0) {
      warn('No open positions');
      return;
    }

    const table = createTable(['Market', 'Outcome', 'Qty', 'Avg', 'Current', 'PnL']);

    for (const p of positions) {
      table.push([
        truncate(p.market?.name ?? '—', 28),
        truncate(p.outcome?.name ?? '—', 16),
        formatQuantity(p.quantity),
        formatPrice(p.price),
        formatPrice(p.currentPrice ?? p.latestPrice),
        formatPnL(p.pnl ?? p.unrealizedPnL),
      ]);
    }

    console.log(table.toString());
  } catch (err) {
    spin.stop();
    error(`Failed: ${(err as Error).message}`);
  }
}

async function viewOrders(): Promise<void> {
  if (!hasApiKey()) {
    error('Not authenticated. Run `xmarket login` first.');
    return;
  }

  const spin = spinner('Fetching orders…');
  spin.start();

  try {
    const data = await api.getMyOrders({ status: 'open', pageSize: 20 });
    spin.stop();

    const orders = data.orders || data.items || [];
    if (orders.length === 0) {
      warn('No open orders');
      return;
    }

    const table = createTable(['Side', 'Outcome', 'Qty', 'Price', 'Status', 'ID']);

    for (const o of orders) {
      table.push([
        formatSide(o.side),
        truncate(o.outcomeName || o.outcomeId, 20),
        formatQuantity(o.quantity),
        formatPrice(o.price),
        formatStatus(o.status),
        brand.muted(o.id.slice(0, 12) + '…'),
      ]);
    }

    console.log(table.toString());
  } catch (err) {
    spin.stop();
    error(`Failed: ${(err as Error).message}`);
  }
}

export async function interactiveCommand(): Promise<void> {
  heading('Interactive Trading');
  subheading('Navigate markets, place orders, and manage positions');

  while (true) {
    console.log();
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: `${brand.secondary('🔍')} Browse & search markets`, value: 'markets' },
          { name: `${brand.secondary('📊')} View my positions`, value: 'positions' },
          { name: `${brand.secondary('📋')} View my open orders`, value: 'orders' },
          new inquirer.Separator(),
          { name: brand.muted('Exit'), value: 'exit' },
        ],
      },
    ]);

    switch (action) {
      case 'markets':
        await browseMarkets();
        break;
      case 'positions':
        await viewPositions();
        break;
      case 'orders':
        await viewOrders();
        break;
      case 'exit':
        info('Goodbye!');
        return;
    }
  }
}
