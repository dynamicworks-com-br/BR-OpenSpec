/**
 * Oh My Pi (OMP) Command Adapter
 *
 * Formats commands for Oh My Pi following its slash command specification.
 * OMP loads slash commands from .omp/commands/*.md with YAML frontmatter.
 * The filename (minus .md) becomes the slash command name.
 */

import path from 'path';
import type { CommandContent, ToolCommandAdapter } from '../types.js';
import { escapeYamlValue } from '../yaml.js';
import { COMMAND_ADAPTER_MESSAGES } from '../../../messages/index.js';

const OMP_INPUT_HEADING = /^\*\*(?:Entrada|Input)\*\*:[^\n]*$/m;

function injectOmpArgs(body: string): string {
  if (body.includes('$@') || body.includes('$ARGUMENTS')) {
    return body;
  }

  return body.replace(
    OMP_INPUT_HEADING,
    (heading) => `${heading}\n${COMMAND_ADAPTER_MESSAGES.providedArguments('$@')}`
  );
}

/**
 * Oh My Pi adapter for command generation.
 * File path: .omp/commands/opsx-<id>.md
 * Frontmatter: description
 */
export const ohMyPiAdapter: ToolCommandAdapter = {
  toolId: 'oh-my-pi',

  getFilePath(commandId: string): string {
    return path.join('.omp', 'commands', `opsx-${commandId}.md`);
  },

  formatFile(content: CommandContent): string {
    return `---
description: ${escapeYamlValue(content.description)}
---

${injectOmpArgs(content.body)}
`;
  },
};
