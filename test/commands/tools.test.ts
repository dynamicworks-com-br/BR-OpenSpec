import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// Mock global config so tests don't depend on real config file
vi.mock('../../src/core/global-config.js', () => ({
  getGlobalConfig: vi.fn(() => ({ profile: 'core', delivery: 'both' })),
  saveGlobalConfig: vi.fn(),
}));

import { registerToolsCommand } from '../../src/commands/tools.js';
import { Command } from 'commander';
import { AI_TOOLS } from '../../src/core/config.js';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function directoryExists(dirPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Run the tools command programmatically, resolving or rejecting based on
 * process.exit calls and error throws.
 */
async function runToolsCommand(
  args: string[],
  projectDir: string
): Promise<{ exitCode: number | null }> {
  let capturedExitCode: number | null = null;

  const exitSpy = vi
    .spyOn(process, 'exit')
    .mockImplementation((code?: number | string | null | undefined) => {
      capturedExitCode = typeof code === 'number' ? code : 0;
      throw new Error(`process.exit(${capturedExitCode})`);
    });

  const program = new Command();
  program.exitOverride();
  registerToolsCommand(program);

  try {
    await program.parseAsync(['tools', ...args], {
      from: 'user',
    });
    return { exitCode: 0 };
  } catch (err: any) {
    if (err?.message?.startsWith('process.exit(')) {
      return { exitCode: capturedExitCode };
    }
    // Commander throws on --help and unknown commands
    if (err?.code === 'commander.helpDisplayed' || err?.code === 'commander.unknownOption') {
      return { exitCode: 0 };
    }
    throw err;
  } finally {
    exitSpy.mockRestore();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────────────────

describe('tools command', () => {
  let testDir: string;
  let configTempDir: string;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-tools-cmd-test-'));
    configTempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-config-tools-'));
    process.env.XDG_CONFIG_HOME = configTempDir;
    // O alvo de skills do MiniMax Code sai do home do usuário: isolar para o
    // picker/`getCurrentToolIds` não enxergarem o `~/.minimax` real.
    vi.stubEnv('HOME', path.join(testDir, 'home'));
    vi.stubEnv('USERPROFILE', path.join(testDir, 'home'));

    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(testDir, { recursive: true, force: true });
    await fs.rm(configTempDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Initialization guard
  // ─────────────────────────────────────────────────────────────────────────

  describe('initialization guard', () => {
    it('exits with code 1 when project is not initialized', async () => {
      // testDir has no openspec/config.yaml
      const result = await runToolsCommand(['--add', 'claude', testDir], testDir);
      expect(result.exitCode).toBe(1);
    });

    it('proceeds when project is initialized (openspec/config.yaml exists)', async () => {
      await fs.mkdir(path.join(testDir, 'openspec'), { recursive: true });
      await fs.writeFile(path.join(testDir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');

      const result = await runToolsCommand(['--add', 'claude', testDir], testDir);
      expect(result.exitCode).toBe(0);
    });

    it('also accepts openspec/config.yml', async () => {
      await fs.mkdir(path.join(testDir, 'openspec'), { recursive: true });
      await fs.writeFile(path.join(testDir, 'openspec', 'config.yml'), 'schema: spec-driven\n');

      const result = await runToolsCommand(['--add', 'claude', testDir], testDir);
      expect(result.exitCode).toBe(0);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // --add flag
  // ─────────────────────────────────────────────────────────────────────────

  describe('--add flag', () => {
    beforeEach(async () => {
      await fs.mkdir(path.join(testDir, 'openspec'), { recursive: true });
      await fs.writeFile(path.join(testDir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
    });

    it('creates skill files only for the specified tool', async () => {
      const result = await runToolsCommand(['--add', 'claude', testDir], testDir);
      expect(result.exitCode).toBe(0);

      const sharedSkill = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      const skillFile = path.join(testDir, '.claude', 'skills', 'openspec-explore', 'SKILL.md');
      expect(await fileExists(sharedSkill)).toBe(true);
      expect(await fileExists(skillFile)).toBe(true);

      const commandFile = path.join(testDir, '.claude', 'commands', 'opsx', 'explore.md');
      expect(await fileExists(commandFile)).toBe(false);
    });

    it('supports comma-separated tool list', async () => {
      const result = await runToolsCommand(['--add', 'claude,cursor', testDir], testDir);
      expect(result.exitCode).toBe(0);

      const claudeSkill = path.join(testDir, '.claude', 'skills', 'openspec-explore', 'SKILL.md');
      const sharedSkill = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      expect(await fileExists(claudeSkill)).toBe(true);
      expect(await fileExists(sharedSkill)).toBe(true);
    });

    it('exits with code 1 for an unknown tool ID', async () => {
      const result = await runToolsCommand(['--add', 'totally-unknown-tool', testDir], testDir);
      expect(result.exitCode).toBe(1);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // --remove flag
  // ─────────────────────────────────────────────────────────────────────────

  describe('--remove flag', () => {
    beforeEach(async () => {
      await fs.mkdir(path.join(testDir, 'openspec'), { recursive: true });
      await fs.writeFile(path.join(testDir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
    });

    it('removes OpenSpec skill and command files', async () => {
      // First add, then remove
      await runToolsCommand(['--add', 'claude', testDir], testDir);

      const skillFile = path.join(testDir, '.claude', 'skills', 'openspec-explore', 'SKILL.md');
      expect(await fileExists(skillFile)).toBe(true);

      const result = await runToolsCommand(['--remove', 'claude', testDir], testDir);
      expect(result.exitCode).toBe(0);

      expect(await fileExists(skillFile)).toBe(false);
    });

    it('leaves the tool directory intact after removal', async () => {
      await runToolsCommand(['--add', 'claude', testDir], testDir);

      // Add a non-OpenSpec file
      const customFile = path.join(testDir, '.claude', 'custom.md');
      await fs.writeFile(customFile, '# Custom\n');

      await runToolsCommand(['--remove', 'claude', testDir], testDir);

      expect(await directoryExists(path.join(testDir, '.claude'))).toBe(true);
      expect(await fileExists(customFile)).toBe(true);
    });

    it('is safe when the tool was never configured (no-op)', async () => {
      const result = await runToolsCommand(['--remove', 'claude', testDir], testDir);
      expect(result.exitCode).toBe(0);
    });

    it('does not delete the shared .agents tree owned by another tool', async () => {
      // `codex` e `agents` compartilham `.agents/skills`: remover a ferramenta
      // que não é dona da árvore apagaria as skills da outra.
      await runToolsCommand(['--add', 'agents', testDir], testDir);

      const skillFile = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      const marker = path.join(testDir, '.agents', 'skills', '.openspec-target');
      expect(await fileExists(skillFile)).toBe(true);

      const result = await runToolsCommand(['--remove', 'codex', testDir], testDir);
      expect(result.exitCode).toBe(0);

      expect(await fileExists(skillFile)).toBe(true);
      expect(await fs.readFile(marker, 'utf-8')).toBe('agents\n');
    });

    it('drops the shared root marker when its owner is removed', async () => {
      await runToolsCommand(['--add', 'codex', testDir], testDir);

      const skillFile = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      const marker = path.join(testDir, '.agents', 'skills', '.openspec-target');
      expect(await fileExists(skillFile)).toBe(true);
      expect(await fileExists(marker)).toBe(true);

      const result = await runToolsCommand(['--remove', 'codex', testDir], testDir);
      expect(result.exitCode).toBe(0);

      expect(await fileExists(skillFile)).toBe(false);
      expect(await fileExists(marker)).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // --add and --remove together (no overlap)
  // ─────────────────────────────────────────────────────────────────────────

  describe('--add and --remove together', () => {
    beforeEach(async () => {
      await fs.mkdir(path.join(testDir, 'openspec'), { recursive: true });
      await fs.writeFile(path.join(testDir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
    });

    it('adds and removes non-overlapping tools in one pass', async () => {
      // Pre-configure devin so we can remove it
      await runToolsCommand(['--add', 'devin', testDir], testDir);

      const devinSkill = path.join(testDir, '.devin', 'skills', 'openspec-explore', 'SKILL.md');
      const sharedSkill = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      const marker = path.join(testDir, '.agents', 'skills', '.openspec-target');
      expect(await fileExists(devinSkill)).toBe(true);
      expect(await fileExists(sharedSkill)).toBe(true);
      expect(await fs.readFile(marker, 'utf-8')).toBe('devin own-files\n');

      // Now add claude and remove devin
      const result = await runToolsCommand(
        ['--add', 'claude', '--remove', 'devin', testDir],
        testDir
      );
      expect(result.exitCode).toBe(0);

      const claudeSkill = path.join(testDir, '.claude', 'skills', 'openspec-explore', 'SKILL.md');
      expect(await fileExists(claudeSkill)).toBe(true);
      expect(await fileExists(sharedSkill)).toBe(true);
      expect(await fileExists(devinSkill)).toBe(false);
      expect(await fs.readFile(marker, 'utf-8')).toBe('claude own-files\n');
    });

    it('exits with code 1 when the same tool appears in both --add and --remove', async () => {
      const result = await runToolsCommand(
        ['--add', 'claude', '--remove', 'claude', testDir],
        testDir
      );
      expect(result.exitCode).toBe(1);
    });
  });
});
