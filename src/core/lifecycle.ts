/**
 * Lifecycle actions: named agent instructions a project attaches to workflow
 * hooks under `lifecycle:` in openspec/config.yaml.
 *
 * BR-OpenSpec only resolves which actions are configured for a hook. It runs
 * nothing: the calling agent or orchestrator handles each action itself.
 *
 * The reader here is strict on purpose (unknown keys fail closed), and it is
 * separate from the forgiving `readProjectConfig`, so an invalid `lifecycle:`
 * block never affects commands that do not use it.
 */

import { readFileSync, statSync } from 'fs';
import path from 'path';
import { isMap, isScalar, isSeq, parseDocument } from 'yaml';

import { isKebabId } from './id.js';
import { OPENSPEC_DIR_NAME } from './project-dir.js';
import { resolveConfigFilePath, topLevelLifecyclePairs } from './project-config.js';
import { LIFECYCLE_MESSAGES, WORKFLOW_MESSAGES } from '../messages/index.js';
import { shownPath, withUpdateStep, type Preset } from './presets/preset.js';
import { loadLinkedPresets } from './presets/project.js';

/** The built-in hooks BR-OpenSpec's own skills invoke. Tracked by name. */
export const LIFECYCLE_HOOKS = [
  'change.create.before',
  'change.create.completed',
  'change.apply.before',
  'change.apply.completed',
  'change.archive.before',
  'change.archive.completed',
] as const;

export const LIFECYCLE_MODES = ['suggest', 'auto'] as const;
export type LifecycleMode = (typeof LIFECYCLE_MODES)[number];

const CUSTOM_HOOK_PREFIX = 'custom.';
const LIFECYCLE_KEYS = ['actions', 'triggers'];
const ACTION_KEYS = ['instructions', 'title', 'description'];
const TRIGGER_KEYS = ['on', 'action', 'mode'];

export interface LifecycleActionConfig {
  instructions: string;
  title?: string;
  description?: string;
}

export interface LifecycleTriggerConfig {
  on: string;
  action: string;
  mode: LifecycleMode;
}

export interface LifecycleConfig {
  actions: Record<string, LifecycleActionConfig>;
  triggers: LifecycleTriggerConfig[];
}

/** One resolved action, as callers receive it. */
export interface LifecycleActionItem {
  id: string;
  mode: LifecycleMode;
  title: string;
  description?: string;
  instructions: string;
}

export type LifecycleConfigRead =
  | { status: 'unconfigured' }
  | { status: 'ok'; config: LifecycleConfig; filePath: string }
  | { status: 'invalid'; issues: string[]; filePath: string; fix?: string };

/** The `lifecycleError` payload attached to instruction reads. */
export interface LifecycleError {
  message: string;
  issues: string[];
  fix: string;
}

export interface RootStatusEntry {
  severity: 'error';
  code: 'no_openspec_root';
  message: string;
  target: 'openspec.root';
  fix: string;
}

/**
 * Checks whether `<projectRoot>/openspec` exists as a directory.
 * Used by `instructions create` and `list --json` to report missing roots
 * instead of silently creating files or returning an empty list.
 */
export function hasLocalOpenSpecRoot(projectRoot: string): boolean {
  try {
    return statSync(path.join(projectRoot, OPENSPEC_DIR_NAME)).isDirectory();
  } catch {
    return false;
  }
}

export function buildNoOpenSpecRootStatus(): RootStatusEntry {
  return {
    severity: 'error',
    code: 'no_openspec_root',
    message: WORKFLOW_MESSAGES.noOpenSpecRootMessage,
    target: 'openspec.root',
    fix: WORKFLOW_MESSAGES.noOpenSpecRootFix,
  };
}

/**
 * Returns a problem description for a hook name, or null when it is valid.
 * Valid names are the built-in hooks and `custom.<segment>(.<segment>)*`
 * with kebab-case segments.
 */
