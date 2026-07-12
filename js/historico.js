// Renderização e ações da aba Histórico.
const Historico = (() => {
  const tbody = document.getElementById("historico-tbody");
  const tabelaVazia = document.getElementById("historico-vazio");
  const tabela = document.getElementById("tabela-historico");
  const campoBusca = document.getElementById("busca-historico");

  function renderizar(filtro = "") {
    const termo = filtro.trim().toLowerCase();
    const lista = Storage.listar()
      .filter(o => !termo || o.numero.toLowerCase().includes(termo) || (o.cliente.nome || "").toLowerCase().includes(termo))
      .sort((a, b) => b.numero.localeCompare(a.numero));

    tbody.innerHTML = "";

    if (lista.length === 0) {
      tabela.style.display = "none";
      tabelaVazia.style.display = "block";
      return;
    }

    tabela.style.display = "table";
    tabelaVazia.style.display = "none";

    lista.forEach(orc => {
      const total = Orcamento.calcularValorTotal(orc);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${orc.numero}</td>
        <td>${orc.cliente.nome || "-"}</td>
        <td>${Orcamento.formatarDataBR(orc.dataCriacao)}</td>
        <td>${Orcamento.formatarMoeda(total)}</td>
        <td class="acoes">
          <button type="button" class="btn-icone" data-acao="abrir">Abrir</button>
          <button type="button" class="btn-icone" data-acao="duplicar">Duplicar</button>
          <button type="button" class="btn-icone" data-acao="pdf">PDF</button>
          <button type="button" class="btn-icone excluir" data-acao="excluir">Excluir</button>
        </td>
      `;
      tr.querySelector('[data-acao="abrir"]').addEventListener("click", () => abrir(orc.id));
      tr.querySelector('[data-acao="duplicar"]').addEventListener("click", () => duplicar(orc.id));
      tr.querySelector('[data-acao="pdf"]').addEventListener("click", () => { PDF.baixar(orc); });
      tr.querySelector('[data-acao="excluir"]').addEventListener("click", () => excluir(orc.id));
      tbody.appendChild(tr);
    });
  }

  function abrir(id) {
    const orc = Storage.obterPorId(id);
    if (!orc) return;
    Orcamento.carregar(orc);
    App.irParaAba("novo");
  }

  function duplicar(id) {
    const orc = Storage.obterPorId(id);
    if (!orc) return;
    Orcamento.carregarComoDuplicata(orc);
    App.irParaAba("novo");
    App.avisar("Orçamento duplicado. Revise os dados e salve para gerar um novo número.");
  }

  function excluir(id) {
    const orc = Storage.obterPorId(id);
    if (!orc) return;
    const confirmar = window.confirm(`Excluir o orçamento ${orc.numero} de ${orc.cliente.nome || "cliente sem nome"}? Esta ação não pode ser desfeita.`);
    if (!confirmar) return;
    Storage.excluir(id);
    renderizar(campoBusca.value);
    App.avisar("Orçamento excluído.");
  }

  campoBusca.addEventListener("input", () => renderizar(campoBusca.value));

  return { renderizar };
})();
