/**
 * Init Command
 *
 * Sets up BR-OpenSpec with Agent Skills in the shared `.agents/skills/` folder.
 * This is the unified setup command that replaces both the old init and experimental commands.
 */

import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import * as fs from 'fs';
import { createRequire } from 'module';
import { FileSystemUtils } from '../utils/file-system.js';
import { forgetProjectSkills, keepsProjectSkills, rememberProjectSkillsAndReport } from './project-skills-scope.js';
import {
  getSkillReferenceTransformer,
  transformToSkillReferences,
  usesNaturalLanguageSkillReferences,
} from '../utils/command-references.js';
import { shouldReconcileCommandFilesForTool } from './command-surface.js';
import {
  writeCopilotCloudFiles,
  readCopilotCloudOptIn,
  hasExistingManagedCloudFiles,
  persistCopilotCloudOptIn,
  removeCopilotCloudFiles,
  findUnmanagedCloudFiles,
  listManagedCloudFiles,
} from './github-copilot/cloud-agent.js';
import {
  installerAgent,
  AI_TOOLS,
  SKILL_LINKED_TOOL_IDS,
  OPENSPEC_DIR_NAME,
  AIToolOption,
  getUniversalTool,
  resolveToolIdAlias,
  universalToolFallbackHint,
} from './config.js';
import { FORK_REPO_URL } from './fork-identity.js';
import { PALETTE } from './styles/palette.js';
import { isInteractive } from '../utils/interactive.js';
import {
  COPILOT_CLOUD_AGENT_MESSAGES,
  INIT_MESSAGES,
  MIGRATION_MESSAGES,
  UPDATE_MESSAGES,
} from '../messages/index.js';
import { serializeConfig } from './config-prompts.js';
import { MAX_CONTEXT_SIZE, readProjectConfig } from './project-config.js';
import {
  detectLegacyArtifacts,
  cleanupLegacyArtifacts,
  formatCleanupSummary,
  formatDeferredGlobalPromptSummary,
  formatDetectionSummary,
  getLegacyGlobalPromptMatches,
  omitGlobalLegacyPromptFiles,
  pickGlobalLegacyPromptFiles,
  type LegacyDetectionResult,
} from './legacy-cleanup.js';
import {
  formatIdeRestart,
  getConfiguredTools,
  getToolsWithSkillsDir,
  getToolStates,
  getSkillTemplates,
  toolSupportsSkills,
  type ToolSkillStatus,
} from './shared/index.js';
import { classifyCommandFiles, reconcileCommandFiles, formatKeptCommandFiles } from './shared/command-reconcile.js';
import {
  cleanUpRetiredTools,
  findRetiredTool,
  formatRetiredToolCleanup,
  formatRetiredToolError,
} from './retired-tools.js';
import { pruneEmptyParents } from './released-output-sweep.js';
import { getGlobalConfig, type Delivery, type Profile } from './global-config.js';
import {
  SKILL_SCOPES,
  describeRemovedSkills,
  describeSkillsError,
  installGlobalSkills,
  isHomeFolder,
  projectHasOwnSkills,
  readGlobalSkills,
  supportsGlobalSkills,
  type SkillScope,
} from './global-skills.js';
import { getProfileWorkflows, withRouter } from './profiles.js';
import { formatOptionalWorkflowsNote } from './onboarding-commands.js';
import { getAvailableTools } from './available-tools.js';
import { usesSharedSkills } from './shared/skill-paths.js';
import { installSharedSkills } from './shared/shared-skill-install.js';
import { realFileOps, UpdatePlanRecorder } from './update-plan.js';
import { DISK_VIEW } from './file-view.js';
import { rememberProject } from './known-projects.js';
import {
  computeProfileMigration,
  migrateIfNeeded,
  migrateLegacyToolDirs,
  describeLegacyMigration,
  keptInPlaceNotice,
  hasMovableContent,
  scanInstalledWorkflows as scanInstalledWorkflowsShared,
} from './migration.js';

const require = createRequire(import.meta.url);
const { version: OPENSPEC_VERSION } = require('../../package.json');

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const DEFAULT_SCHEMA = 'spec-driven';

// Git cannot track empty directories. Anchor the conventional ones that stay
// empty after init (specs/ and changes/archive/). changes/ itself is not
// empty: it contains archive/.
const DIRECTORY_ANCHOR_FILE_NAME = '.gitkeep';
const ANCHORED_OPENSPEC_DIRS = ['openspec/specs', 'openspec/changes/archive'] as const;

function appendUniversalFallback(message: string, offeredToolIds: string[]): string {
  const hint = universalToolFallbackHint(offeredToolIds);
  return hint ? `${message}\n${hint}` : message;
}

/**
 * Writes `.gitkeep` only when the directory is empty. `wx` refuses to replace
 * a file or symlink that appears after the emptiness check.
 */
