import { describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKFLOW_TO_SKILL_DIR } from '../src/core/profile-sync-drift.js';
import { DELIVERY_RETIRED_NOTE } from '../src/commands/config.js';
import { ALL_WORKFLOWS } from '../src/core/profiles.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...segments: string[]) => fs.readFileSync(path.join(REPO_ROOT, ...segments), 'utf-8');
const UPGRADE_EN = read('docs', 'upgrade-to-3.md');
const UPGRADE_PT = read('docs', 'pt-BR', 'upgrade-to-3.md');

// The 3.0 docs and the CLI describe the same move to skills-only. Pin them to
// each other so neither can drift (upstream #2022 / #2223).
describe('BR-OpenSpec 3.0 documentation', () => {
  it('maps every 2.x command to the skill that replaces it, by the real skill names (EN + PT-BR)', () => {
    for (const workflow of ALL_WORKFLOWS) {
      const row = `| \`/opsx:${workflow}\` | \`${WORKFLOW_TO_SKILL_DIR[workflow]}\` |`;
      expect(UPGRADE_EN, `EN ${workflow}`).toContain(row);
      expect(UPGRADE_PT, `PT-BR ${workflow}`).toContain(row);
    }
  });

  it('warns that an edit inside a built-in skill is replaced on update (EN + PT-BR)', () => {
    // The guide must not promise that every edit is kept (upstream #2223 review).
    expect(UPGRADE_EN).not.toMatch(/never removed/i);
    expect(UPGRADE_EN).toContain('> [!WARNING]');
    expect(UPGRADE_EN).toContain('Save edits to built-in skills before updating');

    expect(UPGRADE_PT).not.toMatch(/nunca (são )?removid/i);
    expect(UPGRADE_PT).toContain('> [!WARNING]');
    expect(UPGRADE_PT).toContain('Salve edições em skills embutidas antes de atualizar');

    // The release note is a changeset until the release, then part of CHANGELOG.md.
    const changeset = path.join(REPO_ROOT, '.changeset', 'sync-upstream-2-2-0.md');
    const releaseNote = fs.existsSync(changeset) ? fs.readFileSync(changeset, 'utf-8') : read('CHANGELOG.md');
    expect(releaseNote).not.toMatch(/Nothing you edited is deleted/i);
    expect(releaseNote).not.toMatch(/Nada do que você editou é excluído/i);
  });

  it('shows the note the CLI prints for the retired delivery setting', () => {
    expect(read('docs', 'pt-BR', 'cli.md')).toContain(DELIVERY_RETIRED_NOTE);
  });

  it('no longer tells anyone to type /opsx:* commands outside the 1.x/2.x upgrade and migration pages', () => {
    // Pages that name /opsx:* only to explain historical concepts or the move away from it.
    const aboutLegacy = new Set([
      'docs/upgrade-to-3.md',
      'docs/pt-BR/upgrade-to-3.md',
      'docs/migration-guide.md',
      'docs/pt-BR/migration-guide.md',
      'docs/glossary.md',
      'docs/pt-BR/glossary.md',
    ]);
    const pages: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(path.join(REPO_ROOT, dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.md')) pages.push(rel);
      }
    };
    walk('docs');
    for (const page of [...pages, 'README.md', 'README.pt-BR.md'].filter((p) => !aboutLegacy.has(p))) {
      expect(read(page).replace(/https?:\/\/[^\s)>]+/g, ''), page).not.toMatch(/[/@]opsx[:-][a-z]/);
    }
  });

  it('is linked from the pages that mention the 3.0 upgrade', () => {
    for (const page of [
      ['docs', 'supported-tools.md'],
      ['docs', 'pt-BR', 'supported-tools.md'],
      ['docs', 'commands.md'],
      ['docs', 'pt-BR', 'commands.md'],
      ['docs', 'README.md'],
      ['docs', 'pt-BR', 'README.md'],
      ['README.md'],
      ['README.pt-BR.md'],
    ]) {
      expect(read(...page), page.join('/')).toMatch(/upgrade-to-3/);
    }
  });
});
