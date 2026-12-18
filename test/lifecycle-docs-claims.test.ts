import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

import { LIFECYCLE_HOOKS } from '../src/core/lifecycle.js';
import { createOpenSpecRoot } from './helpers/openspec-fixtures.js';
import { runCLI, type RunCLIResult } from './helpers/run-cli.js';
import { cleanupTempPath } from './helpers/temp-cleanup.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readDoc(...segments: string[]): string {
  return fs.readFileSync(path.join(REPO_ROOT, 'docs', ...segments), 'utf-8').replace(/\r\n/g, '\n');
}

function yamlLifecycleExamples(source: string, markdown: string): Array<{ source: string; body: Record<string, unknown> }> {
  return [...markdown.matchAll(/^```yaml\n([\s\S]*?)^```$/gm)]
    .map((match) => parse(match[1]) as Record<string, unknown> | null)
    .filter((body): body is Record<string, unknown> => Boolean(body && typeof body === 'object' && 'lifecycle' in body))
    .map((body, index) => ({ source: `${source}#${index + 1}`, body }));
}

const GUIDE_EN = readDoc('lifecycle-actions.md');
const GUIDE_PT = readDoc('pt-BR', 'lifecycle-actions.md');
const CUSTOMIZATION_EN = readDoc('customization.md');
const CUSTOMIZATION_PT = readDoc('pt-BR', 'customization.md');
const CLI_EN = readDoc('cli.md');
const CLI_PT = readDoc('pt-BR', 'cli.md');

const LIFECYCLE_EXAMPLES = [
  ...yamlLifecycleExamples('docs/lifecycle-actions.md', GUIDE_EN),
  ...yamlLifecycleExamples('docs/pt-BR/lifecycle-actions.md', GUIDE_PT),
  ...yamlLifecycleExamples('docs/customization.md', CUSTOMIZATION_EN),
  ...yamlLifecycleExamples('docs/pt-BR/customization.md', CUSTOMIZATION_PT),
];

