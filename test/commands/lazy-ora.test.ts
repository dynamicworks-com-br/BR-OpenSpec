import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Ensures command modules that support `--json` do not eagerly import `ora`
 * at module evaluation time (#2116).
 */
describe('lazy ora loading in command modules (#2116)', () => {
  const commandFiles = [
    'src/commands/schema.ts',
    'src/commands/validate.ts',
    'src/commands/workflow/instructions.ts',
    'src/commands/workflow/new-change.ts',
    'src/commands/workflow/status.ts',
    'src/commands/workflow/templates.ts',
  ];

  it.each(commandFiles)('%s imports ora only as a type or dynamically', (relPath) => {
    const content = fs.readFileSync(path.join(process.cwd(), relPath), 'utf-8');
    expect(content).not.toMatch(/^\s*import\s+(?!type\b)[^;]*['"]ora['"]/m);
    expect(content).toContain("import('ora')");
  });
});
