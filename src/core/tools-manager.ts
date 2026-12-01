/**
 * Tools Manager
 *
 * Encapsulates adding and removing IDE/Code Agent BR-OpenSpec configuration files.
 * Shared by `openspec tools`. Reimplemented on the 2.0/3.0 skills-only primitives.
 */

import path from 'path';
import * as fs from 'fs';
import { realpathSync } from 'node:fs';
import { createRequire } from 'module';
import { TOOLS_MESSAGES, TOOLS_MANAGER_MESSAGES } from '../messages/index.js';
import { FileSystemUtils } from '../utils/file-system.js';
import {
  AI_TOOLS,
  OPENSPEC_SKILL_NAMES,
  agentsByProjectFolder,
  findRetiredTool,
  formatRetiredToolError,
  installerAgent,
  resolveToolIdAlias,
  type AIToolOption,
} from './config.js';
import { shouldReconcileCommandFilesForTool } from './command-surface.js';
import {
  getConfiguredTools,
  getToolStates,
  getToolsWithSkillsDir,
  getSkillCapableTools,
  toolSupportsSkills,
  type ToolSkillStatus,
} from './shared/index.js';
import {
  resolveFormerOwnSkillsDir,
  resolveSkillLinkDir,
} from './shared/skill-paths.js';
import { installSharedSkills } from './shared/shared-skill-install.js';
import { reconcileCommandFiles } from './shared/command-reconcile.js';
import { pruneEmptyParents } from './released-output-sweep.js';
import { removeManagedSkills } from './skill-installer.js';
import { realFileOps } from './update-plan.js';
import { DISK_VIEW } from './file-view.js';
import { getGlobalConfig, type Profile } from './global-config.js';
import { getProfileWorkflows, ALL_WORKFLOWS, withRouter } from './profiles.js';
import {
  installGlobalSkills,
  projectHasOwnSkills,
  readGlobalSkills,
  supportsGlobalSkills,
} from './global-skills.js';
import { keepsProjectSkills } from './project-skills-scope.js';

const require = createRequire(import.meta.url);
const { version: OPENSPEC_VERSION } = require('../../package.json');

// ─────────────────────────────────────────────────────────────────────────────
// Add / Remove API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Adds BR-OpenSpec skill files for the given tool using the shared
 * `.agents/skills/` copy and per-tool links (skills-only), and reconciles any
 * legacy command files left behind by earlier releases.
 */
export async function addTool(
  projectPath: string,
  tool: AIToolOption
): Promise<void> {
  if (!toolSupportsSkills(tool)) {
    throw new Error(TOOLS_MANAGER_MESSAGES.toolDoesNotSupportSkills(tool.value));
  }

  const resolvedProject = FileSystemUtils.canonicalizeExistingPath(projectPath);
  const globalConfig = getGlobalConfig();
  const profile: Profile = globalConfig.profile ?? 'core';
  const workflows = withRouter(getProfileWorkflows(profile, globalConfig.workflows));

  if (
    !projectHasOwnSkills(resolvedProject) &&
    !keepsProjectSkills(resolvedProject) &&
    supportsGlobalSkills(tool.value) &&
    (await readGlobalSkills()).skills.length > 0
  ) {
    await installGlobalSkills({
      toolIds: [tool.value],
      workflows,
      version: OPENSPEC_VERSION,
    });
    return;
  }

  const existingIds = getConfiguredTools(resolvedProject);
  const targetToolIds = [...new Set([...existingIds, tool.value])];
  const targetTools = AI_TOOLS.filter((candidate) => targetToolIds.includes(candidate.value));

  const shared = await installSharedSkills({
    projectPath: resolvedProject,
    tools: targetTools,
    version: OPENSPEC_VERSION,
    workflowsFor: () => workflows,
    ops: realFileOps,
    view: DISK_VIEW,
    writesToDisk: true,
  });
  const ownError = shared.toolFailures.get(tool.value);
  if (ownError) {
    throw ownError;
  }

  if (shouldReconcileCommandFilesForTool(tool.value)) {
    const reconciled = await reconcileCommandFiles(resolvedProject, tool.value, workflows);
    await pruneEmptyParents(
      resolvedProject,
      reconciled.removed.map((rel) => FileSystemUtils.toPosixPath(rel))
    );
  }
}