export function lifecycleHookProblem(hook: string): string | null {
  if ((LIFECYCLE_HOOKS as readonly string[]).includes(hook)) {
    return null;
  }
  if (hook.startsWith(CUSTOM_HOOK_PREFIX)) {
    const segments = hook.slice(CUSTOM_HOOK_PREFIX.length).split('.');
    if (segments.every((segment) => isKebabId(segment))) {
      return null;
    }
    return LIFECYCLE_MESSAGES.invalidCustomHook(hook);
  }
  return LIFECYCLE_MESSAGES.unknownHook(hook, LIFECYCLE_HOOKS.join(', '));
}

/**
 * Strict reader for the `lifecycle:` block of one project's config file.
 * A file without `lifecycle:` (or no file at all) is unconfigured.
 */
export function readLifecycleConfig(projectRoot: string): LifecycleConfigRead {
  const filePath = resolveConfigFilePath(projectRoot);
  return filePath === null ? { status: 'unconfigured' } : readLifecycleFile(filePath);
}

/** Strict reader for the `lifecycle:` block of a config or preset file. */
function readLifecycleFile(filePath: string): LifecycleConfigRead {

  let doc;
  try {
    doc = parseDocument(readFileSync(filePath, 'utf-8'), { uniqueKeys: false });
  } catch (error) {
    return {
      status: 'invalid',
      issues: [
        LIFECYCLE_MESSAGES.couldNotReadConfig(
          filePath,
          error instanceof Error ? error.message : String(error)
        ),
      ],
      filePath,
    };
  }
  if (doc.errors.length > 0) {
    return {
      status: 'invalid',
      issues: [
        LIFECYCLE_MESSAGES.couldNotParseConfig(
          filePath,
          doc.errors[0].message.split('\n')[0]
        ),
      ],
      filePath,
    };
  }

  const lifecyclePairs = topLevelLifecyclePairs(doc);
  if (lifecyclePairs.length === 0) {
    return { status: 'unconfigured' };
  }
  if (lifecyclePairs.length > 1) {
    return {
      status: 'invalid',
      issues: [LIFECYCLE_MESSAGES.duplicateTopLevelLifecycle(filePath)],
      filePath,
    };
  }

  let raw: Record<string, unknown>;
  try {
    raw = doc.toJS() as Record<string, unknown>;
  } catch (error) {
    // Unresolved aliases and alias bombs only fail here, not at parse time.
    return {
      status: 'invalid',
      issues: [
        LIFECYCLE_MESSAGES.couldNotLoadConfig(
          filePath,
          error instanceof Error ? error.message.split('\n')[0] : String(error)
        ),
      ],
      filePath,
    };
  }

  const issues: string[] = [];
  collectDuplicateKeys(lifecyclePairs[0].value, 'lifecycle', issues);

  const lifecycle = raw.lifecycle;
  let config: LifecycleConfig = { actions: Object.create(null), triggers: [] };
  if (lifecycle !== null && !isPlainObject(lifecycle)) {
    issues.push(LIFECYCLE_MESSAGES.lifecycleMustBeMapping);
  } else if (isPlainObject(lifecycle)) {
    const extra = unknownKeys(lifecycle, LIFECYCLE_KEYS);
    if (extra.length > 0) {
      issues.push(
        LIFECYCLE_MESSAGES.unknownKeys('lifecycle', extra.join(', '), LIFECYCLE_KEYS.join(', '))
      );
    }
    const actions = validateActions(lifecycle.actions, issues);
    const triggers = validateTriggers(lifecycle.triggers, new Set(Object.keys(actions)), issues);
    config = { actions, triggers };
  }

  return issues.length > 0
    ? { status: 'invalid', issues, filePath }
    : { status: 'ok', config, filePath };
}

