import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { parsePresetLinks } from '../src/core/presets/links.js';
import { createOpenSpecRoot } from './helpers/openspec-fixtures.js';
import { presetsYaml, writePreset } from './helpers/presets.js';
import { runCLI, type RunCLIResult } from './helpers/run-cli.js';
import { cleanupTempPath } from './helpers/temp-cleanup.js';

// The presets and links shown in EN and PT-BR docs must work with the real CLI.
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readDoc(...segments: string[]): string {
  return fs.readFileSync(path.join(REPO_ROOT, 'docs', ...segments), 'utf-8').replace(/\r\n/g, '\n');
}

function yamlFences(markdown: string): Array<Record<string, unknown>> {
  return [...markdown.matchAll(/^```yaml\n([\s\S]*?)^```$/gm)]
    .map((match) => parse(match[1]) as Record<string, unknown> | null)
    .filter((body): body is Record<string, unknown> => Boolean(body && typeof body === 'object'));
}

const GUIDE_EN = readDoc('presets.md');
const GUIDE_PT = readDoc('pt-BR', 'presets.md');
const CUSTOMIZATION_EN = readDoc('customization.md');
const CUSTOMIZATION_PT = readDoc('pt-BR', 'customization.md');

interface PresetLinkDocEntry {
  path?: string;
  repo?: string;
  sha?: string;
  use: string[];
}

const GUIDE_PRESETS = [
  ...yamlFences(GUIDE_EN).filter((body) => 'schema' in body).map((body, i) => [`docs/presets.md#${i + 1}`, body] as const),
  ...yamlFences(GUIDE_PT).filter((body) => 'schema' in body).map((body, i) => [`docs/pt-BR/presets.md#${i + 1}`, body] as const),
];

const LINKS: PresetLinkDocEntry[] = [
  ...yamlFences(GUIDE_EN),
  ...yamlFences(GUIDE_PT),
  ...yamlFences(CUSTOMIZATION_EN),
  ...yamlFences(CUSTOMIZATION_PT),
]
  .filter((body) => 'presets' in body)
  .flatMap((body) => body.presets as PresetLinkDocEntry[]);

describe('presets documentation', () => {
  let tempDir: string;
  let env: NodeJS.ProcessEnv;
  let counter = 0;

  beforeAll(() => {
    tempDir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-presets-docs-')));
    env = {
      XDG_DATA_HOME: path.join(tempDir, 'data'),
      XDG_CONFIG_HOME: path.join(tempDir, 'config'),
    };
  });

  afterAll(() => cleanupTempPath(tempDir));

  function project(): string {
    const dir = path.join(tempDir, `project-${counter++}`);
    createOpenSpecRoot(dir);
    return dir;
  }

  function run(args: string[], cwd: string): Promise<RunCLIResult> {
    return runCLI(args, { cwd, env });
  }

  it('finds preset and link examples in EN and PT-BR docs without deferred features', () => {
    expect(GUIDE_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(LINKS.length).toBeGreaterThan(2);

    for (const [label, guide] of [
      ['docs/presets.md', GUIDE_EN],
      ['docs/pt-BR/presets.md', GUIDE_PT],
    ] as const) {
      expect(guide, `${label} should omit --store`).not.toContain('--store');
      expect(guide, `${label} should omit doctor`).not.toContain('openspec doctor');
      expect(guide, `${label} should omit docs-lab`).not.toContain('docs-lab/');
    }
  });

  it.each(GUIDE_PRESETS)(
    'shows a preset that works (%s)',
    async (_, preset) => {
      const collection = path.join(tempDir, `collection-${counter++}`);
      writePreset(collection, 'strict-tdd', JSON.stringify(preset));
      const dir = project();
      fs.writeFileSync(
        path.join(dir, 'openspec', 'config.yaml'),
        presetsYaml([{ path: collection, use: ['strict-tdd'] }])
      );
      const result = await run(['status', '--json'], dir);
      expect(result.exitCode, result.stdout + result.stderr).toBe(0);
    }
  );

  it('shows links to git repos that are valid', () => {
    const entries = LINKS.filter((entry) => entry.repo);
    expect(entries.length).toBeGreaterThan(1);
    for (const entry of entries) {
      expect(parsePresetLinks([entry], 'config.yaml')).toEqual([entry]);
    }
  });

  it.each(LINKS.filter((entry) => entry.path).map((entry, idx) => [`${entry.path}#${idx}`, entry] as const))(
    'shows a link to a local folder that works (%s)',
    async (_, entry) => {
      const collection = path.join(tempDir, `collection-${counter++}`);
      for (const name of entry.use) {
        writePreset(collection, name, 'schema: spec-driven\n');
      }
      const dir = project();
      const config = path.join(dir, 'openspec', 'config.yaml');
      fs.writeFileSync(config, presetsYaml([{ ...entry, path: collection }]));
      const linked = await run(['status', '--json'], dir);
      expect(linked.exitCode, linked.stdout + linked.stderr).toBe(0);

      // The relative path shown in docs resolves against openspec/ and fails cleanly when absent.
      fs.writeFileSync(config, JSON.stringify({ presets: [entry] }));
      const shown = await run(['status', '--json'], dir);
      expect(JSON.parse(shown.stdout).status[0].code).toBe('preset_collection_missing');
    }
  );

  it('supports creating and inspecting a preset-backed change via documented flags', async () => {
    const collection = path.join(tempDir, `collection-${counter++}`);
    writePreset(collection, 'strict-tdd', 'schema: spec-driven\n');
    writePreset(collection, 'lightweight-tdd', 'schema: spec-driven\n');
    const dir = project();
    fs.writeFileSync(
      path.join(dir, 'openspec', 'config.yaml'),
      presetsYaml([{ path: collection, use: ['strict-tdd', 'lightweight-tdd'] }])
    );

    const created = await run(['new', 'change', 'add-login', '--preset', 'lightweight-tdd'], dir);
    expect(created.exitCode, created.stdout + created.stderr).toBe(0);
    expect(created.stdout).toContain('Preset: lightweight-tdd');

    const status = await run(['status', '--change', 'add-login', '--json'], dir);
    expect(status.exitCode, status.stdout + status.stderr).toBe(0);
    expect(JSON.parse(status.stdout).preset).toBe('lightweight-tdd');
  });
});
