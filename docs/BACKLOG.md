# Backlog e status de entrega

Atualizado após a revisão técnica do código na branch `main`.

| ID | Área | Resultado | Status |
|---|---|---|---|
| S1 | Catálogo e interface | Catálogo com 46 projetos (24 Mostra Nacional e 22 Mostra de Extensão), busca, filtros, detalhes e navegação | Código integrado; CI aprovado |
| S2 | Regras de avaliação e backend | Quatro critérios com pesos iguais e média aritmética, validação de notas, token, modelo B, proteção contra duplicidade e ranking no código | Código versionado; execução ponta a ponta não homologada |
| S3 | Ranking e publicação | Modalidades separadas, mínimo de cinco avaliações, desempate determinístico, build e publicação no GitHub Pages | CI e deploy aprovados |
| S4 | Compatibilidade móvel | Correção de roteamento de conta Google e abertura em nova aba | PR #2 aguarda teste manual em Android e desktop |

## Melhorias em branch separada

A branch `feat/acessibilidade-media-aritmetica-ranking` contém melhorias de acessibilidade, responsividade, animações com suporte a movimento reduzido, ranking com posição/amostra/média e a regra de média aritmética no frontend e no Apps Script. A integração depende de CI aprovado e validação manual no Apps Script/Sheets.

## Encerramento desta etapa

- A revisão técnica do código e os testes automatizados disponíveis foram concluídos.
- O workflow do GitHub Actions da versão integrada executou com sucesso: validação do catálogo, TypeScript, testes, build e deploy do Pages.
- A PR #5 foi considerada redundante: a branch principal já contém a validação de datas, horários, modalidade, estrutura do catálogo e proveniência, além de verificações adicionais. A PR foi encerrada sem merge para evitar substituir a implementação mais completa.
- A PR #2 permanece aberta porque depende de teste real no Chrome Android com múltiplas contas Google e de conferência no desktop. Não foi possível declarar essa compatibilidade homologada apenas por inspeção de código.
- A integração de execução real com Google Sheets/Apps Script não faz parte do encerramento desta etapa, pois não há planilha de homologação disponível. Nenhuma planilha foi criada ou alterada e nenhum voto real foi enviado.

## Itens que exigem ambiente externo

1. Testar a abertura da avaliação e do ranking em Android e desktop; depois decidir sobre a PR #2.
2. Se a equipe decidir ativar votação, configurar uma planilha de teste e implantar o Apps Script seguindo `docs/CONFIGURAR_GOOGLE.md`; manter a votação fechada até concluir os testes ponta a ponta.
3. Fazer uma última conferência visual de acessibilidade e responsividade em dispositivos reais.

**Conclusão:** a etapa de revisão técnica do código está encerrada. A aplicação foi compilada e publicada; isso não equivale à homologação operacional do fluxo de votação, que depende de serviços Google e testes em dispositivos.
