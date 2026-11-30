# Geração de tokens em lote (branch de homologação)

## Como acessar
1. Abra a planilha de homologação com sua conta Google autorizada como editora.
2. Recarregue a planilha.
3. Use o menu **Universo IF Avalia → Gerar tokens em lote…**.
4. Informe de 1 a 5000 códigos.
5. Na janela resultante, copie, baixe CSV ou imprima.

## Segurança
- Não há tela de login nem lista de e-mails no aplicativo. O menu está disponível a quem já tem permissão de edição da planilha; a autorização do Google Apps Script decorre das permissões da própria conta.
- A planilha `Codigos` recebe apenas hash SHA-256, habilitado, data e observação `lote`.
- Tokens em texto aparecem uma única vez na janela. Guarde a lista com cuidado e não a publique nem a commit.
- Esta implementação está na branch `feature/geracao-tokens-lote`, derivada de homologação; não altera a `main` nem o deploy público.
- Limite: 5000 tokens por geração.
