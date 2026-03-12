import Conf from 'conf';

interface XMarketConfig {
  apiKey: string;
  baseUrl: string;
  openApiUrl: string;
}

const config = new Conf<XMarketConfig>({
  projectName: 'xmarket-cli',
  schema: {
    apiKey: { type: 'string', default: '' },
    baseUrl: { type: 'string', default: process.env.XMARKET_BASE_URL },
    openApiUrl: { type: 'string', default: process.env.XMARKET_OPENAPI_URL },
  },
});

export function getApiKey(): string {
  return process.env.XMARKET_API_KEY || config.get('apiKey');
}

export function setApiKey(key: string): void {
  config.set('apiKey', key);
}

export function getBaseUrl(): string {
  return config.get('baseUrl');
}

export function getOpenApiUrl(): string {
  return config.get('openApiUrl');
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}

export function clearConfig(): void {
  config.clear();
}

export function getConfigPath(): string {
  return config.path;
}
