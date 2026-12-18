/** `openspec preset`: links presets to a project. */

import { hasLocalOpenSpecRoot } from '../core/lifecycle.js';
import { addPresets } from '../core/presets/add.js';
import { emitPresetFailure, isPresetError, PresetError } from '../core/presets/errors.js';
import { planExtract, runExtract } from '../core/presets/extract.js';
import { prepareProjectPresets } from '../core/presets/project.js';
import { updatePresets, type UpdatedPresets } from '../core/presets/update.js';
import { PRESET_MESSAGES, WORKFLOW_MESSAGES } from '../messages/index.js';
import { FileSystemUtils } from '../utils/file-system.js';

export async function presetAddCommand(args: string[]): Promise<void> {
  await report(async () => {
    const presets = args.slice(0, -1);
    const repoOrPath = args.at(-1);
    if (presets.length === 0 || repoOrPath === undefined) {
      throw new PresetError(
        PRESET_MESSAGES.argumentsMissing,
        'preset_arguments_missing',
        { fix: PRESET_MESSAGES.argumentsMissingFix }
      );
    }

    const result = await addPresets(await findProject(), presets, repoOrPath, sayDownloading);
    const from = result.sha
      ? PRESET_MESSAGES.fromRepoAtSha(result.from, result.sha)
      : result.from;
    if (result.added.length > 0) {
      console.log(PRESET_MESSAGES.linkedSummary(result.added.join(', '), from));
    }
    if (result.alreadyLinked.length > 0) {
      console.log(PRESET_MESSAGES.alreadyLinkedSummary(from, result.alreadyLinked.join(', ')));
    }
    for (const { name, path } of result.replaced) {
      console.log(PRESET_MESSAGES.replacedLink(name, path));
    }
    if (result.newDefault) {
      const { preset, insteadOf } = result.newDefault;
      console.log(PRESET_MESSAGES.newDefaultPreset(preset, insteadOf));
    }
  });
}

export async function presetUpdateCommand(repo?: string): Promise<void> {
  await report(async () => {
    const updates = await updatePresets(await findProject(), repo, sayDownloading);
    console.log(
      updates.length > 0 ? updates.map(describeUpdate).join('\n\n') : PRESET_MESSAGES.nothingToUpdate
    );
  });
}

export async function presetExtractCommand(name: string, folder: string): Promise<void> {
  await report(async () => {
    const projectRoot = await findProject();
    await prepareProjectPresets(projectRoot);
    const plan = await planExtract({ path: projectRoot }, name, folder);
    runExtract(plan);

    console.log(PRESET_MESSAGES.createdPreset(name, plan.presetPath));
    if (plan.updatedChanges.length > 0) {
      console.log(PRESET_MESSAGES.updatedChangesLine(plan.updatedChanges.join(', ')));
    }
    if (plan.changesLosingSettings.length > 0) {
      console.error(
        PRESET_MESSAGES.warningLosingSettings(
          plan.movedSettings.join(', '),
          plan.changesLosingSettings.join(', ')
        )
      );
    }
    console.log(PRESET_MESSAGES.localPathOnlyHint(plan.folder, name));
  });
}

/** Describes an update in Markdown, so that it can go in a pull request description. */
function describeUpdate({ repo, from, to, presets, changes }: UpdatedPresets): string {
  if (from === to) {
    return PRESET_MESSAGES.upToDate(repo);
  }
  const moved = PRESET_MESSAGES.updatedHeader(repo, from, to);
  const names = presets.join(', ');
  if ('unknown' in changes) {
    return `${moved}\n\n${PRESET_MESSAGES.cannotShowChanges(names, changes.unknown)}`;
  }
  if (changes.diff === '') {
    return `${moved}\n\n${PRESET_MESSAGES.noChangesTo(names)}`;
  }
  // Longer than any fence in the diff, because templates are Markdown too.
  const longest = Math.max(2, ...[...changes.diff.matchAll(/`+/g)].map(([run]) => run.length));
  const fence = '`'.repeat(longest + 1);
  // The diff can have a change that leaves content the same, such as a file's mode.
  const changed = changes.changed.length > 0 ? changes.changed.join(', ') : names;
  return `${moved}\n\n${PRESET_MESSAGES.changesToHeader(changed)}\n\n${fence}diff\n${changes.diff.trimEnd()}\n${fence}`;
}

/** Finds the project, even if it has broken links that these commands can fix. */
async function findProject(): Promise<string> {
  const projectRoot = FileSystemUtils.canonicalProjectRoot();
  if (!hasLocalOpenSpecRoot(projectRoot)) {
    throw new PresetError(
      WORKFLOW_MESSAGES.noOpenSpecRootMessage,
      'preset_no_openspec_root',
      { target: 'openspec.root', fix: WORKFLOW_MESSAGES.noOpenSpecRootFix }
    );
  }
  return projectRoot;
}

function sayDownloading(repo: string): void {
  console.error(PRESET_MESSAGES.downloadingCollection(repo));
}

async function report(command: () => Promise<void>): Promise<void> {
  try {
    await command();
  } catch (error) {
    if (isPresetError(error)) {
      emitPresetFailure(false, {}, error);
      return;
    }
    const message = error instanceof Error ? error.message : PRESET_MESSAGES.unknownErrorFallback;
    console.error(PRESET_MESSAGES.errorPrefix(message));
    process.exitCode = 1;
  }
}
