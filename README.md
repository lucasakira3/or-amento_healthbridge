# Health Bridge: orçamentos e ordens de serviço

Aplicação web para emitir orçamentos e ordens de serviço de manutenção de equipamentos, com PDF na identidade visual da Health Bridge.

[Abrir a aplicação](https://or-amento-healthbridge.vercel.app)

![Tela de novo orçamento](docs/tela.webp)

## Funcionalidades

- Orçamento com dados do cliente e do equipamento, itens e condições comerciais
- Ordem de serviço com defeito relatado, serviço executado e peças, que pode partir de um orçamento salvo
- Assinatura do técnico e do cliente na tela, com mouse ou toque
- Geração de PDF dos dois documentos
- Histórico com busca e numeração automática, sem números repetidos

## Tecnologias

HTML, CSS e JavaScript, com [jsPDF](https://github.com/parallax/jsPDF) e jsPDF-AutoTable para os PDFs.

Os dados ficam no `localStorage` do navegador. Não há servidor: limpar os dados do navegador apaga o histórico.

## Como executar

Baixe o repositório e abra o `index.html` no navegador. É preciso internet para carregar as bibliotecas de PDF.

## Estrutura

| Arquivo | Responsabilidade |
| --- | --- |
| `js/orcamento.js` | Formulário de orçamento |
| `js/ordem-servico.js` | Ordem de serviço e assinaturas |
| `js/pdf.js` | Geração dos PDFs |
| `js/historico.js` | Lista e busca de documentos salvos |
| `js/storage.js` | Gravação e numeração |
