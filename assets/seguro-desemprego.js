"use strict";
// Seguro-desemprego do empregado CLT e do doméstico (Lei 7.998/1990, Resolução CODEFAT 957/2022, LC 150/2015).
// Manutenção: acrescentar a tabela de cada ano em FAIXAS e o salário mínimo em PISO.
const FAIXAS = { 2026: { f1: 2222.17, f2: 3703.99, base: 1777.74, teto: 2518.65 } };
const PISO = { 2026: 1621, 2027: 1743 };
const DIA = 864e5;
const lerData = s => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); if (!m) return NaN;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(t).getUTCDate() === +m[3] && +m[1] > 1900 ? t : NaN;
};
const iso = t => new Date(t).toISOString().slice(0, 10);
const dataBR = t => iso(t).split("-").reverse().join("/");
// Último dia válido quando o mês de destino é mais curto.
const somaMeses = (t, n) => {
  const d = new Date(t), a = d.getUTCFullYear(), m = d.getUTCMonth() + n, ultimo = new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
  return Date.UTC(a, m, Math.min(d.getUTCDate(), ultimo));
};
// Meses entre duas datas, com as duas incluídas. Fração de 15 dias ou mais vale um mês.
function mesesDe(ini, fim) {
  if (fim < ini) return 0;
  let n = 0; while (somaMeses(ini, n + 1) <= fim + DIA) n++;
  return n + ((fim + DIA - somaMeses(ini, n)) / DIA >= 15 ? 1 : 0);
}
const REAIS = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const doAno = (tab, ano) => { const anos = Object.keys(tab).map(Number), max = Math.max(...anos), min = Math.min(...anos); return Math.min(max, Math.max(min, ano)); };
const PARCELAS = { 1: [[24, 5], [12, 4]], 2: [[24, 5], [12, 4], [9, 3]], 3: [[24, 5], [12, 4], [6, 3]] };
const JANELA = { 1: [18, 12], 2: [12, 9], 3: [6, 6] };
const MOTIVO = {
  pedido: "Quem pede demissão não recebe o seguro-desemprego.",
  acordo: "No acordo entre empregado e empresa, a lei não autoriza o seguro-desemprego (CLT, art. 484-A, § 2º).",
  justacausa: "A dispensa por justa causa não dá direito ao seguro-desemprego.",
  termo: "O fim do contrato na data prevista não é dispensa sem justa causa e não dá direito ao seguro-desemprego."
};

function valorParcela(media, ano, piso) {
  const t = FAIXAS[doAno(FAIXAS, ano)], m = Math.max(media, piso);
  let bruto, conta;
  if (m <= t.f1) { bruto = m * .8; conta = `${REAIS(m)} × 80%`; }
  else if (m <= t.f2) { bruto = (m - t.f1) * .5 + t.base; conta = `(${REAIS(m)} − ${REAIS(t.f1)}) × 50% + ${REAIS(t.base)}`; }
  else { bruto = t.teto; conta = `Média acima de ${REAIS(t.f2)}: valor máximo de ${REAIS(t.teto)}`; }
  // A lei manda arredondar os centavos para o real seguinte.
  const inteiro = Math.ceil(Math.round(bruto * 100) / 100);
  if (inteiro < piso) return { valor: piso, conta: `${conta}. Abaixo do salário mínimo, vale o mínimo` };
  return { valor: inteiro, conta: inteiro > bruto + .001 ? `${conta}, com os centavos arredondados para cima` : conta };
}

function tempo(e, fim) {
  const dom = e.vinculo === "domestico", [janela, minimo] = dom ? [24, 15] : JANELA[e.vez], adm = lerData(e.admissao), ultima = e.vez > 1 ? lerData(e.ultima) : NaN;
  // Vínculo usado em benefício anterior não conta de novo para o número de parcelas.
  const desde = n => { const x = Math.max(adm, somaMeses(fim + DIA, -n)); return ultima ? Math.max(x, ultima + DIA) : x; };
  const outros = e.outros === "sim";
  const naJanela = Math.min(janela, mesesDe(desde(janela), fim) + (outros ? e.outrosJanela || 0 : 0));
  const em36 = Math.min(36, mesesDe(desde(36), fim) + (outros ? e.outros36 || 0 : 0));
  const parcelas = dom ? 3 : (PARCELAS[e.vez].find(([m]) => em36 >= m) || [0, 0])[1];
  const carencia = naJanela >= minimo, intervalo = !ultima || fim >= somaMeses(ultima, 16);
  return { janela, minimo, naJanela, em36, parcelas, carencia, intervalo, ok: carencia && intervalo && parcelas > 0, libera: ultima ? somaMeses(ultima, 16) : NaN };
}

