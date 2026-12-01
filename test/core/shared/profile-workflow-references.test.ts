import { describe, expect, it } from 'vitest';

import { getSkillTemplates } from '../../../src/core/shared/skill-generation.js';
import {
  CORE_WORKFLOWS,
  getProfileWorkflows,
} from '../../../src/core/profiles.js';

describe('workflow handoffs with custom profiles', () => {
  it.each([['propose'], ['propose', 'apply']])('stops a proposal at review (%s)', (...workflows) => {
    const skill = getSkillTemplates(workflows).find(entry => entry.workflowId === 'propose')!;
    expect(skill.template.instructions).toContain('O plano está pronto para revisão. Quando estiver pronto, peça para eu aplicá-lo.');
  });

  it.each([['apply'], ['apply', 'continue']])('uses the CLI recovery step when apply is blocked (%s)', (...workflows) => {
    const skill = getSkillTemplates(workflows).find(entry => entry.workflowId === 'apply')!;
    expect(skill.template.instructions).toContain('exiba a mensagem e pause a implementação');
    expect(skill.template.instructions).toContain('passo de recuperação do campo `instruction` do CLI');
  });

  it('offers only workflows available to the agent during onboarding', () => {
    const skill = getSkillTemplates(['onboard', 'explore']).find(entry => entry.workflowId === 'onboard')!;
    expect(skill.template.instructions).toContain('Liste os workflows do BR-OpenSpec disponíveis para você nesta sessão');
    expect(skill.template.instructions).not.toContain('| `/opsx:ff');
  });

  it('keeps the core profile as the default workflow set', () => {
    expect([...getProfileWorkflows('core')].sort()).toEqual([...CORE_WORKFLOWS].sort());
  });

  // Archiving merges delta specs into main specs, which is the sync workflow's
  // job. Selecting archive in a custom profile pulls sync in with it.
  it('injects sync for a custom profile that selects archive', () => {
    expect(getProfileWorkflows('custom', ['archive'])).toContain('sync');
    expect(getProfileWorkflows('custom', ['bulk-archive'])).toContain('sync');
  });
});
