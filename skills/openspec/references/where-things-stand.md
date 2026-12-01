# Onde as coisas estão

Use isto quando o usuário perguntar onde as coisas estão ou o que fazer em seguida. Consulte antes de responder:

- `openspec list --json` lista as changes em andamento.
- `openspec status --change "<nome>" --json` mostra quais partes do plano de uma change existem e o que vem em seguida. `openspec status --all --json` faz isso para todas as changes.
- `openspec show "<nome>"` imprime uma change ou um spec.

Diga onde as coisas estão em uma ou duas frases, nomeie o próximo passo e a skill que o executa, e ofereça fazê-lo. Não comece até o usuário confirmar.
