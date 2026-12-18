/**
 * Instructions Command
 *
 * Generates enriched instructions for creating artifacts or applying tasks.
 * Includes both artifact instructions and apply instructions.
 */

import type { Ora } from 'ora';
import path from 'path';
import * as fs from 'fs';
import {
  loadChangeContext,
  generateInstructions,
  loadSchemaFromDir,
  resolveArtifactOutputs,
  type ArtifactInstructions,
} from '../../core/artifact-graph/index.js';
import { isSpecsArtifactPath } from '../../core/artifact-graph/outputs.js';
import { findUnreadDeltaFiles } from '../../utils/spec-discovery.js';
import { loadChangePreset, METADATA_FILENAME, sanitizeInline } from '../../utils/change-metadata.js';
import {
  buildNoOpenSpecRootStatus,
  hasLocalOpenSpecRoot,
  loadOperationLifecycle,
  type OperationLifecycleFields,
} from '../../core/lifecycle.js';
import {
  choosePresetForNewChange,
  validateChangeExists,
  validateSchemaExists,
  type TaskItem,
  type ApplyInstructions,
  type ArchiveInstructions,
  type CreateInstructions,
} from './shared.js';
import {
  loadOperationInputs,
  readProjectConfig,
  type ProjectConfig,
} from '../../core/project-config.js';
import { emitPresetFailure, isPresetError } from '../../core/presets/errors.js';
import type { Preset } from '../../core/presets/preset.js';
import { prepareProjectPresets } from '../../core/presets/project.js';
import { combineSettings } from '../../core/presets/settings.js';
import { parseLocatedTaskLines, type ParsedTask } from '../../utils/task-progress.js';
import { WORKFLOW_MESSAGES } from '../../messages/index.js';
import { FileSystemUtils } from '../../utils/file-system.js';

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface InstructionsOptions {
  change?: string;
  schema?: string;
  preset?: string;
  json?: boolean;
}

export interface ApplyInstructionsOptions {
  change?: string;
  schema?: string;
  json?: boolean;
}

export type ArchiveInstructionsOptions = ApplyInstructionsOptions;

// -----------------------------------------------------------------------------
// Artifact Instructions Command
// -----------------------------------------------------------------------------

export async function instructionsCommand(
  artifactId: string | undefined,
  options: InstructionsOptions
): Promise<void> {
  let spinner: Ora | undefined;
  if (!options.json) {
    const { default: ora } = await import('ora');
    spinner = ora(WORKFLOW_MESSAGES.generatingInstructions).start();
  }

  try {
    const projectRoot = FileSystemUtils.canonicalProjectRoot();
    await prepareProjectPresets(projectRoot, { json: options.json });
    const changeName = await validateChangeExists(options.change, projectRoot);

    // Validate schema if explicitly provided
    if (options.schema) {
      validateSchemaExists(options.schema, projectRoot);
    }

    // loadChangeContext will auto-detect schema from metadata if not provided
    const context = loadChangeContext(projectRoot, changeName, options.schema);

    if (!artifactId) {
      spinner?.stop();
      const validIds = context.graph.getAllArtifacts().map((a) => a.id);
      throw new Error(
        WORKFLOW_MESSAGES.missingArtifactArgument(validIds.join('\n  '))
      );
    }

    const artifact = context.graph.getArtifact(artifactId);

    if (!artifact) {
      spinner?.stop();
      const validIds = context.graph.getAllArtifacts().map((a) => a.id);
      throw new Error(
        WORKFLOW_MESSAGES.artifactNotFound(artifactId, context.schemaName, validIds.join('\n  '))
      );
    }

    const instructions = generateInstructions(context, artifactId, projectRoot);
    const isBlocked = instructions.dependencies.some((d) => !d.done);

    spinner?.stop();

    if (options.json) {
      console.log(JSON.stringify(instructions, null, 2));
      return;
    }

    printInstructionsText(instructions, isBlocked);
  } catch (error) {
    spinner?.stop();
    throw error;
  }
}