function calcularSeguro(e, hojeISO) {
  const erros = [], dom = e.vinculo === "domestico", hoje = lerData(hojeISO), adm = lerData(e.admissao), fim = lerData(e.saida), ultima = lerData(e.ultima);
  if (MOTIVO[e.forma]) return { negado: MOTIVO[e.forma], forma: e.forma };
  if (isNaN(adm)) erros.push(["admissao", "Informe a data de admissão."]);
  if (isNaN(fim)) erros.push(["saida", "Informe o último dia de trabalho."]);
  else if (fim < adm) erros.push(["saida", "O último dia precisa ser depois da admissão."]);
  else if (fim < Date.UTC(2026, 0, 11)) erros.push(["saida", "A calculadora usa os valores em vigor desde 11/01/2026. Informe uma saída a partir dessa data."]);
  else if (fim > hoje + 366 * DIA) erros.push(["saida", "Informe uma data de até um ano à frente."]);
  if (e.vez > 1) {
    if (isNaN(ultima)) erros.push(["ultima", "Informe a data da dispensa que deu direito ao último benefício."]);
    else if (ultima >= fim) erros.push(["ultima", "Essa data precisa ser anterior à dispensa atual."]);
  }
  if (e.outros === "sim") {
    const [j] = dom ? [24] : JANELA[e.vez];
    if (!dom && !(e.outros36 >= 0 && e.outros36 <= 36)) erros.push(["outros36", "Informe um número de 0 a 36."]);
    if (!(e.outrosJanela >= 0 && e.outrosJanela <= j)) erros.push(["outrosJanela", `Informe um número de 0 a ${j}.`]);
    else if (!dom && e.outros36 < e.outrosJanela) erros.push(["outrosJanela", "Esse número não pode ser maior que o total dos 36 meses."]);
  }
  const salarios = (e.salarios || []).filter(s => s > 0);
  if (!dom && !(e.salarios && e.salarios[0] > 0)) erros.push(["salario1", "Informe pelo menos o último salário."]);
  if (erros.length) return { erros };

  const t = tempo(e, fim), avisos = [], anoPedido = new Date(Math.max(hoje, fim + 7 * DIA)).getUTCFullYear();
  const anoPago = new Date(Math.max(hoje, fim + 7 * DIA) + 30 * DIA).getUTCFullYear(), piso = PISO[doAno(PISO, anoPago)];
  const media = dom ? 0 : salarios.reduce((a, b) => a + b, 0) / salarios.length;
  const p = dom ? { valor: piso, conta: "O empregado doméstico recebe um salário mínimo por parcela" } : valorParcela(media, anoPedido, piso);
  const de = fim + 7 * DIA, ate = fim + (dom ? 90 : 120) * DIA;

  // Aviso indenizado: a conta não soma a projeção, mas mostra se ela mudaria o resultado.
  let comAviso = null;
  if (e.aviso === "indenizado") {
    let anos = 0; while (somaMeses(adm, 12 * (anos + 1)) <= fim + DIA) anos++;
    const dias = 30 + 3 * Math.min(20, anos), q = tempo(e, fim + dias * DIA);
    if (q.ok !== t.ok || (t.ok && q.parcelas !== t.parcelas)) {
      comAviso = { dias, ok: q.ok, parcelas: q.parcelas };
      avisos.push(q.ok ? `A conta não soma os ${dias} dias de aviso prévio indenizado. Com eles, o resultado seria de ${q.parcelas} parcelas. Os tribunais divergem sobre contar esse período, e por isso vale conferir o caso.`
        : `A conta não soma os ${dias} dias de aviso prévio indenizado, porque os tribunais divergem sobre esse período.`);
    }
  }
  if (e.forma === "indireta") avisos.push("Na rescisão indireta, o pedido costuma depender da decisão da Justiça do Trabalho que reconhece a falta grave da empresa. O prazo para pedir, nesse caso, é contado de outra forma.");
  if (e.renda === "inss") avisos.push("Benefício do INSS de prestação continuada impede o seguro-desemprego. As exceções são o auxílio-acidente e a pensão por morte.");
  if (e.renda === "renda") avisos.push("Quem tem renda própria suficiente para se manter com a família não tem direito ao benefício. A análise é feita caso a caso.");
  if (e.renda === "mei") avisos.push("Só o registro como MEI não prova que existe renda. O pedido pode ser negado no sistema, e será preciso demonstrar que a atividade não rendia o suficiente para o sustento.");
  if (e.renda === "emprego") avisos.push("O novo emprego com carteira suspende o pagamento. As parcelas que sobrarem podem ser retomadas em algumas situações, se houver nova dispensa sem justa causa no mesmo período de 16 meses.");
  if (!t.intervalo) avisos.push(`Entre a dispensa que gerou o último benefício e a nova dispensa são exigidos 16 meses, que se completariam em ${dataBR(t.libera)}. Se sobraram parcelas daquele benefício, pode ser possível retomá-las.`);
  if (anoPedido > doAno(FAIXAS, anoPedido) && !dom) avisos.push(`A tabela de ${anoPedido} ainda não foi incluída. A conta usa as faixas de ${doAno(FAIXAS, anoPedido)} e o salário mínimo de ${REAIS(piso)}, e o valor pode mudar.`);
  if (hoje > ate) avisos.push(`O prazo comum para pedir terminou em ${dataBR(ate)}. Se a demora foi causada por falta de documentos ou por ação na Justiça, confira se há como pedir.`);
  if (!dom && salarios.length < 3) avisos.push("A média usa só os salários informados. Se houve três meses de salário antes da dispensa, preencha os três.");
  return { ...t, dom, media, piso, valor: p.valor, conta: p.conta, total: p.valor * t.parcelas, de, ate, vencido: hoje > ate, comAviso, avisos, vez: e.vez,
    impede: e.renda === "inss" || e.renda === "renda" || e.renda === "emprego" };
}

