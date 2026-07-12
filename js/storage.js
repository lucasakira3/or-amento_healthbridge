// Camada de persistência: tudo salvo no localStorage do navegador.
const Storage = (() => {
  const CHAVE_ORCAMENTOS = "hb_orcamentos";
  const CHAVE_PROXIMO_NUMERO = "hb_proximo_numero";

  function listar() {
    const dados = localStorage.getItem(CHAVE_ORCAMENTOS);
    return dados ? JSON.parse(dados) : [];
  }

  function salvarLista(lista) {
    localStorage.setItem(CHAVE_ORCAMENTOS, JSON.stringify(lista));
  }

  function obterPorId(id) {
    return listar().find(o => o.id === id) || null;
  }

  function salvar(orcamento) {
    const lista = listar();
    const indice = lista.findIndex(o => o.id === orcamento.id);
    if (indice >= 0) {
      lista[indice] = orcamento;
    } else {
      lista.push(orcamento);
    }
    salvarLista(lista);
    return orcamento;
  }

  function excluir(id) {
    const lista = listar().filter(o => o.id !== id);
    salvarLista(lista);
  }

  function proximoNumero() {
    let n = parseInt(localStorage.getItem(CHAVE_PROXIMO_NUMERO), 10);
    if (!n || isNaN(n)) n = 1;
    return "ORC-" + String(n).padStart(4, "0");
  }

  function confirmarUsoNumero(numero) {
    const match = /ORC-(\d+)/.exec(numero);
    if (!match) return;
    const usado = parseInt(match[1], 10);
    const proximo = usado + 1;
    localStorage.setItem(CHAVE_PROXIMO_NUMERO, String(proximo));
  }

  function gerarId() {
    return "o_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  return { listar, obterPorId, salvar, excluir, proximoNumero, confirmarUsoNumero, gerarId };
})();