describe('lifecycle actions documentation', () => {
  let tempDir: string;
  let env: NodeJS.ProcessEnv;
  let counter = 0;

  beforeAll(() => {
    tempDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-lifecycle-docs-')));
    env = {
      XDG_DATA_HOME: path.join(tempDir, 'data'),
      XDG_CONFIG_HOME: path.join(tempDir, 'config'),
    };
  });

  afterAll(() => cleanupTempPath(tempDir));

  function makeProject(configContent?: string): string {
    const dir = path.join(tempDir, `project-${counter++}`);
    createOpenSpecRoot(dir);
    if (configContent !== undefined) {
      fs.writeFileSync(path.join(dir, 'openspec', 'config.yaml'), configContent, 'utf-8');
    }
    return dir;
  }

  function run(args: string[], cwd: string): Promise<RunCLIResult> {
    return runCLI(args, { cwd, env });
  }

  it('documents every built-in lifecycle hook, modes, headings, and omits deferred store flags', () => {
    expect(LIFECYCLE_EXAMPLES.length).toBeGreaterThanOrEqual(4);

    for (const [label, guide] of [
      ['docs/lifecycle-actions.md', GUIDE_EN],
      ['docs/pt-BR/lifecycle-actions.md', GUIDE_PT],
    ] as const) {
      for (const hook of LIFECYCLE_HOOKS) {
        expect(guide, `${label} hook ${hook}`).toContain(hook);
      }
      expect(guide, `${label} custom.`).toContain('custom.');
      expect(guide, `${label} suggest`).toContain('suggest');
      expect(guide, `${label} auto`).toContain('auto');
      expect(guide, `${label} actions command`).toContain('openspec lifecycle actions');
      expect(guide, `${label} validate --all`).toContain('openspec validate --all');
      expect(guide, `${label} actions heading`).toContain('### Ações de lifecycle');
      expect(guide, `${label} error heading`).toContain('### Erro na configuração de lifecycle');
      expect(guide, `${label} should omit --store`).not.toContain('--store');
      expect(guide, `${label} should omit docs-lab`).not.toContain('docs-lab/');
    }

    for (const [label, cliDoc] of [
      ['docs/cli.md', CLI_EN],
      ['docs/pt-BR/cli.md', CLI_PT],
    ] as const) {
      expect(cliDoc, `${label} lifecycleError`).toContain('lifecycleError');
      expect(cliDoc, `${label} invalid_lifecycle_config`).toContain('invalid_lifecycle_config');
      expect(cliDoc, `${label} invalid_lifecycle_hook`).toContain('invalid_lifecycle_hook');
    }
  });

  it.each(LIFECYCLE_EXAMPLES.map((example) => [example.source, example.body]))(
    'shows a lifecycle YAML config that passes CLI inspection and validate --all (%s)',
    async (_, body) => {
      const dir = makeProject(stringify(body));
      const inspected = await run(['lifecycle', 'actions', '--json'], dir);
      expect(inspected.exitCode, inspected.stdout + inspected.stderr).toBe(0);
      const parsed = JSON.parse(inspected.stdout);
      expect(parsed.root?.path).toBe(dir);
      expect(Array.isArray(parsed.hooks)).toBe(true);
      expect(parsed.hooks.length).toBeGreaterThan(0);

      const validated = await run(['validate', '--all', '--json'], dir);
      expect(validated.exitCode, validated.stdout + validated.stderr).toBe(0);
    }
  );

  it('matches documented instructions, lifecycle actions, and invalid config contracts', async () => {
    const validConfig = stringify(LIFECYCLE_EXAMPLES[0].body);
    const dir = makeProject(validConfig);

    const created = await run(['new', 'change', 'smoke-check'], dir);
    expect(created.exitCode, created.stdout + created.stderr).toBe(0);

    const createJson = await run(['instructions', 'create', '--json'], dir);
    expect(createJson.exitCode, createJson.stdout + createJson.stderr).toBe(0);
    const createPayload = JSON.parse(createJson.stdout);
    expect(createPayload.lifecycle?.before?.length).toBeGreaterThan(0);
    expect(typeof createPayload.lifecycle?.handling).toBe('string');

    const applyText = await run(['instructions', 'apply', '--change', 'smoke-check'], dir);
    expect(applyText.exitCode, applyText.stdout + applyText.stderr).toBe(0);
    expect(applyText.stdout).toContain('### Ações de lifecycle');

    const invalidHook = await run(['lifecycle', 'actions', '--at', 'not-a-hook', '--json'], dir);
    expect(invalidHook.exitCode).toBe(1);
    expect(JSON.parse(invalidHook.stdout).status?.[0]?.code).toBe('invalid_lifecycle_hook');

    // Invalid lifecycle config: instructions still exits 0 with lifecycleError, while lifecycle actions and validate --all exit 1.
    const badDir = makeProject(
      [
        'lifecycle:',
        '  actions:',
        '    check:',
        '      instructions: Check requirements.',
        '  triggers:',
        '    - on: change.apply.before',
        '      action: check',
        '      mode: suggest',
        '      policy: gate',
      ].join('\n')
    );

    const badCreateJson = await run(['instructions', 'create', '--json'], badDir);
    expect(badCreateJson.exitCode, badCreateJson.stdout + badCreateJson.stderr).toBe(0);
    const badPayload = JSON.parse(badCreateJson.stdout);
    expect(badPayload.lifecycle).toBeUndefined();
    expect(badPayload.lifecycleError?.message).toBeTruthy();
    expect(Array.isArray(badPayload.lifecycleError?.issues)).toBe(true);
    expect(badPayload.lifecycleError?.fix).toBeTruthy();

    const badCreateText = await run(['instructions', 'create'], badDir);
    expect(badCreateText.exitCode).toBe(0);
    expect(badCreateText.stdout).toContain('### Erro na configuração de lifecycle');

    const badLifecycle = await run(['lifecycle', 'actions', '--json'], badDir);
    expect(badLifecycle.exitCode).toBe(1);
    expect(JSON.parse(badLifecycle.stdout).status?.[0]?.code).toBe('invalid_lifecycle_config');

    const badValidate = await run(['validate', '--all', '--json'], badDir);
    expect(badValidate.exitCode).toBe(1);
    const validatePayload = JSON.parse(badValidate.stdout);
    expect(validatePayload.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'lifecycle', type: 'config', valid: false }),
      ])
    );
  });
});