export function printInstructionsText(instructions: ArtifactInstructions, isBlocked: boolean): void {
  const {
    artifactId,
    changeName,
    schemaName,
    changeDir,
    outputPath,
    description,
    instruction,
    context,
    rules,
    template,
    dependencies,
    unlocks,
  } = instructions;

  // Opening tag
  console.log(
    `<artifact id="${escapeEnvelopeAttribute(artifactId)}"` +
      ` change="${escapeEnvelopeAttribute(changeName)}"` +
      ` schema="${escapeEnvelopeAttribute(schemaName)}">`
  );
  console.log();
  printPresetLine(instructions);

  // Artifacts skipped via skip_specs get no creation directive: emitting the
  // task/template anyway would prompt an agent to write spec files that
  // validate then rejects as conflicting with the marker.
  if (instructions.skipped) {
    console.log('<warning>');
    console.log(escapeEnvelopeTags(instructions.warning ?? WORKFLOW_MESSAGES.artifactSkippedFallback));
    console.log('</warning>');
    console.log();
    console.log('</artifact>');
    return;
  }

  // Warning for blocked artifacts
  if (isBlocked) {
    const missing = dependencies.filter((d) => !d.done).map((d) => d.id);
    console.log('<warning>');
    console.log(WORKFLOW_MESSAGES.unmetDependenciesWarning);
    console.log(WORKFLOW_MESSAGES.missingDependencies(missing.join(', ')));
    console.log('</warning>');
    console.log();
  }

  // Task directive
  console.log('<task>');
  console.log(escapeEnvelopeTags(WORKFLOW_MESSAGES.createArtifactTask(artifactId, changeName)));
  console.log(escapeEnvelopeTags(description));
  console.log('</task>');
  console.log();

  // Project context (AI constraint - do not include in output)
  if (context) {
    console.log('<project_context>');
    console.log('<!-- This is background information for you. Do NOT include this in your output. -->');
    console.log(escapeEnvelopeTags(context));
    console.log('</project_context>');
    console.log();
  }

  // Rules (AI constraint - do not include in output)
  if (rules && rules.length > 0) {
    console.log('<rules>');
    console.log('<!-- These are constraints for you to follow. Do NOT include this in your output. -->');
    for (const rule of rules) {
      console.log(`- ${escapeEnvelopeTags(rule)}`);
    }
    console.log('</rules>');
    console.log();
  }

  // Dependencies (files to read for context)
  if (dependencies.length > 0) {
    console.log('<dependencies>');
    console.log(WORKFLOW_MESSAGES.readFilesForContext);
    console.log();
    for (const dep of dependencies) {
      // A dependency satisfied via skip_specs has no files by design: telling
      // the agent to read them (or calling them "done") would send it hunting
      // for spec files that must not exist.
      if (dep.skipped) {
        console.log(`<dependency id="${dep.id}" status="skipped">`);
        console.log(`  <description>${WORKFLOW_MESSAGES.skippedDependencyNoFiles}</description>`);
        console.log('</dependency>');
        continue;
      }
      const status = dep.done ? 'done' : 'missing';
      const fullPath = path.join(changeDir, dep.path);
      console.log(`<dependency id="${dep.id}" status="${status}">`);
      console.log(`  <path>${fullPath}</path>`);
      console.log(`  <description>${escapeEnvelopeTags(dep.description)}</description>`);
      console.log('</dependency>');
    }
    console.log('</dependencies>');
    console.log();
  }

  // Output location
  console.log('<output>');
  console.log(WORKFLOW_MESSAGES.writeTo(path.join(changeDir, outputPath)));
  console.log('</output>');
  console.log();

  // Instruction (guidance)
  if (instruction) {
    console.log('<instruction>');
    console.log(escapeEnvelopeTags(instruction.trim()));
    console.log('</instruction>');
    console.log();
  }

  // Template
  console.log('<template>');
  console.log('<!-- Use this as the structure for your output file. Fill in the sections. -->');
  console.log(escapeEnvelopeTags(template.trim()));
  console.log('</template>');
  console.log();

  // Success criteria placeholder
  console.log('<success_criteria>');
  console.log('<!-- To be defined in schema validation rules -->');
  console.log('</success_criteria>');
  console.log();

  // Unlocks
  if (unlocks.length > 0) {
    console.log('<unlocks>');
    console.log(WORKFLOW_MESSAGES.unlocksArtifacts(unlocks.join(', ')));
    console.log('</unlocks>');
    console.log();
  }

  // Closing tag
  console.log('</artifact>');
}

