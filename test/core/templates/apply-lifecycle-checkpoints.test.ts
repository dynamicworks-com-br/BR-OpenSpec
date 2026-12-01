import { describe, it, expect } from 'vitest';
import {
  getApplyChangeSkillTemplate,
  getOpsxApplyCommandTemplate,
} from '../../../src/core/templates/workflows/apply-change.js';
import {
  getOpsxVerifyCommandTemplate,
  getVerifyChangeSkillTemplate,
} from '../../../src/core/templates/workflows/verify-change.js';
import {
  getCodeReviewSkillTemplate,
  getOpsxCodeReviewCommandTemplate,
} from '../../../src/core/templates/workflows/code-review.js';

/** The text of one numbered step, up to the next numbered step. */
function step(body: string, n: number): string {
  const start = body.indexOf(`\n${n}. **`);
  expect(start, `step ${n} exists`).toBeGreaterThan(-1);
  const end = body.indexOf(`\n${n + 1}. **`, start);
  return body.slice(start, end === -1 ? body.indexOf('\n**Saída Durante', start) : end);
}

const applyBodies: Array<[string, string]> = [
  ['apply skill', getApplyChangeSkillTemplate().instructions],
  ['apply command', getOpsxApplyCommandTemplate().content],
];

describe('apply lifecycle checkpoints', () => {
  it('reads lifecycle only from the Step 3 apply read, with no extra CLI call', () => {
    for (const [label, body] of applyBodies) {
      expect(body, label).not.toMatch(/```bash\n\s*openspec lifecycle actions/);
      expect(body, label).toContain('nunca de `openspec lifecycle actions`');
      const s3 = step(body, 3);
      expect(s3, label).toContain('`lifecycle` (`before`, `completed`, `handling`) ou `lifecycleError`');
      expect(s3, label).toContain('CLIs mais antigos omitem ambos. Quando ambos estiverem ausentes, pule todos os passos de lifecycle abaixo.');
    }
  });

  it('skips both checkpoints when blocked', () => {
    for (const [label, body] of applyBodies) {
      expect(step(body, 3), label).toMatch(/state: "blocked"`: exiba a mensagem e pause a implementação\. Pule as ações de lifecycle\./);
      expect(body, label).toContain('nunca quando bloqueado ou pausado');
    }
  });

  it('on an already complete change, skips before and reads contextFiles before completed', () => {
    for (const [label, body] of applyBodies) {
      const allDone = step(body, 3).split('\n').find((line) => line.includes('state: "all_done"'));
      expect(allDone, label).toBeDefined();
      expect(allDone, label).toContain('Pule `lifecycle.before`');
      expect(allDone, label).toContain(
        'Se `lifecycle.completed` estiver presente, leia cada caminho de `contextFiles` primeiro e depois trate-o seguindo `lifecycle.handling`.'
      );
      expect(allDone, label).toContain('Se `lifecycleError` estiver presente, reporte-o e finalize.');
    }
  });

  it('handles before once after context files and before edits, and stops on lifecycleError', () => {
    for (const [label, body] of applyBodies) {
      const s4 = step(body, 4);
      const readContext = s4.indexOf('Leia cada caminho de arquivo listado em `contextFiles`');
      const before = s4.indexOf('Quando pronto para implementar, uma vez por início ou retomada e antes de qualquer edição:');
      expect(readContext, label).toBeGreaterThan(-1);
      expect(before, label).toBeGreaterThan(readContext);
      expect(s4, label).toContain(
        'Se `lifecycleError` estiver presente: reporte seus `issues` e `fix`, e pare antes de editar qualquer arquivo.'
      );
      expect(s4, label).toContain('Se `lifecycle.before` estiver presente: trate-o seguindo `lifecycle.handling`.');
    }
  });

  it('ignores lifecycle on task-loop reruns', () => {
    for (const [label, body] of applyBodies) {
      expect(step(body, 6), label).toContain(
        'Ignore `lifecycle` e `lifecycleError` nessas reexecuções. As ações de lifecycle vêm apenas da leitura do Passo 3.'
      );
    }
  });

  it('handles completed when Apply finishes on tracked or untracked schemas, never on pause', () => {
    for (const [label, body] of applyBodies) {
      const s7 = step(body, 7);
      const allDone = s7.split('\n').find((line) => line.includes('Se tudo concluído'));
      const paused = s7.split('\n').find((line) => line.includes('Se pausado:'));
      expect(allDone, label).toContain('`state: "all_done"` em schemas com rastreamento');
      expect(allDone, label).toContain('schemas sem rastreamento de tarefas');
      expect(allDone, label).toContain(
        'se `lifecycle.completed` do Passo 3 estiver presente, trate-o uma vez seguindo `lifecycle.handling`'
      );
      expect(allDone, label).toContain('Se `lifecycleError` estiver presente, reporte-o e finalize.');
      expect(paused, label).toContain('Não trate `lifecycle.completed`.');
    }
  });

  it('leaves action behavior to the action instructions', () => {
    for (const [label, body] of applyBodies) {
      expect(body, label).toContain('O que uma ação faz, inclusive pausar para aguardar entrada, vem das próprias `instructions` dela');
    }
  });
});

describe('verify and code-review ignore apply lifecycle fields', () => {
  it('tells both verify surfaces to ignore lifecycle and lifecycleError', () => {
    for (const [label, body] of [
      ['verify skill', getVerifyChangeSkillTemplate().instructions],
      ['verify command', getOpsxVerifyCommandTemplate().content],
    ] as const) {
      const s3 = step(body, 3);
      expect(s3, label).toContain('openspec instructions apply --change "<nome>" --json');
      expect(s3, label).toContain(
        'Ignore `lifecycle` e `lifecycleError` nesta resposta. O Verify não executa ações de lifecycle do Apply.'
      );
    }
  });

  it('tells both code-review surfaces to ignore lifecycle and lifecycleError', () => {
    for (const [label, body] of [
      ['code-review skill', getCodeReviewSkillTemplate().instructions],
      ['code-review command', getOpsxCodeReviewCommandTemplate().content],
    ] as const) {
      expect(body, label).toContain(
        'Ignore `lifecycle` e `lifecycleError` nesta resposta; o code review não executa ações de lifecycle do Apply'
      );
    }
  });
});
