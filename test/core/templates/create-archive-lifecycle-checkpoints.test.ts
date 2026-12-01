import { describe, it, expect } from 'vitest';
import {
  getOpsxProposeCommandTemplate,
  getOpsxProposeSkillTemplate,
} from '../../../src/core/templates/workflows/propose.js';
import {
  getNewChangeSkillTemplate,
  getOpsxNewCommandTemplate,
} from '../../../src/core/templates/workflows/new-change.js';
import { getFfChangeSkillTemplate, getOpsxFfCommandTemplate } from '../../../src/core/templates/workflows/ff-change.js';
import { getExploreSkillTemplate, getOpsxExploreCommandTemplate } from '../../../src/core/templates/workflows/explore.js';
import { getOnboardSkillTemplate, getOpsxOnboardCommandTemplate } from '../../../src/core/templates/workflows/onboard.js';
import {
  getArchiveChangeSkillTemplate,
  getOpsxArchiveCommandTemplate,
} from '../../../src/core/templates/workflows/archive-change.js';
import {
  getBulkArchiveChangeSkillTemplate,
  getOpsxBulkArchiveCommandTemplate,
} from '../../../src/core/templates/workflows/bulk-archive-change.js';

/** The text of one numbered step, up to the next numbered step or bold section. */
function step(body: string, n: number): string {
  const start = body.indexOf(`\n${n}. **`);
  expect(start, `step ${n} exists`).toBeGreaterThan(-1);
  const next = body.indexOf(`\n${n + 1}. **`, start);
  return body.slice(start, next === -1 ? body.indexOf('\n**', start + 1) : next);
}

const proposeBodies: Array<[string, string]> = [
  ['propose skill', getOpsxProposeSkillTemplate().instructions],
  ['propose command', getOpsxProposeCommandTemplate().content],
];
const newBodies: Array<[string, string]> = [
  ['new skill', getNewChangeSkillTemplate().instructions],
  ['new command', getOpsxNewCommandTemplate().content],
];
const ffBodies: Array<[string, string]> = [
  ['fast-forward skill', getFfChangeSkillTemplate().instructions],
  ['fast-forward command', getOpsxFfCommandTemplate().content],
];
const exploreBodies: Array<[string, string]> = [
  ['explore skill', getExploreSkillTemplate().instructions],
  ['explore command', getOpsxExploreCommandTemplate().content],
];
const onboardBodies: Array<[string, string]> = [
  ['onboard skill', getOnboardSkillTemplate().instructions],
  ['onboard command', getOpsxOnboardCommandTemplate().content],
];
const creators = [...newBodies, ...proposeBodies, ...ffBodies, ...exploreBodies, ...onboardBodies];
const archiveBodies: Array<[string, string]> = [
  ['archive skill', getArchiveChangeSkillTemplate().instructions],
  ['archive command', getOpsxArchiveCommandTemplate().content],
];
const bulkBodies: Array<[string, string]> = [
  ['bulk-archive skill', getBulkArchiveChangeSkillTemplate().instructions],
  ['bulk-archive command', getOpsxBulkArchiveCommandTemplate().content],
];

const CREATE_READ = 'openspec instructions create --json';

describe('lifecycle checkpoints never call the lookup command', () => {
  it('takes actions from operation reads only', () => {
    for (const [label, body] of [...proposeBodies, ...newBodies, ...archiveBodies, ...bulkBodies]) {
      expect(body, label).not.toMatch(/```bash\n\s*openspec lifecycle actions/);
      expect(body, label).toContain('nunca de `openspec lifecycle actions`');
      expect(body, label).toContain(
        'O que uma ação faz, inclusive pausar para aguardar entrada, vem das próprias `instructions` dela'
      );
    }
  });
});

describe('change.create.before in propose', () => {
  it('reads create inputs in step 2 instead of openspec context and config.yaml', () => {
    for (const [label, body] of proposeBodies) {
      const s2 = step(body, 2);
      expect(s2, label).toContain(`\`${CREATE_READ}\``);
      expect(s2, label).toContain('`lifecycle` (`before`, `completed`, `handling`) ou `lifecycleError`');
      expect(s2, label).toContain('Quando ambos estiverem ausentes, pule os checkpoints de lifecycle.');
      expect(s2, label).not.toContain('config.yaml');
      expect(body, label).not.toContain('openspec context');
    }
  });

  it('falls back to openspec list when the CLI predates instructions create', () => {
    for (const [label, body] of proposeBodies) {
      const s2 = step(body, 2);
      expect(s2, label).toContain('Se o JSON não tiver o campo `root`, o CLI é anterior ao `instructions create`');
      expect(s2, label).toContain('Execute `openspec list --json` da mesma forma');
      expect(s2, label).toContain('continue sem contexto inicial do projeto nem ações de lifecycle');
    }
  });
});

