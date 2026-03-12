import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  formatPrice, formatPnL, formatSide, formatStatus, formatDate,
  formatQuantity, truncate, probabilityBar, depthBar,
  heading, subheading, success, warn, error, info, emptyState,
  createTable, spinner, printBanner, kvPair, orderSummaryBox, brand,
} from './ui.js';

// Capture console.log calls
let logOutput: string[];
beforeEach(() => {
  logOutput = [];
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logOutput.push(args.map(String).join(' '));
  });
});

// Strip ANSI escape sequences for easier assertions
function strip(s: string): string {
  return s.replace(/\x1B\[\d+m/g, '').replace(/\x1B\[38;2;\d+;\d+;\d+m/g, '');
}

describe('formatPrice', () => {
  it('returns dash for undefined', () => {
    expect(strip(formatPrice(undefined))).toBe('—');
  });

  it('returns dash for null', () => {
    expect(strip(formatPrice(null))).toBe('—');
  });

  it('formats integer prices in cents range as ¢', () => {
    expect(strip(formatPrice(45))).toBe('45¢');
  });

  it('formats boundary prices 1 and 99', () => {
    expect(strip(formatPrice(1))).toBe('1¢');
    expect(strip(formatPrice(99))).toBe('99¢');
  });

  it('formats prices outside 1-99 with two decimals', () => {
    expect(strip(formatPrice(0))).toBe('0.00');
    expect(strip(formatPrice(100))).toBe('100.00');
    expect(strip(formatPrice(0.5))).toBe('0.50');
  });
});

describe('formatPnL', () => {
  it('returns dash for undefined/null', () => {
    expect(strip(formatPnL(undefined))).toBe('—');
    expect(strip(formatPnL(null))).toBe('—');
  });

  it('formats positive PnL with + sign', () => {
    expect(strip(formatPnL(12.5))).toBe('+12.50');
  });

  it('formats negative PnL with - sign', () => {
    expect(strip(formatPnL(-3.75))).toBe('-3.75');
  });

  it('formats zero as +0.00', () => {
    expect(strip(formatPnL(0))).toBe('+0.00');
  });
});

describe('formatSide', () => {
  it('returns BUY for buy', () => {
    expect(strip(formatSide('buy'))).toBe('BUY');
  });

  it('returns SELL for sell', () => {
    expect(strip(formatSide('sell'))).toBe('SELL');
  });
});

describe('formatStatus', () => {
  it('handles known statuses', () => {
    expect(strip(formatStatus('open'))).toContain('open');
    expect(strip(formatStatus('filled'))).toContain('filled');
    expect(strip(formatStatus('partially_filled'))).toContain('partial');
    expect(strip(formatStatus('cancelled'))).toContain('cancelled');
    expect(strip(formatStatus('pending'))).toContain('pending');
    expect(strip(formatStatus('failed'))).toContain('failed');
  });

  it('passes through unknown statuses', () => {
    expect(strip(formatStatus('unknown-state'))).toBe('unknown-state');
  });
});

describe('formatDate', () => {
  it('returns dash for undefined/null/empty', () => {
    expect(strip(formatDate(undefined))).toBe('—');
    expect(strip(formatDate(null))).toBe('—');
    expect(strip(formatDate(''))).toBe('—');
  });

  it('formats a valid ISO date string', () => {
    const result = strip(formatDate('2024-06-15T12:00:00Z'));
    // Should contain month, day, year
    expect(result).toMatch(/Jun/);
    expect(result).toMatch(/15/);
    expect(result).toMatch(/2024/);
  });
});

describe('formatQuantity', () => {
  it('returns dash for undefined/null', () => {
    expect(strip(formatQuantity(undefined))).toBe('—');
    expect(strip(formatQuantity(null))).toBe('—');
  });

  it('formats a number as string', () => {
    expect(strip(formatQuantity(42))).toBe('42');
    expect(strip(formatQuantity(0))).toBe('0');
  });
});

describe('truncate', () => {
  it('returns string unchanged if within limit', () => {
    expect(truncate('hello', 10)).toBe('hello');
    expect(truncate('exact', 5)).toBe('exact');
  });

  it('truncates long strings with ellipsis', () => {
    expect(truncate('abcdefghij', 5)).toBe('abcd…');
  });
});

describe('probabilityBar', () => {
  it('creates a bar for high probability', () => {
    const bar = strip(probabilityBar(80));
    expect(bar).toContain('80%');
    expect(bar).toContain('█');
  });

  it('creates a bar for low probability', () => {
    const bar = strip(probabilityBar(15));
    expect(bar).toContain('15%');
    expect(bar).toContain('░');
  });

  it('handles percentage as fraction (< 1)', () => {
    const bar = strip(probabilityBar(0.5));
    expect(bar).toContain('50%');
  });

  it('respects custom width', () => {
    const bar = strip(probabilityBar(50, 10));
    // 50% of 10 = 5 filled blocks, 5 empty
    const blocks = bar.match(/[█░]/g);
    expect(blocks).toHaveLength(10);
  });
});

describe('depthBar', () => {
  it('creates a bid bar (right-aligned fill)', () => {
    const bar = strip(depthBar(50, 100, 10, 'bid'));
    const blocks = bar.match(/[█░]/g);
    expect(blocks).toHaveLength(10);
  });

  it('creates an ask bar (left-aligned fill)', () => {
    const bar = strip(depthBar(75, 100, 10, 'ask'));
    const blocks = bar.match(/[█░]/g);
    expect(blocks).toHaveLength(10);
  });

  it('handles zero maxQuantity', () => {
    const bar = strip(depthBar(0, 0, 10, 'bid'));
    // All empty
    expect(bar).toContain('░');
  });
});

describe('heading', () => {
  it('prints a heading with separator', () => {
    heading('Test Heading');
    const output = logOutput.map(strip).join('\n');
    expect(output).toContain('Test Heading');
    expect(output).toContain('─');
  });
});

describe('subheading', () => {
  it('prints a subheading', () => {
    subheading('A subtitle');
    expect(strip(logOutput[0])).toContain('A subtitle');
  });
});

describe('success / warn / error / info', () => {
  it('prints success with checkmark', () => {
    success('Done!');
    expect(strip(logOutput[0])).toContain('✓');
    expect(strip(logOutput[0])).toContain('Done!');
  });

  it('prints warn with warning symbol', () => {
    warn('Careful!');
    expect(strip(logOutput[0])).toContain('⚠');
    expect(strip(logOutput[0])).toContain('Careful!');
  });

  it('prints error with x', () => {
    error('Oops!');
    expect(strip(logOutput[0])).toContain('✗');
    expect(strip(logOutput[0])).toContain('Oops!');
  });

  it('prints info with i', () => {
    info('FYI');
    expect(strip(logOutput[0])).toContain('ℹ');
    expect(strip(logOutput[0])).toContain('FYI');
  });
});

describe('emptyState', () => {
  it('prints a boxed empty message', () => {
    emptyState('Nothing here');
    const output = logOutput.map(strip).join('\n');
    expect(output).toContain('Nothing here');
    expect(output).toContain('┌');
    expect(output).toContain('└');
  });
});

describe('kvPair', () => {
  it('prints a key-value pair', () => {
    kvPair('Name', 'Test');
    const output = strip(logOutput[0]);
    expect(output).toContain('Name');
    expect(output).toContain('Test');
  });

  it('prints dash for undefined value', () => {
    kvPair('Empty', undefined);
    const output = strip(logOutput[0]);
    expect(output).toContain('—');
  });
});

describe('createTable', () => {
  it('creates a table that renders as string', () => {
    const table = createTable(['A', 'B', 'C']);
    table.push(['1', '2', '3']);
    const output = table.toString();
    expect(output).toBeTruthy();
    expect(strip(output)).toContain('1');
    expect(strip(output)).toContain('2');
    expect(strip(output)).toContain('3');
  });

  it('supports custom column widths', () => {
    const table = createTable(['Header'], [30]);
    table.push(['data']);
    expect(table.toString()).toBeTruthy();
  });
});

describe('spinner', () => {
  it('creates an ora spinner instance', () => {
    const s = spinner('Loading…');
    expect(s).toBeDefined();
    expect(typeof s.start).toBe('function');
    expect(typeof s.stop).toBe('function');
  });
});

describe('printBanner', () => {
  it('prints the xmarket banner', () => {
    printBanner();
    const output = logOutput.map(strip).join('\n');
    expect(output).toContain('Prediction Market CLI');
  });
});

describe('orderSummaryBox', () => {
  it('prints an order summary box', () => {
    orderSummaryBox({ 'Side': 'BUY', 'Price': '45¢' });
    const output = logOutput.map(strip).join('\n');
    expect(output).toContain('Order Summary');
    expect(output).toContain('BUY');
    expect(output).toContain('45¢');
  });
});

describe('brand', () => {
  it('exposes color functions', () => {
    expect(typeof brand.primary).toBe('function');
    expect(typeof brand.success).toBe('function');
    expect(typeof brand.danger).toBe('function');
    expect(typeof brand.buy).toBe('function');
    expect(typeof brand.sell).toBe('function');
  });
});