if (typeof module !== "undefined") module.exports = { calcularSeguro, valorParcela, mesesDe, lerData, iso };

if (typeof document !== "undefined") {
  const f = document.getElementById("calculadora"), saida = document.getElementById("resultado");
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const v = n => f.elements[n].value;
  const hojeISO = () => { const d = new Date(); return iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
  const contas = (titulo, itens) => {
    const s = el("section"), dl = el("dl", "", "contas"); s.append(el("h3", titulo));
    itens.forEach(i => { const d = el("div", "", i.soma ? "soma" : ""), dt = el("dt", i.nome); if (i.conta) dt.append(el("small", i.conta)); d.append(dt, el("dd", i.valor)); dl.append(d); });
    s.append(dl); return s;
  };
  const lista = (titulo, itens) => { const s = el("section"), ul = el("ul"); s.append(el("h3", titulo)); itens.forEach(t => ul.append(el("li", t))); s.append(ul); return s; };
  const limparErros = () => {
    f.querySelectorAll(".erro").forEach(n => n.remove());
    f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); });
  };
  const mostrarErros = (erros, focar) => {
    saida.hidden = true;
    erros.forEach(([campo, msg]) => { const c = f.elements[campo]; if (c.hasAttribute("aria-invalid")) return; const p = el("span", msg, "erro"); p.id = "erro-" + campo; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); c.after(p); });
    if (focar) f.querySelector("[aria-invalid]").focus();
  };
  const dinheiro = s => {
    s = String(s).replace(/[^\d.,]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return parseFloat(s) || 0;
  };
  const inteiro = n => /^\d+$/.test(v(n).trim()) ? +v(n) : NaN;
  const mostrar = () => {
    const dom = v("vinculo") === "domestico", vetado = !!MOTIVO[v("forma")], vez = +v("vez"), j = dom ? 24 : JANELA[vez][0];
    f.elements.liberado.value = vetado ? "nao" : "sim"; f.elements.repetido.value = vez > 1 ? "sim" : "nao";
    f.querySelectorAll("[data-se]").forEach(b => { b.hidden = !b.dataset.se.split(";").every(c => { const [campo, ops] = c.split("="); return ops.split(",").includes(v(campo)); }); });
    f.querySelector("[data-janela]").textContent = `Meses nesses empregos, nos últimos ${j} meses`;
    f.querySelector("[data-outros]").textContent = dom ? "Teve outros empregos domésticos nos 24 meses antes da dispensa?" : "Teve outros empregos com carteira nos 36 meses antes da dispensa?";
  };
  let calculou = false;
  function rodar(focar) {
    const r = calcularSeguro({ vinculo: v("vinculo"), forma: v("forma"), aviso: v("aviso"), admissao: v("admissao"), saida: v("saida"), vez: +v("vez"), ultima: v("ultima"),
      outros: v("outros"), outros36: inteiro("outros36"), outrosJanela: inteiro("outrosJanela"), salarios: ["salario1", "salario2", "salario3"].map(n => dinheiro(v(n))), renda: v("renda") }, hojeISO());
    limparErros(); saida.replaceChildren();
    if (r.erros) return mostrarErros(r.erros, focar);
    saida.hidden = false;
    const topo = el("div", "", "total"), h = el("h2"); h.tabIndex = -1; topo.append(h); saida.append(topo);
    if (r.negado) {
      h.textContent = "Resultado pela forma de saída";
      topo.append(el("p", "Sem direito", "valor"), el("p", r.negado));
      const p = el("p", "Se a forma registrada não corresponde ao que aconteceu, o caso pode ser discutido na Justiça do Trabalho. Para estimar as verbas da saída, use a "), a = el("a", "calculadora de rescisão");
      a.href = document.getElementById("link-rescisao").href; p.append(a, "."); const s = el("section"); s.append(p); saida.append(s);
    } else {
      if (r.ok && !r.impede) {
        h.textContent = "Valor estimado de cada parcela";
        topo.append(el("p", REAIS(r.valor), "valor"), el("p", `São ${r.parcelas} parcelas, no total de ${REAIS(r.total)}.`));
      } else {
        h.textContent = "Resultado pelos dados informados";
        topo.append(el("p", r.ok ? "Há um impedimento" : "Faltam requisitos", "valor"));
        topo.append(el("p", r.ok ? `O tempo de trabalho seria suficiente para ${r.parcelas} parcelas de ${REAIS(r.valor)}, mas a situação atual pode impedir o pagamento.` : r.comAviso ? "O resultado muda se o aviso prévio indenizado for contado. Veja os pontos de atenção." : "O tempo informado não alcança o que a lei exige."));
      }
      const itens = [{ nome: `Meses trabalhados nos últimos ${r.janela}`, conta: `O mínimo é ${r.minimo}`, valor: String(r.naJanela) }];
      if (!isNaN(r.libera)) itens.push({ nome: "Intervalo de 16 meses desde a última dispensa com benefício", conta: `Completo em ${dataBR(r.libera)}`, valor: r.intervalo ? "completo" : "incompleto" });
      if (!r.dom) itens.push({ nome: "Meses que contam para o número de parcelas", conta: "Nos 36 meses antes da dispensa, sem os já usados em outro benefício", valor: String(r.em36) });
      saida.append(contas("Tempo de trabalho", itens));
      if (r.ok) {
        const c = [{ nome: "Valor da parcela", conta: r.conta, valor: REAIS(r.valor) }];
        if (!r.dom) c.unshift({ nome: "Média dos salários informados", valor: REAIS(r.media) });
        c.push({ nome: `Total de ${r.parcelas} parcelas`, valor: REAIS(r.total), soma: true });
        saida.append(contas("Valor", c));
        saida.append(contas("Prazo para pedir", [{ nome: "Primeiro dia", conta: "7º dia depois da dispensa", valor: dataBR(r.de) }, { nome: "Último dia", conta: `${r.dom ? 90 : 120}º dia depois da dispensa`, valor: dataBR(r.ate) }]));
      }
      if (r.avisos.length) saida.append(lista("Pontos de atenção", r.avisos));
    }
    if (focar) { h.focus({ preventScroll: true }); saida.scrollIntoView({ block: "start" }); }
  }
  f.addEventListener("change", ev => {
    if (ev.target.hasAttribute("data-dinheiro")) { const n = dinheiro(ev.target.value); if (n) ev.target.value = n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    mostrar(); if (calculou) rodar(false);
  });
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  mostrar();
}