describe('change.create.before in new', () => {
  it('uses the create read as the project check, before openspec new change', () => {
    for (const [label, body] of newBodies) {
      const s3 = step(body, 3);
      expect(s3, label).toContain(`\`${CREATE_READ}\``);
      expect(s3, label).toContain('como a **Verificação do projeto** para criação');
    }
  });

  it('falls back to the list-based project check when the CLI predates instructions create', () => {
    for (const [label, body] of newBodies) {
      expect(step(body, 3), label).toContain(
        'Se um CLI mais antigo retornar JSON sem o campo `root`, use `openspec list --json` para a verificação e continue sem ações de lifecycle.'
      );
    }
  });
});

describe('Create checkpoints in every built-in creator', () => {
  it.each(creators)('%s brackets the scaffold with actions from the initial read', (_label, body) => {
    const read = body.indexOf(CREATE_READ);
    const error = body.indexOf('Se `lifecycleError` estiver presente');
    const before = body.indexOf('Se `lifecycle.before` estiver presente');
    const scaffolds = [...body.matchAll(/^(?: *|1\. Execute `)openspec new change "<nome>"/gm)];
    const firstScaffold = scaffolds[0]?.index ?? -1;
    const lastScaffold = scaffolds.at(-1)?.index ?? -1;
    const failure = body.indexOf('Se `openspec new change` falhar');
    const completed = body.indexOf('trate `lifecycle.completed` uma vez');
    const status = body.indexOf('openspec status --change', firstScaffold);

    expect(read).toBeGreaterThanOrEqual(0);
    expect(error).toBeGreaterThan(read);
    expect(before).toBeGreaterThan(error);
    expect(firstScaffold).toBeGreaterThan(before);
    expect(failure).toBeGreaterThan(lastScaffold);
    expect(completed).toBeGreaterThan(failure);
    expect(status).toBeGreaterThan(completed);
    expect(body.slice(completed, status)).toContain('antes de escrever qualquer artifact de planejamento');
    expect(body).not.toMatch(/^ *openspec lifecycle actions/m);
  });

  it.each(exploreBodies)('%s handles Create only within confirmed new-change capture', (_label, body) => {
    const gate = body.indexOf('Uma vez confirmada a criação');
    const existing = body.indexOf('### Quando existe change');
    expect(gate).toBeGreaterThan(-1);
    expect(body.indexOf(CREATE_READ)).toBeGreaterThan(gate);
    expect(body.lastIndexOf('lifecycle.completed')).toBeLessThan(existing);
    expect(body.slice(existing)).not.toContain(CREATE_READ);
  });

  it.each(onboardBodies)('%s handles Create only for the real change and uses the Apply workflow', (_label, body) => {
    const acknowledged = body.indexOf('Aguarde confirmação do usuário antes de prosseguir.');
    const create = body.indexOf('## Fase 4: Criar a Change');
    const plan = body.indexOf('## Fase 5: Proposal');
    expect(acknowledged).toBeGreaterThan(-1);
    expect(create).toBeGreaterThan(acknowledged);
    expect(body.indexOf(CREATE_READ)).toBeGreaterThan(create);
    expect(body.lastIndexOf('lifecycle.completed')).toBeLessThan(plan);
    const apply = body.slice(body.indexOf('## Fase 9: Apply'), body.indexOf('## Fase 10: Archive'));
    expect(apply).toContain('/opsx:apply');
    expect(apply).toContain('Se o Apply pausar ou ficar bloqueado');
    expect(apply).toContain('Se o Apply não estiver disponível');
  });

  it.each([...newBodies, ...proposeBodies, ...ffBodies, ...onboardBodies])('%s skips creation when resuming', (_label, body) => {
    expect(body.indexOf('continuando uma change existente')).toBeGreaterThanOrEqual(0);
    expect(body.indexOf('continuando uma change existente')).toBeLessThan(body.indexOf('Se `lifecycle.before` estiver presente'));
  });
});

describe('change.archive.* in archive', () => {
  it('reads lifecycle from the existing archive-inputs read', () => {
    for (const [label, body] of archiveBodies) {
      const s1 = step(body, 1);
      expect(s1, label).toContain('openspec instructions archive --change "<nome>" --json');
      expect(s1, label).toContain('`lifecycle` (`before`, `completed`,\n   `handling`) ou `lifecycleError`');
      expect(s1, label).toContain('CLIs mais antigos omitem ambos. Quando ambos estiverem\n   ausentes, pule todos os passos de lifecycle abaixo.');
      expect(s1, label).toContain('sem ações de lifecycle');
    }
  });

  it('handles before, or stops on lifecycleError, before syncing specs or moving the change', () => {
    for (const [label, body] of archiveBodies) {
      const s4 = step(body, 4);
      const error = s4.indexOf(
        'Se `lifecycleError` estiver presente: reporte seus `issues` e `fix`, e pare antes de sincronizar specs ou mover a change.'
      );
      const noDeltas = s4.slice(s4.indexOf('Se a entrada `specs` estiver ausente'), s4.indexOf('**Se delta specs existirem:**'));
      expect(noDeltas, label).toContain('pule o sync e continue na reverificação\n   do destino do archive abaixo');
      expect(noDeltas, label).toContain('As ações de before continuam valendo.');
      const cancel = s4.indexOf('"Cancelar" — pare, não arquive');
      const recheck = s4.indexOf('Verifique o destino do archive novamente agora.');
      const rules = s4.indexOf('openspec instructions specs');
      const before = s4.indexOf('Se `lifecycle.before` estiver presente, trate-o uma vez');
      expect(error, label).toBeGreaterThan(-1);
      expect(cancel, label).toBeGreaterThan(error);
      expect(recheck, label).toBeGreaterThan(cancel);
      expect(s4.slice(cancel, recheck), label).toContain('reutilize as entradas de arquivamento do passo 1 sem buscá-las novamente');
      expect(rules, label).toBeGreaterThan(recheck);
      expect(before, label).toBeGreaterThan(rules);
      expect(s4.slice(recheck, rules), label).toContain('Somente se o sync tiver sido selecionado');
      expect(s4.slice(before), label).toContain('Se o sync não tiver sido selecionado, pule o sync e sua verificação e prossiga para o passo 5.');
      expect(s4.indexOf('passando a análise de delta spec'), label).toBeGreaterThan(before);
      expect(s4, label).toContain('O arquivamento nunca chega a `lifecycle.completed` em uma configuração quebrada.');
    }
  });

  it('handles completed after the move, whether or not specs were synced', () => {
    for (const [label, body] of archiveBodies) {
      const s5 = step(body, 5);
      const completed = s5.indexOf(
        'Após a movimentação, se `lifecycle.completed` estiver presente, trate-o uma vez seguindo `lifecycle.handling`, quer os specs tenham sido sincronizados ou não.'
      );
      expect(completed, label).toBeGreaterThan(s5.indexOf('mv "<changeRoot>"'));
    }
  });
});

describe('change.archive.* in bulk-archive', () => {
  it('reads lifecycle once from the existing archive-inputs read', () => {
    for (const [label, body] of bulkBodies) {
      const s2 = step(body, 2);
      expect(body.match(/openspec instructions archive --change/g), label).toHaveLength(1);
      expect(s2, label).toContain('`lifecycle` (`before`, `completed`,\n   `handling`) ou `lifecycleError`');
      expect(s2, label).toContain('Elas se aplicam a cada change do lote.');
      expect(s2, label).toContain('sem ações de lifecycle');
    }
  });

  it('stops the batch on lifecycleError and handles before per change before sync or move', () => {
    for (const [label, body] of bulkBodies) {
      const s8 = step(body, 8);
      const error = s8.indexOf(
        'Se `lifecycleError` estiver presente: reporte seus `issues` e `fix`, e pare todo o lote antes de qualquer escrita de spec principal ou movimentação de change.'
      );
      const before = s8.indexOf(
        'Se `lifecycle.before` estiver presente, trate-o uma vez para cada change, seguindo `lifecycle.handling`, antes que 8a sincronize ou 8c mova aquela change.'
      );
      expect(error, label).toBeGreaterThan(-1);
      expect(before, label).toBeGreaterThan(error);
      const recheck = s8.indexOf('Se uma ação before pausar, verifique novamente o destino do archive');
      const sync = s8.indexOf('a. **Sincronize os delta specs incluídos**');
      expect(recheck, label).toBeGreaterThan(before);
      expect(sync, label).toBeGreaterThan(recheck);
      expect(s8.slice(recheck, sync), label).toContain('continue para a próxima change sem sincronizar nem mover esta');
    }
  });

  it('handles completed once per change after its move, whether or not specs were synced', () => {
    for (const [label, body] of bulkBodies) {
      const s8 = step(body, 8);
      const completed = s8.indexOf(
        '**Após uma movimentação bem-sucedida**, se `lifecycle.completed` estiver presente, trate-o uma vez para esta change seguindo `lifecycle.handling`, quer os specs dela tenham sido sincronizados ou não.'
      );
      expect(completed, label).toBeGreaterThan(s8.indexOf('**Confirme que a movimentação não aninhou:**'));
      expect(completed, label).toBeLessThan(s8.indexOf('d. **Rastreie o resultado**'));
    }
  });
});