/** Strict reader for the `lifecycle:` block of a preset. */
export function readPresetLifecycle(preset: Preset): LifecycleConfigRead {
  const { collection } = preset;
  const read = readLifecycleFile(preset.filePath);
  if (read.status === 'unconfigured' || !collection.downloaded) {
    return read;
  }
  const filePath = shownPath(preset.filePath, collection);
  return read.status === 'ok'
    ? { ...read, filePath }
    : {
        ...read,
        filePath,
        fix: withUpdateStep(LIFECYCLE_MESSAGES.invalidLifecycleConfigFix(filePath), collection),
      };
}

/**
 * Lifecycle config for a change that uses a preset: the preset's actions and
 * triggers, followed by the project's.
 *
 * @param read - The preset's lifecycle config
 */
export function combineLifecycleConfigs(
  preset: Preset,
  read: LifecycleConfigRead,
  project: LifecycleConfigRead
): LifecycleConfigRead {
  if (read.status === 'invalid' || project.status === 'unconfigured') {
    return read;
  }
  if (project.status === 'invalid' || read.status === 'unconfigured') {
    return project;
  }

  const shared = Object.keys(read.config.actions).filter((id) => id in project.config.actions);
  if (shared.length > 0) {
    const names = shared.map((id) => `'${id}'`).join(', ');
    return {
      status: 'invalid',
      issues: shared.map((id) =>
        LIFECYCLE_MESSAGES.actionInBothFiles(id, read.filePath, project.filePath)
      ),
      filePath: project.filePath,
      fix: LIFECYCLE_MESSAGES.renameOrRemoveAction(
        names,
        read.filePath,
        project.filePath,
        preset.collection.downloaded
      ),
    };
  }
  return {
    status: 'ok',
    config: {
      actions: Object.assign(Object.create(null), read.config.actions, project.config.actions),
      triggers: [...read.config.triggers, ...project.config.triggers],
    },
    filePath: project.filePath,
  };
}

/**
 * Checks the lifecycle config of a project and every preset it links. Returns
 * the problems it finds, or null if there's no lifecycle config to check.
 */
export function checkLifecycleConfigs(projectRoot: string): string[] | null {
  const project = readLifecycleConfig(projectRoot);
  const issues = project.status === 'invalid' ? [...project.issues] : [];
  let configured = project.status !== 'unconfigured';

  for (const preset of loadLinkedPresets(projectRoot)) {
    const read = readPresetLifecycle(preset);
    configured ||= read.status !== 'unconfigured';
    const combined = project.status === 'ok' ? combineLifecycleConfigs(preset, read, project) : read;
    if (read.status === 'invalid') {
      issues.push(
        ...read.issues.map((issue) =>
          LIFECYCLE_MESSAGES.presetIssuePrefix(preset.name, read.filePath, issue)
        )
      );
    } else if (combined.status === 'invalid') {
      issues.push(...combined.issues);
    }
  }
  return configured ? issues : null;
}

/** Actions configured for one hook, in trigger order. Empty when none match. */
export function resolveLifecycleActions(
  config: LifecycleConfig,
  hook: string
): LifecycleActionItem[] {
  return config.triggers
    .filter((trigger) => trigger.on === hook)
    .map((trigger) => {
      const action = config.actions[trigger.action];
      return {
        id: trigger.action,
        mode: trigger.mode,
        title: action.title ?? trigger.action,
        ...(action.description !== undefined ? { description: action.description } : {}),
        instructions: action.instructions,
      };
    });
}

export function toLifecycleError(
  read: Extract<LifecycleConfigRead, { status: 'invalid' }>
): LifecycleError {
  return {
    message: LIFECYCLE_MESSAGES.invalidLifecycleConfigMessage(read.filePath, read.issues.length),
    issues: read.issues,
    fix: read.fix ?? LIFECYCLE_MESSAGES.invalidLifecycleConfigFix(read.filePath),
  };
}

// -----------------------------------------------------------------------------
// Delivery on built-in operation reads (openspec instructions <operation>)
// -----------------------------------------------------------------------------

export type LifecycleOperation = 'create' | 'apply' | 'archive';
const CHECKPOINTS = ['before', 'completed'] as const;

