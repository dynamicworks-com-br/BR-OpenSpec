export const CREATE_PROJECT_CHECK = `Use \`openspec instructions create --json\` como a **Verificação do projeto** para criação. Siga as regras de raiz e de erro acima. Se um CLI mais antigo retornar JSON sem o campo \`root\`, use \`openspec list --json\` para a verificação e continue sem ações de lifecycle.`;

export const CREATE_BEFORE_CHECKPOINT = `Se \`lifecycleError\` estiver presente, reporte seus \`issues\` e \`fix\` e pare antes de criar qualquer arquivo. Se \`lifecycle.before\` estiver presente, trate essas ações uma vez seguindo \`lifecycle.handling\`.`;

export const CREATE_COMPLETED_CHECKPOINT = `Se \`openspec new change\` falhar, reporte o erro e pare. Caso contrário, trate \`lifecycle.completed\` uma vez a partir da resposta anterior, seguindo \`lifecycle.handling\`, antes de escrever qualquer artifact de planejamento. Se uma ação falhar, mantenha a change e reporte o que aconteceu. Se o usuário pedir para tentar novamente, verifique o que a ação já fez.`;