// -----------------------------------------------------------------------------
// Apply Instructions Command
// -----------------------------------------------------------------------------

/**
 * Turns parsed task lines into the listed task items.
 *
 * A checkbox with no text after it is left out of the list: this is work for an
 * agent to act on and tick off, and a bare `- [ ]` gives it nothing to match.
 * It still counts toward progress, which is taken from every parsed line, so
 * this list can be shorter than the totals beside it but never disagrees with
 * `openspec list` or archive about how much work is left. An empty list is also
 * what puts apply in its "nothing to work on" state, so a file of nothing but
 * text-less checkboxes asks to be rewritten instead of being called done.
 */
interface LocatedTask extends ParsedTask {
  sourcePath: string;
  line: number;
}

/** Acrescenta a localização (caminho e linha, base 1) sem mudar o parser de tarefas. */
function parseLocatedTasks(content: string, sourcePath: string): LocatedTask[] {
  return parseLocatedTaskLines(content).map((task) => ({ ...task, sourcePath }));
}

function toTaskItems(parsed: LocatedTask[]): TaskItem[] {
  const tasks: TaskItem[] = [];

  for (const task of parsed) {
    if (task.description.length === 0) continue;
    tasks.push({
      id: `${tasks.length + 1}`,
      description: task.description,
      done: task.done,
      sourcePath: task.sourcePath,
      line: task.line,
    });
  }

  return tasks;
}

export interface GenerateApplyInstructionsOptions {
  projectConfig?: ProjectConfig | null;
}

/**
 * Generates apply instructions for implementing tasks from a change.
 * Schema-aware: reads apply phase configuration from schema to determine
 * required artifacts, tracking file, and instruction.
 */
const ENVELOPE_TAGS = [
  'artifact',
  'dependencies',
  'dependency',
  'description',
  'instruction',
  'output',
  'path',
  'project_context',
  'rules',
  'success_criteria',
  'task',
  'template',
  'unlocks',
  'warning',
] as const;

const ENVELOPE_TAG = new RegExp(
  `<(/?)(${ENVELOPE_TAGS.join('|')})(\\s[^<>]*)?>`,
  'gi'
);

/** Neutralizes the envelope's own tags in repo-supplied text. */
export function escapeEnvelopeTags(value: string): string {
  return value.replace(
    ENVELOPE_TAG,
    (_match, slash: string, tag: string, attrs: string | undefined) =>
      `&lt;${slash}${tag}${attrs ?? ''}&gt;`
  );
}

/** Escapes attribute text printed inside an instruction envelope. */
export function escapeEnvelopeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function describeArtifactRemedy(
  changeName: string,
  artifactId?: string,
  options: { many?: boolean } = {}
): string {
  const target = artifactId ?? '<artifact>';
  return options.many
    ? WORKFLOW_MESSAGES.createEachArtifactWith(target, changeName)
    : WORKFLOW_MESSAGES.createArtifactWith(target, changeName);
}

function findArtifactIdFor(
  schema: { artifacts: { id: string; generates: string }[] },
  generates: string
): string | undefined {
  return schema.artifacts.find((artifact) => artifact.generates === generates)?.id;
}

/**
 * Everything still to build before apply can run, in build order.
 * Apply blocks on `apply.requires` alone, so that list stops at the first hop.
 * Walking `requires` names the whole chain (#834, #869).
 */
