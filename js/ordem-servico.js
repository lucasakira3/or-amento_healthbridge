// Aba Ordem de Serviço: formulário, itens, assinaturas desenhadas e lista de OS salvas.
const OrdemServico = (() => {
  const form = document.getElementById("form-os");
  const campoId = document.getElementById("os-id");
  const campoNumero = document.getElementById("os-numero");
  const campoData = document.getElementById("os-data");
  const selectOrcamento = document.getElementById("os-orcamento");
  const itensTbody = document.getElementById("os-itens-tbody");
  const totalGeralEl = document.getElementById("os-total-geral");
  const tbodyLista = document.getElementById("os-tbody");
  const tabelaLista = document.getElementById("os-tabela");
  const listaVazia = document.getElementById("os-vazio");
  const campoBusca = document.getElementById("os-busca");

  // Data de criação da OS aberta no formulário (mantida ao reabrir uma OS salva).
  let dataCriacaoAtual = hojeISO();

  function hojeISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function valor(id) {
    return document.getElementById(id).value.trim();
  }

  function definir(id, v) {
    document.getElementById(id).value = v || "";
  }

  // Quadro de assinatura em canvas, com mouse, caneta ou toque.
  function criarQuadroAssinatura(canvas) {
    const ctx = canvas.getContext("2d");
    let desenhando = false;
    let vazio = true;
    let ultimo = null;

    function configurarTraco() {
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1E2A33";
      ctx.fillStyle = "#1E2A33";
    }

    function ponto(e) {
      const r = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      };
    }

    canvas.addEventListener("pointerdown", e => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      desenhando = true;
      vazio = false;
      ultimo = ponto(e);
      ctx.beginPath();
      ctx.arc(ultimo.x, ultimo.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    });

    canvas.addEventListener("pointermove", e => {
      if (!desenhando) return;
      const p = ponto(e);
      ctx.beginPath();
      ctx.moveTo(ultimo.x, ultimo.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ultimo = p;
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(evento => {
      canvas.addEventListener(evento, () => { desenhando = false; });
    });

    function limpar() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      vazio = true;
    }

    function obter() {
      return vazio ? "" : canvas.toDataURL("image/png");
    }

    function carregar(dataUrl) {
      limpar();
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = dataUrl;
      vazio = false;
    }

    configurarTraco();
    return { limpar, obter, carregar };
  }

  const assinaturas = {
    tecnico: criarQuadroAssinatura(document.getElementById("os-ass-tecnico")),
    cliente: criarQuadroAssinatura(document.getElementById("os-ass-cliente")),
  };

  function criarLinhaItem(item = { descricao: "", quantidade: 1, valorUnitario: 0 }) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input type="text" class="item-descricao" placeholder="Peça ou serviço" value="${escapar(item.descricao)}"></td>
      <td class="col-qtd"><input type="number" class="item-quantidade" min="0" step="1" value="${item.quantidade}"></td>
      <td class="col-valor"><input type="number" class="item-valor" min="0" step="0.01" value="${item.valorUnitario}"></td>
      <td class="col-total item-total-linha">R$ 0,00</td>
      <td class="col-acao"><button type="button" class="btn-remover-item" title="Remover item">✕</button></td>
    `;
    tr.querySelector(".item-quantidade").addEventListener("input", recalcularTotais);
    tr.querySelector(".item-valor").addEventListener("input", recalcularTotais);
    tr.querySelector(".btn-remover-item").addEventListener("click", () => {
      tr.remove();
      recalcularTotais();
    });
    itensTbody.appendChild(tr);
    recalcularTotais();
  }

  function recalcularTotais() {
    let totalGeral = 0;
    itensTbody.querySelectorAll("tr").forEach(tr => {
      const qtd = parseFloat(tr.querySelector(".item-quantidade").value) || 0;
      const valorUnit = parseFloat(tr.querySelector(".item-valor").value) || 0;
      const totalLinha = qtd * valorUnit;
      tr.querySelector(".item-total-linha").textContent = Orcamento.formatarMoeda(totalLinha);
      totalGeral += totalLinha;
    });
    totalGeralEl.textContent = Orcamento.formatarMoeda(totalGeral);
  }

  function carregarItens(itens) {
    itensTbody.innerHTML = "";
    if (!itens || itens.length === 0) {
      criarLinhaItem();
    } else {
      itens.forEach(criarLinhaItem);
    }
  }

  function atualizarOpcoesOrcamento() {
    const selecionado = selectOrcamento.value;
    const orcamentos = Storage.listar().sort((a, b) => b.numero.localeCompare(a.numero));
    selectOrcamento.innerHTML = '<option value="">— Nenhum —</option>' + orcamentos
      .map(o => `<option value="${escapar(o.id)}">${escapar(o.numero)} — ${escapar(o.cliente.nome || "sem nome")}</option>`)
      .join("");
    selectOrcamento.value = orcamentos.some(o => o.id === selecionado) ? selecionado : "";
  }

  function preencherComOrcamento(orc) {
    definir("os-cliente-nome", orc.cliente.nome);
    definir("os-cliente-doc", orc.cliente.cnpjCpf);
    definir("os-cliente-contato", orc.cliente.contato);
    definir("os-cliente-endereco", orc.cliente.endereco);
    definir("os-equip-tipo", orc.equipamento.tipo);
    definir("os-equip-marca", orc.equipamento.marca);
    definir("os-equip-modelo", orc.equipamento.modelo);
    definir("os-equip-serie", orc.equipamento.numeroSerie);
    carregarItens(orc.itens);
  }

  function novo() {
    form.reset();
    carregarItens([]);
    campoId.value = "";
    dataCriacaoAtual = hojeISO();
    campoNumero.value = StorageOS.proximoNumero();
    campoData.textContent = Orcamento.formatarDataBR(dataCriacaoAtual);
    assinaturas.tecnico.limpar();
    assinaturas.cliente.limpar();
    atualizarOpcoesOrcamento();
  }

  function coletarDados() {
    const itens = [];
    itensTbody.querySelectorAll("tr").forEach(tr => {
      const descricao = tr.querySelector(".item-descricao").value.trim();
      const quantidade = parseFloat(tr.querySelector(".item-quantidade").value) || 0;
      const valorUnitario = parseFloat(tr.querySelector(".item-valor").value) || 0;
      if (descricao) {
        itens.push({ descricao, quantidade, valorUnitario });
      }
    });

    const orcVinculado = selectOrcamento.value ? Storage.obterPorId(selectOrcamento.value) : null;

    return {
      id: campoId.value || StorageOS.gerarId(),
      numero: StorageOS.formatarNumero(campoNumero.value),
      dataCriacao: dataCriacaoAtual,
      orcamentoId: orcVinculado ? orcVinculado.id : "",
      orcamentoNumero: orcVinculado ? orcVinculado.numero : "",
      cliente: {
        nome: valor("os-cliente-nome"),
        cnpjCpf: valor("os-cliente-doc"),
        contato: valor("os-cliente-contato"),
        endereco: valor("os-cliente-endereco"),
      },
      equipamento: {
        tipo: valor("os-equip-tipo"),
        marca: valor("os-equip-marca"),
        modelo: valor("os-equip-modelo"),
        numeroSerie: valor("os-equip-serie"),
      },
      tipoServico: valor("os-tipo-servico"),
      status: valor("os-status"),
      tecnico: valor("os-tecnico"),
      inicio: valor("os-inicio"),
      termino: valor("os-termino"),
      defeitoRelatado: valor("os-defeito"),
      servicoExecutado: valor("os-servico"),
      itens,
      observacoes: valor("os-observacoes"),
      responsavelCliente: valor("os-responsavel-cliente"),
      assinaturaTecnico: assinaturas.tecnico.obter(),
      assinaturaCliente: assinaturas.cliente.obter(),
    };
  }

  function validar(os) {
    if (!os.numero) return "Informe o número da ordem de serviço.";
    if (StorageOS.numeroEmUso(os.numero, os.id)) return `Já existe uma ordem de serviço com o número ${os.numero}.`;
    if (!os.cliente.nome) return "Informe o nome do cliente.";
    if (os.inicio && os.termino && os.termino < os.inicio) return "O término do atendimento está antes do início.";
    return null;
  }

  function carregar(os) {
    form.reset();
    atualizarOpcoesOrcamento();
    campoId.value = os.id;
    dataCriacaoAtual = os.dataCriacao;
    campoNumero.value = os.numero;
    campoData.textContent = Orcamento.formatarDataBR(os.dataCriacao);
    selectOrcamento.value = Storage.obterPorId(os.orcamentoId) ? os.orcamentoId : "";

    definir("os-cliente-nome", os.cliente.nome);
    definir("os-cliente-doc", os.cliente.cnpjCpf);
    definir("os-cliente-contato", os.cliente.contato);
    definir("os-cliente-endereco", os.cliente.endereco);
    definir("os-equip-tipo", os.equipamento.tipo);
    definir("os-equip-marca", os.equipamento.marca);
    definir("os-equip-modelo", os.equipamento.modelo);
    definir("os-equip-serie", os.equipamento.numeroSerie);
    if (os.tipoServico) definir("os-tipo-servico", os.tipoServico);
    if (os.status) definir("os-status", os.status);
    definir("os-tecnico", os.tecnico);
    definir("os-inicio", os.inicio);
    definir("os-termino", os.termino);
    definir("os-defeito", os.defeitoRelatado);
    definir("os-servico", os.servicoExecutado);
    carregarItens(os.itens);
    definir("os-observacoes", os.observacoes);
    definir("os-responsavel-cliente", os.responsavelCliente);
    assinaturas.tecnico.carregar(os.assinaturaTecnico);
    assinaturas.cliente.carregar(os.assinaturaCliente);
  }

  function salvarAtual() {
    const os = coletarDados();
    const erro = validar(os);
    if (erro) {
      App.avisar(erro, true);
      return null;
    }
    try {
      StorageOS.salvar(os);
    } catch (e) {
      App.avisar("Não foi possível salvar: o armazenamento do navegador está cheio.", true);
      return null;
    }
    StorageOS.confirmarUsoNumero(os.numero);
    campoId.value = os.id;
    campoNumero.value = os.numero;
    renderizarLista(campoBusca.value);
    return os;
  }

  function renderizarLista(filtro = "") {
    const termo = filtro.trim().toLowerCase();
    const lista = StorageOS.listar()
      .filter(o => !termo || o.numero.toLowerCase().includes(termo) || (o.cliente.nome || "").toLowerCase().includes(termo))
      .sort((a, b) => b.numero.localeCompare(a.numero));

    tbodyLista.innerHTML = "";

    if (lista.length === 0) {
      tabelaLista.style.display = "none";
      listaVazia.style.display = "block";
      return;
    }

    tabelaLista.style.display = "table";
    listaVazia.style.display = "none";

    lista.forEach(os => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapar(os.numero)}</td>
        <td>${escapar(os.cliente.nome || "-")}</td>
        <td>${Orcamento.formatarDataBR(os.dataCriacao)}</td>
        <td>${escapar(os.status || "-")}</td>
        <td class="acoes">
          <button type="button" class="btn-icone" data-acao="abrir">Abrir</button>
          <button type="button" class="btn-icone" data-acao="pdf">PDF</button>
          <button type="button" class="btn-icone excluir" data-acao="excluir">Excluir</button>
        </td>
      `;
      tr.querySelector('[data-acao="abrir"]').addEventListener("click", () => {
        carregar(os);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      tr.querySelector('[data-acao="pdf"]').addEventListener("click", () => { PDF.baixarOS(os); });
      tr.querySelector('[data-acao="excluir"]').addEventListener("click", () => excluir(os));
      tbodyLista.appendChild(tr);
    });
  }

  function excluir(os) {
    const confirmar = window.confirm(`Excluir a ordem de serviço ${os.numero} de ${os.cliente.nome || "cliente sem nome"}? Esta ação não pode ser desfeita.`);
    if (!confirmar) return;
    StorageOS.excluir(os.id);
    if (campoId.value === os.id) novo();
    renderizarLista(campoBusca.value);
    App.avisar("Ordem de serviço excluída.");
  }

  function aoAbrirAba() {
    atualizarOpcoesOrcamento();
    renderizarLista(campoBusca.value);
  }

  function iniciar() {
    document.getElementById("os-btn-add-item").addEventListener("click", () => criarLinhaItem());

    document.querySelectorAll("[data-limpar]").forEach(btn => {
      btn.addEventListener("click", () => assinaturas[btn.dataset.limpar].limpar());
    });

    selectOrcamento.addEventListener("change", () => {
      const orc = Storage.obterPorId(selectOrcamento.value);
      if (!orc) return;
      preencherComOrcamento(orc);
      App.avisar(`Dados do orçamento ${orc.numero} copiados para a OS.`);
    });

    document.getElementById("os-btn-novo").addEventListener("click", () => {
      novo();
      App.avisar("Nova ordem de serviço iniciada.");
    });

    document.getElementById("os-btn-salvar").addEventListener("click", () => {
      const os = salvarAtual();
      if (os) App.avisar(`Ordem de serviço ${os.numero} salva.`);
    });

    document.getElementById("os-btn-pdf").addEventListener("click", async () => {
      const os = salvarAtual();
      if (os) {
        await PDF.baixarOS(os);
        App.avisar(`PDF da ordem de serviço ${os.numero} gerado.`);
      }
    });

    campoBusca.addEventListener("input", () => renderizarLista(campoBusca.value));

    novo();
  }

  return { iniciar, aoAbrirAba };
})();