export interface OperationLifecycle {
  before?: LifecycleActionItem[];
  completed?: LifecycleActionItem[];
  handling: string;
}

export interface OperationLifecycleFields {
  lifecycle?: OperationLifecycle;
  lifecycleError?: LifecycleError;
}

function describeHandling(
  operation: LifecycleOperation,
  { before, completed }: Omit<OperationLifecycle, 'handling'>
): string {
  const parts: string[] = [];
  if (before) {
    parts.push(LIFECYCLE_MESSAGES.handlingBefore);
  }
  if (completed) {
    parts.push(
      operation === 'create'
        ? LIFECYCLE_MESSAGES.handlingCompletedCreate
        : LIFECYCLE_MESSAGES.handlingCompletedOther
    );
  }
  parts.push(LIFECYCLE_MESSAGES.handlingKeepOrder);
  const modes = new Set([...(before ?? []), ...(completed ?? [])].map((action) => action.mode));
  if (modes.has('suggest')) {
    parts.push(LIFECYCLE_MESSAGES.handlingSuggest);
  }
  if (modes.has('auto')) {
    parts.push(LIFECYCLE_MESSAGES.handlingAuto);
  }
  return parts.join(' ');
}

/**
 * The optional `lifecycle` / `lifecycleError` fields for an operation read
 * against a project root. Both are omitted when no trigger matches the
 * operation's hooks.
 */
export function loadOperationLifecycle(
  projectRoot: string,
  operation: LifecycleOperation,
  preset?: Preset
): OperationLifecycleFields {
  const project = readLifecycleConfig(projectRoot);
  const read = preset
    ? combineLifecycleConfigs(preset, readPresetLifecycle(preset), project)
    : project;
  if (read.status === 'unconfigured') {
    return {};
  }
  if (read.status === 'invalid') {
    return { lifecycleError: toLifecycleError(read) };
  }

  const lifecycle: Omit<OperationLifecycle, 'handling'> = {};
  for (const checkpoint of CHECKPOINTS) {
    const actions = resolveLifecycleActions(read.config, `change.${operation}.${checkpoint}`);
    if (actions.length > 0) {
      lifecycle[checkpoint] = actions;
    }
  }
  if (Object.keys(lifecycle).length === 0) {
    return {};
  }
  return { lifecycle: { ...lifecycle, handling: describeHandling(operation, lifecycle) } };
}

// -----------------------------------------------------------------------------
// Validation helpers
// -----------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function unknownKeys(value: Record<string, unknown>, allowed: string[]): string[] {
  return Object.keys(value).filter((key) => !allowed.includes(key));
}

/** Names every key that appears twice in one mapping inside `node`. */
function collectDuplicateKeys(node: unknown, at: string, issues: string[]): void {
  if (isMap(node)) {
    const seen = new Set<string>();
    for (const pair of node.items) {
      const key = isScalar(pair.key) ? String(pair.key.value) : String(pair.key);
      if (seen.has(key)) {
        issues.push(
          at === 'lifecycle.actions'
            ? LIFECYCLE_MESSAGES.duplicateActionId(key)
            : LIFECYCLE_MESSAGES.duplicateKey(key, at)
        );
      }
      seen.add(key);
      collectDuplicateKeys(pair.value, `${at}.${key}`, issues);
    }
  } else if (isSeq(node)) {
    node.items.forEach((item, index) => collectDuplicateKeys(item, `${at}[${index}]`, issues));
  }
}