function collectMissingPrerequisites(input: {
  requiredArtifactIds: string[];
  schema: { artifacts: { id: string; requires: string[] }[] };
  buildOrder: string[];
  completed: Set<string>;
}): string[] {
  const { requiredArtifactIds, schema, buildOrder, completed } = input;
  const byId = new Map(schema.artifacts.map((artifact) => [artifact.id, artifact]));
  const missing = new Set<string>();
  const queue = [...requiredArtifactIds];
  const seen = new Set<string>(queue);

  while (queue.length > 0) {
    const id = queue.shift() as string;
    const artifact = byId.get(id);
    if (!artifact) continue;
    if (!completed.has(id)) missing.add(id);
    for (const dependency of artifact.requires) {
      if (seen.has(dependency)) continue;
      seen.add(dependency);
      queue.push(dependency);
    }
  }

  const order = new Map(buildOrder.map((id, index) => [id, index]));
  return [...missing].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
}

/**
 * Avisos que o apply reporta junto da instrução.
 *
 * O apply só exige `apply.requires`, então uma alteração cuja tasks foi
 * escrita antes dos specs parece pronta mesmo sem delta — o estado que
 * `openspec validate` rejeita. Bloquear aqui mudaria a política; nomear a
 * lacuna não muda, e impede que o apply seja a única superfície que libera
 * uma alteração que as outras recusam.
 *
 * Só é reportado depois que o apply passou do próprio portão. Um esquema sem
 * artefato que gere specs carrega `skip_specs` desde a criação, então isto
 * não dispara nele.
 */
async function collectApplyWarnings(input: {
  state: ApplyInstructions['state'];
  schema: { artifacts: { id: string; generates: string }[] };
  changeDir: string;
  changeName: string;
  skippedArtifacts?: Set<string>;
}): Promise<string[]> {
  const { state, schema, changeDir, changeName, skippedArtifacts } = input;
  if (state === 'blocked') return [];

  const specArtifacts = schema.artifacts.filter((artifact) =>
    isSpecsArtifactPath(artifact.generates)
  );
  if (specArtifacts.length === 0) return [];
  if (specArtifacts.some((artifact) => skippedArtifacts?.has(artifact.id))) return [];

  const warnings = (await findUnreadDeltaFiles(path.join(changeDir, 'specs'))).map((file) =>
    WORKFLOW_MESSAGES.unreadDeltaApplyWarning(changeName, file.path, file.expected)
  );
  const hasDeltas = specArtifacts.some(
    (artifact) => resolveArtifactOutputs(changeDir, artifact.generates).length > 0
  );
  if (hasDeltas) return warnings;

  const metadataPath = path.join(changeDir, METADATA_FILENAME);
  const specTarget = specArtifacts.length === 1 ? specArtifacts[0].id : '<artifact-id>';
  return [
    ...warnings,
    WORKFLOW_MESSAGES.noDeltaSpecsApplyWarning(changeName, specTarget, metadataPath),
  ];
}

