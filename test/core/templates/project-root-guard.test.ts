import { describe, expect, it } from 'vitest';

import {
  PROJECT_ROOT_GUARD,
  ROUTER_PROJECT_ROOT_GUARD,
} from '../../../src/core/templates/workflows/project-root.js';
import { getFeedbackSkillTemplate } from '../../../src/core/templates/skill-templates.js';
import {
  generateSkillContent,
  getCommandContents,
  getSkillTemplates,
} from '../../../src/core/shared/skill-generation.js';

/**
 * Regression coverage for #1645.
 *
 * Skills and commands are installed once per machine and offered in every
 * repository, including ones that never ran `openspec init`. Nothing in the
 * CLI stops the workflow there - `openspec new change` falls back to an
 * implicit root and creates `openspec/` wherever the agent is standing - so
 * the guard has to live in the instructions themselves, in every workflow.
 */
/**
 * The router writes nothing itself: it hands every write to a workflow skill,
 * which carries the guard, so it has a one-line check of its own instead.
 */
const workflowSkills = () => getSkillTemplates().filter(({ workflowId }) => workflowId !== 'router');

const SHARED_GUARDS: ReadonlyArray<readonly [string, string]> = [
  ['workflow guard', PROJECT_ROOT_GUARD],
  ['router guard', ROUTER_PROJECT_ROOT_GUARD],
];

