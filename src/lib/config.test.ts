import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock the conf module before importing config
vi.mock('conf', () => {
  const store: Record<string, string> = {
    apiKey: '',
    baseUrl: 'https://api.xmarket.app/api/v1',
    openApiUrl: 'https://api.xmarket.app/openapi/v1',
  };
  return {
    default: class MockConf {
      path = '/mock/.config/xmarket-cli/config.json';
      get(key: string) {
        return store[key] ?? '';
      }
      set(key: string, value: string) {
        store[key] = value;
      }
      clear() {
        store.apiKey = '';
        store.baseUrl = 'https://api.xmarket.app/api/v1';
        store.openApiUrl = 'https://api.xmarket.app/openapi/v1';
      }
    },
  };
});

import { getApiKey, setApiKey, getBaseUrl, getOpenApiUrl, hasApiKey, clearConfig, getConfigPath } from './config.js';

describe('config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.XMARKET_API_KEY;
    clearConfig();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('getApiKey', () => {
    it('returns empty string when no key is set', () => {
      expect(getApiKey()).toBe('');
    });

    it('returns the stored key after setApiKey', () => {
      setApiKey('test-key-12345');
      expect(getApiKey()).toBe('test-key-12345');
    });

    it('prefers environment variable over stored key', () => {
      setApiKey('stored-key-xxx');
      process.env.XMARKET_API_KEY = 'env-key-yyy';
      expect(getApiKey()).toBe('env-key-yyy');
    });
  });

  describe('setApiKey', () => {
    it('stores the api key', () => {
      setApiKey('my-api-key');
      expect(getApiKey()).toBe('my-api-key');
    });
  });

  describe('getBaseUrl', () => {
    it('returns the default base url', () => {
      expect(getBaseUrl()).toBe('https://api.xmarket.app/api/v1');
    });
  });

  describe('getOpenApiUrl', () => {
    it('returns the default open api url', () => {
      expect(getOpenApiUrl()).toBe('https://api.xmarket.app/openapi/v1');
    });
  });

  describe('hasApiKey', () => {
    it('returns false when no key is configured', () => {
      expect(hasApiKey()).toBe(false);
    });

    it('returns true after setting a key', () => {
      setApiKey('some-key');
      expect(hasApiKey()).toBe(true);
    });

    it('returns true when environment variable is set', () => {
      process.env.XMARKET_API_KEY = 'env-key';
      expect(hasApiKey()).toBe(true);
    });
  });

  describe('clearConfig', () => {
    it('removes stored api key', () => {
      setApiKey('key-to-clear');
      expect(hasApiKey()).toBe(true);
      clearConfig();
      expect(hasApiKey()).toBe(false);
    });
  });

  describe('getConfigPath', () => {
    it('returns the config file path', () => {
      expect(getConfigPath()).toBe('/mock/.config/xmarket-cli/config.json');
    });
  });
});
