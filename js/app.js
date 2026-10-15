// Ponto de entrada: navegação entre abas, ações dos botões e feedback (toast).
const App = (() => {
  let toastTimeout = null;

  function irParaAba(nome) {
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === nome);
    });
    document.querySelectorAll(".tab-panel").forEach(painel => {
      painel.classList.toggle("active", painel.id === `tab-${nome}`);
    });
    if (nome === "historico") {
      Historico.renderizar(document.getElementById("busca-historico").value);
    }
    if (nome === "os") {
      OrdemServico.aoAbrirAba();
    }
  }

  function avisar(mensagem, erro = false) {
    const toast = document.getElementById("toast");
    toast.textContent = mensagem;
    toast.classList.toggle("erro", erro);
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 3000);
  }

  function salvarOrcamentoAtual() {
    const orc = Orcamento.coletarDados();
    const erro = Orcamento.validar(orc);
    if (erro) {
      avisar(erro, true);
      return null;
    }
    Storage.salvar(orc);
    Storage.confirmarUsoNumero(orc.numero);
    document.getElementById("orcamento-id").value = orc.id;
    document.getElementById("campo-numero").value = orc.numero;
    return orc;
  }

  function iniciar() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => irParaAba(btn.dataset.tab));
    });

    document.getElementById("btn-add-item").addEventListener("click", () => Orcamento.criarLinhaItem());

    document.getElementById("btn-novo").addEventListener("click", () => {
      Orcamento.novo();
      avisar("Novo orçamento iniciado.");
    });

    document.getElementById("btn-salvar").addEventListener("click", () => {
      const orc = salvarOrcamentoAtual();
      if (orc) avisar(`Orçamento ${orc.numero} salvo no histórico.`);
    });

    document.getElementById("btn-pdf").addEventListener("click", async () => {
      const orc = salvarOrcamentoAtual();
      if (orc) {
        await PDF.baixar(orc);
        avisar(`PDF do orçamento ${orc.numero} gerado.`);
      }
    });

    Orcamento.novo();
    OrdemServico.iniciar();
  }

  return { irParaAba, avisar, iniciar };
})();

document.addEventListener("DOMContentLoaded", App.iniciar);