export async function generateApplyInstructions(
  projectRoot: string,
  changeName: string,
  schemaName?: string,
  options: GenerateApplyInstructionsOptions = {}
): Promise<ApplyInstructions> {
  // loadChangeContext will auto-detect schema from metadata if not provided
  const context = loadChangeContext(projectRoot, changeName, schemaName, {
    projectConfig: options.projectConfig,
  });
  const changeDir = context.changeDir;

  // Get the full schema to access the apply phase configuration
  const schema = loadSchemaFromDir(context.schemaDir);
  const applyConfig = schema.apply;

  // Determine required artifacts and tracking file from schema
  // Fallback: if no apply block, require all artifacts
  const requiredArtifactIds = applyConfig?.requires ?? schema.artifacts.map((a) => a.id);
  const tracksFile = applyConfig?.tracks ?? null;
  const schemaInstruction = applyConfig?.instruction ?? null;
  const operationInputs = loadOperationInputs(
    combineSettings(context.preset, options.projectConfig ?? null),
    'apply'
  );

  // Check which required artifacts are missing. Artifacts the change skips
  // via skip_specs count as present - their files must not exist, and
  // status already reports them complete, so apply cannot block on them.
  const missingArtifacts: string[] = [];
  for (const artifactId of requiredArtifactIds) {
    if (context.skippedArtifacts?.has(artifactId)) {
      continue;
    }
    const artifact = schema.artifacts.find((a) => a.id === artifactId);
    if (artifact && resolveArtifactOutputs(changeDir, artifact.generates).length === 0) {
      missingArtifacts.push(artifactId);
    }
  }

  // Build context files from all existing artifacts in schema
  const contextFiles: Record<string, string[]> = {};
  for (const artifact of schema.artifacts) {
    const outputs = resolveArtifactOutputs(changeDir, artifact.generates);
    if (outputs.length > 0) {
      contextFiles[artifact.id] = outputs;
    }
  }

  // Cada arquivo concreto casado por apply.tracks. O caminho pode ser um glob
  // de um artefato com qualquer id; tratá-lo como um único arquivo literal
  // perde a evidência de tarefa de esquemas customizados válidos.
  let parsedTasks: LocatedTask[] = [];
  const unavailableTrackingFiles: Array<{ path: string; reason: string }> = [];
  let tracksFileExists = false;
  if (tracksFile) {
    const tracksPaths = resolveArtifactOutputs(changeDir, tracksFile);
    tracksFileExists = tracksPaths.length > 0;
    for (const tracksPath of tracksPaths) {
      try {
        const tasksContent = await fs.promises.readFile(tracksPath, 'utf-8');
        parsedTasks.push(...parseLocatedTasks(tasksContent, tracksPath));
      } catch (error) {
        const code = (error as NodeJS.ErrnoException)?.code;
        const message = error instanceof Error ? error.message : String(error);
        unavailableTrackingFiles.push({
          path: tracksPath,
          reason: code && !message.includes(code) ? `${code}: ${message}` : message,
        });
      }
    }
  }
  const tasks = toTaskItems(parsedTasks);

  // Calculate progress over every checkbox in the file, listed or not, so these
  // numbers match `openspec list` and archive's incomplete-task check.
  const total = parsedTasks.length;
  const complete = parsedTasks.filter((task) => task.done).length;
  const remaining = total - complete;

  const missingPrerequisites = collectMissingPrerequisites({
    requiredArtifactIds: [...requiredArtifactIds],
    schema,
    buildOrder: context.graph.getBuildOrder(),
    completed: context.completed,
  });

  // Determine state and instruction
  let state: ApplyInstructions['state'];
  let instruction: string;

  if (missingArtifacts.length > 0) {
    state = 'blocked';
    const chain =
      missingPrerequisites.length > missingArtifacts.length
        ? `\n${WORKFLOW_MESSAGES.notCreatedYetInBuildOrder(missingPrerequisites.join(', '))}`
        : '';
    instruction =
      `${WORKFLOW_MESSAGES.cannotApplyMissingArtifacts(missingArtifacts.join(', '))}${chain}` +
      `\n${describeArtifactRemedy(
        changeName,
        missingPrerequisites.length === 1 ? missingPrerequisites[0] : undefined,
        { many: missingPrerequisites.length > 1 }
      )}`;
  } else if (tracksFile && !tracksFileExists) {
    // Tracking file configured but doesn't exist yet
    const tracksFilename = path.basename(tracksFile);
    state = 'blocked';
    instruction = WORKFLOW_MESSAGES.missingTrackingFile(
      tracksFilename,
      describeArtifactRemedy(changeName, findArtifactIdFor(schema, tracksFile))
    );
  } else if (tracksFile && unavailableTrackingFiles.length > 0 && tasks.length === 0) {
    state = 'blocked';
    instruction = WORKFLOW_MESSAGES.noReadableTaskDescriptions;
  } else if (tracksFile && tracksFileExists && tasks.length === 0) {
    // Tracking file exists but lists nothing an agent can work on: either no
    // checkboxes at all, or only checkboxes with no text after them.
    const tracksFilename = path.basename(tracksFile);
    state = 'blocked';
    instruction = WORKFLOW_MESSAGES.trackingFileNoTasks(
      tracksFilename,
      describeArtifactRemedy(changeName, findArtifactIdFor(schema, tracksFile))
    );
  } else if (
    tracksFile &&
    unavailableTrackingFiles.length === 0 &&
    remaining === 0 &&
    total > 0
  ) {
    state = 'all_done';
    instruction = WORKFLOW_MESSAGES.allTasksComplete;
  } else if (!tracksFile) {
    // No tracking file configured in schema - ready to apply
    state = 'ready';
    instruction = schemaInstruction?.trim() ?? WORKFLOW_MESSAGES.allArtifactsCompleteProceed;
  } else {
    state = 'ready';
    instruction = schemaInstruction?.trim() ?? WORKFLOW_MESSAGES.readContextAndWorkTasks;
  }

  if (unavailableTrackingFiles.length > 0) {
    const unavailableDetails = unavailableTrackingFiles
      .map((file) => `- ${file.path}: ${file.reason}`)
      .join('\n');
    instruction += `\n${WORKFLOW_MESSAGES.taskCompletionNotVerified(unavailableDetails)}`;
  }

  const warnings = [
    ...(context.warnings ?? []),
    ...(await collectApplyWarnings({
      state,
      schema,
      changeDir,
      changeName,
      skippedArtifacts: context.skippedArtifacts,
    })),
  ];

  return {
    changeName,
    changeDir,
    schemaName: context.schemaName,
    ...(context.preset ? { preset: context.preset.name } : {}),
    contextFiles,
    progress: { total, complete, remaining },
    tasks,
    taskTrackingConfigured: tracksFile !== null,
    ...(unavailableTrackingFiles.length > 0 ? { unavailableTrackingFiles } : {}),
    state,
    missingArtifacts: missingArtifacts.length > 0 ? missingArtifacts : undefined,
    ...(missingPrerequisites.length > 0 ? { missingPrerequisites } : {}),
    ...(warnings.length > 0 ? { warnings } : {}),
    instruction,
    ...operationInputs,
  };
}

