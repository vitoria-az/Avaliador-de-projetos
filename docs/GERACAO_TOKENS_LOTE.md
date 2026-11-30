# Geração de tokens em lote (branch de homologação)

## Como acessar
1. Configure a propriedade de script `ADMIN_EMAILS` com e-mails autorizados, separados por vírgula.
2. Abra a planilha vinculada ao Apps Script e recarregue-a.
3. Use o menu **Universo IF Avalia → Gerar tokens em lote…**.
4. Informe de 1 a 5000 códigos.
5. Na janela resultante, copie, baixe CSV ou imprima.

## Segurança
- A geração requer e-mail reconhecido pelo Apps Script e presente em `ADMIN_EMAILS`.
- A planilha `Codigos` recebe apenas hash SHA-256, habilitado, data e observação `lote`.
- Tokens em texto aparecem uma única vez na janela. Guarde a lista com cuidado e não a publique nem a commit.
- Esta implementação está na branch `feature/geracao-tokens-lote`, derivada de homologação; não altera a `main` nem o deploy público.
- Limite: 5000 tokens por geração.