describe('project root guard', () => {
  /** One bullet of the no-root branch table, from its anchor to the next. */
  function branch(guard: string, anchor: string): string {
    const start = guard.indexOf(anchor);
    expect(start, `${anchor} is missing`).toBeGreaterThanOrEqual(0);
    const next = guard.indexOf('\n- ', start);
    return guard.slice(start, next === -1 ? undefined : next);
  }

  // Both surfaces, rendered exactly as they ship.
  function renderedBodies(): Array<[string, string]> {
    return [
      ...workflowSkills().map(
        ({ template, dirName }): [string, string] => [
          `skill ${dirName}`,
          generateSkillContent(template, 'PARITY-BASELINE'),
        ]
      ),
      ...getCommandContents().map(
        (entry): [string, string] => [`command ${entry.id}`, entry.body]
      ),
    ];
  }

  it('warns about an uninitialized project in every deployed skill including the router', () => {
    for (const { template, dirName, workflowId } of getSkillTemplates()) {
      const content = generateSkillContent(template, 'PARITY-BASELINE');
      const expectedGuard = workflowId === 'router' ? ROUTER_PROJECT_ROOT_GUARD : PROJECT_ROOT_GUARD;
      expect(content, dirName).toContain(expectedGuard);
    }
  });

  // #2363 & #2414: the router runs the root guard before project-specific
  // questions or workflow picks, and routes references before picking a skill.
  it('has the router check for a root before it treats a request as OpenSpec work', () => {
    const router = getSkillTemplates().find(({ workflowId }) => workflowId === 'router')!;
    const instructions = router.template.instructions;
    const rendered = generateSkillContent(router.template, 'PARITY-BASELINE');

    expect(instructions).toContain(ROUTER_PROJECT_ROOT_GUARD);
    expect(rendered).toContain(ROUTER_PROJECT_ROOT_GUARD);
    expect(instructions).not.toContain('**Se este projeto não usa o BR-OpenSpec**');
    expect(ROUTER_PROJECT_ROOT_GUARD).not.toContain('Antes do primeiro passo que escreve qualquer coisa');
    expect(ROUTER_PROJECT_ROOT_GUARD).toContain(
      'Ajuda geral, configuração e solução de problemas (`references/answers.md`) não exigem uma raiz de projeto'
    );
    expect(ROUTER_PROJECT_ROOT_GUARD).toContain(
      'Para solicitações específicas do projeto, verifique a raiz antes de responder, decidir se o BR-OpenSpec se aplica ou escolher um workflow'
    );

    const guardStart = instructions.indexOf(ROUTER_PROJECT_ROOT_GUARD);
    const guardEnd = guardStart + ROUTER_PROJECT_ROOT_GUARD.length;
    const pickSkillStart = instructions.indexOf('**Escolha a skill**');
    expect(guardStart).toBeGreaterThanOrEqual(0);
    expect(guardEnd).toBeLessThan(pickSkillStart);
    const routes = instructions.slice(guardEnd, pickSkillStart);
    for (const file of Object.keys(router.template.references ?? {})) {
      expect(routes).toContain(`references/${file}`);
    }
  });

  it('warns about an uninitialized project in every deployed opsx command', () => {
    for (const entry of getCommandContents()) {
      expect(entry.body, entry.id).toContain(PROJECT_ROOT_GUARD);
    }
  });

  // Feedback files a GitHub issue through `openspec feedback`; it never reads
  // or writes a root, so it ships outside both registries and carries neither
  // the store teaching nor this guard.
  it('leaves the rootless feedback skill alone', () => {
    expect(getFeedbackSkillTemplate().instructions).not.toContain('**Verificação do projeto:**');
    expect(getFeedbackSkillTemplate().instructions).not.toContain('**Project check:**');
  });

  // The CLI contract behind this check: `list` reports `root: null` instead of
  // fabricating an implicit root. This fork has no store selector, so the
  // check is the unscoped `openspec list --json`.
  it('names the machine-readable signal rather than a guess', () => {
    for (const [label, guard] of SHARED_GUARDS) {
      expect(guard, label).toContain('openspec list --json');
      expect(guard, label).not.toContain('--store');
      expect(guard, label).toContain('`"root": null`');
      expect(guard, label).toContain('Leia o JSON mesmo se o comando sair com código diferente de zero');
      // An agent that reads the non-zero exit as a broken CLI is one step from
      // hand-creating `openspec/` instead, which is the failure being guarded.
      expect(guard, label).toContain('isso é essa resposta, não um CLI quebrado');
    }
  });

  // Stores are deferred in this fork. Teaching the unregistered-store branch
  // here would send the agent at a flag and an error shape the CLI does not have.
  it('does not teach a store selection this fork does not have', () => {
    for (const [label, guard] of SHARED_GUARDS) {
      expect(guard, label).not.toContain('--store');
      expect(guard, label).not.toContain('Declared in');
      expect(guard, label).not.toContain('planningHome');
    }
  });

  // #1645 asks for the workflow to get out of the way, not to interrogate the
  // user: "if not exist it can go through the normal general propose not the
  // openspec". So the two ways of arriving here get opposite answers, and both
  // have to be pinned or the guard drifts back to one of them.
  it('gets out of the way when it selected itself', () => {
    for (const [label, guard] of SHARED_GUARDS) {
      const autoSelected = branch(guard, '**Selecionado automaticamente**');

      expect(autoSelected, label).toContain('sem o usuário nomear o BR-OpenSpec');
      expect(autoSelected, label).toContain('responda à solicitação normalmente');
      // The reported bug is being asked to choose a setup path for a project the
      // user never said was an OpenSpec project.
      expect(autoSelected, label).toContain('Não peça para configurar nada');
      expect(autoSelected, label).not.toContain('openspec init');
      expect(autoSelected, label).not.toContain('--store');
    }
  });

  it('asks when the user named OpenSpec or this skill, or invoked it by name', () => {
    for (const [label, guard] of SHARED_GUARDS) {
      const explicit = branch(guard, '**Solicitação explícita do BR-OpenSpec**');

      expect(explicit, label).toContain(
        'o usuário nomeou o BR-OpenSpec, nomeou esta skill ou invocou esta skill pelo nome'
      );
      expect(explicit, label).toContain('e pergunte como prosseguir');
      expect(explicit, label).toContain('`openspec init`');
      expect(explicit, label).toContain('continuar sem o BR-OpenSpec');
      expect(explicit, label).toContain('Aguarde a resposta');
    }
    expect(branch(PROJECT_ROOT_GUARD, '**Solicitação explícita do BR-OpenSpec**')).toContain(
      'Pare antes de escrever e pergunte como prosseguir'
    );
    expect(branch(ROUTER_PROJECT_ROOT_GUARD, '**Solicitação explícita do BR-OpenSpec**')).toContain(
      'Pare e pergunte como prosseguir'
    );
  });

  // A slash command is an explicit invocation, so the ask branch is the one
  // that applies there. The guard ships whole into command files, which is what
  // keeps that branch reachable from a command surface.
  it('carries the explicit branch into every deployed opsx command', () => {
    for (const [label, body] of renderedBodies()) {
      if (!label.startsWith('command ')) continue;
      expect(body, label).toContain('**Solicitação explícita do BR-OpenSpec**');
      expect(body, label).toContain('Pare antes de escrever e pergunte como prosseguir');
    }
  });

  it('never lets any branch create the root as a side effect', () => {
    for (const [label, guard] of SHARED_GUARDS) {
      expect(guard, label).toContain('Nos dois ramos, nunca crie a raiz como efeito colateral');
      expect(guard, label).toContain('não execute `openspec init` até o usuário pedir');
      expect(guard, label).toContain('não crie arquivos `openspec/` à mão');
      expect(guard, label).toContain('não deixe um comando criá-la');
    }
  });

  // A guard printed after the workflow has already scaffolded a change is no
  // guard at all, so nothing that runs a command or writes an artifact may
  // appear before it. Asserting on the text *preceding* the guard catches a
  // stray write wherever it sits - inside a fence or in bare prose - which
  // looking only at the first fenced block would miss.
  it('precedes every command block and write instruction it guards', () => {
    const writeMarkers = [
      '```', // any command block, whatever the language tag
      'openspec new change',
      'openspec archive',
      'openspec sync',
      'openspec instructions',
      'openspec validate',
    ];

    const router = getSkillTemplates().find(({ workflowId }) => workflowId === 'router')!;
    const guardedBodies: Array<[string, string, string]> = [
      ...renderedBodies().map(
        ([label, body]): [string, string, string] => [label, body, PROJECT_ROOT_GUARD]
      ),
      [
        `skill ${router.dirName}`,
        generateSkillContent(router.template, 'PARITY-BASELINE'),
        ROUTER_PROJECT_ROOT_GUARD,
      ],
    ];

    for (const [label, body, guard] of guardedBodies) {
      const guardStart = body.indexOf(guard);
      expect(guardStart, label).toBeGreaterThanOrEqual(0);

      // A skill's YAML frontmatter is metadata a host reads to pick the skill,
      // not instructions the agent runs, so a description may quote a command
      // name without running it. Only the body after the frontmatter is guarded.
      const frontmatter = /^---\n[\s\S]*?\n---\n/.exec(body)?.[0] ?? '';
      const beforeGuard = body.slice(frontmatter.length, guardStart);
      for (const marker of writeMarkers) {
        expect(beforeGuard, `${label} runs "${marker}" before the project check`).not.toContain(
          marker
        );
      }
    }
  });

  // The other half of #1645: a host picks skills by description, so a
  // description that never says "OpenSpec" reads as a generic offer to
  // explore or propose and wins in repositories that have no OpenSpec at all.
  it('scopes every deployed skill description to OpenSpec', () => {
    for (const { template, dirName } of getSkillTemplates()) {
      expect(template.description, dirName).toContain('OpenSpec');
    }
  });
});
