// Camada de persistência: tudo salvo no localStorage do navegador.
// Cada tipo de documento (orçamento, ordem de serviço) tem sua própria lista e numeração.
function criarRepositorio({ chaveLista, chaveNumero, prefixoNumero, prefixoId }) {
  function listar() {
    const dados = localStorage.getItem(chaveLista);
    return dados ? JSON.parse(dados) : [];
  }

  function salvarLista(lista) {
    localStorage.setItem(chaveLista, JSON.stringify(lista));
  }

  function obterPorId(id) {
    return listar().find(o => o.id === id) || null;
  }

  function salvar(registro) {
    const lista = listar();
    const indice = lista.findIndex(o => o.id === registro.id);
    if (indice >= 0) {
      lista[indice] = registro;
    } else {
      lista.push(registro);
    }
    salvarLista(lista);
    return registro;
  }

  function excluir(id) {
    const lista = listar().filter(o => o.id !== id);
    salvarLista(lista);
  }

  function proximoNumero() {
    let n = parseInt(localStorage.getItem(chaveNumero), 10);
    if (!n || isNaN(n)) n = 1;
    return prefixoNumero + "-" + String(n).padStart(4, "0");
  }

  // Normaliza o número digitado: "50" vira "ORC-0050"; outros formatos ficam como foram digitados.
  function formatarNumero(numero) {
    const limpo = String(numero || "").trim().toUpperCase();
    if (/^\d+$/.test(limpo)) return prefixoNumero + "-" + limpo.padStart(4, "0");
    return limpo;
  }

  function numeroEmUso(numero, idIgnorado) {
    const alvo = formatarNumero(numero);
    return listar().some(o => o.id !== idIgnorado && formatarNumero(o.numero) === alvo);
  }

  // Avança a numeração automática; nunca volta para trás quando o número é editado para um valor menor.
  function confirmarUsoNumero(numero) {
    const match = new RegExp(`^${prefixoNumero}-(\\d+)$`).exec(numero);
    if (!match) return;
    const usado = parseInt(match[1], 10);
    const atual = parseInt(localStorage.getItem(chaveNumero), 10) || 1;
    const proximo = Math.max(atual, usado + 1);
    localStorage.setItem(chaveNumero, String(proximo));
  }

  function gerarId() {
    return prefixoId + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  }

  return {
    listar, obterPorId, salvar, excluir,
    proximoNumero, formatarNumero, numeroEmUso, confirmarUsoNumero, gerarId,
  };
}

const Storage = criarRepositorio({
  chaveLista: "hb_orcamentos",
  chaveNumero: "hb_proximo_numero",
  prefixoNumero: "ORC",
  prefixoId: "o",
});

const StorageOS = criarRepositorio({
  chaveLista: "hb_ordens_servico",
  chaveNumero: "hb_proximo_numero_os",
  prefixoNumero: "OS",
  prefixoId: "os",
});
