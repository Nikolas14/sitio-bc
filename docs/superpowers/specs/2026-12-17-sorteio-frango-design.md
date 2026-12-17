# Sorteio do frango: design

Data: 2026-12-17 (revisado no mesmo dia)
Tamanho: pequeno

## Intenção

No dia do frango, sortear quem vai pegar frango entre os presentes, pela quantidade de frangos que o usuário informa. A lista de sorteados sai impressa. Quem recebeu frango é marcado e salvo na frequência, como sempre.

## Regra

- Sorteio entre os **presentes no frango do dia**: selecionados para o frango na lista de chamada e sem falta marcada no frango.
- Sorteia a quantidade informada, sem repetir ninguém. Se a quantidade for maior que os presentes, leva todos.
- Não há ciclo, histórico, preferência nem regra de "quem já pegou". Cada sorteio é independente.
- Cada clique em **Sortear** substitui a lista anterior.

## Não-objetivos

- Não gravar nada no banco. A lista não é salva; quem marca "Recebeu frango" é a frequência.
- Não mexer em diárias, desconto ou lista de chamada.
- Não guardar a lista entre visitas à página.

## Tela

Página própria, `/funcionarios/sorteio`, "Sorteio do frango":
- Escolha da semana e campo "Quantidade de frangos", só em semanas com frango.
- Botão **Sortear**, com o número de presentes no frango e de sorteados.
- Lista de sorteados na tela.
- Botão **Imprimir sorteados** (Nº, Nome, Assinatura), com 26 linhas por página.

## Decisões minhas (podem mudar)

1. Presente = selecionado para o frango e sem falta marcada. Quem não tem marcação de presença entra como presente, como na frequência.
2. Cada Sortear substitui a lista anterior, e não acrescenta a ela.
3. A lista fica só na tela. Se o usuário sair da página, ela some; a impressão é o registro.
4. Sorteio com `Math.random`, sem registro de semente.

## Testes

A função pura `sortearFrango` fica em `utils/sorteioFrango.ts`, com testes em `utils/sorteioFrango.test.ts`, no padrão de `npm test`. Casos: quantidade pedida sem repetir, quantidade maior que os presentes, quantidade zero ou sem presentes, e a lista recebida não é alterada.
