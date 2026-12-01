import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';

// Mock global config so tests don't depend on real config file
const mockGlobalConfig = vi.hoisted(() => ({
  current: { profile: 'core', delivery: 'both' } as { profile: string; delivery: string },
}));

vi.mock('../../src/core/global-config.js', () => ({
  getGlobalConfig: vi.fn(() => mockGlobalConfig.current),
  saveGlobalConfig: vi.fn(),
}));

import {
  addTool,
  removeTool,
  getCurrentToolIds,
  getEligibleTools,
  resolveToolsArg,
} from '../../src/core/tools-manager.js';
import { AI_TOOLS } from '../../src/core/config.js';
import { toolSupportsSkills } from '../../src/core/shared/index.js';
import { readSkillToolList } from '../../src/core/shared-skill-target.js';

// Helper utilities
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

describe('tools-manager', () => {
  let testDir: string;
  let configTempDir: string;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-tm-test-'));
    configTempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-config-tm-'));
    process.env.XDG_CONFIG_HOME = configTempDir;
    vi.stubEnv('HOME', path.join(testDir, 'home'));
    vi.stubEnv('USERPROFILE', path.join(testDir, 'home'));

    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(async () => {
    mockGlobalConfig.current = { profile: 'core', delivery: 'both' };
    vi.unstubAllEnvs();
    await fs.rm(testDir, { recursive: true, force: true });
    await fs.rm(configTempDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  // ─────────────────────────────────────────────────────────────────────────
  // addTool
  // ─────────────────────────────────────────────────────────────────────────

  describe('addTool', () => {
    it('creates shared skill files and links for claude (including router)', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const expectedSkillDirs = [
        'openspec',
        'openspec-propose',
        'openspec-explore',
        'openspec-apply-change',
        'openspec-update-change',
        'openspec-sync-specs',
        'openspec-archive-change',
      ];
      for (const dirName of expectedSkillDirs) {
        expect(await fileExists(path.join(testDir, '.agents', 'skills', dirName, 'SKILL.md'))).toBe(true);
        expect(await fileExists(path.join(testDir, '.claude', 'skills', dirName, 'SKILL.md'))).toBe(true);
      }
    });

    it('creates shared .agents/skills for universal tools like cursor', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'cursor')!;
      expect(await directoryExists(path.join(testDir, '.agents', 'skills'))).toBe(false);

      await addTool(testDir, tool);

      expect(await fileExists(path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md'))).toBe(true);
      expect(await directoryExists(path.join(testDir, '.cursor'))).toBe(false);
    });

    it('installs skills only and does not create command files for claude', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const commandFile = path.join(testDir, '.claude', 'commands', 'opsx', 'explore.md');
      expect(await fileExists(commandFile)).toBe(false);
    });

    it('skill files have valid YAML frontmatter', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const skillFile = path.join(testDir, '.claude', 'skills', 'openspec-explore', 'SKILL.md');
      const content = await fs.readFile(skillFile, 'utf-8');
      expect(content).toMatch(/^---\n/);
      expect(content).toContain('name:');
      expect(content).toContain('description:');
    });

    it('throws for a tool without any skill target', async () => {
      const tool = AI_TOOLS.find((t) => !toolSupportsSkills(t));
      if (!tool) return; // Skip if every tool supports skills

      await expect(addTool(testDir, tool)).rejects.toThrow(
        /não suporta geração de skills/
      );
    });

    it('links MiniMax Code skills inside the project under .minimax/skills', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'minimax-code')!;
      await addTool(testDir, tool);

      const projectSkill = path.join(
        testDir,
        '.minimax',
        'skills',
        'openspec-explore',
        'SKILL.md'
      );
      expect(await fileExists(projectSkill)).toBe(true);
      expect(await fileExists(path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md'))).toBe(true);
      expect(await directoryExists(path.join(testDir, 'home', '.minimax'))).toBe(false);
    });

    it('records multiple tools sharing .agents/skills together without overwriting each other', async () => {
      const agents = AI_TOOLS.find((t) => t.value === 'agents')!;
      const codex = AI_TOOLS.find((t) => t.value === 'codex')!;

      await addTool(testDir, agents);
      expect(readSkillToolList(testDir)).toEqual(['agents']);

      await addTool(testDir, codex);

      expect(readSkillToolList(testDir)).toEqual(['agents', 'codex']);
      expect(getCurrentToolIds(testDir).has('codex')).toBe(true);
      expect(getCurrentToolIds(testDir).has('agents')).toBe(true);
    });

    it('keeps shared .agents/skills syntax-neutral when combining codex and antigravity', async () => {
      const codex = AI_TOOLS.find((t) => t.value === 'codex')!;
      const antigravity = AI_TOOLS.find((t) => t.value === 'antigravity')!;

      await addTool(testDir, codex);
      await addTool(testDir, antigravity);

      expect(readSkillToolList(testDir)).toEqual(['antigravity', 'codex']);
      const exploreSkill = await fs.readFile(
        path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md'),
        'utf-8'
      );
      expect(exploreSkill).not.toContain('$openspec-');
      expect(exploreSkill).not.toContain('/openspec-');
      expect(
        await fileExists(path.join(testDir, '.agents', 'workflows', 'opsx-propose.md'))
      ).toBe(false);
    });

    it('is idempotent: re-running overwrites existing files', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const skillFile = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      await fs.writeFile(skillFile, '# Modified\n');

      await addTool(testDir, tool);

      const content = await fs.readFile(skillFile, 'utf-8');
      expect(content).not.toBe('# Modified\n');
      expect(content).toMatch(/^---\n/);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // removeTool
  // ─────────────────────────────────────────────────────────────────────────

  describe('removeTool', () => {
    it('removes OpenSpec skill links and shared skills when removing the last tool', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const skillDir = path.join(testDir, '.claude', 'skills', 'openspec-explore');
      const sharedSkillDir = path.join(testDir, '.agents', 'skills', 'openspec-explore');
      expect(await directoryExists(skillDir)).toBe(true);
      expect(await directoryExists(sharedSkillDir)).toBe(true);

      await removeTool(testDir, tool);

      expect(await directoryExists(skillDir)).toBe(false);
      expect(await directoryExists(sharedSkillDir)).toBe(false);
    });

    it('removes leftover legacy OpenSpec command files for a configured tool', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const commandFile = path.join(testDir, '.claude', 'commands', 'opsx', 'explore.md');
      await fs.mkdir(path.dirname(commandFile), { recursive: true });
      await fs.writeFile(
        commandFile,
        await fs.readFile(
          path.join(process.cwd(), 'test/fixtures/released-output/v1.0.0-claude-command-opsx-explore.md'),
          'utf-8'
        )
      );
      expect(await fileExists(commandFile)).toBe(true);

      const counts = await removeTool(testDir, tool);

      expect(counts.removedCommandCount).toBe(1);
      expect(await fileExists(commandFile)).toBe(false);
    });

    it('leaves non-OpenSpec files in the tool directory intact', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      // Add a custom non-OpenSpec file
      const customFile = path.join(testDir, '.claude', 'my-custom-prompt.md');
      await fs.writeFile(customFile, '# My custom prompt\n');

      await removeTool(testDir, tool);

      expect(await directoryExists(path.join(testDir, '.claude'))).toBe(true);
      expect(await fileExists(customFile)).toBe(true);
    });

    it('returns correct removal counts', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const counts = await removeTool(testDir, tool);

      expect(counts.removedSkillCount).toBeGreaterThan(0);
      expect(counts.removedCommandCount).toBe(0);
    });

    it('is safe on unconfigured tool (no-op)', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      const counts = await removeTool(testDir, tool);
      expect(counts.removedSkillCount).toBe(0);
      expect(counts.removedCommandCount).toBe(0);
    });

    it('drops the shared root marker when the last configured tool is removed', async () => {
      const codex = AI_TOOLS.find((t) => t.value === 'codex')!;
      await addTool(testDir, codex);
      expect(readSkillToolList(testDir)).toEqual(['codex']);

      const counts = await removeTool(testDir, codex);

      expect(counts.removedSkillCount).toBeGreaterThan(0);
      expect(readSkillToolList(testDir)).toEqual([]);
      expect(
        await fileExists(path.join(testDir, '.agents', 'skills', '.openspec-target'))
      ).toBe(false);
      expect(getCurrentToolIds(testDir).has('codex')).toBe(false);
    });

    it('removes managed skills left in a legacy root', async () => {
      const codex = AI_TOOLS.find((t) => t.value === 'codex')!;
      const legacySkill = path.join(
        testDir,
        '.codex',
        'skills',
        'openspec-explore',
        'SKILL.md'
      );
      await fs.mkdir(path.dirname(legacySkill), { recursive: true });
      await fs.writeFile(legacySkill, '# skill legada', 'utf-8');
      expect(getCurrentToolIds(testDir).has('codex')).toBe(true);

      const counts = await removeTool(testDir, codex);

      expect(counts.removedSkillCount).toBeGreaterThan(0);
      expect(await fileExists(legacySkill)).toBe(false);
      expect(getCurrentToolIds(testDir).has('codex')).toBe(false);
    });

    it('keeps shared .agents/skills when another tool remains configured (claude + cursor)', async () => {
      const claude = AI_TOOLS.find((t) => t.value === 'claude')!;
      const cursor = AI_TOOLS.find((t) => t.value === 'cursor')!;
      await addTool(testDir, claude);
      await addTool(testDir, cursor);

      const counts = await removeTool(testDir, claude);

      expect(counts.removedSkillCount).toBeGreaterThan(0);
      expect(await fileExists(path.join(testDir, '.claude', 'skills', 'openspec-explore', 'SKILL.md'))).toBe(false);
      expect(await fileExists(path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md'))).toBe(true);
      expect(readSkillToolList(testDir)).toEqual(['cursor']);
      expect(getCurrentToolIds(testDir).has('cursor')).toBe(true);
      expect(getCurrentToolIds(testDir).has('claude')).toBe(false);
    });

    it('keeps a shared root owned by another tool: removing codex spares agents', async () => {
      const agents = AI_TOOLS.find((t) => t.value === 'agents')!;
      const codex = AI_TOOLS.find((t) => t.value === 'codex')!;
      await addTool(testDir, agents);

      const skillFile = path.join(testDir, '.agents', 'skills', 'openspec-explore', 'SKILL.md');
      expect(await fileExists(skillFile)).toBe(true);

      const counts = await removeTool(testDir, codex);

      expect(counts.removedSkillCount).toBe(0);
      expect(await fileExists(skillFile)).toBe(true);
      expect(readSkillToolList(testDir)).toEqual(['agents']);
      expect(getCurrentToolIds(testDir).has('agents')).toBe(true);
    });

    it('removes MiniMax Code project-local links cleanly', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'minimax-code')!;
      await addTool(testDir, tool);

      const projectSkill = path.join(testDir, '.minimax', 'skills', 'openspec-explore', 'SKILL.md');
      expect(await fileExists(projectSkill)).toBe(true);

      const counts = await removeTool(testDir, tool);

      expect(counts.removedSkillCount).toBeGreaterThan(0);
      expect(await fileExists(projectSkill)).toBe(false);
    });

    it('does not delete through a tool directory linked outside the project', async () => {
      const outsideDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-tm-outside-'));
      const outsideSkill = path.join(outsideDir, 'skills', 'openspec-explore');
      await fs.mkdir(outsideSkill, { recursive: true });
      await fs.writeFile(path.join(outsideSkill, 'SKILL.md'), 'keep me');

      try {
        await fs.symlink(
          outsideDir,
          path.join(testDir, '.claude'),
          process.platform === 'win32' ? 'junction' : 'dir'
        );

        const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
        await expect(removeTool(testDir, tool)).rejects.toThrow('fora do diretório permitido');

        expect(await fileExists(path.join(outsideSkill, 'SKILL.md'))).toBe(true);
      } finally {
        await fs.rm(outsideDir, { recursive: true, force: true });
      }
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Codex: somente skills (o adapter de prompts globais foi aposentado)
  // ─────────────────────────────────────────────────────────────────────────

  describe('codex (skills-only)', () => {
    it('writes codex skills and no global prompts, even under commands delivery', async () => {
      mockGlobalConfig.current = { profile: 'core', delivery: 'commands' };

      const tool = AI_TOOLS.find((t) => t.value === 'codex')!;
      await addTool(testDir, tool);

      // O Codex lê a raiz canônica compartilhada `.agents/skills`.
      expect(
        await fileExists(path.join(testDir, '.agents', 'skills', 'openspec-propose', 'SKILL.md'))
      ).toBe(true);
      expect(
        await fileExists(path.join(testDir, '.codex', 'skills', 'openspec-propose', 'SKILL.md'))
      ).toBe(false);
      expect(
        await fileExists(path.join(process.env.CODEX_HOME!, 'prompts', 'opsx-propose.md'))
      ).toBe(false);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // getCurrentToolIds
  // ─────────────────────────────────────────────────────────────────────────

  describe('getCurrentToolIds', () => {
    it('returns empty set when no tools are configured', () => {
      const ids = getCurrentToolIds(testDir);
      expect(ids.size).toBe(0);
    });

    it('returns configured tool IDs after addTool', async () => {
      const tool = AI_TOOLS.find((t) => t.value === 'claude')!;
      await addTool(testDir, tool);

      const ids = getCurrentToolIds(testDir);
      expect(ids.has('claude')).toBe(true);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // getEligibleTools
  // ─────────────────────────────────────────────────────────────────────────

  describe('getEligibleTools', () => {
    it('returns only tools with a skill target', () => {
      const eligible = getEligibleTools();
      for (const tool of eligible) {
        expect(toolSupportsSkills(tool)).toBe(true);
      }
      expect(eligible.map((tool) => tool.value)).toContain('minimax-code');
    });

    it('includes common tools like claude and cursor', () => {
      const eligible = getEligibleTools();
      const ids = eligible.map((t) => t.value);
      expect(ids).toContain('claude');
      expect(ids).toContain('cursor');
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // resolveToolsArg
  // ─────────────────────────────────────────────────────────────────────────

  describe('resolveToolsArg', () => {
    it('"all" returns every eligible tool', () => {
      const all = resolveToolsArg('all');
      const eligible = getEligibleTools().map((t) => t.value);
      expect(all).toEqual(eligible);
    });

    it('"none" returns empty array', () => {
      expect(resolveToolsArg('none')).toEqual([]);
    });

    it('comma-separated list is parsed correctly', () => {
      expect(resolveToolsArg('claude,cursor')).toEqual(['claude', 'cursor']);
    });

    it('whitespace around IDs is trimmed', () => {
      expect(resolveToolsArg(' claude , cursor ')).toEqual(['claude', 'cursor']);
    });

    it('deduplicates IDs', () => {
      expect(resolveToolsArg('claude,claude')).toEqual(['claude']);
    });

    it('throws for retired tool IDs', () => {
      expect(() => resolveToolsArg('amazon-q')).toThrow(/Amazon Q Developer/);
    });

    it('throws for unknown tool IDs', () => {
      expect(() => resolveToolsArg('totally-unknown-tool')).toThrow(/Ferramenta\(s\) inválida\(s\)/);
    });

    it('throws when mixing "all" with specific IDs', () => {
      expect(() => resolveToolsArg('all,claude')).toThrow(/Não é possível combinar/);
    });

    it('throws for empty string', () => {
      expect(() => resolveToolsArg('')).toThrow();
    });
  });
});