async function ensureDirectoryAnchor(projectPath: string, relativeDir: string): Promise<void> {
  const directory = path.join(projectPath, relativeDir);
  if ((await fs.promises.readdir(directory)).length > 0) return;

  const absolutePath = path.join(directory, DIRECTORY_ANCHOR_FILE_NAME);
  try {
    await fs.promises.writeFile(absolutePath, '', { encoding: 'utf-8', flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return;
    throw error;
  }
}

/**
 * Bloco de contexto gravado em `openspec/config.yaml` por `init --language`.
 * Fica em INGLÊS de propósito: é conteúdo lido pelos agentes de IA (e nomeia o
 * padrão de cabeçalhos do OpenSpec), não uma mensagem para o usuário.
 */
function formatLanguageContext(language: string): string {
  return [
    `Language: ${language}`,
    `All artifacts must be written in ${language}.`,
    'Keep OpenSpec structural headings and SHALL/MUST keywords in English.',
  ].join('\n');
}

const PROGRESS_SPINNER = {
  interval: 80,
  frames: ['░░░', '▒░░', '▒▒░', '▒▒▒', '▓▒▒', '▓▓▒', '▓▓▓', '▒▓▓', '░▒▓'],
};

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

type InitCommandOptions = {
  tools?: string;
  /** Idioma dos artefatos gerados (`--language`); grava `context` no config. */
  language?: string;
  force?: boolean;
  interactive?: boolean;
  profile?: string;
  /** Commander's --no-animation flag: false disables the welcome animation. */
  animation?: boolean;
  /**
   * Explicit opt-in/out for GitHub Copilot cloud coding-agent files.
   * `--copilot-cloud` sets true, `--no-copilot-cloud` sets false; undefined
   * leaves the decision to config, migration, or an interactive prompt.
   */
  copilotCloud?: boolean;
  /** `--scope`: keep the skills for this machine (`global`) or in the project (`project`). */
  scope?: string;
};

type ValidatedInitTool = {
  value: string;
  name: string;
  wasConfigured: boolean;
};

/**
 * Holds the global Codex prompt matches that must wait until replacement skills
 * are generated before cleanup can continue.
 */
type DeferredLegacyCleanup = {
  detection: LegacyDetectionResult;
};

// -----------------------------------------------------------------------------
// Init Command Class
// -----------------------------------------------------------------------------

export class InitCommand {
  private readonly toolsArg?: string;
  private readonly language?: string;
  private readonly force: boolean;
  private readonly interactiveOption?: boolean;
  private readonly profileOverride?: string;
  private readonly animation: boolean;
  private readonly copilotCloudOption?: boolean;
  private readonly scopeOption?: SkillScope;
  /** True when no flag, environment variable or saved setting chose the scope. */
  private scopeIsDefault = false;
  /** What the tool picker returned, kept so a second step does not ask again. */
  private pickedTools?: string[];

  constructor(options: InitCommandOptions = {}) {
    this.toolsArg = options.tools;
    this.language = this.normalizeLanguage(options.language);
    this.force = options.force ?? false;
    this.interactiveOption = options.interactive;
    this.profileOverride = options.profile;
    this.animation = options.animation ?? true;
    this.copilotCloudOption = options.copilotCloud;
    if (options.scope !== undefined && !(SKILL_SCOPES as readonly string[]).includes(options.scope)) {
      throw new Error(INIT_MESSAGES.invalidScope(options.scope));
    }
    this.scopeOption = options.scope as SkillScope | undefined;
  }

  async execute(targetPath: string): Promise<void> {
    const projectPath = FileSystemUtils.canonicalizeExistingPath(targetPath);
    const openspecDir = OPENSPEC_DIR_NAME;
    const openspecPath = path.join(projectPath, openspecDir);

    // Validation happens silently in the background
    const extendMode = await this.validate(projectPath, openspecPath);

    // --language falha antes de qualquer escrita: nada de limpar legados,
    // migrar diretórios ou gerar skills se o idioma não puder ser aplicado.
    await this.assertLanguageCanBeApplied(projectPath, openspecPath);

    const detectedTools = getAvailableTools(projectPath);

    // Validate profile override early so invalid values fail before tool setup.
    // The resolved value is consumed later when generation reads effective config.
    // This runs ahead of the welcome screen so an invalid --profile does not make
    // the user press Enter before seeing the error.
    this.resolveProfileOverride();

    if ((await this.resolveSkillScope(projectPath, detectedTools)) === 'global') {
      const done = await this.setUpWithGlobalSkills(projectPath, openspecPath, {
        extendMode,
        toolStates: getToolStates(projectPath),
        detectedTools,
      });
      if (done) {
        rememberProject(projectPath);
        return;
      }
      // The tools picked need project scope, and nobody asked for global: set up the project.
    }

    // Check for legacy artifacts and handle cleanup
    const deferredLegacyCleanup = await this.handleLegacyCleanup(projectPath, extendMode);

    // Migrate OpenSpec-managed skills left in renamed tool directories
    // (e.g. .kimi -> .kimi-code) before detection so they stay recognized.
    migrateLegacyToolDirs(projectPath);

    // Migration check: migrate existing projects to profile system (task 7.3)
    if (extendMode) {
      migrateIfNeeded(projectPath, getAvailableTools(projectPath));
    }

    // Show animated welcome screen (interactive mode only)
    if (!extendMode && this.canPromptInteractively()) {
      const { showWelcomeScreen } = await import('../ui/welcome-screen.js');
      await showWelcomeScreen(this.getActiveWorkflows(), { animate: this.animation });
    }

    // Get tool states before processing
    const toolStates = getToolStates(projectPath);

    // Get tool selection (pass detected tools for pre-selection)
    const selectedToolIds = await this.getSelectedTools(toolStates, extendMode, detectedTools, projectPath);

    // Validate selected tools
    const validatedTools = this.validateTools(selectedToolIds, toolStates);

    // Selecting a renamed tool is consent to leave its former directory:
    // init is about to write the current one, and leaving OpenSpec content
    // behind would give the user two installs of the same tool.
    for (const migration of migrateLegacyToolDirs(
      projectPath,
      validatedTools.map((tool) => tool.value)
    )) {
      if (hasMovableContent(migration)) {
        console.log(chalk.dim(MIGRATION_MESSAGES.migratedToolContent(describeLegacyMigration(migration), migration.from, migration.to)));
      }
      const kept = keptInPlaceNotice(migration);
      if (kept) console.log(chalk.dim(kept));
    }

    // Decide whether to generate GitHub Copilot cloud files. This is opt-in
    // (see cloud-agent.ts): selecting the Copilot tool no longer silently
    // writes a GitHub Actions workflow into the user's .github/. The decision
    // is made before generation so the write can be gated, and persisted after
    // config.yaml exists so future non-interactive updates honor it.
    const copilotDecision = await this.resolveCopilotCloudDecision(projectPath, validatedTools);

    // Create directory structure
    await this.createDirectoryStructure(openspecPath, extendMode);

    // Generate skills and reconcile legacy commands for each tool
    const results = await this.generateSkillsAndCommands(
      projectPath,
      validatedTools,
      copilotDecision.write
    );

    // Legacy cleanup was deferred to avoid interfering with skill generation;
    // now that outputs are written, finalize the cleanup (e.g. remove stale files).
    if (deferredLegacyCleanup) {
      await this.finalizeDeferredLegacyCleanup(projectPath, deferredLegacyCleanup);
    }

    // Create config.yaml if needed
    const configStatus = await this.createConfig(openspecPath, extendMode);

    // Persist an explicit Copilot cloud decision so `openspec update` (which
    // never prompts) honors it. Best-effort: a config-write failure must not
    // fail an otherwise-successful init.
    if (copilotDecision.persist !== undefined) {
      try {
        await persistCopilotCloudOptIn(projectPath, copilotDecision.persist);
      } catch {
        // Non-fatal: the files (if any) were still written correctly.
      }
    }

    // An explicit opt-out means "no cloud files here": clean up any that a
    // previous run (or an older BR-OpenSpec) generated. Only BR-OpenSpec-managed
    // files are removed — a user-customized file is preserved.
    let copilotRemoved = 0;
    if (copilotDecision.optedOut) {
      try {
        copilotRemoved = await removeCopilotCloudFiles(projectPath);
      } catch {
        // Non-fatal: removal targets files from a prior run; a failure here
        // just leaves them for the next `openspec update` to clean up.
      }
    }

    // Report the cloud outcome from what is actually on disk after the write,
    // not from the decision alone: writing over a user-owned file is a no-op,
    // and the alternate-agent path can remove a managed file — so list only
    // managed files that exist, and separately flag any left-untouched ones.
    const copilotSucceeded = [...results.createdTools, ...results.refreshedTools].some(
      (tool) => tool.value === 'github-copilot'
    );
    const wroteCloud = copilotDecision.write && copilotSucceeded;
    const copilotPresent = wroteCloud ? await listManagedCloudFiles(projectPath) : [];
    const copilotCollisions = wroteCloud ? await findUnmanagedCloudFiles(projectPath) : [];

    rememberProject(projectPath);

    // Display success message
    this.displaySuccessMessage(projectPath, validatedTools, results, configStatus, {
      write: copilotDecision.write,
      skippedUndecided: copilotDecision.skippedUndecided,
      present: copilotPresent,
      collisions: copilotCollisions,
      removed: copilotRemoved,
    });
    if (results.failedTools.length > 0) {
      throw new Error(
        INIT_MESSAGES.setupFailedFor(results.failedTools.map((tool) => tool.name).join(', '))
      );
    }

    // Machine defaults and --tools none don't choose a scope for the team.
    if (this.scopeOption === 'project' && validatedTools.length > 0) {
      await rememberProjectSkillsAndReport(projectPath);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // VALIDATION & SETUP
  // ═══════════════════════════════════════════════════════════

  private async resolveSkillScope(
    projectPath: string,
    detectedTools: readonly AIToolOption[]
  ): Promise<SkillScope> {
    if (this.toolsArg?.trim().toLowerCase() === 'none') return 'project';
    if (this.scopeOption) return this.scopeOption;
    if (projectHasOwnSkills(projectPath) || keepsProjectSkills(projectPath)) return 'project';
    const fromEnv = process.env.OPENSPEC_SKILLS_SCOPE?.trim();
    if (fromEnv) {
      if (!(SKILL_SCOPES as readonly string[]).includes(fromEnv)) {
        throw new Error(INIT_MESSAGES.invalidScopeEnv(fromEnv));
      }
      return fromEnv as SkillScope;
    }
    const saved = getGlobalConfig().skillsScope;
    if (saved) return saved;
    if (
      this.copilotCloudOption ||
      (this.toolsArg?.trim().toLowerCase() !== 'all' &&
        (this.resolveToolsArg() ?? detectedTools.map((tool) => tool.value)).some(
          (id) => !supportsGlobalSkills(id)
        ))
    ) {
      return 'project';
    }
    // Nobody chose this: it can still give way to what the tool picker returns.
    this.scopeIsDefault = true;
    return 'global';
  }

  /**
   * Set up a project that uses the skills installed for this machine: the
   * project gets its openspec/ folder, the skills go to the home folder.
   */
  private async setUpWithGlobalSkills(
    projectPath: string,
    openspecPath: string,
    context: {
      extendMode: boolean;
      toolStates: Map<string, ToolSkillStatus>;
      detectedTools: AIToolOption[];
    }
  ): Promise<boolean> {
    if (this.copilotCloudOption === true) {
      throw new Error(INIT_MESSAGES.copilotCloudNeedsProjectScope);
    }
    if (isHomeFolder(projectPath)) {
      throw new Error(INIT_MESSAGES.homeFolderRefused);
    }
    let installed: Awaited<ReturnType<typeof readGlobalSkills>>;
    try {
      installed = await readGlobalSkills();
    } catch (error) {
      throw new Error(INIT_MESSAGES.couldNotReadGlobalSkills(describeSkillsError(error)));
    }
    // A checkout can carry the team's choice without any tools to bring along.
    const hasProjectSkills = projectHasOwnSkills(projectPath);
    const movesProject = hasProjectSkills || keepsProjectSkills(projectPath);
    const configured = hasProjectSkills ? getConfiguredTools(projectPath) : [];
    const selected =
      this.toolsArg !== undefined || (!installed.skills.length && !hasProjectSkills)
        ? await this.getSelectedTools(context.toolStates, context.extendMode, context.detectedTools, projectPath)
        : configured;
    const tools = this.validateTools(selected, context.toolStates);
    const supported = tools.filter((tool) => supportsGlobalSkills(tool.value));
    const unsupported = tools.filter((tool) => !supportsGlobalSkills(tool.value));
    // A default scope follows the tools, as it does for --tools: a tool picked
    // at the prompt that needs project scope gets a project install.
    if (this.scopeIsDefault && this.toolsArg === undefined && !movesProject && unsupported.length > 0) {
      this.pickedTools = selected;
      return false;
    }
    if (unsupported.length > 0 && this.toolsArg?.trim().toLowerCase() !== 'all') {
      console.log(
        chalk.yellow(
          INIT_MESSAGES.toolsNotCoveredByGlobal(
            unsupported.map((tool) => tool.name).join(', '),
            unsupported.map((tool) => tool.value).join(','),
            unsupported.length === 1
          )
        )
      );
    }
    // Even with the global skills on this machine: a tool asked for by name was not set up.
    if (tools.length > 0 && supported.length === 0 && (installed.skills.length === 0 || this.toolsArg !== undefined)) {
      throw new Error(
        INIT_MESSAGES.noneSelectedCoveredByGlobal(tools.map((tool) => tool.value).join(','))
      );
    }

    // Moving a project: check first, and remove its copies only once the global ones are in place.
    if (movesProject) {
      // A tool the global skills don't cover would be left with no skills at all.
      const uncovered = AI_TOOLS.filter(
        (tool) => configured.includes(tool.value) && usesSharedSkills(tool) && !supportsGlobalSkills(tool.value)
      );
      if (uncovered.length > 0) {
        throw new Error(
          INIT_MESSAGES.projectToolsNotCoveredByGlobal(uncovered.map((tool) => tool.name).join(', '))
        );
      }
      // The GitHub-hosted Copilot agent only sees skills kept in the project.
      const cloudIsOn =
        this.copilotCloudOption !== false &&
        (readCopilotCloudOptIn(projectPath) ?? (await hasExistingManagedCloudFiles(projectPath)));
      if (cloudIsOn) {
        throw new Error(INIT_MESSAGES.projectHasCopilotCloudCannotMove);
      }
      if (hasProjectSkills) await this.removeProjectSkills(projectPath, { checkOnly: true });
    }
    // A project that moves brings its tools along, so each keeps its skills.
    const movedTools = movesProject
      ? getConfiguredTools(projectPath).filter((id) => supportsGlobalSkills(id))
      : [];
    const migration =
      movesProject && !this.resolveProfileOverride()
        ? computeProfileMigration(projectPath, context.detectedTools)
        : null;
    let globalSkills: { count: number } | undefined;
    if (installed.skills.length || supported.length || movedTools.length) {
      const result = await installGlobalSkills({
        toolIds: [...new Set([...supported.map((tool) => tool.value), ...movedTools])],
        workflows: migration?.workflows ?? this.getActiveWorkflows(),
        interactive: this.canPromptInteractively(),
        overwriteEdits: this.force,
        movesProject,
        version: OPENSPEC_VERSION,
      });
      globalSkills = { count: result.skills.length };
      const removed = describeRemovedSkills(result.removedSkills);
      if (removed) console.log(chalk.dim(removed));
    }
    if (movesProject) {
      if (!globalSkills?.count) throw new Error(INIT_MESSAGES.projectKeptSkillsChooseWorkflow);
      if (migration) migrateIfNeeded(projectPath, context.detectedTools);
      if (this.copilotCloudOption === false) {
        await removeCopilotCloudFiles(projectPath, undefined, () => persistCopilotCloudOptIn(projectPath, false, true));
      }
      if (hasProjectSkills) await this.removeProjectSkills(projectPath);
      else await forgetProjectSkills(projectPath);
      console.log(
        hasProjectSkills
          ? INIT_MESSAGES.commitRemovedFilesHint
          : INIT_MESSAGES.commitUpdatedConfigHint
      );
    }
    await this.createDirectoryStructure(openspecPath, context.extendMode);
    const configStatus = await this.createConfig(openspecPath, context.extendMode);
    this.displaySuccessMessage(
      projectPath,
      supported,
      {
        createdTools: supported,
        refreshedTools: [],
        failedTools: [],
        removedCommandCount: 0,
        leftCommandFiles: { kept: [], unchecked: [] },
        removedSkillCount: 0,
      },
      configStatus,
      { write: false, skippedUndecided: false, present: [], collisions: [], removed: 0 },
      globalSkills
    );
    return true;
  }

  /**
   * Take BR-OpenSpec's skills, and the command files 1.x/2.x wrote, out of the
   * project for a switch to the global skills. A file with the user's own
   * changes stops the switch before anything is removed.
   */
  private async removeProjectSkills(projectPath: string, options: { checkOnly?: boolean } = {}): Promise<void> {
    const configured = getConfiguredTools(projectPath);
    const commandTools = configured.filter((id) => shouldReconcileCommandFilesForTool(id));
    const input = {
      projectPath,
      tools: AI_TOOLS.filter((tool) => configured.includes(tool.value)),
      version: OPENSPEC_VERSION,
      workflowsFor: () => [],
      view: DISK_VIEW,
    };
    // A dry pass first: what would stay behind because the user changed it.
    const plan = await installSharedSkills({ ...input, ops: new UpdatePlanRecorder(projectPath), writesToDisk: false });
    for (const error of plan.toolFailures.values()) throw error;
    const commands = commandTools.map((id) => classifyCommandFiles(projectPath, id, [], DISK_VIEW, true));
    const kept = commands.flatMap((files) => [...files.kept, ...files.unchecked]).map(FileSystemUtils.toPosixPath);
    if (kept.length) {
      throw new Error(INIT_MESSAGES.filesHaveOwnChanges(kept.join(', ')));
    }
    if (options.checkOnly) return;
    // A locked config can fail at rename even if it passed a permission check.
    // Clear the preference before removing any project skills or commands.
    await forgetProjectSkills(projectPath);
    const paths = new Set(commands.flatMap((files) => files.generated.map((file) => file.cmdPath)));
    for (const file of paths) {
      await realFileOps.removeFile(FileSystemUtils.resolveProjectArtifactPath(projectPath, file), 'openspec');
    }
    await pruneEmptyParents(projectPath, [...paths].map(FileSystemUtils.toPosixPath));
    const cleanup = await installSharedSkills({ ...input, ops: realFileOps, writesToDisk: true });
    for (const error of cleanup.toolFailures.values()) throw error;
    console.log(chalk.dim(INIT_MESSAGES.removedProjectOwnSkills));
  }

  private async validate(
    projectPath: string,
    openspecPath: string
  ): Promise<boolean> {
    const extendMode = await FileSystemUtils.directoryExists(openspecPath);

    // Check write permissions
    if (!(await FileSystemUtils.ensureWritePermissions(projectPath))) {
      throw new Error(INIT_MESSAGES.insufficientPermissions(projectPath));
    }
    return extendMode;
  }

  private canPromptInteractively(): boolean {
    if (this.interactiveOption === false) return false;
    if (this.toolsArg !== undefined) return false;
    return isInteractive({ interactive: this.interactiveOption });
  }

  /**
   * Decide whether to generate GitHub Copilot cloud files, and whether to
   * persist that decision. Precedence:
   *   1. `--copilot-cloud` / `--no-copilot-cloud` flag (explicit this run)
   *   2. persisted opt-in in config.yaml
   *   3. managed files already present (migration for pre-opt-in projects)
   *   4. interactive confirm (default No)
   *   5. non-interactive with no signal: skip, and don't persist a default
   */
  private async resolveCopilotCloudDecision(
    projectPath: string,
    tools: ValidatedInitTool[]
  ): Promise<{ write: boolean; persist?: boolean; optedOut: boolean; skippedUndecided: boolean }> {
    const copilotSelected = tools.some((tool) => tool.value === 'github-copilot');
    if (!copilotSelected) {
      // A flag that can't apply is a likely mistake — say so rather than no-op.
      if (this.copilotCloudOption !== undefined) {
        console.log(chalk.yellow(INIT_MESSAGES.copilotCloudFlagIgnored));
      }
      return { write: false, optedOut: false, skippedUndecided: false };
    }

    if (this.copilotCloudOption !== undefined) {
      return {
        write: this.copilotCloudOption,
        persist: this.copilotCloudOption,
        optedOut: !this.copilotCloudOption,
        skippedUndecided: false,
      };
    }

    const persistedOptIn = readCopilotCloudOptIn(projectPath);
    if (typeof persistedOptIn === 'boolean') {
      return { write: persistedOptIn, optedOut: !persistedOptIn, skippedUndecided: false };
    }

    if (await hasExistingManagedCloudFiles(projectPath)) {
      return { write: true, optedOut: false, skippedUndecided: false };
    }

    if (this.canPromptInteractively()) {
      const { confirm } = await import('@inquirer/prompts');
      const answer = await confirm({
        message: INIT_MESSAGES.copilotCloudPrompt,
        default: false,
      });
      return { write: answer, persist: answer, optedOut: !answer, skippedUndecided: false };
    }

    // Non-interactive with no explicit signal: don't write, and leave the
    // decision unpersisted so a later interactive run can still prompt.
    return { write: false, optedOut: false, skippedUndecided: true };
  }

  private resolveProfileOverride(): Profile | undefined {
    if (this.profileOverride === undefined) {
      return undefined;
    }

    if (this.profileOverride === 'core' || this.profileOverride === 'custom') {
      return this.profileOverride;
    }

    throw new Error(INIT_MESSAGES.invalidProfile(this.profileOverride));
  }

  /**
   * Resolves the workflows the effective profile installs, so onboarding output
   * only mentions workflows that will actually exist.
   */
  private getActiveWorkflows(): string[] {
    const globalCfg = getGlobalConfig();
    const activeProfile: Profile = this.resolveProfileOverride() ?? globalCfg.profile ?? 'core';
    return [...getProfileWorkflows(activeProfile, globalCfg.workflows)];
  }

  // ═══════════════════════════════════════════════════════════
  // LEGACY CLEANUP
  // ═══════════════════════════════════════════════════════════

  /**
   * Cleans repo-local legacy artifacts immediately and defers global Codex prompt
   * cleanup until replacement skills have been installed.
   */
  private async handleLegacyCleanup(projectPath: string, _extendMode: boolean): Promise<DeferredLegacyCleanup | null> {
    // Detect legacy artifacts
    const detection = await detectLegacyArtifacts(projectPath);

    if (!detection.hasLegacyArtifacts) {
      return null; // No legacy artifacts found
    }

    const immediateDetection = omitGlobalLegacyPromptFiles(detection);

    // Show what was detected
    const immediateSummary = formatDetectionSummary(immediateDetection);
    if (immediateSummary) {
      console.log();
      console.log(immediateSummary);
      console.log();
    }

    // Show which global prompts are deferred — they'll only be removed once
    // the corresponding replacement skills are installed during generation.
    const deferredSummary = formatDeferredGlobalPromptSummary(detection);
    if (deferredSummary) {
      console.log(deferredSummary);
      console.log();
    }

    const canPrompt = this.canPromptInteractively();

    if (this.force || !canPrompt) {
      // --force flag or non-interactive mode: proceed with cleanup automatically.
      // Legacy slash commands are 100% OpenSpec-managed, and config file cleanup
      // only removes markers (never deletes files), so auto-cleanup is safe.
      await this.performImmediateLegacyCleanup(projectPath, detection);
      return detection.globalSlashCommandFiles.length > 0 ? { detection } : null;
    }

    // Interactive mode: prompt for confirmation
    const { confirm } = await import('@inquirer/prompts');
    const shouldCleanup = await confirm({
      message: INIT_MESSAGES.upgradeLegacyPrompt,
      default: true,
    });

    if (!shouldCleanup) {
      console.log(chalk.dim(INIT_MESSAGES.initializationCancelled));
      console.log(chalk.dim(INIT_MESSAGES.skipPromptHint));
      process.exit(0);
    }

    await this.performImmediateLegacyCleanup(projectPath, detection);
    return detection.globalSlashCommandFiles.length > 0 ? { detection } : null;
  }

  /**
   * Applies the safe subset of legacy cleanup that does not depend on newly
   * generated Codex skills.
   */
  private async performImmediateLegacyCleanup(
    projectPath: string,
    detection: LegacyDetectionResult
  ): Promise<void> {
    const immediateDetection = omitGlobalLegacyPromptFiles(detection);
    if (!immediateDetection.hasLegacyArtifacts) {
      return;
    }

    await this.performLegacyCleanup(projectPath, immediateDetection);
  }

  /**
   * Removes only the legacy global Codex prompts whose workflows now have
   * replacement skills in the project.
   */
  private async finalizeDeferredLegacyCleanup(
    projectPath: string,
    deferredCleanup: DeferredLegacyCleanup
  ): Promise<void> {
    const availableCodexWorkflows = await this.getInstalledWorkflowsForTool(projectPath, 'codex');
    const removableMatches = getLegacyGlobalPromptMatches(deferredCleanup.detection)
      .filter((prompt) => prompt.workflowIds.every((workflowId) => availableCodexWorkflows.has(workflowId)));

    if (removableMatches.length > 0) {
      await this.performLegacyCleanup(
        projectPath,
        pickGlobalLegacyPromptFiles(
          deferredCleanup.detection,
          removableMatches.map((prompt) => prompt.path)
        )
      );
    }

    const blockedMatches = getLegacyGlobalPromptMatches(deferredCleanup.detection)
      .filter((prompt) => !removableMatches.some((match) => match.path === prompt.path));

    if (blockedMatches.length > 0) {
      console.log(chalk.yellow(INIT_MESSAGES.preservedDeferredGlobalPrompts));
      for (const prompt of blockedMatches) {
        console.log(chalk.dim(`  - ${prompt.toolId}: ${prompt.path}`));
      }
      console.log();
    }
  }

  /**
   * Reads the currently installed workflow IDs for a single tool from the
   * generated skill layout on disk.
   */
  private async getInstalledWorkflowsForTool(projectPath: string, toolId: string): Promise<Set<string>> {
    const tool = AI_TOOLS.find((candidate) => candidate.value === toolId);
    if (!tool) {
      return new Set<string>();
    }

    return new Set(scanInstalledWorkflowsShared(projectPath, [tool]));
  }

  private async performLegacyCleanup(projectPath: string, detection: LegacyDetectionResult): Promise<void> {
    const spinner = ora(INIT_MESSAGES.cleaningLegacy).start();

    const result = await cleanupLegacyArtifacts(projectPath, detection);

    spinner.succeed(INIT_MESSAGES.legacyCleaned);

    const summary = formatCleanupSummary(result);
    if (summary) {
      console.log();
      console.log(summary);
    }

    console.log();
  }

  // ═══════════════════════════════════════════════════════════
  // TOOL SELECTION
  // ═══════════════════════════════════════════════════════════

  private async getSelectedTools(
    toolStates: Map<string, ToolSkillStatus>,
    extendMode: boolean,
    detectedTools: AIToolOption[],
    projectPath: string
  ): Promise<string[]> {
    if (this.pickedTools) return this.pickedTools;
    // Check for --tools flag first
    const nonInteractiveSelection = this.resolveToolsArg();
    if (nonInteractiveSelection !== null) {
      return nonInteractiveSelection;
    }

    const validTools = getToolsWithSkillsDir();
    const detectedToolIds = new Set(detectedTools.map((t) => t.value));
    const configuredToolIds = new Set(
      [...toolStates.entries()]
        .filter(([, status]) => status.configured)
        .map(([toolId]) => toolId)
    );
    const shouldPreselectDetected = !extendMode && configuredToolIds.size === 0;
    const canPrompt = this.canPromptInteractively();

    // Non-interactive mode: use detected tools as fallback (task 7.8)
    if (!canPrompt) {
      if (detectedToolIds.size > 0) {
        return [...detectedToolIds];
      }
      throw new Error(
        appendUniversalFallback(
          INIT_MESSAGES.noToolsDetected(validTools.join('\n  ')),
          validTools
        )
      );
    }

    if (validTools.length === 0) {
      throw new Error(INIT_MESSAGES.noToolsAvailable);
    }

    const { detectAgents } = await import('skills');
    const machineAgents = new Set((await detectAgents({ cwd: projectPath })).agents.map((agent) => agent.id));
    for (const tool of AI_TOOLS) {
      const agent = installerAgent(tool.value);
      if (agent.id !== 'universal' && machineAgents.has(agent.id)) detectedToolIds.add(tool.value);
    }

    // Interactive mode: show searchable multi-select
    const { searchableMultiSelect } = await import('../prompts/searchable-multi-select.js');

    // Build choices: pre-select configured tools; keep detected tools visible but unselected.
    const sortedChoices = validTools
      .map((toolId) => {
        const tool = AI_TOOLS.find((t) => t.value === toolId);
        const status = toolStates.get(toolId);
        const configured = status?.configured ?? false;
        const detected = detectedToolIds.has(toolId);

        return {
          name: tool?.name || toolId,
          value: toolId,
          searchAliases: tool?.searchAliases,
          configured,
          detected: detected && !configured,
          preSelected: configured || (shouldPreselectDetected && detected && !configured),
        };
      })
      .sort((a, b) => {
        // Configured tools first, then detected (not configured), then everything else.
        if (a.configured && !b.configured) return -1;
        if (!a.configured && b.configured) return 1;
        if (a.detected && !b.detected) return -1;
        if (!a.detected && b.detected) return 1;
        return 0;
      });

    const configuredNames = validTools
      .filter((toolId) => configuredToolIds.has(toolId))
      .map((toolId) => AI_TOOLS.find((t) => t.value === toolId)?.name || toolId);

    if (configuredNames.length > 0) {
      console.log(INIT_MESSAGES.configuredPreselected(configuredNames.join(', ')));
    }

    const detectedOnlyNames = detectedTools
      .filter((tool) => !configuredToolIds.has(tool.value))
      .map((tool) => tool.name);

    if (detectedOnlyNames.length > 0) {
      const detectionLabel = shouldPreselectDetected
        ? INIT_MESSAGES.preselectedFirstTime
        : INIT_MESSAGES.notPreselected;
      console.log(INIT_MESSAGES.detectedToolsLabel(detectedOnlyNames.join(', '), detectionLabel));
    }

    // A search that matches nothing is where someone whose assistant is not on
    // the list gives up (#653), so name the vendor-neutral entry right there.
    const universalTool = getUniversalTool();
    const emptyHint =
      universalTool && validTools.includes(universalTool.value)
        ? INIT_MESSAGES.toolNotListedHint(universalTool.name)
        : undefined;

    const selectedTools = await searchableMultiSelect({
      message: INIT_MESSAGES.selectToolsPrompt(validTools.length),
      pageSize: 15,
      choices: sortedChoices,
      emptyHint,
      validate: (selected: string[]) => selected.length > 0 || INIT_MESSAGES.selectAtLeastOneTool,
    });

    if (selectedTools.length === 0) {
      throw new Error(INIT_MESSAGES.atLeastOneToolRequired);
    }

    return selectedTools;
  }

  private resolveToolsArg(): string[] | null {
    if (typeof this.toolsArg === 'undefined') {
      return null;
    }

    const raw = this.toolsArg.trim();
    if (raw.length === 0) {
      throw new Error(INIT_MESSAGES.toolsOptionRequired);
    }

    const availableTools = getToolsWithSkillsDir();
    const availableSet = new Set(availableTools);
    const availableList = ['all', 'none', ...availableTools].join(', ');

    const lowerRaw = raw.toLowerCase();
    if (lowerRaw === 'all') {
      return availableTools;
    }

    if (lowerRaw === 'none') {
      return [];
    }

    const tokens = raw
      .split(',')
      .map((token) => token.trim())
      .filter((token) => token.length > 0);

    if (tokens.length === 0) {
      throw new Error(INIT_MESSAGES.toolsOptionRequiresToolId);
    }

    // Retired ids resolve to their current tool, so a rebrand does not break
    // an existing `--tools windsurf` in someone's setup script.
    const normalizedTokens = tokens.map((token) => resolveToolIdAlias(token.toLowerCase()));

    if (normalizedTokens.some((token) => token === 'all' || token === 'none')) {
      throw new Error(INIT_MESSAGES.cannotCombineReservedValues);
    }

    // A tool BR-OpenSpec no longer supports gets its own reason and successor,
    // not the generic list.
    const retired = normalizedTokens.map(findRetiredTool).find((tool) => tool !== undefined);
    if (retired) {
      throw new Error(formatRetiredToolError(retired));
    }

    const invalidTokens = tokens.filter(
      (_token, index) => !availableSet.has(normalizedTokens[index])
    );

    if (invalidTokens.length > 0) {
      throw new Error(
        appendUniversalFallback(
          INIT_MESSAGES.invalidTools(invalidTokens.join(', '), availableList),
          [...availableSet]
        )
      );
    }

    // Deduplicate while preserving order
    const deduped: string[] = [];
    for (const token of normalizedTokens) {
      if (!deduped.includes(token)) {
        deduped.push(token);
      }
    }

    return deduped;
  }

  private validateTools(
    toolIds: string[],
    toolStates: Map<string, ToolSkillStatus>
  ): ValidatedInitTool[] {
    const selectedTools: AIToolOption[] = [];
    for (const toolId of toolIds) {
      const tool = AI_TOOLS.find((t) => t.value === toolId);
      if (!tool) {
        const validToolIds = getToolsWithSkillsDir();
        throw new Error(INIT_MESSAGES.unknownTool(toolId, validToolIds.join('\n  ')));
      }

      if (!toolSupportsSkills(tool)) {
        const validToolsWithSkills = getToolsWithSkillsDir();
        throw new Error(INIT_MESSAGES.toolNoSkillSupport(toolId, validToolsWithSkills.join('\n  ')));
      }

      selectedTools.push(tool);
    }

    return selectedTools.map((tool) => ({
      value: tool.value,
      name: tool.name,
      wasConfigured: toolStates.get(tool.value)?.configured ?? false,
    }));
  }

  // ═══════════════════════════════════════════════════════════
  // DIRECTORY STRUCTURE
  // ═══════════════════════════════════════════════════════════

  private async createDirectoryStructure(openspecPath: string, extendMode: boolean): Promise<void> {
    const directories = [
      openspecPath,
      path.join(openspecPath, 'specs'),
      path.join(openspecPath, 'changes'),
      path.join(openspecPath, 'changes', 'archive'),
    ];

    if (extendMode) {
      // In extend mode, just ensure directories exist without spinner
      for (const dir of directories) {
        FileSystemUtils.assertProjectArtifactPath(path.dirname(openspecPath), dir);
        await FileSystemUtils.createDirectory(dir);
      }
      await this.writeGitkeepFiles(openspecPath);
      return;
    }

    const spinner = this.startSpinner(INIT_MESSAGES.creatingStructure);

    for (const dir of directories) {
      FileSystemUtils.assertProjectArtifactPath(path.dirname(openspecPath), dir);
      await FileSystemUtils.createDirectory(dir);
    }

    await this.writeGitkeepFiles(openspecPath);

    spinner.stopAndPersist({
      symbol: PALETTE.white('▌'),
      text: PALETTE.white(INIT_MESSAGES.structureCreated),
    });
  }

  private async writeGitkeepFiles(openspecPath: string): Promise<void> {
    const projectPath = path.dirname(openspecPath);
    for (const relativeDir of ANCHORED_OPENSPEC_DIRS) {
      await ensureDirectoryAnchor(projectPath, relativeDir);
    }
  }

  // ═══════════════════════════════════════════════════════════
  // SKILL GENERATION & COMMAND RECONCILIATION
  // ═══════════════════════════════════════════════════════════

  /**
   * Generates skill files for each selected tool (skills only: no command
   * files), and removes the command files earlier versions generated.
   */
  private async generateSkillsAndCommands(
    projectPath: string,
    tools: ValidatedInitTool[],
    writeCopilotCloud: boolean
  ): Promise<{
    createdTools: typeof tools;
    refreshedTools: typeof tools;
    failedTools: Array<{ name: string; error: Error }>;
    removedCommandCount: number;
    leftCommandFiles: { kept: string[]; unchecked: string[] };
    removedSkillCount: number;
  }> {
    const createdTools: typeof tools = [];
    const refreshedTools: typeof tools = [];
    const failedTools: Array<{ name: string; error: Error }> = [];
    let removedCommandCount = 0;
    const leftCommandFiles = { kept: [] as string[], unchecked: [] as string[] };
    let removedSkillCount = 0;

    // Read global config for profile settings (use --profile override if set)
    const globalConfig = getGlobalConfig();
    const profile: Profile = this.resolveProfileOverride() ?? globalConfig.profile ?? 'core';
    const workflows = withRouter(getProfileWorkflows(profile, globalConfig.workflows));

    // Every tool's project skills are one shared copy in `.agents/skills/`,
    // written once for the selected tools and every tool already set up here
    // (so re-running init for one tool keeps the others listed).
    // `--tools none` sets up no tool and touches none already set up.
    const sharedToolIds =
      tools.length === 0
        ? []
        : [...new Set([...tools.map((tool) => tool.value), ...getConfiguredTools(projectPath)])];
    let ownFolderErrors = new Map<string, Error>();
    try {
      const shared = await installSharedSkills({
        projectPath,
        tools: AI_TOOLS.filter((tool) => sharedToolIds.includes(tool.value)),
        version: OPENSPEC_VERSION,
        workflowsFor: () => workflows,
        ops: realFileOps,
        view: DISK_VIEW,
        writesToDisk: true,
      });
      if (shared.writtenSkillCount === 0) removedSkillCount += shared.removedSkillCount;
      ownFolderErrors = shared.toolFailures;
    } catch (error) {
      // Every tool sharing the folder fails with this.
      const message = error instanceof Error ? error.message : String(error);
      const failure = new Error(INIT_MESSAGES.sharedSkillsWriteFailed(message));
      ownFolderErrors = new Map(
        AI_TOOLS.filter((tool) => sharedToolIds.includes(tool.value) && usesSharedSkills(tool))
          .map((tool) => [tool.value, failure])
      );
    }

    // Tools BR-OpenSpec no longer supports: remove what earlier releases
    // generated for them, keep what the user edited, and say so.
    for (const retired of await cleanUpRetiredTools(projectPath, {
      view: DISK_VIEW,
      remove: (fullPath) => fs.promises.unlink(fullPath),
      prune: true,
    })) {
      const [headline, ...detail] = formatRetiredToolCleanup(retired, sharedToolIds.includes(retired.tool.successor));
      console.log(chalk.yellow(headline));
      for (const line of detail) console.log(chalk.dim(line));
    }

    // Process each tool
    for (const tool of tools) {
      const spinner = ora(INIT_MESSAGES.settingUp(tool.name)).start();

      try {
        const ownFolderError = ownFolderErrors.get(tool.value);
        if (ownFolderError) throw ownFolderError;
        if (shouldReconcileCommandFilesForTool(tool.value)) {
          const reconciled = await reconcileCommandFiles(projectPath, tool.value, workflows);
          removedCommandCount += reconciled.removed.length;
          leftCommandFiles.kept.push(...reconciled.kept);
          leftCommandFiles.unchecked.push(...reconciled.unchecked);
          // The folders those files sat in, once nothing else is left in them.
          await pruneEmptyParents(projectPath, reconciled.removed.map((rel) => FileSystemUtils.toPosixPath(rel)));
        }
        if (tool.value === 'github-copilot' && writeCopilotCloud) {
          await writeCopilotCloudFiles(projectPath);
        }

        spinner.succeed(INIT_MESSAGES.setupComplete(tool.name));

        if (tool.wasConfigured) {
          refreshedTools.push(tool);
        } else {
          createdTools.push(tool);
        }
      } catch (error) {
        spinner.fail(INIT_MESSAGES.setupFailed(tool.name));
        failedTools.push({ name: tool.name, error: error as Error });
      }
    }

    // Tools already set up here, though not selected now, shared the install
    // above: report their folder failures and remove their generated command
    // files too (edited ones kept), as update would.
    const selectedIds = new Set(tools.map((tool) => tool.value));
    for (const other of AI_TOOLS.filter((tool) => sharedToolIds.includes(tool.value) && !selectedIds.has(tool.value))) {
      const failure = ownFolderErrors.get(other.value);
      if (failure) {
        // As update does: a tool whose folder failed keeps its commands.
        failedTools.push({ name: INIT_MESSAGES.alreadySetUpHere(other.name), error: failure });
        continue;
      }
      if (!shouldReconcileCommandFilesForTool(other.value)) continue;
      try {
        const reconciled = await reconcileCommandFiles(projectPath, other.value, workflows);
        removedCommandCount += reconciled.removed.length;
        leftCommandFiles.kept.push(...reconciled.kept);
        leftCommandFiles.unchecked.push(...reconciled.unchecked);
        await pruneEmptyParents(projectPath, reconciled.removed.map((rel) => FileSystemUtils.toPosixPath(rel)));
      } catch (error) {
        failedTools.push({ name: other.name, error: error as Error });
      }
    }

    for (const tool of [...createdTools, ...refreshedTools]) {
      for (const migration of migrateLegacyToolDirs(
        projectPath,
        [tool.value],
        'after-generation'
      )) {
        if (hasMovableContent(migration)) {
          console.log(chalk.dim(MIGRATION_MESSAGES.migratedToolContent(describeLegacyMigration(migration), migration.from, migration.to)));
        }
        const kept = keptInPlaceNotice(migration);
        if (kept) console.log(chalk.dim(kept));
      }
    }

    return {
      createdTools,
      refreshedTools,
      failedTools,
      removedCommandCount,
      leftCommandFiles,
      removedSkillCount,
    };
  }

  // ═══════════════════════════════════════════════════════════
  // CONFIG FILE
  // ═══════════════════════════════════════════════════════════

  private normalizeLanguage(language: string | undefined): string | undefined {
    if (language === undefined) return undefined;

    const normalized = language.trim();
    if (!normalized) {
      throw new Error(INIT_MESSAGES.languageRequiresValue);
    }
    if (/\p{Cc}|\p{Bidi_Control}|[\u200B\u2028\u2029\uFEFF]/u.test(normalized)) {
      throw new Error(INIT_MESSAGES.languageMustBeSingleLine);
    }
    const serializedContext = `${formatLanguageContext(normalized)}\n`;
    if (Buffer.byteLength(serializedContext, 'utf8') > MAX_CONTEXT_SIZE) {
      throw new Error(INIT_MESSAGES.languageTooLong(String(MAX_CONTEXT_SIZE / 1024)));
    }
    return normalized;
  }

  private languageContext(): string | undefined {
    if (!this.language) return undefined;
    return formatLanguageContext(this.language);
  }

  private async assertLanguageCanBeApplied(
    projectPath: string,
    openspecPath: string
  ): Promise<void> {
    const languageContext = this.languageContext();
    if (!languageContext) return;

    const configPath = path.join(openspecPath, 'config.yaml');
    const hasConfig = fs.existsSync(configPath) ||
      fs.existsSync(path.join(openspecPath, 'config.yml'));
    if (!hasConfig) {
      try {
        FileSystemUtils.assertProjectArtifactPath(projectPath, configPath);
      } catch (error) {
        const reason = error instanceof Error ? `: ${error.message}` : '';
        throw new Error(INIT_MESSAGES.languageCannotCreateConfig(reason));
      }
      if (!(await FileSystemUtils.canWriteFile(configPath))) {
        throw new Error(INIT_MESSAGES.languageConfigNotWritable);
      }
      return;
    }

    const existingContext = readProjectConfig(projectPath)?.context;
    if (existingContext?.includes(languageContext)) return;

    throw new Error(INIT_MESSAGES.languageDoesNotOverwriteConfig);
  }

  private async createConfig(openspecPath: string, _extendMode: boolean): Promise<'created' | 'exists' | 'skipped'> {
    const configPath = path.join(openspecPath, 'config.yaml');
    const configYmlPath = path.join(openspecPath, 'config.yml');
    const configYamlExists = fs.existsSync(configPath);
    const configYmlExists = fs.existsSync(configYmlPath);

    if (configYamlExists || configYmlExists) {
      return 'exists';
    }

    try {
      const yamlContent = serializeConfig({
        schema: DEFAULT_SCHEMA,
        context: this.languageContext(),
      });
      FileSystemUtils.assertProjectArtifactPath(path.dirname(openspecPath), configPath);
      await FileSystemUtils.writeFile(configPath, yamlContent);
      return 'created';
    } catch (error) {
      if (this.language) {
        const reason = error instanceof Error ? `: ${error.message}` : '';
        throw new Error(INIT_MESSAGES.languageConfigWriteFailed(reason));
      }
      return 'skipped';
    }
  }

  // ═══════════════════════════════════════════════════════════
  // UI & OUTPUT
  // ═══════════════════════════════════════════════════════════

  private displaySuccessMessage(
    projectPath: string,
    tools: ValidatedInitTool[],
    results: {
      createdTools: typeof tools;
      refreshedTools: typeof tools;
      failedTools: Array<{ name: string; error: Error }>;
      removedCommandCount: number;
      leftCommandFiles: { kept: string[]; unchecked: string[] };
      removedSkillCount: number;
    },
    configStatus: 'created' | 'exists' | 'skipped',
    copilot: {
      write: boolean;
      skippedUndecided: boolean;
      present: string[];
      collisions: string[];
      removed: number;
    },
    globalSkills?: { count: number }
  ): void {
    console.log();
    console.log(
      chalk.bold(
        results.failedTools.length > 0
          ? INIT_MESSAGES.setupIncompleteTitle
          : INIT_MESSAGES.setupCompleteTitle
      )
    );
    console.log();

    // Show created vs refreshed tools
    if (results.createdTools.length > 0) {
      console.log(INIT_MESSAGES.created(results.createdTools.map((t) => t.name).join(', ')));
    }
    if (results.refreshedTools.length > 0) {
      console.log(INIT_MESSAGES.refreshed(results.refreshedTools.map((t) => t.name).join(', ')));
    }

    // Show counts (respecting profile filter)
    const successfulTools = [...results.createdTools, ...results.refreshedTools];
    if (globalSkills) {
      console.log(INIT_MESSAGES.globalSkillsSummary(globalSkills.count));
    } else if (successfulTools.length > 0) {
      const globalConfig = getGlobalConfig();
      const profile: Profile = (this.profileOverride as Profile) ?? globalConfig.profile ?? 'core';
      const workflows = withRouter(getProfileWorkflows(profile, globalConfig.workflows));

      const toolFolders = new Set(successfulTools
        .filter((tool) => SKILL_LINKED_TOOL_IDS.has(tool.value))
        .map((tool) => `${installerAgent(tool.value).projectSkillsDir}/`));
      const locations = toolFolders.size ? INIT_MESSAGES.sharedSkillsAlsoIn([...toolFolders].join(', ')) : '';
      console.log(INIT_MESSAGES.sharedSkillsSummary(getSkillTemplates(workflows).length, locations));
    }

    // Show failures
    if (results.failedTools.length > 0) {
      console.log(chalk.red(INIT_MESSAGES.failed(results.failedTools.map((f) => `${f.name} (${f.error.message})`).join(', '))));
    }

    // Command files earlier versions generated, now removed
    if (results.removedCommandCount > 0) {
      console.log(chalk.dim(INIT_MESSAGES.removedCommandsSkillsOnly(results.removedCommandCount)));
    }
    for (const [headline, ...detail] of formatKeptCommandFiles(results.leftCommandFiles)) {
      console.log(chalk.yellow(headline));
      for (const line of detail) {
        console.log(chalk.dim(line));
      }
    }
    if (results.removedSkillCount > 0) {
      console.log(chalk.dim(INIT_MESSAGES.removedSkillDirs(results.removedSkillCount)));
    }

    // GitHub Copilot cloud files are opt-in — report what is actually on disk
    const copilotSucceeded = successfulTools.some((tool) => tool.value === 'github-copilot');
    if (copilotSucceeded && copilot.write) {
      if (copilot.present.length > 0) {
        console.log(INIT_MESSAGES.copilotCloudFiles(copilot.present.join(', ')));
      }
      if (copilot.collisions.length > 0) {
        console.log(chalk.dim(COPILOT_CLOUD_AGENT_MESSAGES.leftUntouched(copilot.collisions)));
      }
    } else if (copilotSucceeded && copilot.removed > 0) {
      console.log(chalk.dim(INIT_MESSAGES.removedCopilotCloudOptOut(copilot.removed)));
    } else if (copilotSucceeded && copilot.skippedUndecided) {
      console.log(chalk.dim(INIT_MESSAGES.copilotCloudSkipped));
    }

    // Show manual setup notes for tools that need extra configuration
    for (const tool of successfulTools.filter((tool) => !globalSkills || installerAgent(tool.value).id === 'universal')) {
      const setupNote = AI_TOOLS.find((t) => t.value === tool.value)?.setupNote;
      if (setupNote) {
        console.log(chalk.yellow(UPDATE_MESSAGES.setupRequiredFor(tool.name, setupNote)));
      }
    }

    // Config status
    if (configStatus === 'created') {
      console.log(INIT_MESSAGES.configCreated(DEFAULT_SCHEMA));
    } else if (configStatus === 'exists') {
      // Show actual filename (config.yaml or config.yml)
      const configYaml = path.join(projectPath, OPENSPEC_DIR_NAME, 'config.yaml');
      const configYml = path.join(projectPath, OPENSPEC_DIR_NAME, 'config.yml');
      const configName = fs.existsSync(configYaml) ? 'config.yaml' : fs.existsSync(configYml) ? 'config.yml' : 'config.yaml';
      console.log(INIT_MESSAGES.configExists(configName));
    } else {
      console.log(chalk.dim(INIT_MESSAGES.configSkipped));
    }

    // Getting started (task 7.6: show propose if in profile)
    const activeWorkflows = this.getActiveWorkflows();
    const activeDelivery: Delivery = getGlobalConfig().delivery ?? 'skills';
    // Each hint line must be a usable instruction for the tool it serves:
    // its documented skill invocation (Kimi Code: /skill:openspec-*; Codex
    // CLI: $openspec-*; others: /openspec-*). When the selection disagrees,
    // print one line per distinct instruction, labeled with the tools it
    // applies to.
    const startHintLines = (command: string): string[] => {
      const hintToTools = new Map<string, string[]>();
      for (const tool of successfulTools) {
        let hint: string;
        const skillReference = getSkillReferenceTransformer(tool.value)(command);
        if (usesNaturalLanguageSkillReferences(tool.value)) {
          hint = INIT_MESSAGES.startFirstChangeAskTool(tool.name, skillReference);
        } else if (tool.value === 'codex') {
          hint = INIT_MESSAGES.startFirstChangeCodex(skillReference, skillReference.slice(1));
        } else {
          hint = INIT_MESSAGES.startFirstChange(`${skillReference} "sua ideia"`);
        }
        hintToTools.set(hint, [...(hintToTools.get(hint) ?? []), tool.name]);
      }
      if (hintToTools.size === 0) {
        // No successful tools: name the skill in its default spelling.
        return [INIT_MESSAGES.startFirstChange(`${transformToSkillReferences(command)} "sua ideia"`)];
      }
      if (hintToTools.size === 1) {
        return [[...hintToTools.keys()][0]];
      }
      return [...hintToTools.entries()].map(([hint, toolNames]) => `${hint} (${toolNames.join(', ')})`);
    };
    const printStartHints = (command: string): void => {
      console.log(chalk.bold(INIT_MESSAGES.gettingStarted));
      for (const line of startHintLines(command)) {
        console.log(`  ${line}`);
      }
    };
    console.log();
    let advertisedAnInvocation = true;
    if (activeWorkflows.includes('propose')) {
      printStartHints('/opsx:propose');
    } else if (activeWorkflows.includes('new')) {
      printStartHints('/opsx:new');
    } else {
      console.log(INIT_MESSAGES.configureWorkflowsHint);
      advertisedAnInvocation = false;
    }

    if (advertisedAnInvocation && successfulTools.length > 0) {
      const optionalWorkflowsNote = formatOptionalWorkflowsNote(activeWorkflows);
      if (optionalWorkflowsNote) {
        console.log();
        for (const line of optionalWorkflowsNote) {
          console.log(chalk.dim(line));
        }
      }
    }

    // Links
    console.log();
    console.log(INIT_MESSAGES.learnMore(chalk.cyan(FORK_REPO_URL)));
    console.log(INIT_MESSAGES.feedback(chalk.cyan(`${FORK_REPO_URL}/issues`)));

    // Restart instruction for successfully configured IDE/editor-resident tools.
    const restartHint = formatIdeRestart(
      successfulTools.map((tool) => tool.value),
      activeDelivery
    );
    if (restartHint) {
      console.log();
      console.log(chalk.white(restartHint));
    }

    console.log();
  }

  private startSpinner(text: string) {
    return ora({
      text,
      stream: process.stdout,
      color: 'gray',
      spinner: PROGRESS_SPINNER,
    }).start();
  }
}
