import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { promises as fs } from 'fs';
import { existsSync, readFileSync, readdirSync } from 'fs';
import os from 'os';
import path from 'path';
import { runCLI } from '../helpers/run-cli.js';
import { getRouterSkillTemplate, ROUTER_SKILL_NAME } from '../../src/core/templates/workflows/router.js';
import { generateSkillFiles } from '../../src/core/shared/skill-generation.js';
import { transformToSkillReferences } from '../../src/utils/command-references.js';

const ROUTER = ROUTER_SKILL_NAME;
const REFERENCES = [
  'references/answers.md',
  'references/project-config.md',
  'references/where-things-stand.md',
];
const ROUTER_FILES = ['SKILL.md', ...REFERENCES];

/** Every file in a skill folder, by path inside it. */
const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();

describe('the router skill template (BR-OpenSpec)', () => {
  it('routes to code-review and omits deferred store/doctor commands', () => {
    const template = getRouterSkillTemplate();
    const files = generateSkillFiles(template, 'TEST', transformToSkillReferences);
    const skill = files.get('SKILL.md')!;
    const answers = files.get('references/answers.md')!;
    const whereThingsStand = files.get('references/where-things-stand.md')!;

    expect([...files.keys()].sort()).toEqual(ROUTER_FILES);
    for (const reference of REFERENCES) {
      expect(skill).toContain(`\`${reference}\``);
    }
    expect(template.instructions).toContain('`/opsx:code-review`');
    expect(template.instructions).toContain('code-review (opcional)');
    expect(skill).toContain('/openspec-code-review');
    expect(skill).toContain('Se a skill necessária não estiver disponível');
    expect(skill).not.toContain('without-skills.md');

    for (const text of [skill, answers, whereThingsStand]) {
      expect(text).not.toContain('--store');
      expect(text).not.toContain('openspec store');
      expect(text).not.toContain('openspec doctor');
    }
    expect(answers).toContain('openspec validate --all');
    expect(answers).toContain('openspec feedback');
  });
});

describe('the router skill and its references in a project', { timeout: 60_000 }, () => {
  let box: string;
  let home: string;
  let env: NodeJS.ProcessEnv;

  beforeEach(async () => {
    box = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-router-')));
    home = path.join(box, 'home');
    await fs.mkdir(home, { recursive: true });
    env = {
      HOME: home,
      USERPROFILE: home,
      XDG_CONFIG_HOME: path.join(home, '.config'),
      XDG_DATA_HOME: path.join(home, '.local', 'share'),
      XDG_STATE_HOME: path.join(home, '.local', 'state'),
      LOCALAPPDATA: path.join(home, 'AppData', 'Local'),
      APPDATA: path.join(home, 'AppData', 'Roaming'),
      CODEX_HOME: path.join(home, '.codex'),
      CLAUDE_CONFIG_DIR: path.join(home, '.claude'),
    };
  });

  afterEach(async () => {
    await fs.rm(box, { recursive: true, force: true });
  });

  const project = async () => {
    const dir = path.join(box, 'app');
    await fs.mkdir(dir, { recursive: true });
    return dir;
  };
  const cli = async (cwd: string, ...args: string[]) => {
    const result = await runCLI(args, { cwd, env, timeoutMs: 60000 });
    expect(result.exitCode, result.stderr || result.stdout).toBe(0);
    return result;
  };
  const setWorkflows = async (workflows: string[]) => {
    const file = path.join(home, '.config', 'openspec', 'config.json');
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify({ profile: 'custom', workflows }));
  };
  const makeStale = async (folder: string) => {
    await fs.rm(path.join(folder, 'references', 'project-config.md'));
    await fs.writeFile(path.join(folder, 'references', 'answers.md'), 'Referência antiga.\n');
    const skill = path.join(folder, 'SKILL.md');
    await fs.writeFile(skill, readFileSync(skill, 'utf8').replace(/references: "[0-9a-f]+"/, 'references: "000000000000"'));
  };
  const damageReferences = async (folder: string) => {
    await fs.rm(path.join(folder, 'references', 'project-config.md'));
    await fs.appendFile(path.join(folder, 'references', 'where-things-stand.md'), 'Edição local.\n');
  };

  it('installs the router and its references for a project tool', async () => {
    const dir = await project();
    await cli(dir, 'init', '--tools', 'claude', '--no-animation');

    const routerDir = path.join(dir, '.claude', 'skills', ROUTER);
    expect(filesIn(routerDir)).toEqual(ROUTER_FILES);
    expect(readFileSync(path.join(routerDir, 'SKILL.md'), 'utf8')).toContain('references:');
  });

  it('refreshes a stale reference and repairs a deleted/edited reference on update', async () => {
    const dir = await project();
    await cli(dir, 'init', '--tools', 'claude', '--no-animation');
    const routerDir = path.join(dir, '.claude', 'skills', ROUTER);
    const originalAnswers = readFileSync(path.join(routerDir, 'references', 'answers.md'), 'utf8');
    const originalProjectConfig = readFileSync(path.join(routerDir, 'references', 'project-config.md'), 'utf8');
    const originalWhere = readFileSync(path.join(routerDir, 'references', 'where-things-stand.md'), 'utf8');

    await makeStale(routerDir);
    await cli(dir, 'update');
    expect(readFileSync(path.join(routerDir, 'references', 'answers.md'), 'utf8')).toBe(originalAnswers);
    expect(readFileSync(path.join(routerDir, 'references', 'project-config.md'), 'utf8')).toBe(originalProjectConfig);

    await damageReferences(routerDir);
    await cli(dir, 'update');
    expect(readFileSync(path.join(routerDir, 'references', 'answers.md'), 'utf8')).toBe(originalAnswers);
    expect(readFileSync(path.join(routerDir, 'references', 'project-config.md'), 'utf8')).toBe(originalProjectConfig);
    expect(readFileSync(path.join(routerDir, 'references', 'where-things-stand.md'), 'utf8')).toBe(originalWhere);
  });

  it('keeps the router on a custom profile and removes it when the profile has no workflows', async () => {
    const dir = await project();
    await cli(dir, 'init', '--tools', 'claude', '--no-animation');
    await setWorkflows(['apply']);

    const update = await cli(dir, 'update');
    const skillsDir = path.join(dir, '.claude', 'skills');
    expect(readdirSync(skillsDir).sort()).toEqual([ROUTER, 'openspec-apply-change']);
    expect(update.stdout).not.toContain('router');

    await setWorkflows([]);
    await cli(dir, 'update');
    expect(existsSync(path.join(skillsDir, ROUTER))).toBe(false);
  });
});