export async function applyInstructionsCommand(options: ApplyInstructionsOptions): Promise<void> {
  let spinner: Ora | undefined;
  if (!options.json) {
    const { default: ora } = await import('ora');
    spinner = ora(WORKFLOW_MESSAGES.generatingApplyInstructions).start();
  }

  try {
    const projectRoot = FileSystemUtils.canonicalProjectRoot();
    await prepareProjectPresets(projectRoot, { json: options.json });
    const changeName = await validateChangeExists(options.change, projectRoot);

    // Validate schema if explicitly provided
    if (options.schema) {
      validateSchemaExists(options.schema, projectRoot);
    }

    // One parsed config snapshot supplies schema fallback, context, and
    // operation guidance for this command.
    const projectConfig = readProjectConfig(projectRoot);
    const preset = loadChangePreset(
      path.join(projectRoot, 'openspec', 'changes', changeName),
      projectRoot
    );

    // generateApplyInstructions uses loadChangeContext which auto-detects schema
    const instructions: ApplyInstructions = {
      ...(await generateApplyInstructions(projectRoot, changeName, options.schema, {
        projectConfig,
      })),
      ...loadOperationLifecycle(projectRoot, 'apply', preset),
    };

    spinner?.stop();

    if (options.json) {
      console.log(JSON.stringify(instructions, null, 2));
      return;
    }

    printApplyInstructionsText(instructions);
  } catch (error) {
    spinner?.stop();
    throw error;
  }
}

