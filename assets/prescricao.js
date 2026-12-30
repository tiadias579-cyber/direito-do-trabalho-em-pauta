"use strict";
// Prescrição trabalhista: dois anos após o fim do contrato e cinco anos antes da ação (CF, art. 7º, XXIX; CLT, art. 11).
const DIA = 864e5;
const lerData = s => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); if (!m) return NaN;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(t).getUTCDate() === +m[3] && +m[1] > 1900 ? t : NaN;
};
const iso = t => new Date(t).toISOString().slice(0, 10);
const dataBR = t => iso(t).split("-").reverse().join("/");
// 29/02 mais ou menos anos cai em 01/03 quando o ano não é bissexto (Código Civil, art. 132, § 3º).
const somaAnos = (t, n) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()); };
// Lei 14.010/2020: prazos suspensos de 12/06 a 30/10/2020, 141 dias.
const SUSP_INI = Date.UTC(2020, 5, 12), SUSP_FIM = Date.UTC(2020, 9, 30), SUSP = 141 * DIA;

function pascoa(a) {
  const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
  const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j;
  const m = 3 + Math.floor((l + 40) / 44); return Date.UTC(a, m - 1, l + 28 - 31 * Math.floor(m / 4));
}
const FIXOS = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"];
function semExpediente(t) {
  const d = new Date(t), s = d.getUTCDay(), md = iso(t).slice(5);
  return s === 0 || s === 6 || FIXOS.includes(md) || md >= "12-20" || md <= "01-06" || t === pascoa(d.getUTCFullYear()) - 2 * DIA;
}
const proximoUtil = t => { while (semExpediente(t)) t += DIA; return t; };

function limiteBienal(fim) {
  if (fim > SUSP_FIM) return somaAnos(fim, 2);
  if (fim >= SUSP_INI) return somaAnos(SUSP_FIM, 2);
  const l = somaAnos(fim, 2); return l >= SUSP_INI ? l + SUSP : l;
}
function marcoQuinquenal(acao) {
  const m = somaAnos(acao, -5);
  if (m > SUSP_FIM || acao < SUSP_INI) return m;
  if (acao > SUSP_FIM) return m - SUSP;
  return m - (acao - SUSP_INI);
}

