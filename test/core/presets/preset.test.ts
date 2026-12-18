import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { getPackageSchemasDir } from '../../../src/core/artifact-graph/resolver.js';
import { PresetError } from '../../../src/core/presets/errors.js';
import { readPreset, type Preset } from '../../../src/core/presets/preset.js';
import { writePreset, writeSchema } from '../../helpers/presets.js';

const isWindows = process.platform === 'win32';

describe('readPreset', () => {
  let tempDir: string;
  let dir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-preset-'));
    dir = path.join(tempDir, 'collection');
    fs.mkdirSync(dir);
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  const read = (name: string, downloaded = false): Preset =>
    readPreset(name, { name: 'acme/presets', dir, downloaded });

  function problem(name: string, downloaded = false): PresetError {
    try {
      read(name, downloaded);
    } catch (error) {
      expect(error).toBeInstanceOf(PresetError);
      return error as PresetError;
    }
    throw new Error('Expected an error');
  }

  it('reads a preset that sets only a schema', () => {
    writePreset(dir, 'plain', 'schema: spec-driven\n');
    expect(read('plain')).toMatchObject({
      name: 'plain',
      filePath: path.join(dir, 'presets', 'plain.yaml'),
      schema: { name: 'spec-driven' },
      settings: { schema: 'spec-driven' },
    });
  });

  it('reads every setting a preset can have', () => {
    writePreset(
      dir,
      'full',
      `schema: spec-driven
context: Use feature flags.
rules:
  tasks: [Write the test first.]
operations:
  apply:
    guidance: [Commit after each task.]
lifecycle:
  actions:
    verify:
      instructions: Run the tests.
`
    );
    const preset = read('full');
    expect(preset.settings).toEqual({
      schema: 'spec-driven',
      context: 'Use feature flags.',
      rules: { tasks: ['Write the test first.'] },
      operations: { apply: { guidance: ['Commit after each task.'] } },
    });
  });

  it.each([
    ['no schema', 'context: hello\n'],
    ['an empty file', ''],
    ['an empty schema', 'schema: ""\n'],
    ['a list', '- schema\n'],
  ])('rejects a preset with %s', (_, content) => {
    writePreset(dir, 'bad', content);
    const error = problem('bad');
    expect(error.message).toContain("'bad'");
    expect(error.message).toContain('precisa definir schema');
    expect(error.diagnostic.code).toBe('preset_invalid');
  });

  it.each(['rule', 'store', 'references', 'githubCopilot', 'skillsScope', 'presets'])(
    'rejects a preset that sets %s',
    (field) => {
      writePreset(dir, 'bad', `schema: spec-driven\n${field}: something\n`);
      const error = problem('bad');
      expect(error.message).toContain("'bad'");
      expect(error.message).toContain(field);
    }
  );

  it('rejects a preset that is not valid YAML', () => {
    writePreset(dir, 'bad', 'schema: [\n');
    expect(problem('bad').message).toContain('não pode ser lido');
  });

  // Editing the downloaded copy of a repo would change the preset on this machine only.
  describe.each([
    ['in a downloaded repo', true],
    ['in a local folder', false],
  ])('says which file to fix %s', (_, downloaded) => {
    it.each([
      ['sets another field', 'schema: spec-driven\nrule: x\n', 'presets/bad.yaml'],
      ['has no schema', 'context: hello\n', 'presets/bad.yaml'],
      ['is empty', '', 'presets/bad.yaml'],
      ['is not valid YAML', 'schema: [\n', 'presets/bad.yaml'],
      ['uses a missing schema', 'schema: docs\n', 'schemas/docs'],
      ['uses an invalid schema', 'schema: broken\n', 'schemas/broken/schema.yaml'],
    ])('when a preset %s', (_problem, content, file) => {
      writePreset(dir, 'bad', content);
      fs.mkdirSync(path.join(dir, 'schemas', 'broken'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'schemas', 'broken', 'schema.yaml'), 'name: broken\n');

      const { message, diagnostic } = problem('bad', downloaded);
      if (downloaded) {
        expect(diagnostic.fix).toContain(`${file} em esse repositório`);
        expect(diagnostic.fix).toMatch(
          / Se o preset já estiver vinculado, execute: openspec preset update$/
        );
        expect(`${message} ${diagnostic.fix}`).not.toContain(dir);
      } else {
        expect(diagnostic.fix).toContain(path.join(dir, ...file.split('/')));
        expect(diagnostic.fix).not.toContain('preset update');
      }
    });
  });

  it('names the preset and the preset collection when the preset is missing', () => {
    const error = problem('missing');
    expect(error.message).toContain('missing');
    expect(error.message).toContain('acme/presets');
    expect(error.diagnostic.code).toBe('preset_not_found');
  });

  it("gives the same error when capital letters don't match", () => {
    writePreset(dir, 'Strict-TDD', 'schema: spec-driven\n');
    const error = problem('strict-tdd');
    expect(error.diagnostic.code).toBe('preset_not_found');
    expect(error.message).toBe("Não existe preset chamado 'strict-tdd' em acme/presets.");
  });

  // config.yaml leaves these out with a warning.
  it.each([
    ['context that is too large', `context: ${'x'.repeat(51 * 1024)}`, 'Contexto muito grande (51.0KB, limite: 50KB)'],
    ['context that is not text', 'context: [a]', "Campo 'context' inválido (deve ser string)"],
    ['rules that are not by artifact', 'rules: [a]', "Campo 'rules' inválido (deve ser um objeto)"],
    ['rules that are empty', 'rules:', "Campo 'rules' inválido (deve ser um objeto)"],
    [
      'rules that are not a list',
      'rules: {tasks: Run tests}',
      "Regras para 'tasks' devem ser um array de strings. rules.tasks é uma string",
    ],
    [
      'a rule that is not text',
      'rules: {tasks: [a: b]}',
      "Regras para 'tasks' devem ser um array de strings. rules.tasks[0] é um mapeamento",
    ],
    ['an empty rule', 'rules: {tasks: [""]}', "Algumas regras para 'tasks' são strings vazias"],
    ['operations that are a list', 'operations: [apply]', "Campo 'operations' inválido (deve ser um objeto)"],
    [
      'an unknown operation',
      'operations: {deploy: {guidance: [a]}}',
      "ID de operação desconhecido 'deploy'. IDs de operação suportados: apply, archive",
    ],
    [
      'an operation that is a list',
      'operations: {apply: [a]}',
      "Campo 'operations.apply' inválido (deve ser um objeto)",
    ],
    [
      'an unknown field in an operation',
      'operations: {apply: {guide: [a]}}',
      "Campo(s) desconhecido(s) em 'operations.apply': guide",
    ],
    [
      'guidance that is not a list',
      'operations: {apply: {guidance: a}}',
      "A orientação da operação 'apply' deve ser um array de strings",
    ],
    [
      'empty guidance',
      'operations: {apply: {guidance: [""]}}',
      "Algumas orientações da operação 'apply' são strings vazias",
    ],
  ])('rejects a preset with %s', (_, text, expected) => {
    writePreset(dir, 'bad', `schema: spec-driven\n${text}\n`);
    const { message, diagnostic } = problem('bad');
    expect(message).toContain(`O preset 'bad' de acme/presets não é válido: ${expected}`);
    expect(message).not.toMatch(/ignoran|na configura/i);
    expect(diagnostic.code).toBe('preset_invalid');
    expect(diagnostic.fix).toBe(`Corrija ${path.join(dir, 'presets', 'bad.yaml')}.`);
  });

  describe('schema', () => {
    it("comes from the preset's own preset collection", () => {
      writeSchema(path.join(dir, 'schemas'), 'tdd', ['tests']);
      writePreset(dir, 'strict', 'schema: tdd\n');
      expect(read('strict').schema).toEqual({ name: 'tdd', dir: path.join(dir, 'schemas', 'tdd') });
    });

    it('can be built in', () => {
      writePreset(dir, 'plain', 'schema: spec-driven\n');
      expect(read('plain').schema.dir).toBe(path.join(getPackageSchemasDir(), 'spec-driven'));
    });

    it("is the preset collection's when it has the name of a built-in one", () => {
      writeSchema(path.join(dir, 'schemas'), 'spec-driven', ['notes']);
      writePreset(dir, 'own', 'schema: spec-driven\n');
      expect(read('own').schema.dir).toBe(path.join(dir, 'schemas', 'spec-driven'));
    });

    it("must be in the preset collection or built in", () => {
      writePreset(dir, 'bad', 'schema: docs\n');
      const error = problem('bad');
      expect(error.message).toContain("'bad'");
      expect(error.message).toContain("'docs'");
    });

    it("must match its folder's capital letters", () => {
      writeSchema(path.join(dir, 'schemas'), 'TDD', ['tests']);
      writePreset(dir, 'bad', 'schema: tdd\n');
      expect(problem('bad').message).toContain("'tdd'");
    });

    it.each(['../schemas/tdd', './tdd', 'a/b', 'a\\b', '/tmp/tdd', 'C:\\tdd', '..', '.'])(
      'must be a name, not the path %s',
      (schema) => {
        writePreset(dir, 'bad', `schema: '${schema}'\n`);
        const error = problem('bad');
        expect(error.diagnostic.fix).toContain('nome do schema');
      }
    );

    it('must be valid', () => {
      fs.mkdirSync(path.join(dir, 'schemas', 'tdd'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'schemas', 'tdd', 'schema.yaml'), 'name: tdd\n');
      writePreset(dir, 'bad', 'schema: tdd\n');
      expect(problem('bad').message).toContain("'tdd', que não é válido");
    });

    // Creating a junction needs no special rights on Windows; a file link does.
    it.each(['schema', 'templates'])('must not link to a %s folder elsewhere', (what) => {
      const outside = path.join(tempDir, 'outside');
      writeSchema(outside, 'tdd', ['tests']);
      const link = path.join(dir, 'schemas', 'tdd', ...(what === 'templates' ? ['templates'] : []));
      fs.mkdirSync(path.dirname(link), { recursive: true });
      if (what === 'templates') {
        fs.copyFileSync(
          path.join(outside, 'tdd', 'schema.yaml'),
          path.join(dir, 'schemas', 'tdd', 'schema.yaml')
        );
      }
      fs.symlinkSync(
        path.join(outside, 'tdd', ...(what === 'templates' ? ['templates'] : [])),
        link,
        'junction'
      );
      writePreset(dir, 'bad', 'schema: tdd\n');
      expect(problem('bad').message).toContain("'tdd', que está fora da sua coleção de presets");
    });

    it('can link to a folder inside the preset collection', () => {
      writeSchema(path.join(dir, 'shared'), 'tdd', ['tests']);
      fs.mkdirSync(path.join(dir, 'schemas'));
      fs.symlinkSync(path.join(dir, 'shared', 'tdd'), path.join(dir, 'schemas', 'tdd'), 'junction');
      writePreset(dir, 'ok', 'schema: tdd\n');
      expect(read('ok').schema.name).toBe('tdd');
    });
  });

  it.skipIf(isWindows)('rejects a preset file that links outside its preset collection', () => {
    const outside = path.join(tempDir, 'secret.yaml');
    fs.writeFileSync(outside, 'schema: spec-driven\n');
    fs.mkdirSync(path.join(dir, 'presets'));
    fs.symlinkSync(outside, path.join(dir, 'presets', 'bad.yaml'));
    expect(problem('bad').diagnostic.code).toBe('preset_invalid');
  });
});
