import { Command } from 'commander';
import { CONFIG_MESSAGES } from '../../messages/index.js';

/**
 * Register the config command and all its subcommands.
 *
 * @param program - The Commander program instance
 */
export function registerConfigCommand(program: Command): void {
  const configCmd = program
    .command('config')
    .description(CONFIG_MESSAGES.viewAndModify)
    .option('--scope <scope>', CONFIG_MESSAGES.configScopeOption)
    .hook('preAction', (thisCommand) => {
      const opts = thisCommand.opts();
      if (opts.scope && opts.scope !== 'global') {
        console.error(CONFIG_MESSAGES.projectLocalNotImplemented);
        process.exit(1);
      }
    });

  // config path
  configCmd
    .command('path')
    .description(CONFIG_MESSAGES.showLocation)
    .action(async () => {
      const { configPathCommand } = await import('../../commands/config-read.js');
      configPathCommand();
    });

  // config list
  configCmd
    .command('list')
    .description(CONFIG_MESSAGES.showAllSettings)
    .option('--json', CONFIG_MESSAGES.outputAsJson)
    .action(async (options: { json?: boolean }) => {
      const { configListCommand } = await import('../../commands/config-read.js');
      configListCommand(options);
    });

  // config get
  configCmd
    .command('get <key>')
    .description(CONFIG_MESSAGES.getValue)
    .action(async (key: string) => {
      const { configGetCommand } = await import('../../commands/config-read.js');
      configGetCommand(key);
    });

  // config set
  configCmd
    .command('set <key> <value>')
    .description(CONFIG_MESSAGES.setValue)
    .option('--string', CONFIG_MESSAGES.forceStringOption)
    .option('--allow-unknown', CONFIG_MESSAGES.allowUnknownOption)
    .action(async (key: string, value: string, options: { string?: boolean; allowUnknown?: boolean }) => {
      const { configSetCommand } = await import('../../commands/config.js');
      configSetCommand(key, value, options);
    });

  // config unset
  configCmd
    .command('unset <key>')
    .description(CONFIG_MESSAGES.removeKey)
    .action(async (key: string) => {
      const { configUnsetCommand } = await import('../../commands/config.js');
      configUnsetCommand(key);
    });

  // config reset
  configCmd
    .command('reset')
    .description(CONFIG_MESSAGES.resetConfig)
    .option('--all', CONFIG_MESSAGES.resetAllOption)
    .option('-y, --yes', CONFIG_MESSAGES.skipConfirmationOption)
    .action(async (options: { all?: boolean; yes?: boolean }) => {
      const { configResetCommand } = await import('../../commands/config.js');
      await configResetCommand(options);
    });

  // config edit
  configCmd
    .command('edit')
    .description(CONFIG_MESSAGES.openInEditor)
    .action(async () => {
      const { configEditCommand } = await import('../../commands/config.js');
      await configEditCommand();
    });

  // config profile [preset]
  configCmd
    .command('profile [preset]')
    .description(CONFIG_MESSAGES.configureProfile)
    .action(async (preset?: string) => {
      const { configProfileCommand } = await import('../../commands/config.js');
      await configProfileCommand(preset);
    });
}
