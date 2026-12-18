import {
  combineLifecycleConfigs,
  lifecycleHookProblem,
  readLifecycleConfig,
  readPresetLifecycle,
  resolveLifecycleActions,
  toLifecycleError,
  type LifecycleActionItem,
  type LifecycleConfig,
  type LifecycleConfigRead,
  type LifecycleError,
} from '../core/lifecycle.js';
import { emitPresetFailure, isPresetError } from '../core/presets/errors.js';
import {
  linkedPresetNames,
  loadLinkedPresets,
  prepareProjectPresets,
} from '../core/presets/project.js';
import { FileSystemUtils } from '../utils/file-system.js';
import { LIFECYCLE_MESSAGES } from '../messages/index.js';

export interface LifecycleActionsOptions {
  at?: string;
  json?: boolean;
}

interface StatusEntry {
  severity: 'error';
  code: string;
  message: string;
  target: string;
  fix: string;
}

function fail(options: LifecycleActionsOptions, status: StatusEntry[]): void {
  if (options.json) {
    const payload = options.at !== undefined ? { hook: options.at, status } : { status };
    console.log(JSON.stringify(payload, null, 2));
  } else {
    for (const entry of status) {
      console.error(LIFECYCLE_MESSAGES.errorLine(entry.message));
    }
    console.error(LIFECYCLE_MESSAGES.fixLine(status[0].fix));
  }
  process.exitCode = 1;
}

function printAction(action: LifecycleActionItem, index: number, withInstructions: boolean): void {
  console.log(`  ${index + 1}. ${action.id} (${action.mode}): ${action.title}`);
  if (action.description) {
    console.log(`     ${action.description}`);
  }
  if (withInstructions) {
    for (const line of action.instructions.split('\n')) {
      console.log(`     | ${line}`);
    }
  }
}

interface HookActions {
  hook: string;
  actions: LifecycleActionItem[];
}

interface PresetActions {
  name: string;
  hooks: HookActions[];
  error?: LifecycleError;
}

/** Hooks in the order their first trigger appears; actions in trigger order. */
function listHooks(config: LifecycleConfig): HookActions[] {
  return [...new Set(config.triggers.map((trigger) => trigger.on))].map((hook) => ({
    hook,
    actions: resolveLifecycleActions(config, hook),
  }));
}

/**
 * The actions of each linked preset, in the order they're linked. A preset
 * whose actions can't be used has an error instead, and one with none is left out.
 */
function listPresetActions(projectRoot: string, project: LifecycleConfigRead): PresetActions[] {
  return loadLinkedPresets(projectRoot).flatMap((preset): PresetActions[] => {
    const read = readPresetLifecycle(preset);
    const { name } = preset;
    if (read.status === 'unconfigured') {
      return [];
    }
    const combined = combineLifecycleConfigs(preset, read, project);
    if (combined.status === 'invalid') {
      return [{ name, hooks: [], error: toLifecycleError(combined) }];
    }
    const hooks = read.status === 'ok' ? listHooks(read.config) : [];
    return hooks.length > 0 ? [{ name, hooks }] : [];
  });
}

function printPresetActions(presets: PresetActions[], atHook: boolean): void {
  for (const { name, hooks, error } of presets) {
    console.log();
    console.log(LIFECYCLE_MESSAGES.presetHeader(name));
    if (error) {
      for (const issue of error.issues) {
        console.log(LIFECYCLE_MESSAGES.presetErrorLine(issue));
      }
      console.log(LIFECYCLE_MESSAGES.presetFixLine(error.fix));
    }
    for (const { hook, actions } of hooks) {
      if (!atHook) {
        console.log();
        console.log(hook);
      }
      actions.forEach((action, index) => printAction(action, index, atHook));
    }
  }
}

/**
 * `openspec lifecycle actions [--at <hook>]`: read-only lookup of the actions
 * configured for each hook. Runs nothing and launches no agent.
 */
export async function lifecycleActionsCommand(options: LifecycleActionsOptions): Promise<void> {
  if (options.at !== undefined) {
    const problem = lifecycleHookProblem(options.at);
    if (problem) {
      fail(options, [
        {
          severity: 'error',
          code: 'invalid_lifecycle_hook',
          message: problem,
          target: 'hook',
          fix: LIFECYCLE_MESSAGES.invalidHookFix,
        },
      ]);
      return;
    }
  }

  const projectRoot = FileSystemUtils.canonicalProjectRoot();
  const root = { path: projectRoot };

  try {
    await prepareProjectPresets(projectRoot, { json: options.json });
  } catch (error) {
    if (isPresetError(error)) {
      const payload = options.at !== undefined ? { hook: options.at, root } : { root };
      emitPresetFailure(options.json, payload, error);
      return;
    }
    throw error;
  }

  const read = readLifecycleConfig(projectRoot);
  if (read.status === 'invalid') {
    const { issues, fix } = toLifecycleError(read);
    fail(
      options,
      issues.map((message) => ({
        severity: 'error',
        code: 'invalid_lifecycle_config',
        message,
        target: 'lifecycle',
        fix,
      }))
    );
    return;
  }
  const config = read.status === 'ok' ? read.config : { actions: {}, triggers: [] };
  const presets = listPresetActions(projectRoot, read);
  const linksPresets = linkedPresetNames(projectRoot).length > 0;

  const { at } = options;
  if (at !== undefined) {
    const actions = resolveLifecycleActions(config, at);
    const presetsAtHook = presets
      .map((preset) => ({ ...preset, hooks: preset.hooks.filter(({ hook }) => hook === at) }))
      .filter(({ hooks, error }) => hooks.length > 0 || error);
    if (options.json) {
      const payload = {
        hook: at,
        root,
        actions,
        ...(linksPresets
          ? {
              presets: presetsAtHook.map(({ name, hooks, error }) =>
                error ? { name, error } : { name, actions: hooks[0].actions }
              ),
            }
          : {}),
      };
      console.log(JSON.stringify(payload, null, 2));
      return;
    }
    if (actions.length === 0 && presetsAtHook.length === 0) {
      console.log(LIFECYCLE_MESSAGES.noActionsForHook(at));
      return;
    }
    console.log(at);
    actions.forEach((action, index) => printAction(action, index, true));
    printPresetActions(presetsAtHook, true);
    return;
  }

  const hooks = listHooks(config);

  if (options.json) {
    const payload = {
      root,
      hooks,
      ...(linksPresets
        ? {
            presets: presets.map(({ name, hooks, error }) =>
              error ? { name, error } : { name, hooks }
            ),
          }
        : {}),
    };
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  if (hooks.length === 0 && presets.length === 0) {
    console.log(LIFECYCLE_MESSAGES.noActionsConfigured);
    console.log(LIFECYCLE_MESSAGES.configureHint);
    return;
  }
  console.log(LIFECYCLE_MESSAGES.actionsHeader(projectRoot));
  for (const { hook, actions } of hooks) {
    console.log();
    console.log(hook);
    actions.forEach((action, index) => printAction(action, index, false));
  }
  printPresetActions(presets, false);
  console.log();
  console.log(LIFECYCLE_MESSAGES.showOneHookHint);
}
