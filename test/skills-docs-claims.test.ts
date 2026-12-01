import { describe, expect, it } from 'vitest';

import { getSkillTemplates } from '../src/core/shared/skill-generation.js';
import { SYNC_FALLBACK_SAFEGUARDS } from '../src/core/templates/workflows/archive-change.js';

// One text per skill: archive ships the exact same instructions regardless of
// whether `sync` is installed in the profile. At runtime the agent runs
// `openspec-sync-specs` if installed, or merges the delta inline following the
// fallback safeguards.
function archiveInstructions(workflows: string[]): string {
  const entry = getSkillTemplates(workflows).find((item) => item.workflowId === 'archive');
  expect(entry).toBeDefined();
  return entry!.template.instructions;
}

describe('archive sync handoff', () => {
  it('ships one skill text covering both openspec-sync-specs and inline fallback', () => {
    const withSync = archiveInstructions(['archive', 'sync']);
    const withoutSync = archiveInstructions(['archive']);

    expect(withSync).toBe(withoutSync);
    expect(withSync).toContain('execute o workflow `openspec-sync-specs` inline se essa skill estiver instalada');
    expect(withSync).toContain('faça você mesmo a mesclagem do delta para o spec principal inline');
    expect(withSync).toContain(SYNC_FALLBACK_SAFEGUARDS);
  });
});