function presentSkillNamesIn(dir: string): string[] {
  return OPENSPEC_SKILL_NAMES.filter((name) => {
    const spot = path.join(dir, name);
    try {
      fs.lstatSync(spot);
      return true;
    } catch {
      return false;
    }
  });
}

async function removeRemainingSkillEntries(
  projectPath: string,
  dir: string
): Promise<number> {
  let removed = 0;
  for (const name of presentSkillNamesIn(dir)) {
    const spot = path.join(dir, name);
    try {
      FileSystemUtils.assertPathWithin(projectPath, spot);
      await fs.promises.rm(spot, { recursive: true, force: true });
      removed++;
    } catch {
      // Ignore entries outside project containment or already gone.
    }
  }
  return removed;
}

/**
 * Removes BR-OpenSpec-owned skill links/files and legacy command files for the
 * given tool. When other tools remain configured in the project, `.agents/skills`
 * stays intact for them and `.openspec-target` is rewritten without `tool`.
 * When `tool` is the last configured tool, the shared `.agents/skills` copy and
 * `.openspec-target` are also removed.
 *
 * @returns Counts of removed skill dirs/links and command files
 */
export async function removeTool(
  projectPath: string,
  tool: AIToolOption
): Promise<{
  removedSkillCount: number;
  removedCommandCount: number;
}> {
  if (!toolSupportsSkills(tool)) {
    return { removedSkillCount: 0, removedCommandCount: 0 };
  }

  const resolvedProject = FileSystemUtils.canonicalizeExistingPath(projectPath);
  const existingIds = getConfiguredTools(resolvedProject);
  const remainingIds = existingIds.filter((id) => id !== tool.value);
  const remainingTools = AI_TOOLS.filter((candidate) => remainingIds.includes(candidate.value));

  let removedSkillCount = 0;
  let removedCommandCount = 0;

  if (shouldReconcileCommandFilesForTool(tool.value)) {
    const reconciled = await reconcileCommandFiles(resolvedProject, tool.value, ALL_WORKFLOWS);
    removedCommandCount = reconciled.removed.length;
    await pruneEmptyParents(
      resolvedProject,
      reconciled.removed.map((rel) => FileSystemUtils.toPosixPath(rel))
    );
  }

  if (remainingTools.length === 0) {
    // Removing the last configured tool clears `.agents/skills`, its links,
    // legacy roots, and `.openspec-target`.
    const legacyBefore = (tool.legacySkillsDirs ?? []).reduce(
      (sum, legacyRoot) => sum + presentSkillNamesIn(path.join(resolvedProject, legacyRoot, 'skills')).length,
      0
    );
    const cleanup = await installSharedSkills({
      projectPath: resolvedProject,
      tools: [tool],
      version: OPENSPEC_VERSION,
      workflowsFor: () => [],
      ops: realFileOps,
      view: DISK_VIEW,
      writesToDisk: true,
    });
    const ownError = cleanup.toolFailures.get(tool.value);
    if (ownError) {
      throw ownError;
    }
    const legacyAfter = (tool.legacySkillsDirs ?? []).reduce(
      (sum, legacyRoot) => sum + presentSkillNamesIn(path.join(resolvedProject, legacyRoot, 'skills')).length,
      0
    );
    removedSkillCount += cleanup.removedSkillCount + Math.max(0, legacyBefore - legacyAfter);
  } else {
    // Other tools remain configured: remove only this tool's own links/copies
    // (when no remaining tool shares the same project skills folder), then
    // rewrite `.openspec-target` for the remaining tools.
    const agent = installerAgent(tool.value);
    const sharedFolderAliases = agentsByProjectFolder.get(agent.projectSkillsDir) ?? [];
    const folderSharedWithRemaining = sharedFolderAliases.some((id) => remainingIds.includes(id));

    const prunedDirs: string[] = [];
    const linkDir = resolveSkillLinkDir(resolvedProject, tool);
    if (linkDir && !folderSharedWithRemaining) {
      FileSystemUtils.assertPathWithin(resolvedProject, linkDir);
      const present = presentSkillNamesIn(linkDir);
      if (present.length > 0) {
        try {
          await removeManagedSkills(
            { scope: 'project', cwd: realpathSync(resolvedProject), agents: [agent.id] },
            present
          );
          const stillPresent = new Set(presentSkillNamesIn(linkDir));
          removedSkillCount += present.filter((name) => !stillPresent.has(name)).length;
        } catch {
          // Fall through to direct removal below for untracked copies.
        }
        removedSkillCount += await removeRemainingSkillEntries(resolvedProject, linkDir);
        prunedDirs.push(linkDir);
      }
    }

    const formerDir = resolveFormerOwnSkillsDir(resolvedProject, tool);
    if (formerDir && formerDir !== linkDir && !folderSharedWithRemaining) {
      removedSkillCount += await removeRemainingSkillEntries(resolvedProject, formerDir);
      prunedDirs.push(formerDir);
    }

    for (const legacyRoot of tool.legacySkillsDirs ?? []) {
      const legacyDir = path.join(resolvedProject, legacyRoot, 'skills');
      removedSkillCount += await removeRemainingSkillEntries(resolvedProject, legacyDir);
      prunedDirs.push(legacyDir);
    }

    if (prunedDirs.length > 0) {
      await pruneEmptyParents(
        resolvedProject,
        prunedDirs.map((dir) => path.relative(resolvedProject, path.join(dir, '.removed')))
      );
    }

    const globalConfig = getGlobalConfig();
    const profile: Profile = globalConfig.profile ?? 'core';
    const workflows = withRouter(getProfileWorkflows(profile, globalConfig.workflows));
    await installSharedSkills({
      projectPath: resolvedProject,
      tools: remainingTools,
      version: OPENSPEC_VERSION,
      workflowsFor: () => workflows,
      ops: realFileOps,
      view: DISK_VIEW,
      writesToDisk: true,
    });
  }

  return { removedSkillCount, removedCommandCount };
}