export function printApplyInstructionsText(instructions: ApplyInstructions): void {
  const { changeName, schemaName, contextFiles, progress, tasks, state, missingArtifacts, warnings, instruction } = instructions;

  console.log(WORKFLOW_MESSAGES.applyTitle(changeName));
  console.log(WORKFLOW_MESSAGES.schemaLabel(schemaName));
  if (instructions.preset) {
    console.log(WORKFLOW_MESSAGES.presetLabel(instructions.preset));
  }
  console.log();

  // Warning for blocked state
  if (state === 'blocked' && missingArtifacts) {
    console.log(WORKFLOW_MESSAGES.blockedTitle);
    console.log();
    console.log(WORKFLOW_MESSAGES.missingArtifactsLabel(missingArtifacts.join(', ')));
    console.log(WORKFLOW_MESSAGES.createMissingFirst);
    console.log();
  }

  if (warnings && warnings.length > 0) {
    console.log(WORKFLOW_MESSAGES.applyWarningsTitle);
    console.log();
    for (const warning of warnings) {
      console.log(`- ${warning}`);
    }
    console.log();
  }

  // Context files (dynamically from schema)
  const contextFileEntries = Object.entries(contextFiles);
  if (contextFileEntries.length > 0) {
    console.log(WORKFLOW_MESSAGES.contextFilesTitle);
    for (const [artifactId, filePaths] of contextFileEntries) {
      for (const filePath of filePaths) {
        console.log(`- ${artifactId}: ${filePath}`);
      }
    }
    console.log();
  }

  // Progress (only show if we have tracking)
  if (progress.total > 0 || tasks.length > 0) {
    console.log(WORKFLOW_MESSAGES.progressTitle);
    if (state === 'all_done') {
      console.log(WORKFLOW_MESSAGES.progressCompleteWithCheck(progress.complete, progress.total));
    } else {
      console.log(WORKFLOW_MESSAGES.progressComplete(progress.complete, progress.total));
    }
    console.log();
  }

  // Tasks
  if (tasks.length > 0) {
    console.log(WORKFLOW_MESSAGES.tasksTitle);
    for (const task of tasks) {
      const checkbox = task.done ? '[x]' : '[ ]';
      console.log(`- ${checkbox} ${task.description}`);
    }
    console.log();
  }

  // Instruction
  console.log(WORKFLOW_MESSAGES.instructionTitle);
  console.log(instruction);
  console.log();

  printOperationInputsText(instructions);
  printLifecycleText(instructions);
}

// -----------------------------------------------------------------------------
// Archive Instructions Command
// -----------------------------------------------------------------------------

/**
 * Builds the read-only runtime inputs for archiving a change: the project
 * context and the archive operation guidance from an already-read config.
 */
/** Names the preset in use, on a line of its own. */
function printPresetLine({ preset }: { preset?: string }): void {
  if (preset) {
    console.log(WORKFLOW_MESSAGES.presetLabel(preset));
    console.log();
  }
}

export function generateArchiveInstructions(
  changeName: string,
  projectConfig: ProjectConfig | null,
  preset?: Preset
): ArchiveInstructions {
  return {
    changeName,
    ...(preset ? { preset: preset.name } : {}),
    ...loadOperationInputs(combineSettings(preset, projectConfig), 'archive'),
  };
}

export async function archiveInstructionsCommand(options: ArchiveInstructionsOptions): Promise<void> {
  let spinner: Ora | undefined;
  if (!options.json) {
    const { default: ora } = await import('ora');
    spinner = ora(WORKFLOW_MESSAGES.generatingArchiveInputs).start();
  }

  try {
    const projectRoot = FileSystemUtils.canonicalProjectRoot();
    await prepareProjectPresets(projectRoot, { json: options.json });
    const changeName = await validateChangeExists(options.change, projectRoot);

    const preset = loadChangePreset(
      path.join(projectRoot, 'openspec', 'changes', changeName),
      projectRoot
    );
    const projectConfig = readProjectConfig(projectRoot);
    const instructions: ArchiveInstructions = {
      ...generateArchiveInstructions(changeName, projectConfig, preset),
      ...loadOperationLifecycle(projectRoot, 'archive', preset),
    };

    spinner?.stop();

    if (options.json) {
      console.log(JSON.stringify(instructions, null, 2));
      return;
    }

    printArchiveInstructionsText(instructions);
  } catch (error) {
    spinner?.stop();
    throw error;
  }
}

export function printArchiveInstructionsText(instructions: ArchiveInstructions): void {
  console.log(WORKFLOW_MESSAGES.archiveInputsTitle(instructions.changeName));
  console.log();
  printPresetLine(instructions);
  printOperationInputsText(instructions);
  printLifecycleText(instructions);
}