function calcularPrescricao(e, hojeISO) {
  const erros = [], avisos = [], hoje = lerData(hojeISO), adm = lerData(e.admissao), ultimo = lerData(e.saida), ativo = e.forma === "ativo";
  const acao = e.acao ? lerData(e.acao) : hoje, nasc = lerData(e.nascimento), ant = lerData(e.anterior), antFim = lerData(e.anteriorFim);
  if (isNaN(adm)) erros.push(["admissao", "Informe a data de admissão."]);
  if (!ativo) {
    if (isNaN(ultimo)) erros.push(["saida", "Informe o último dia de trabalho."]);
    else if (ultimo < adm) erros.push(["saida", "O último dia precisa ser depois da admissão."]);
  }
  if (e.forma === "indenizado" && e.dias !== "" && e.dias !== undefined && !(e.dias >= 0 && e.dias <= 180)) erros.push(["dias", "Informe um número de 0 a 180."]);
  if (isNaN(acao)) erros.push(["acao", "Confira a data da ação."]);
  else if (acao < adm) erros.push(["acao", "A data da ação precisa ser depois da admissão."]);
  if (e.menor === "sim") {
    if (isNaN(nasc)) erros.push(["nascimento", "Informe a data de nascimento."]);
    else if (somaAnos(nasc, 18) <= adm) erros.push(["nascimento", "Pelas datas, a admissão foi depois dos 18 anos. Confira."]);
    else if (nasc > adm) erros.push(["nascimento", "O nascimento precisa ser antes da admissão."]);
  }
  if (e.temAnterior === "sim") {
    if (isNaN(ant)) erros.push(["anterior", "Informe a data em que a primeira ação foi proposta."]);
    else if (ant < adm || ant > acao) erros.push(["anterior", "Essa data precisa ficar entre a admissão e a nova ação."]);
    if (isNaN(antFim)) erros.push(["anteriorFim", "Informe a data em que a primeira ação terminou."]);
    else if (antFim < ant || antFim > acao) erros.push(["anteriorFim", "Essa data precisa ficar entre a primeira ação e a nova ação."]);
  }
  if (erros.length) return { erros };

  let dias = 0;
  if (e.forma === "indenizado") {
    if (e.dias >= 0 && e.dias !== "" && e.dias !== null) dias = +e.dias;
    else { let anos = 0; while (somaAnos(adm, anos + 1) <= ultimo + DIA) anos++; dias = 30 + 3 * Math.min(20, anos); }
  }
  const fim = ativo ? NaN : ultimo + dias * DIA, dezoito = e.menor === "sim" ? somaAnos(nasc, 18) : NaN;
  let limite = ativo ? NaN : limiteBienal(Math.max(fim, dezoito || -Infinity)), limiteBase = limite, porAnterior = false, marco = marcoQuinquenal(acao);
  if (e.temAnterior === "sim") {
    if (!ativo && ant > proximoUtil(limite)) avisos.push("A primeira ação foi proposta depois dos dois anos. Por isso, ela não abriu novo prazo nesta conta.");
    else {
      if (!ativo && ant > fim) { limite = limiteBienal(antFim); porAnterior = true; }
      if (acao <= somaAnos(antFim, 5)) marco = Math.min(marco, marcoQuinquenal(ant));
      avisos.push("A ação anterior só interrompe o prazo dos mesmos pedidos, e uma única vez. Para pedidos novos, valem as datas sem essa interrupção" + (porAnterior ? `: o prazo de dois anos terminou ou termina em ${dataBR(limiteBase)}.` : "."));
    }
  }
  // Contra o menor de 18 anos não corre prescrição (CLT, art. 440).
  if (dezoito && marco <= dezoito) marco = Math.min(marco, adm);
  const util = ativo ? NaN : proximoUtil(limite), inicio = Math.max(marco, adm), fimPeriodo = ativo ? acao : Math.max(ultimo, fim);
  const situacao = ativo ? "ativo" : acao <= limite ? "no_prazo" : acao <= util ? "prorrogado" : "vencido";

  if (e.forma === "indenizado") avisos.push(`O prazo de dois anos começa no fim do aviso prévio, mesmo indenizado. A conta somou ${dias} dias ao último dia de trabalho. Confira o número de dias no termo de rescisão: um dia a menos muda a data final.`);
  if (e.forma === "acordo") avisos.push("No acordo entre empregado e empresa, a conta não soma os dias de aviso prévio, porque há dúvida sobre quantos dias contar. Assim, a data mostrada é a mais segura.");
  if (e.forma === "outros") avisos.push("A conta parte do último dia de trabalho, sem somar aviso prévio. Se a Justiça reconhecer o direito ao aviso, o prazo pode terminar depois, mas não é prudente contar com isso.");
  if (!ativo && util !== limite) avisos.push(`O dia ${dataBR(limite)} cai em fim de semana, feriado nacional ou recesso da Justiça. Há decisões do TST que aceitam a ação no primeiro dia útil seguinte, ${dataBR(util)}. O mais seguro é não depender dessa prorrogação.`);
  if (!ativo && limiteBase !== somaAnos(Math.max(fim, dezoito || -Infinity), 2)) avisos.push("O prazo de dois anos inclui a suspensão de 12/06 a 30/10/2020, prevista na Lei nº 14.010/2020.");
  if (marco > -Infinity && marcoQuinquenal(acao) !== somaAnos(acao, -5)) avisos.push("O prazo de cinco anos inclui a suspensão de 12/06 a 30/10/2020, prevista na Lei nº 14.010/2020.");
  return { ativo, situacao, limite, util, marco, inicio, fim, dias, fimPeriodo, acao, informada: !!e.acao, tudo: marco <= adm, faltam: ativo ? NaN : Math.round((limite - acao) / DIA), porAnterior, avisos, dezoito };
}