// ─────────────────────────────────────────────────────────────────────────────
// Query helpers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns the IDs of all tools that are currently configured in the project.
 */
export function getCurrentToolIds(projectPath: string): Set<string> {
  const toolStates: Map<string, ToolSkillStatus> = getToolStates(projectPath);
  const configured = new Set<string>();
  for (const [toolId, status] of toolStates) {
    if (status.configured) configured.add(toolId);
  }
  return configured;
}

/**
 * Returns all tools eligible for skill generation.
 */
export function getEligibleTools(): AIToolOption[] {
  return getSkillCapableTools();
}

/**
 * Resolves a comma-separated tool list string to an array of valid tool IDs.
 *
 * Accepts the special values "all" and "none".
 * Throws a descriptive error for invalid, retired, or ambiguous inputs.
 */
export function resolveToolsArg(raw: string): string[] {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new Error(TOOLS_MESSAGES.addRemoveRequiresValue);
  }

  const availableTools = getToolsWithSkillsDir();
  const availableSet = new Set(availableTools);

  if (trimmed.toLowerCase() === 'all') {
    return availableTools;
  }

  if (trimmed.toLowerCase() === 'none') {
    return [];
  }

  const tokens = trimmed
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length > 0);

  const normalizedTokens = tokens.map((t) => resolveToolIdAlias(t));

  if (normalizedTokens.some((t) => t === 'all' || t === 'none')) {
    throw new Error(TOOLS_MESSAGES.cannotCombineReserved);
  }

  const retired = normalizedTokens.map(findRetiredTool).find((tool) => tool !== undefined);
  if (retired) {
    throw new Error(formatRetiredToolError(retired));
  }

  const invalid = tokens.filter((_t, index) => !availableSet.has(normalizedTokens[index]));
  if (invalid.length > 0) {
    throw new Error(
      TOOLS_MESSAGES.invalidTools(invalid.join(', '), availableTools.join(', '))
    );
  }

  // Deduplicate preserving order
  const deduped: string[] = [];
  for (const t of normalizedTokens) {
    if (!deduped.includes(t)) deduped.push(t);
  }
  return deduped;
}
