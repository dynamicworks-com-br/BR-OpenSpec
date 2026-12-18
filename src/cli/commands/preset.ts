import { Command } from 'commander';

import { CLI_DESCRIPTIONS } from '../../messages/index.js';

export function registerPresetCommand(program: Command): void {
  const preset = program
    .command('preset')
    .description(CLI_DESCRIPTIONS.preset)
    .configureHelp({ subcommandTerm: (command) => `${command.name()} ${command.usage()}` });

  // Commander only lets the last argument repeat, so the presets and the repo
  // or path are parsed as one argument.
  preset
    .command('add [preset-and-repo-or-path...]')
    .usage('<preset...> <repo-or-path>')
    .description(CLI_DESCRIPTIONS.presetAdd)
    .action(async (args: string[]) => {
      const { presetAddCommand } = await import('../../commands/preset.js');
      await presetAddCommand(args);
    });

  preset
    .command('update [repo]')
    .usage('[repo]')
    .description(CLI_DESCRIPTIONS.presetUpdate)
    .action(async (repo?: string) => {
      const { presetUpdateCommand } = await import('../../commands/preset.js');
      await presetUpdateCommand(repo);
    });

  preset
    .command('extract <preset> <path>')
    .usage('<preset> <path>')
    .description(CLI_DESCRIPTIONS.presetExtract)
    .action(async (name: string, folder: string) => {
      const { presetExtractCommand } = await import('../../commands/preset.js');
      await presetExtractCommand(name, folder);
    });
}
