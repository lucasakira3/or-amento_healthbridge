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

  function carregarImagemComoDataURL(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext("2d").drawImage(img, 0, 0);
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

  function moeda(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function dataBR(iso) {
    const [ano, mes, dia] = iso.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function desenharCabecalho(doc, orc, logoDataUrl) {
    const imgAltura = 18;
    const imgLargura = imgAltura * LOGO_ASPECT;
    const logoX = MARGEM;
    const logoY = 7;

    if (logoDataUrl) {
      doc.addImage(logoDataUrl, "PNG", logoX, logoY, imgLargura, imgAltura);
    }

    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Engenharia clínica para conectar saúde e tecnologia", logoX + imgLargura + 8, logoY + imgAltura / 2 + 1.5);

    doc.setTextColor(...COR_AZUL_ESCURO);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(orc.numero, LARGURA_PAGINA - MARGEM, 13, { align: "right" });
    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Data: " + dataBR(orc.dataCriacao), LARGURA_PAGINA - MARGEM, 19.5, { align: "right" });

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

  function desenharRodape(doc) {
    const alturaPagina = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...COR_VERDE_CLARO);
    doc.setLineWidth(1.2);
    doc.line(MARGEM, alturaPagina - 16, LARGURA_PAGINA - MARGEM, alturaPagina - 16);

    doc.setTextColor(...COR_CINZA_TEXTO);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text("Health Bridge — Engenharia Clínica  |  healthbridge.com.br", MARGEM, alturaPagina - 10);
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
    doc.save(`${orc.numero}.pdf`);
  }

  return { gerarDocumento, baixar };
})();
