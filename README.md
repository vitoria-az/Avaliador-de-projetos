# Universo IF Avalia

**Universo IF Avalia — participação popular educativa** é um protótipo acadêmico desenvolvido para Web Mobile / Programação para Dispositivos Móveis, IFMA 2026.2. Ele **não é votação, julgamento, classificação ou avaliação científica oficial** do Universo IF e não solicita cadastro nem login dos visitantes.

## Estado atual

A implementação principal foi integrada à branch `main` pelo [PR #1](https://github.com/vitoria-az/Avaliador-de-projetos/pull/1). O catálogo canônico contém **46 projetos únicos** (24 Mostra Nacional e 22 Mostra de Extensão), com título, horário, local e proveniência preservados. Consulte [auditoria do catálogo](docs/AUDITORIA_CATALOGO.md).

A interface pública usa React + Vite + TypeScript e GitHub Pages. O formulário de avaliação e o ranking dinâmico usam HTML Service do Google Apps Script com `google.script.run`, para não depender de CORS em um POST direto do Pages. A persistência usa Google Sheets privado.

**Ainda não está publicado/homologado para votação:** a planilha e o Apps Script precisam ser configurados na conta da equipe; CI atual, publicação Pages e teste real de recibo/readback precisam ser confirmados. O [PR #2](https://github.com/vitoria-az/Avaliador-de-projetos/pull/2) propõe uma correção de abertura do Apps Script no celular e continua separado da main, aguardando revisão/testes. Não há votos de produção nem tokens reais no repositório.

## Executar localmente

Requer Node.js 22 ou superior.

```bash
npm ci
npm run catalog:check
npm run typecheck
npm test
npm run build
npm run dev
```

O workflow atualmente cria um lockfile temporário no runner para executar `npm ci`. Antes de considerar a configuração reproduzível localmente, gere e versione um `package-lock.json` revisado.

## Funcionalidades

- Catálogo de 46 projetos, com busca que ignora acentos e filtros por modalidade, área temática e dia.
- Detalhes navegáveis por hash e botão “Avaliar este projeto”.
- Escala de 1 a 5 em quatro critérios com o mesmo peso: criatividade e inovação, clareza da apresentação, relevância e impacto, demonstração e resultados.
- Nota por avaliação: `(C1 + C2 + C3 + C4) / 4` (média aritmética).
- Sem login de visitante. O código de participação é um token ao portador, emitido pela organização, e não uma conta ou comprovação de identidade.
- Modelo B: o mesmo código pode avaliar projetos diferentes, mas apenas uma vez cada projeto.
- O ranking separa as modalidades, calcula a média aritmética das notas finais, exige amostra mínima de cinco avaliações e desempata pelo título em ordem alfabética pt-BR e, persistindo, pelo ID.

## Acessibilidade e experiência

- Link para pular ao conteúdo principal, foco visível e foco levado ao título da seção após a navegação.
- Rótulos explícitos nos filtros e grupos de notas identificados para leitores de tela.
- Mensagens dinâmicas anunciadas e áreas de toque maiores.
- Layout adaptado a telas pequenas e navegação móvel.
- Animações discretas de entrada, desativadas quando o dispositivo solicita movimento reduzido (`prefers-reduced-motion`).
- Ranking com posição em texto, média, quantidade de avaliações e barra de média com valor acessível.

## Arquitetura

- `src/`: React, estilos, tipos, regras de domínio e catálogo versionado.
- `backend/Code.gs`: operações do Google Sheets, hash SHA-256, validação, limitação de taxa, LockService, idempotência e agregação pública.
- `backend/Index.html`: telas de avaliação e ranking servidas pelo HTML Service via `google.script.run`.
- `.github/workflows/pages.yml`: CI e publicação Pages após push na `main`, conforme configuração do repositório.
- `docs/`: auditoria, backlog, configuração Google, testes/QA e gates.

## Compatibilidade de notas antigas

Depois de atualizar o Apps Script, o proprietário pode executar `recalcularNotasHistoricas()` para recalcular a coluna `nota_final` das avaliações válidas antigas a partir das quatro notas originais. O ranking também recalcula a média a partir dessas quatro notas, garantindo que todos os registros válidos sejam exibidos pela mesma regra aritmética.

## Configurar Google

Siga [docs/CONFIGURAR_GOOGLE.md](docs/CONFIGURAR_GOOGLE.md). A planilha deve permanecer privada; somente agregados são exibidos publicamente. Não coloque tokens, hashes de produção, IDs de planilha ou credenciais no GitHub.

## Publicação e liberação

A implementação principal já está na `main`. As melhorias de média aritmética, acessibilidade e ranking estão em branch separada e ainda precisam passar pelo CI e pela atualização/teste do Apps Script antes da integração. A equipe ainda precisa executar/confirmar CI, revisar e testar o PR #2, configurar GitHub Pages → Source: GitHub Actions, criar a planilha privada e implantar o Apps Script conforme os documentos de configuração e QA.

Não habilite acesso anônimo do Apps Script sem confirmar que a conta e a política institucional permitem. Mantenha `votacao_aberta = FALSE` até concluir os testes ponta a ponta e a homologação.

Consulte [docs/STATUS_GATES.md](docs/STATUS_GATES.md), [docs/BACKLOG.md](docs/BACKLOG.md) e [docs/TESTES_E_QA.md](docs/TESTES_E_QA.md).
