// Lógica do formulário de orçamento: itens dinâmicos, totais, coleta/carga de dados.
const Orcamento = (() => {
  const itensTbody = document.getElementById("itens-tbody");
  const totalGeralEl = document.getElementById("total-geral");
  const campoNumero = document.getElementById("campo-numero");
  const campoData = document.getElementById("campo-data");
  const campoId = document.getElementById("orcamento-id");

  function formatarMoeda(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatarDataBR(isoDate) {
    const [ano, mes, dia] = isoDate.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  function criarLinhaItem(item = { descricao: "", quantidade: 1, valorUnitario: 0 }) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input type="text" class="item-descricao" placeholder="Descrição do serviço/peça" value="${item.descricao}"></td>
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
      const valor = parseFloat(tr.querySelector(".item-valor").value) || 0;
      const totalLinha = qtd * valor;
      tr.querySelector(".item-total-linha").textContent = formatarMoeda(totalLinha);
      totalGeral += totalLinha;
    });
    totalGeralEl.textContent = formatarMoeda(totalGeral);
    return totalGeral;
  }

  function limparItens() {
    itensTbody.innerHTML = "";
  }

  function novo() {
    document.getElementById("form-orcamento").reset();
    limparItens();
    criarLinhaItem();
    campoId.value = "";
    campoNumero.value = Storage.proximoNumero();
    campoData.textContent = formatarDataBR(new Date().toISOString().slice(0, 10));
    document.getElementById("cond-validade").value = 15;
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

    return {
      id: campoId.value || Storage.gerarId(),
      numero: Storage.formatarNumero(campoNumero.value),
      dataCriacao: new Date().toISOString().slice(0, 10),
      cliente: {
        nome: document.getElementById("cliente-nome").value.trim(),
        cnpjCpf: document.getElementById("cliente-doc").value.trim(),
        contato: document.getElementById("cliente-contato").value.trim(),
        endereco: document.getElementById("cliente-endereco").value.trim(),
      },
      equipamento: {
        tipo: document.getElementById("equip-tipo").value.trim(),
        marca: document.getElementById("equip-marca").value.trim(),
        modelo: document.getElementById("equip-modelo").value.trim(),
        numeroSerie: document.getElementById("equip-serie").value.trim(),
      },
      itens,
      condicoes: {
        validadeDias: parseInt(document.getElementById("cond-validade").value, 10) || 0,
        formaPagamento: document.getElementById("cond-pagamento").value.trim(),
        prazoExecucao: document.getElementById("cond-prazo").value.trim(),
      },
      observacoes: document.getElementById("observacoes").value.trim(),
    };
  }

  function calcularValorTotal(orc) {
    return orc.itens.reduce((soma, item) => soma + item.quantidade * item.valorUnitario, 0);
  }

  function validar(orc) {
    if (!orc.numero) return "Informe o número do orçamento.";
    if (Storage.numeroEmUso(orc.numero, orc.id)) return `Já existe um orçamento com o número ${orc.numero}.`;
    if (!orc.cliente.nome) return "Informe o nome do cliente.";
    if (orc.itens.length === 0) return "Adicione ao menos um item ao orçamento.";
    return null;
  }

  function carregar(orc) {
    limparItens();
    campoId.value = orc.id;
    campoNumero.value = orc.numero;
    campoData.textContent = formatarDataBR(orc.dataCriacao);

    document.getElementById("cliente-nome").value = orc.cliente.nome || "";
    document.getElementById("cliente-doc").value = orc.cliente.cnpjCpf || "";
    document.getElementById("cliente-contato").value = orc.cliente.contato || "";
    document.getElementById("cliente-endereco").value = orc.cliente.endereco || "";

    document.getElementById("equip-tipo").value = orc.equipamento.tipo || "";
    document.getElementById("equip-marca").value = orc.equipamento.marca || "";
    document.getElementById("equip-modelo").value = orc.equipamento.modelo || "";
    document.getElementById("equip-serie").value = orc.equipamento.numeroSerie || "";

    if (orc.itens.length === 0) {
      criarLinhaItem();
    } else {
      orc.itens.forEach(criarLinhaItem);
    }

    document.getElementById("cond-validade").value = orc.condicoes.validadeDias || 15;
    document.getElementById("cond-pagamento").value = orc.condicoes.formaPagamento || "";
    document.getElementById("cond-prazo").value = orc.condicoes.prazoExecucao || "";
    document.getElementById("observacoes").value = orc.observacoes || "";
  }

  function carregarComoDuplicata(orc) {
    carregar(orc);
    campoId.value = "";
    campoNumero.value = Storage.proximoNumero();
    campoData.textContent = formatarDataBR(new Date().toISOString().slice(0, 10));
  }

  return {
    novo, coletarDados, validar, carregar, carregarComoDuplicata,
    calcularValorTotal, formatarMoeda, formatarDataBR, criarLinhaItem,
  };
})();
