# Tela de entradas em /cobranca/entrada — desenho

## Por quê

Hoje, para ver o que foi cada entrada e quais produtos entraram, é preciso ir em
`/transacoes` e filtrar à mão, porque essa tela mistura vendas, entradas e ajustes.
A nova tela mostra só as entradas, para consulta.

## Objetivos

- Listar as entradas, da mais recente para a mais antiga.
- Buscar por referência do abate (ou ENTRADA_AVULSA) ou por número do cupom.
- Ao selecionar uma entrada, mostrar cabeçalho (referência, número, data, lançado por,
  peso total) e os produtos que entraram (quantidade e kg).

## Fora do escopo (nesta etapa)

- Busca por nome de produto. Exige carregar os itens de todas as entradas; fica para depois.
- Qualquer ação de escrita: excluir ou estornar continua em `/transacoes`.
- Entrada no menu da home. A tela é acessada pela URL.

## Dados

- Entradas: `ESTOQUE_transaction` com `type = 'IN'` e `status = 'ENTRADA'` (90 hoje).
  Ajustes de conferência (`status = 'AJUSTE'`) ficam de fora.
- Itens: `ESTOQUE_operation` por `transaction_id`, com o nome do produto.
- Peso total: `total_kg` da transação, gravado pela tela de entrada.

## Abordagens consideradas

1. **Reaproveitar a `/transacoes` com filtro por tipo.** Menos código, mas a tela de
   histórico fica mais carregada e o botão de excluir aparece junto. Descartada: você
   pediu uma tela para consulta de entradas.
2. **Página própria em `/cobranca/entrada`, reaproveitando os componentes do histórico.**
   Escolhida: tela só de leitura, sem mexer no histórico, e a lista já é filtrada por entrada.
3. **Página própria com busca por produto já nesta versão.** Descartada agora: pesada,
   e você aprovou sem essa busca.

## Decisões minhas

- Permissão: a rota herda a tela **Cobrança** (`utils/telas.ts`). Quem vê a cobrança
  também vê as entradas. Se quiser uma permissão própria, isso exige nova chave em `TelaChave`.
- A lista é carregada de uma vez (90 entradas hoje) e filtrada no navegador, como em `/transacoes`.
- O cabeçalho reaproveita `TransactionReceiptHeader`, que mostra "Desconto 0%" para entradas.
  É um detalhe visual aceito por enquanto.
- Os produtos usam `TransactionItemsTable` com `type = 'IN'`, que esconde preço e total.

## Arquivos previstos

- `hooks/useEntradas.ts` (novo): lista de entradas, busca e data.
- `app/cobranca/entrada/page.tsx` e `page.module.css` (novos).
- Sem mudanças no banco.
