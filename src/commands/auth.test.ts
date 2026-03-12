import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies
vi.mock('inquirer', () => ({
  default: {
    prompt: vi.fn(),
  },
}));

vi.mock('../lib/config.js', () => ({
  setApiKey: vi.fn(),
  getApiKey: vi.fn(() => ''),
  hasApiKey: vi.fn(() => false),
  clearConfig: vi.fn(),
  getConfigPath: vi.fn(() => '/test/config.json'),
}));

vi.mock('../lib/ui.js', () => ({
  heading: vi.fn(),
  success: vi.fn(),
  warn: vi.fn(),
  info: vi.fn(),
  kvPair: vi.fn(),
  brand: {
    muted: (s: string) => s,
    secondary: (s: string) => s,
  },
}));

import inquirer from 'inquirer';
import { loginCommand, logoutCommand, statusCommand } from './auth.js';
import { setApiKey, getApiKey, hasApiKey, clearConfig, getConfigPath } from '../lib/config.js';
import { heading, success, warn, info, kvPair } from '../lib/ui.js';

const mockInquirer = vi.mocked(inquirer.prompt);
const mockHasApiKey = vi.mocked(hasApiKey);
const mockGetApiKey = vi.mocked(getApiKey);

beforeEach(() => {
  vi.clearAllMocks();
  mockHasApiKey.mockReturnValue(false);
  mockGetApiKey.mockReturnValue('');
});

describe('loginCommand', () => {
  it('prompts for api key and saves it', async () => {
    mockInquirer.mockResolvedValueOnce({ apiKey: 'new-api-key-12345' });

    await loginCommand();

    expect(heading).toHaveBeenCalledWith('Authenticate with Xmarket');
    expect(setApiKey).toHaveBeenCalledWith('new-api-key-12345');
    expect(success).toHaveBeenCalledWith('API key saved securely');
  });

  it('warns if key already exists and asks to overwrite', async () => {
    mockHasApiKey.mockReturnValue(true);
    mockGetApiKey.mockReturnValue('existing-key-1234');

    // User declines overwrite
    mockInquirer.mockResolvedValueOnce({ overwrite: false });

    await loginCommand();

    expect(warn).toHaveBeenCalled();
    expect(setApiKey).not.toHaveBeenCalled();
  });

  it('overwrites key when user confirms', async () => {
    mockHasApiKey.mockReturnValue(true);
    mockGetApiKey.mockReturnValue('existing-key-1234');

    // User confirms overwrite, then enters new key
    mockInquirer
      .mockResolvedValueOnce({ overwrite: true })
      .mockResolvedValueOnce({ apiKey: 'brand-new-key-999' });

    await loginCommand();

    expect(setApiKey).toHaveBeenCalledWith('brand-new-key-999');
    expect(success).toHaveBeenCalled();
  });
});

describe('logoutCommand', () => {
  it('clears config when authenticated', () => {
    mockHasApiKey.mockReturnValue(true);

    logoutCommand();

    expect(clearConfig).toHaveBeenCalled();
    expect(success).toHaveBeenCalledWith('API key removed and config cleared');
  });

  it('shows info when not authenticated', () => {
    mockHasApiKey.mockReturnValue(false);

    logoutCommand();

    expect(clearConfig).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalledWith('No API key configured');
  });
});

describe('statusCommand', () => {
  it('shows connected status when authenticated', () => {
    mockHasApiKey.mockReturnValue(true);
    mockGetApiKey.mockReturnValue('abcdef1234567890ghij');

    statusCommand();

    expect(kvPair).toHaveBeenCalledWith('Status', '● Connected');
    expect(kvPair).toHaveBeenCalledWith('API Key', 'abcdef…ghij');
    expect(kvPair).toHaveBeenCalledWith('Config File', '/test/config.json');
  });

  it('shows not authenticated when no key', () => {
    mockHasApiKey.mockReturnValue(false);

    statusCommand();

    expect(kvPair).toHaveBeenCalledWith('Status', '○ Not authenticated');
    expect(info).toHaveBeenCalledWith(expect.stringContaining('xmarket login'));
  });
});
