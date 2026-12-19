/**
 * New Change Command
 *
 * Creates a new change directory with optional description and schema.
 */

import type { Ora } from 'ora';
import path from 'path';
import { createChange, validateChangeName } from '../../utils/change-utils.js';
import { readProjectConfig } from '../../core/project-config.js';
import { prepareProjectPresets } from '../../core/presets/project.js';
import { choosePresetForNewChange, DEFAULT_SCHEMA, validateSchemaExists } from './shared.js';
import { WORKFLOW_MESSAGES } from '../../messages/index.js';
import { FileSystemUtils } from '../../utils/file-system.js';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface NewChangeOptions {
  description?: string;
  schema?: string;
  preset?: string;
}

// -----------------------------------------------------------------------------
// Command Implementation
// -----------------------------------------------------------------------------

export async function newChangeCommand(name: string | undefined, options: NewChangeOptions): Promise<void> {
  if (!name) {
    throw new Error(WORKFLOW_MESSAGES.missingNameArgument);
  }

  const validation = validateChangeName(name);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const projectRoot = FileSystemUtils.canonicalProjectRoot();
  await prepareProjectPresets(projectRoot);

  const preset = choosePresetForNewChange(options, projectRoot);

  // Validate schema if provided
  if (options.schema) {
    validateSchemaExists(options.schema, projectRoot);
  }

  // Resolve the schema once (preset, then --schema, then config, then default) and hand it
  // to createChange so the progress line names the schema the change gets and
  // config warnings print only once. An empty --schema is absent, matching
  // createChange's `if (options.schema)`.
  const resolvedSchema =
    preset?.schema.name ??
    (options.schema || (readProjectConfig(projectRoot)?.schema ?? DEFAULT_SCHEMA));

  const { default: ora } = await import('ora');
  const spinner: Ora = ora(
    preset
      ? WORKFLOW_MESSAGES.creatingChangeWithPreset(name, preset.name)
      : WORKFLOW_MESSAGES.creatingChange(name, resolvedSchema)
  ).start();

  try {
    const result = await createChange(projectRoot, name, {
      schema: resolvedSchema,
      ...(preset ? { preset } : {}),
    });

    // If description provided, create README.md with description
    if (options.description) {
      const { promises: fs } = await import('fs');
      const changeDir = path.join(projectRoot, 'openspec', 'changes', name);
      const readmePath = path.join(changeDir, 'README.md');
      await fs.writeFile(readmePath, `# ${name}\n\n${options.description}\n`, 'utf-8');
    }

    spinner.succeed(WORKFLOW_MESSAGES.createdChange(name, result.schema));
    console.log(WORKFLOW_MESSAGES.schemaLabel2(result.schema));
    if (preset) {
      console.log(WORKFLOW_MESSAGES.presetLabel(preset.name));
    }
  } catch (error) {
    spinner.fail(WORKFLOW_MESSAGES.failedToCreateChange(name));
    throw error;
  }
}
