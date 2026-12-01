import { describe, expect, it } from 'vitest';

import {
  getArchiveChangeSkillTemplate,
  getOpsxArchiveCommandTemplate,
} from '../../../src/core/templates/skill-templates.js';

const bodies: Array<[string, string]> = [
  ['skill', getArchiveChangeSkillTemplate().instructions],
  ['command', getOpsxArchiveCommandTemplate().content],
];

function section(body: string, start: string, end: string): string {
  return body.slice(body.indexOf(start), body.indexOf(end));
}

describe('archive target check (#2276)', () => {
  it('finds an existing archive before any main spec is written', () => {
    for (const [label, body] of bodies) {
      const step = section(body, '4. **Avalie o estado de sincronização dos delta specs**', '5. **Realize o arquivamento**');
      const check = step.indexOf('**Verifique primeiro o destino do archive:**');
      const stop = step.indexOf('já existir, pare antes de escrever qualquer spec principal');
      const firstSync = step.indexOf('"Sincronizar agora');
      const recheck = step.indexOf('Verifique o destino do archive novamente agora.');
      const syncWrites = step.indexOf('Antes que um sync selecionado escreva qualquer spec principal');

      expect(check, label).toBeGreaterThanOrEqual(0);
      expect(stop, label).toBeGreaterThan(check);
      expect(stop, label).toBeLessThan(firstSync);
      expect(recheck, label).toBeGreaterThan(firstSync);
      expect(recheck, label).toBeLessThan(syncWrites);
      expect(step, label).toContain('nomeie quaisquer specs principais que esta execução já tenha sincronizado');
    }
  });

  it('checks the same target again immediately before the move', () => {
    for (const [label, body] of bodies) {
      const step = section(body, '5. **Realize o arquivamento**', '6. **Exiba o resumo**');

      expect(step, label).toContain('Use o `<target-name>` registrado no passo 4');
      expect(step, label).toContain('**Verifique novamente imediatamente antes de mover:**');
      expect(step, label).toContain('reporte quaisquer specs principais que o passo 4 sincronizou');
      expect(step.indexOf('Use o `<target-name>` registrado no passo 4'), label).toBeLessThan(
        step.indexOf('**Verifique novamente imediatamente antes de mover:**')
      );
      expect(step.indexOf('**Verifique novamente imediatamente antes de mover:**'), label).toBeLessThan(
        step.indexOf('mv "<changeRoot>"')
      );
    }
  });

  it('does not offer a different date as a way out', () => {
    for (const [label, body] of bodies) {
      expect(body, label).not.toContain('usar outra data');
      expect(body, label).not.toContain('Aguardar até uma data diferente');
    }
  });
});
