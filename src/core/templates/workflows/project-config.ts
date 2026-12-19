/**
 * Guidance reference for writing project-level rules and context in openspec/config.yaml.
 */
export const PROJECT_CONFIG_REFERENCE = `# Escreva orientações do projeto em \`openspec/config.yaml\`

Salve orientações apenas quando o usuário pedir explicitamente por uma regra duradoura do projeto. Um pedido claro não precisa de uma segunda aprovação.

Inclua apenas restrições que mudam como os agentes escrevem artifacts ou conduzem um workflow. Deixe de fora documentação do projeto e fatos que os agentes conseguem ler no código, como a stack tecnológica.

- Coloque restrições compartilhadas em \`context\`. Todo artifact as recebe, assim como create, apply e archive.
- Coloque instruções para um único artifact em \`rules\`, indexadas pelo ID do artifact.
- Para orientações de como aplicar ou arquivar uma change, use \`operations.apply.guidance\` ou \`operations.archive.guidance\`.

\`\`\`yaml
schema: spec-driven
context: |
  Escreva todos os artifacts em português.
rules:
  proposal:
    - Informe o que está fora do escopo.
\`\`\`

Verifique \`<root.path>/openspec/config.yaml\` e depois \`config.yml\`. Leia o primeiro arquivo que encontrar e preserve as configurações não relacionadas. Se nenhum dos dois existir, use \`config.yaml\`.
`;
