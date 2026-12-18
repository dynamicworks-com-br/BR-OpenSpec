import { describe, expect, it } from 'vitest';

import { getSkillTemplates } from '../../../src/core/shared/skill-generation.js';

const skill = getSkillTemplates().find((e) => e.workflowId === 'explore')!.template;

// Upstream matches `/[^\x00-\x7F]/` here. The fork's fenced examples are
// narrated in PT-BR, so their prose legitimately carries Latin-1 accents
// ("Usuário", "Coordenação", "Restrições-chave"). #983 is about *diagram*
// glyphs whose rendered width is ambiguous, so match only those classes:
// box-drawing U+2500-U+257F, blocks U+2580-U+259F, geometric shapes and
// triangular arrowheads U+25A0-U+25FF, arrows U+2190-U+21FF, bullets
// U+2022/U+2023/U+25E6 and check/cross dingbats U+2713-U+2718.
const DIAGRAM_GLYPH = /[\u2190-\u21FF\u2500-\u25FF\u2022\u2023\u2713-\u2718]/;

function fencedBlockLines(body: string): Array<[number, string]> {
  const lines: Array<[number, string]> = [];
  let inFence = false;

  body.split('\n').forEach((line, index) => {
    if (line.trimStart().startsWith('```')) {
      inFence = !inFence;
      return;
    }
    if (inFence) {
      lines.push([index + 1, line]);
    }
  });

  return lines;
}

describe('explore templates', () => {
  // Regression for #983: the worked examples drew boxes and tables with
  // Unicode box-drawing, arrow, and marker glyphs. Agents copy those
  // examples verbatim, and on terminals that render the glyphs
  // double-width the right border of every padded box drifted loose.
  it('draws every fenced example without Unicode diagram glyphs (#983)', () => {
    const offenders = fencedBlockLines(skill.instructions)
      .filter(([, line]) => DIAGRAM_GLYPH.test(line))
      .map(([lineNumber, line]) => `${lineNumber}: ${line}`);

    expect(offenders, 'fenced examples must use ASCII-only diagram art').toEqual([]);
  });
});
