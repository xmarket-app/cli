import inquirer from 'inquirer';
import { setApiKey, getApiKey, hasApiKey, clearConfig, getConfigPath } from '../lib/config.js';
import { heading, success, warn, info, kvPair, brand } from '../lib/ui.js';

export async function loginCommand(): Promise<void> {
  heading('Authenticate with Xmarket');

  if (hasApiKey()) {
    const current = getApiKey();
    const masked = current.slice(0, 6) + '…' + current.slice(-4);
    warn(`You already have an API key configured: ${brand.muted(masked)}`);

    const { overwrite } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'overwrite',
        message: 'Replace existing API key?',
        default: false,
      },
    ]);
    if (!overwrite) return;
  }

  const { apiKey } = await inquirer.prompt([
    {
      type: 'password',
      name: 'apiKey',
      message: 'Enter your Xmarket API key:',
      mask: '•',
      validate: (input: string) => {
        if (!input || input.trim().length < 8) {
          return 'API key must be at least 8 characters';
        }
        return true;
      },
    },
  ]);

  setApiKey(apiKey.trim());
  success('API key saved securely');
  info(`Config stored at: ${brand.muted(getConfigPath())}`);
}

export function logoutCommand(): void {
  heading('Logout');

  if (!hasApiKey()) {
    info('No API key configured');
    return;
  }

  clearConfig();
  success('API key removed and config cleared');
}

export function statusCommand(): void {
  heading('Authentication Status');

  if (hasApiKey()) {
    const key = getApiKey();
    const masked = key.slice(0, 6) + '…' + key.slice(-4);
    kvPair('Status', '● Connected');
    kvPair('API Key', masked);
    kvPair('Config File', getConfigPath());
  } else {
    kvPair('Status', '○ Not authenticated');
    info('Run `xmarket login` to configure your API key');
  }
}