/**
 * `openspec instructions create`: inputs for creating a new change. Needs no
 * change, only the project root's context and Create lifecycle actions.
 */
export async function createInstructionsCommand(
  options: Omit<InstructionsOptions, 'change'>
): Promise<void> {
  const projectRoot = FileSystemUtils.canonicalProjectRoot();
  if (!hasLocalOpenSpecRoot(projectRoot)) {
    const status = [buildNoOpenSpecRootStatus()];
    if (options.json) {
      console.log(JSON.stringify({ root: null, status }, null, 2));
    } else {
      console.error(`Erro: ${status[0].message}`);
      console.error(WORKFLOW_MESSAGES.lifecycleFixLine(status[0].fix));
    }
    process.exitCode = 1;
    return;
  }

  let preset: Preset | undefined;
  try {
    await prepareProjectPresets(projectRoot, { json: options.json });
    preset = choosePresetForNewChange(options, projectRoot);
    if (options.schema) {
      validateSchemaExists(options.schema, projectRoot);
    }
  } catch (error) {
    if (!options.json) {
      throw error;
    }
    if (isPresetError(error)) {
      emitPresetFailure(true, { root: { path: projectRoot } }, error);
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    console.log(
      JSON.stringify(
        {
          root: { path: projectRoot },
          status: [{ severity: 'error', code: 'change_error', message }],
        },
        null,
        2
      )
    );
    process.exitCode = 1;
    return;
  }

  // Create has no operation guidance; it shares only the project context.
  const context = combineSettings(preset, readProjectConfig(projectRoot))?.context;
  const instructions: CreateInstructions = {
    ...(preset ? { preset: preset.name } : {}),
    ...(context !== undefined && context.trim().length > 0 ? { context } : {}),
    ...loadOperationLifecycle(projectRoot, 'create', preset),
  };

  if (options.json) {
    console.log(JSON.stringify({ ...instructions, root: { path: projectRoot } }, null, 2));
    return;
  }

  console.log(WORKFLOW_MESSAGES.createInputsTitle);
  console.log();
  printPresetLine(instructions);
  printOperationInputsText(instructions);
  printLifecycleText(instructions);
}

function printLifecycleText(fields: OperationLifecycleFields): void {
  if (fields.lifecycleError) {
    console.log(WORKFLOW_MESSAGES.lifecycleConfigErrorTitle);
    for (const issue of fields.lifecycleError.issues) {
      console.log(`- ${issue}`);
    }
    console.log(WORKFLOW_MESSAGES.lifecycleFixLine(fields.lifecycleError.fix));
    console.log();
    return;
  }
  if (!fields.lifecycle) {
    return;
  }
  console.log(WORKFLOW_MESSAGES.lifecycleActionsTitle);
  for (const checkpoint of ['before', 'completed'] as const) {
    for (const action of fields.lifecycle[checkpoint] ?? []) {
      console.log(`- ${checkpoint}: ${action.id} (${action.mode}): ${sanitizeInline(action.title, Infinity)}`);
      if (action.description) {
        console.log(`  ${sanitizeInline(action.description, Infinity)}`);
      }
      for (const line of action.instructions.split('\n')) {
        console.log(`  | ${line}`);
      }
    }
  }
  console.log();
  console.log(fields.lifecycle.handling);
  console.log();
}

function printOperationInputsText(inputs: {
  context?: string;
  operationGuidance?: string[];
}): void {
  if (inputs.context) {
    console.log(WORKFLOW_MESSAGES.projectContextTitle);
    console.log(inputs.context);
    console.log();
  }

  if (inputs.operationGuidance && inputs.operationGuidance.length > 0) {
    console.log(WORKFLOW_MESSAGES.operationGuidanceTitle);
    for (const guidance of inputs.operationGuidance) {
      console.log(`- ${guidance.replace(/\s*\n\s*/g, ' ')}`);
    }
    console.log();
  }

  if (!inputs.context && !inputs.operationGuidance) {
    console.log(WORKFLOW_MESSAGES.noOperationInputs);
  }
}
