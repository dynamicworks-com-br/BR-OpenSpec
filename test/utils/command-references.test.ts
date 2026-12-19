import { describe, it, expect } from 'vitest';
import {
  getSkillReferenceTransformer,
  getTransformerForTool,
  transformToSkillReferences,
} from '../../src/utils/command-references.js';
import { getApplyChangeSkillTemplate } from '../../src/core/templates/workflows/apply-change.js';

describe('transformToSkillReferences', () => {
  describe('all known commands', () => {
    const mappings: Array<[string, string]> = [
      ['/opsx:new', '/openspec-new-change'],
      ['/opsx:continue', '/openspec-continue-change'],
      ['/opsx:apply', '/openspec-apply-change'],
      ['/opsx:update', '/openspec-update-change'],
      ['/opsx:ff', '/openspec-ff-change'],
      ['/opsx:sync', '/openspec-sync-specs'],
      ['/opsx:archive', '/openspec-archive-change'],
      ['/opsx:bulk-archive', '/openspec-bulk-archive-change'],
      ['/opsx:verify', '/openspec-verify-change'],
      ['/opsx:explore', '/openspec-explore'],
      ['/opsx:onboard', '/openspec-onboard'],
      ['/opsx:propose', '/openspec-propose'],
    ];

    for (const [command, skill] of mappings) {
      it(`should transform ${command} to ${skill}`, () => {
        expect(transformToSkillReferences(command)).toBe(skill);
      });
    }
  });

  describe('multiline content and edge cases', () => {
    it('should transform references in text and preserve surrounding copy', () => {
      const input = `Use /opsx:new to start a change.
Then run \`/opsx:apply\` and /opsx:archive.`;
      const expected = `Use /openspec-new-change to start a change.
Then run \`/openspec-apply-change\` and /openspec-archive-change.`;
      expect(transformToSkillReferences(input)).toBe(expected);
    });

    it('should leave unknown command references unchanged', () => {
      const input = 'Try /opsx:unknown-command here';
      expect(transformToSkillReferences(input)).toBe(input);
    });
  });
});

describe('getSkillReferenceTransformer', () => {
  it('defaults to /openspec-* for tools whose invocation syntax matches', () => {
    expect(getSkillReferenceTransformer('claude')).toBe(transformToSkillReferences);
    expect(getSkillReferenceTransformer('cursor')).toBe(transformToSkillReferences);
    expect(getSkillReferenceTransformer('vibe')).toBe(transformToSkillReferences);
    expect(getSkillReferenceTransformer('forgecode')('/opsx:apply')).toBe('/openspec-apply-change');
    expect(getSkillReferenceTransformer('hermes')('/opsx:apply')).toBe('/openspec-apply-change');
    expect(getSkillReferenceTransformer('dsh')('/opsx:apply')).toBe('/openspec-apply-change');
  });

  it('uses /skill:<name> for Kimi Code, per its documented invocation syntax', () => {
    const transformer = getSkillReferenceTransformer('kimi');
    expect(transformer('/opsx:propose')).toBe('/skill:openspec-propose');
    expect(transformer('Run `/opsx:apply` then /opsx:archive')).toBe(
      'Run `/skill:openspec-apply-change` then /skill:openspec-archive-change'
    );
    expect(transformer('/opsx:unknown-command')).toBe('/opsx:unknown-command');
  });

  it('uses $<name> for Codex CLI, which does not recognize the /<name> form', () => {
    const transformer = getSkillReferenceTransformer('codex');
    expect(transformer('/opsx:propose')).toBe('$openspec-propose');
    expect(transformer('Run /opsx:apply next')).toBe('Run $openspec-apply-change next');
  });

  it('uses natural-language skill references for a tool with no slash invocation', () => {
    const transformer = getSkillReferenceTransformer('rovodev');
    expect(transformer('/opsx:propose')).toBe('a skill openspec-propose');
    expect(transformer('Run `/opsx:apply` then /opsx:archive')).toBe(
      'Run `a skill openspec-apply-change` then a skill openspec-archive-change'
    );
    expect(transformer('/opsx:propose')).not.toMatch(/\/openspec-/);
    expect(transformer('/opsx:unknown-command')).toBe('/opsx:unknown-command');
  });
});

describe('getTransformerForTool', () => {
  it('points a tool that had commands at skills, even under the old commands delivery', () => {
    const transformer = getTransformerForTool('cursor', 'commands', 'adapter-backed', { style: 'flat', prefix: '/' });
    const text = transformer ? transformer('Run /opsx:apply next') : 'Run /opsx:apply next';
    expect(text).not.toMatch(/[/@]opsx[:-]/);
    expect(text).toContain('openspec-apply-change');
  });

  it('selects shared-tree-safe Codex skill references', () => {
    // O Codex precisa de $<nome>; os consumidores genéricos da mesma árvore
    // canônica `.agents` precisam de /<nome>. As duas formas ficam explícitas
    // para que nenhum dos dois alvos quebre.
    const transformer = getTransformerForTool('codex', 'both', 'skills-invocable', undefined);
    expect(transformer?.('Run /opsx:apply next')).toBe(
      'Run $openspec-apply-change (Codex) ou /openspec-apply-change (outros agentes) next'
    );
  });
});

describe('apply skill template generates valid per-target invocations', () => {
  const skill = getApplyChangeSkillTemplate().instructions;

  const cases = [
    { tool: 'default (skills.sh)', transform: transformToSkillReferences, apply: '/openspec-apply-change' },
    { tool: 'codex', transform: getSkillReferenceTransformer('codex'), apply: '$openspec-apply-change' },
    { tool: 'kimi', transform: getSkillReferenceTransformer('kimi'), apply: '/skill:openspec-apply-change' },
  ];

  for (const { tool, transform, apply } of cases) {
    it(`emits ${tool} skill invocations for the selected change`, () => {
      const out = transform(skill);
      expect(out).toContain(`${apply} add-auth`);
      expect(out).not.toMatch(/\/opsx:(continue|apply|archive)/);
    });
  }
});
