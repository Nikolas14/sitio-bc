# Documentos timbrados: design

Data: 2026-12-17
Tamanho: pequeno
Branch: `feat/documentos-timbrados` (a partir de `origin/master`)
Modelo de referência: `Modelo de recibo.pdf` (cabeçalho B"H, texto de declaração, data, linha de assinatura com o nome)

## Intenção

Gerar documentos com o papel timbrado da instituição, para imprimir e assinar à mão. Hoje o uso previsto é recibo, mas o texto fica em aberto: a tela não define o conteúdo, só a folha.

## Approaches

- **A. Cadastro nas Configurações (escolhida).** Cabeçalho e cidade ficam em Configurações, aba Empresa. Serve para outras instituições depois e não exige código para trocar os dados. O visual fica um pouco mais simples que o modelo.
- **B. Imagem do papel timbrado.** Fica igual ao modelo, mas exige um arquivo por instituição. Não escolhida.
- **C. Texto fixo no código.** O mais simples, mas trocar qualquer dado exige mexer no código. Não escolhida.

## Escolhas do usuário

- Timbre vindo do cadastro nas Configurações (A).
- Saída por impressão do navegador, como a lista de frequência. Pelo diálogo de impressão também dá para salvar em PDF.

## Goals

- Tela de documentos na seção "Contas a pagar", ao lado de Boletos, com permissão própria.
- Sidebar com um mini formulário: nome de quem assina e data.
- Main com a folha do documento: cabeçalho timbrado, área de texto (o escopo), data por extenso e linha de assinatura com o nome.
- Imprimir a folha.

## Non-goals

- Não salvar os documentos no banco nem criar histórico.
- Não definir o tipo do documento (recibo, declaração etc.). O texto é livre.
- Não gerar PNG nem enviar por mensagem.

## Decisões minhas (podem mudar)

1. **Rota:** `/documentos`, com a tela "Documentos" na seção "Contas a pagar". Entra em `utils/telas.ts`, `types/index.tsx` e no ícone de `app/page.tsx`, como a página do sorteio.
2. **Configurações:** dois campos novos na aba Empresa, ambos opcionais para não quebrar a configuração existente:
   - *Cabeçalho do documento*: texto de várias linhas, uma linha por linha impressa (ex.: `B"H`, `Sociedade Israelita de Beneficência`, `Beit Chabad de Belém`, endereço e telefone).
   - *Cidade*: usada na data por extenso (ex.: `Belém`).
   Nome e CNPJ continuam como estão.
3. **Formulário:** "Assinado por" é texto em maiúsculas, seguindo a regra do sistema. "Data" começa com a data de hoje.
4. **Texto:** área de texto na folha, sem limite. Não é salvo.
5. **Data por extenso** no formato do modelo: `CIDADE DD DE MÊS DE AAAA`, em maiúsculas.
6. **Assinatura:** linha em branco com o nome de quem assina embaixo.
7. **Impressão:** mesmo padrão da lista de frequência (`window.print`, folha escondida na tela).

## Constraints

- Interface em português.
- Campos de texto em maiúsculas, como no resto do sistema.
- Sem migração de banco: as duas configurações novas ficam na tabela de configurações que já existe (`ESTOQUE_configuracao`, chave por chave).
- Commits só quando o usuário pedir.

## O que fica para o builder

- Formato exato das linhas do cabeçalho na tela e na impressão (tamanhos e negritos do modelo).
- Como validar o texto do cabeçalho e da cidade nas Configurações.
- Testes: a formatação da data por extenso e a montagem do cabeçalho ficam em funções puras em `utils/`, com testes em `npm test`.
