import * as fs from 'node:fs';
import { getGlobalConfig, getGlobalConfigPath, isConfigRootObject } from '../core/global-config.js';
import { formatValueYaml, getNestedValue } from '../core/config-values.js';
import { CORE_WORKFLOWS } from '../core/profiles.js';
import { CONFIG_MESSAGES } from '../messages/index.js';

export function configPathCommand(): void {
  console.log(getGlobalConfigPath());
}

export function configListCommand(options: { json?: boolean }): void {
  const config = getGlobalConfig();

  if (options.json) {
    console.log(JSON.stringify(config, null, 2));
  } else {
    // Read raw config to determine which values are explicit vs defaults
    const configPath = getGlobalConfigPath();
    let rawConfig: Record<string, unknown> = {};
    try {
      if (fs.existsSync(configPath)) {
        const parsed: unknown = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        // A non-object root holds no explicit settings, and reading a key
        // off `null` would crash this read-only command.
        if (isConfigRootObject(parsed)) {
          rawConfig = parsed as Record<string, unknown>;
        }
      }
    } catch {
      // If reading fails, treat all as defaults
    }

    console.log(formatValueYaml(config));

    // Annotate profile settings
    const profileSource =
      rawConfig.profile !== undefined ? CONFIG_MESSAGES.explicitSource : CONFIG_MESSAGES.defaultSource;
    console.log(`\n${CONFIG_MESSAGES.profileSettings}`);
    console.log(CONFIG_MESSAGES.profileLabel(config.profile, profileSource));
    console.log(CONFIG_MESSAGES.deliveryRetiredInList(config.delivery));
    if (config.profile === 'core') {
      console.log(CONFIG_MESSAGES.coreWorkflowsNote(CORE_WORKFLOWS.join(', ')));
    } else if (config.workflows && config.workflows.length > 0) {
      console.log(CONFIG_MESSAGES.explicitWorkflowsNote(config.workflows.join(', ')));
    } else {
      console.log(CONFIG_MESSAGES.noWorkflowsNote);
    }
  }
}

export function configGetCommand(key: string): void {
  const config = getGlobalConfig();
  const value = getNestedValue(config as Record<string, unknown>, key);

  if (value === undefined) {
    process.exitCode = 1;
    return;
  }

  if (typeof value === 'object' && value !== null) {
    console.log(JSON.stringify(value));
  } else {
    console.log(String(value));
  }
}
