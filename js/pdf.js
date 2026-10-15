// Geração do PDF do orçamento, usando jsPDF + jspdf-autotable, com o layout da marca Health Bridge.
const PDF = (() => {
  const COR_AZUL_ESCURO = [22, 76, 130];
  const COR_AZUL_MEDIO = [27, 117, 180];
  const COR_VERDE_CLARO = [71, 176, 75];
  const COR_VERDE_ESCURO = [30, 127, 56];
  const COR_CINZA_TEXTO = [90, 107, 120];
  const COR_TEXTO = [30, 42, 51];

  const MARGEM = 14;
  const LARGURA_PAGINA = 210;
  const LARGURA_UTIL = LARGURA_PAGINA - MARGEM * 2;

  const LOGO_URL = "assets/logo.png";
  const LOGO_ASPECT = 2108 / 1587;
  let logoDataUrlPromise = null;

  // O logo ocupa ~24 mm de largura no PDF; 480 px já dá ~500 dpi e mantém o arquivo leve.
  const LOGO_LARGURA_MAX_PX = 480;

  function carregarImagemComoDataURL(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, LOGO_LARGURA_MAX_PX / img.naturalWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.naturalWidth * escala);
        canvas.height = Math.round(img.naturalHeight * escala);
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  function obterLogoDataUrl() {
    if (!logoDataUrlPromise) logoDataUrlPromise = carregarImagemComoDataURL(LOGO_URL);
    return logoDataUrlPromise;
  }

  // O número é editável; troca caracteres que não podem aparecer em nome de arquivo.
  function nomeArquivo(numero) {
    return String(numero).replace(/[\\/:*?"<>|]+/g, "-") + ".pdf";
  }

  function moeda(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function dataBR(iso) {
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function dataHoraBR(isoDataHora) {
    if (!isoDataHora) return "";
    const [data, hora] = isoDataHora.split("T");
    return hora ? `${dataBR(data)} ${hora.slice(0, 5)}` : dataBR(data);
  }

  function desenharCabecalho(doc, orc, logoDataUrl, titulo) {
    const imgAltura = 18;
    const imgLargura = imgAltura * LOGO_ASPECT;
    const logoX = MARGEM;
    const logoY = 7;

    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", logoX, logoY, imgLargura, imgAltura, "logo", "FAST");
    }

    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Engenharia clínica para conectar saúde e tecnologia", logoX + imgLargura + 8, logoY + imgAltura / 2 + 1.5);

    let yNumero = 13;
    if (titulo) {
      doc.setTextColor(...COR_VERDE_ESCURO);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(titulo, LARGURA_PAGINA - MARGEM, 10, { align: "right" });
      yNumero = 16;
    }

    doc.setTextColor(...COR_AZUL_ESCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(orc.numero, LARGURA_PAGINA - MARGEM, yNumero, { align: "right" });
    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Data: " + dataBR(orc.dataCriacao), LARGURA_PAGINA - MARGEM, yNumero + 6.5, { align: "right" });

    doc.setDrawColor(...COR_VERDE_CLARO);
    doc.setLineWidth(1);
    doc.line(MARGEM, 32, LARGURA_PAGINA - MARGEM, 32);

    return 42;
  }

  function desenharBlocoDuasColunas(doc, y, blocoEsq, blocoDir) {
    const larguraColuna = (LARGURA_UTIL - 8) / 2;
    const xEsq = MARGEM;
    const xDir = MARGEM + larguraColuna + 8;
    const larguraValor = larguraColuna - 32;

    let maxY = y;

    [{ x: xEsq, bloco: blocoEsq }, { x: xDir, bloco: blocoDir }].forEach(({ x, bloco }) => {
      doc.setTextColor(...COR_AZUL_ESCURO);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.text(bloco.titulo, x, y);

      doc.setDrawColor(...COR_AZUL_MEDIO);
      doc.setLineWidth(0.4);
      doc.line(x, y + 1.5, x + larguraColuna, y + 1.5);

      doc.setTextColor(...COR_TEXTO);
      doc.setFontSize(9);
      let linhaY = y + 7;
      bloco.linhas.forEach(([rotulo, valor]) => {
        if (!valor) return;
        doc.setFont("helvetica", "bold");
        doc.text(rotulo + ":", x, linhaY);
        doc.setFont("helvetica", "normal");
        const linhasValor = doc.splitTextToSize(String(valor), larguraValor);
        doc.text(linhasValor, x + 32, linhaY);
        linhaY += 5.5 * linhasValor.length;
      });
      maxY = Math.max(maxY, linhaY);
    });

    return maxY + 6;
  }

  function desenharTabelaItens(doc, y, orc) {
    const linhas = orc.itens.map(item => [
      item.descricao,
      String(item.quantidade),
      moeda(item.valorUnitario),
      moeda(item.quantidade * item.valorUnitario),
    ]);

    const total = orc.itens.reduce((soma, item) => soma + item.quantidade * item.valorUnitario, 0);

    doc.autoTable({
      startY: y,
      margin: { left: MARGEM, right: MARGEM },
      head: [["Descrição", "Qtd.", "Valor unit.", "Total"]],
      body: linhas,
      foot: [[
        "",
        "",
        { content: "Total geral", styles: { halign: "right" } },
        { content: moeda(total), styles: { halign: "right", textColor: COR_VERDE_ESCURO } },
      ]],
      theme: "grid",
      headStyles: {
        fillColor: COR_AZUL_MEDIO,
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 9,
      },
      footStyles: {
        fillColor: [244, 246, 248],
        textColor: COR_AZUL_ESCURO,
        fontStyle: "bold",
        fontSize: 9.5,
      },
      bodyStyles: { fontSize: 9, textColor: COR_TEXTO },
      columnStyles: {
        0: { cellWidth: "auto" },
        1: { cellWidth: 18, halign: "right" },
        2: { cellWidth: 30, halign: "right" },
        3: { cellWidth: 30, halign: "right" },
      },
    });

    return doc.lastAutoTable.finalY + 10;
  }

  function desenharCondicoes(doc, y, orc) {
    const altura = 28;
    doc.setDrawColor(...COR_AZUL_MEDIO);
    doc.setLineWidth(0.5);
    doc.roundedRect(MARGEM, y, LARGURA_UTIL, altura, 2, 2);

    doc.setTextColor(...COR_AZUL_ESCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Condições Comerciais", MARGEM + 5, y + 7);

    doc.setTextColor(...COR_TEXTO);
    doc.setFontSize(9);
    const c = orc.condicoes;
    const linhas = [
      ["Validade da proposta", c.validadeDias ? `${c.validadeDias} dias` : "-"],
      ["Forma de pagamento", c.formaPagamento || "-"],
      ["Prazo de execução", c.prazoExecucao || "-"],
    ];
    let linhaY = y + 14;
    linhas.forEach(([rotulo, valor]) => {
      doc.setFont("helvetica", "bold");
      doc.text(rotulo + ":", MARGEM + 5, linhaY);
      doc.setFont("helvetica", "normal");
      doc.text(valor, MARGEM + 55, linhaY);
      linhaY += 5.5;
    });

    return y + altura + 8;
  }

  function desenharObservacoes(doc, y, orc) {
    if (!orc.observacoes) return y;
    doc.setTextColor(...COR_AZUL_ESCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Observações", MARGEM, y);

    doc.setTextColor(...COR_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    const linhas = doc.splitTextToSize(orc.observacoes, LARGURA_UTIL);
    doc.text(linhas, MARGEM, y + 6);
    return y + 6 + linhas.length * 5;
  }

  // avisoExtra: linha opcional exibida acima da identificação da empresa (ex.: garantia da OS).
  function desenharRodape(doc, avisoExtra) {
    const alturaPagina = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...COR_VERDE_CLARO);
    doc.setLineWidth(1.2);
    doc.line(MARGEM, alturaPagina - 16, LARGURA_PAGINA - MARGEM, alturaPagina - 16);

    let yEmpresa = alturaPagina - 10;
    if (avisoExtra) {
      doc.setTextColor(...COR_VERDE_ESCURO);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.text(avisoExtra, MARGEM, alturaPagina - 10.5);
      yEmpresa = alturaPagina - 6;
    }

    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("Health Bridge — Engenharia Clínica  |  healthbridge.com.br", MARGEM, yEmpresa);
  }

  const GARANTIA_MESES = 3;

  // Soma meses a uma data ISO; se o dia não existir no mês final (ex.: 31/11), usa o último dia do mês.
  function somarMeses(iso, meses) {
    const [ano, mes, dia] = iso.split("-").map(Number);
    const ultimoDia = new Date(ano, mes - 1 + meses + 1, 0).getDate();
    const fim = new Date(ano, mes - 1 + meses, Math.min(dia, ultimoDia));
    const pad = n => String(n).padStart(2, "0");
    return `${fim.getFullYear()}-${pad(fim.getMonth() + 1)}-${pad(fim.getDate())}`;
  }

  function textoGarantia(os) {
    const ate = dataBR(somarMeses(os.dataCriacao, GARANTIA_MESES));
    return `Serviço com garantia de ${GARANTIA_MESES} meses a partir da data de emissão da OS (válida até ${ate}).`;
  }

  async function gerarDocumento(orc) {
    const logoDataUrl = await obterLogoDataUrl().catch(() => null);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });

    let y = desenharCabecalho(doc, orc, logoDataUrl);

    y = desenharBlocoDuasColunas(doc, y, {
      titulo: "Cliente",
      linhas: [
        ["Nome", orc.cliente.nome],
        ["CNPJ/CPF", orc.cliente.cnpjCpf],
        ["Contato", orc.cliente.contato],
        ["Endereço", orc.cliente.endereco],
      ],
    }, {
      titulo: "Equipamento",
      linhas: [
        ["Tipo", orc.equipamento.tipo],
        ["Marca", orc.equipamento.marca],
        ["Modelo", orc.equipamento.modelo],
        ["Nº série/patr.", orc.equipamento.numeroSerie],
      ],
    });

    y = desenharTabelaItens(doc, y, orc);
    y = desenharObservacoes(doc, y, orc);

    const alturaCondicoes = 28;
    const gapAntesRodape = 10;
    const yCondicoesJuntoRodape = doc.internal.pageSize.getHeight() - 16 - gapAntesRodape - alturaCondicoes;
    desenharCondicoes(doc, Math.max(y, yCondicoesJuntoRodape), orc);

    desenharRodape(doc);

    return doc;
  }

  async function baixar(orc) {
    const doc = await gerarDocumento(orc);
    doc.save(nomeArquivo(orc.numero));
  }

  // ---------- Ordem de Serviço ----------

  // Limite inferior do conteúdo, deixando espaço para o rodapé.
  function limiteConteudo(doc) {
    return doc.internal.pageSize.getHeight() - 26;
  }

  function garantirEspaco(doc, y, altura) {
    if (y + altura <= limiteConteudo(doc)) return y;
    doc.addPage();
    return 20;
  }

  function desenharSecaoTexto(doc, y, titulo, texto) {
    if (!texto) return y;
    y = garantirEspaco(doc, y, 16);
    doc.setTextColor(...COR_AZUL_ESCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(titulo, MARGEM, y);
    doc.setDrawColor(...COR_AZUL_MEDIO);
    doc.setLineWidth(0.4);
    doc.line(MARGEM, y + 1.5, LARGURA_PAGINA - MARGEM, y + 1.5);

    doc.setTextColor(...COR_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    let linhaY = y + 7;
    doc.splitTextToSize(texto, LARGURA_UTIL).forEach(linha => {
      linhaY = garantirEspaco(doc, linhaY, 5);
      doc.setTextColor(...COR_TEXTO);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(linha, MARGEM, linhaY);
      linhaY += 5;
    });
    return linhaY + 5;
  }

  function desenharTabelaPecas(doc, y, os) {
    if (!os.itens || os.itens.length === 0) return y;
    const total = os.itens.reduce((soma, item) => soma + item.quantidade * item.valorUnitario, 0);
    const comValores = total > 0;

    y = garantirEspaco(doc, y, 20);
    doc.setTextColor(...COR_AZUL_ESCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("Peças e Serviços Utilizados", MARGEM, y);

    const head = comValores ? [["Descrição", "Qtd.", "Valor unit.", "Total"]] : [["Descrição", "Qtd."]];
    const body = os.itens.map(item => comValores
      ? [item.descricao, String(item.quantidade), moeda(item.valorUnitario), moeda(item.quantidade * item.valorUnitario)]
      : [item.descricao, String(item.quantidade)]);
    const foot = comValores ? [[
      "",
      "",
      { content: "Total geral", styles: { halign: "right" } },
      { content: moeda(total), styles: { halign: "right", textColor: COR_VERDE_ESCURO } },
    ]] : undefined;

    doc.autoTable({
      startY: y + 3,
      margin: { left: MARGEM, right: MARGEM, bottom: 26 },
      head,
      body,
      foot,
      showFoot: "lastPage",
      theme: "grid",
      headStyles: { fillColor: COR_AZUL_MEDIO, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 9 },
      footStyles: { fillColor: [244, 246, 248], textColor: COR_AZUL_ESCURO, fontStyle: "bold", fontSize: 9.5 },
      bodyStyles: { fontSize: 9, textColor: COR_TEXTO },
      columnStyles: {
        0: { cellWidth: "auto" },
        1: { cellWidth: 18, halign: "right" },
        2: { cellWidth: 30, halign: "right" },
        3: { cellWidth: 30, halign: "right" },
      },
    });

    return doc.lastAutoTable.finalY + 10;
  }

  function desenharAssinaturas(doc, y, os) {
    const alturaBloco = 54;
    let yBloco = limiteConteudo(doc) - alturaBloco;
    if (y > yBloco) {
      doc.addPage();
      yBloco = limiteConteudo(doc) - alturaBloco;
    }

    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    const declaracao = "Pelas assinaturas abaixo, as partes confirmam a execução do serviço descrito nesta ordem " +
      "e o recebimento do equipamento nas condições informadas.";
    doc.text(doc.splitTextToSize(declaracao, LARGURA_UTIL), MARGEM, yBloco + 4);

    const espaco = 16;
    const larguraColuna = (LARGURA_UTIL - espaco) / 2;
    const yLinha = yBloco + 40;
    const imgLargura = 60;
    const imgAltura = imgLargura / 3; // o quadro de assinatura tem proporção 3:1

    [
      { x: MARGEM, img: os.assinaturaTecnico, nome: os.tecnico, rotulo: "Técnico responsável — Health Bridge" },
      { x: MARGEM + larguraColuna + espaco, img: os.assinaturaCliente, nome: os.responsavelCliente, rotulo: "Cliente / Responsável pelo recebimento" },
    ].forEach(({ x, img, nome, rotulo }) => {
      const centro = x + larguraColuna / 2;
      if (img) {
        doc.addImage(img, "PNG", centro - imgLargura / 2, yLinha - imgAltura - 1, imgLargura, imgAltura, undefined, "FAST");
      }
      doc.setDrawColor(...COR_TEXTO);
      doc.setLineWidth(0.3);
      doc.line(x, yLinha, x + larguraColuna, yLinha);

      doc.setTextColor(...COR_TEXTO);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      if (nome) doc.text(nome, centro, yLinha + 5, { align: "center" });

      doc.setTextColor(...COR_CINZA_TEXTO);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(rotulo, centro, yLinha + (nome ? 10 : 5), { align: "center" });
    });
  }

  async function gerarDocumentoOS(os) {
    const logoDataUrl = await obterLogoDataUrl().catch(() => null);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });

    let y = desenharCabecalho(doc, os, logoDataUrl, "ORDEM DE SERVIÇO");

    y = desenharBlocoDuasColunas(doc, y, {
      titulo: "Cliente",
      linhas: [
        ["Nome", os.cliente.nome],
        ["CNPJ/CPF", os.cliente.cnpjCpf],
        ["Contato", os.cliente.contato],
        ["Endereço", os.cliente.endereco],
      ],
    }, {
      titulo: "Equipamento",
      linhas: [
        ["Tipo", os.equipamento.tipo],
        ["Marca", os.equipamento.marca],
        ["Modelo", os.equipamento.modelo],
        ["Nº série/patr.", os.equipamento.numeroSerie],
      ],
    });

    y = desenharBlocoDuasColunas(doc, y, {
      titulo: "Atendimento",
      linhas: [
        ["Tipo de serviço", os.tipoServico],
        ["Status", os.status],
        ["Técnico", os.tecnico],
        ["Ref. orçamento", os.orcamentoNumero],
      ],
    }, {
      titulo: "Período",
      linhas: [
        ["Início", dataHoraBR(os.inicio)],
        ["Término", dataHoraBR(os.termino)],
      ],
    });

    y = desenharSecaoTexto(doc, y, "Defeito relatado", os.defeitoRelatado);
    y = desenharSecaoTexto(doc, y, "Diagnóstico / Serviço executado", os.servicoExecutado);
    y = desenharTabelaPecas(doc, y, os);
    y = desenharSecaoTexto(doc, y, "Observações", os.observacoes);
    desenharAssinaturas(doc, y, os);

    const garantia = textoGarantia(os);
    const totalPaginas = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPaginas; i++) {
      doc.setPage(i);
      desenharRodape(doc, garantia);
    }

    return doc;
  }

  async function baixarOS(os) {
    const doc = await gerarDocumentoOS(os);
    doc.save(nomeArquivo(os.numero));
  }

  return { gerarDocumento, baixar, gerarDocumentoOS, baixarOS };
})();