function validateActions(raw: unknown, issues: string[]): Record<string, LifecycleActionConfig> {
  const actions: Record<string, LifecycleActionConfig> = Object.create(null);
  if (raw === undefined || raw === null) {
    return actions;
  }
  if (!isPlainObject(raw)) {
    issues.push(LIFECYCLE_MESSAGES.actionsMustBeMapping);
    return actions;
  }

  for (const [id, value] of Object.entries(raw)) {
    const at = `lifecycle.actions.${id}`;
    if (!isKebabId(id)) {
      issues.push(LIFECYCLE_MESSAGES.invalidActionId(id));
    }
    if (!isPlainObject(value)) {
      issues.push(LIFECYCLE_MESSAGES.actionMustBeMapping(at));
      continue;
    }
    const extra = unknownKeys(value, ACTION_KEYS);
    if (extra.length > 0) {
      issues.push(
        LIFECYCLE_MESSAGES.unknownKeys(at, extra.join(', '), ACTION_KEYS.join(', '))
      );
    }
    const { instructions, title, description } = value;
    if (typeof instructions !== 'string' || instructions.trim().length === 0) {
      issues.push(LIFECYCLE_MESSAGES.instructionsRequired(at));
    }
    for (const [field, fieldValue] of [['title', title], ['description', description]] as const) {
      if (fieldValue !== undefined && (typeof fieldValue !== 'string' || fieldValue.trim().length === 0)) {
        issues.push(LIFECYCLE_MESSAGES.optionalFieldNonEmpty(at, field));
      }
    }
    if (typeof instructions === 'string') {
      actions[id] = {
        instructions: instructions.trim(),
        ...(typeof title === 'string' && title.trim() ? { title: title.trim() } : {}),
        ...(typeof description === 'string' && description.trim()
          ? { description: description.trim() }
          : {}),
      };
    }
  }
  return actions;
}

function validateTriggers(
  raw: unknown,
  actionIds: Set<string>,
  issues: string[]
): LifecycleTriggerConfig[] {
  const triggers: LifecycleTriggerConfig[] = [];
  if (raw === undefined || raw === null) {
    return triggers;
  }
  if (!Array.isArray(raw)) {
    issues.push(LIFECYCLE_MESSAGES.triggersMustBeList);
    return triggers;
  }

  const seenPairs = new Set<string>();
  raw.forEach((value, index) => {
    const at = `lifecycle.triggers[${index}]`;
    if (!isPlainObject(value)) {
      issues.push(LIFECYCLE_MESSAGES.triggerMustBeMapping(at));
      return;
    }
    if ('policy' in value) {
      issues.push(LIFECYCLE_MESSAGES.triggerPolicyUnsupported(at));
    }
    const extra = unknownKeys(value, TRIGGER_KEYS).filter((key) => key !== 'policy');
    if (extra.length > 0) {
      issues.push(
        LIFECYCLE_MESSAGES.unknownKeys(at, extra.join(', '), TRIGGER_KEYS.join(', '))
      );
    }

    const { on, action, mode } = value;
    let valid = true;
    if (typeof on !== 'string') {
      issues.push(LIFECYCLE_MESSAGES.triggerOnRequired(at));
      valid = false;
    } else {
      const problem = lifecycleHookProblem(on);
      if (problem) {
        issues.push(`${at}.on: ${problem}`);
        valid = false;
      }
    }
    if (typeof action !== 'string') {
      issues.push(LIFECYCLE_MESSAGES.triggerActionRequired(at));
      valid = false;
    } else if (!actionIds.has(action)) {
      issues.push(LIFECYCLE_MESSAGES.triggerActionNotFound(at, action));
      valid = false;
    }
    if (typeof mode !== 'string' || !(LIFECYCLE_MODES as readonly string[]).includes(mode)) {
      issues.push(
        mode === undefined
          ? LIFECYCLE_MESSAGES.triggerModeRequired(at)
          : LIFECYCLE_MESSAGES.triggerModeUnsupported(at, String(mode))
      );
      valid = false;
    }
    if (!valid) {
      return;
    }

    const pair = `${on}\u0000${action}`;
    if (seenPairs.has(pair)) {
      issues.push(LIFECYCLE_MESSAGES.triggerDuplicatePair(at, action as string, on as string));
      return;
    }
    seenPairs.add(pair);
    triggers.push({ on: on as string, action: action as string, mode: mode as LifecycleMode });
  });
  return triggers;
}