if (typeof module !== "undefined") module.exports = { calcularPrescricao, limiteBienal, marcoQuinquenal, proximoUtil, lerData, iso };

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
  const mostrar = () => f.querySelectorAll("[data-se]").forEach(b => { const [c, ops] = b.dataset.se.split("="); b.hidden = !ops.split(",").includes(v(c)); });
  const emDias = n => n === 1 ? "1 dia" : `${n.toLocaleString("pt-BR")} dias`;
  let calculou = false;
  function rodar(focar) {
    const d = v("dias").trim();
    const r = calcularPrescricao({ admissao: v("admissao"), forma: v("forma"), saida: v("saida"), dias: d === "" ? "" : /^\d+$/.test(d) ? +d : NaN, acao: v("acao"), menor: v("menor"), nascimento: v("nascimento"),
      temAnterior: v("temAnterior"), anterior: v("anterior"), anteriorFim: v("anteriorFim") }, hojeISO());
    limparErros(); saida.replaceChildren();
    if (r.erros) return mostrarErros(r.erros, focar);
    saida.hidden = false;
    const topo = el("div", "", "total"), h = el("h2"); h.tabIndex = -1; topo.append(h); saida.append(topo);
    const quando = r.informada ? `Com a ação em ${dataBR(r.acao)}` : "Com a ação proposta hoje";
    if (r.ativo) {
      h.textContent = "Período que pode ser cobrado";
      topo.append(el("p", `Desde ${dataBR(r.inicio)}`, "valor"), el("p", `${quando}. O prazo de dois anos só começa quando o contrato terminar.`));
    } else {
      h.textContent = "Último dia para propor a ação";
      topo.append(el("p", dataBR(r.limite), "valor"));
      const a = Math.abs(r.faltam);
      topo.append(el("p", r.informada
        ? { no_prazo: `A ação de ${dataBR(r.acao)} está dentro dos dois anos.`, prorrogado: `A ação de ${dataBR(r.acao)} só está no prazo se for aceita a prorrogação para o primeiro dia útil.`, vencido: `A ação de ${dataBR(r.acao)} está fora dos dois anos.` }[r.situacao]
        : { no_prazo: a ? `${a === 1 ? "Falta" : "Faltam"} ${emDias(a)}.` : "O prazo termina hoje.", prorrogado: `O prazo terminou em dia sem expediente. Há decisões que aceitam a ação até ${dataBR(r.util)}.`, vencido: `O prazo terminou há ${emDias(a)}.` }[r.situacao]));
    }
    if (r.situacao === "vencido") {
      const s = el("section"); s.append(el("h3", "O que significa"), el("p", "Em regra, os valores do contrato não podem mais ser cobrados na Justiça. Há exceções, como o pedido só de anotação da carteira para prova no INSS e os casos em que o prazo ficou suspenso ou foi interrompido."));
      saida.append(s);
    } else {
      const itens = [{ nome: "Marco de cinco anos", conta: `${quando}. Parcelas que venceram antes dessa data ficam, em regra, prescritas`, valor: r.tudo ? "não atinge" : dataBR(r.marco) },
        { nome: "Início do período que pode ser cobrado", conta: r.tudo ? "Todo o contrato está dentro do prazo" : "", valor: dataBR(r.inicio) }, { nome: "Fim desse período", valor: dataBR(r.fimPeriodo) }];
      saida.append(contas("Os cinco anos", itens));
    }
    if (!r.ativo) {
      const c = []; if (r.dias) c.push({ nome: "Aviso prévio somado", valor: `${r.dias} dias` });
      c.push({ nome: "Fim do contrato para a contagem", valor: dataBR(r.fim) });
      if (r.porAnterior) c.push({ nome: "Novo prazo pela ação anterior", conta: "Só para os mesmos pedidos", valor: dataBR(r.limite) });
      else c.push({ nome: "Fim dos dois anos", valor: dataBR(r.limite) });
      if (r.util !== r.limite) c.push({ nome: "Primeiro dia útil seguinte", valor: dataBR(r.util) });
      saida.append(contas("Os dois anos", c));
    }
    if (r.avisos.length) saida.append(lista("Pontos de atenção", r.avisos));
    if (focar) { h.focus({ preventScroll: true }); saida.scrollIntoView({ block: "start" }); }
  }
  f.addEventListener("change", () => { mostrar(); if (calculou) rodar(false); });
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  mostrar();
}
