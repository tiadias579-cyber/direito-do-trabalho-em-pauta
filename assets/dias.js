"use strict";
// Dias entre duas datas: corridos, úteis, sábados, domingos e feriados. Usa FERIADOS (assets/feriados.js).
const UM_DIA = 864e5, SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const ANO_MIN = 2003, ANO_MAX = 2050;
const lerDia = s => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); if (!m) return NaN;
  const t = Date.UTC(+m[1], m[2] - 1, +m[3]); return new Date(t).getUTCDate() === +m[3] ? t : NaN;
};
const diaBR = t => new Date(t).toISOString().slice(0, 10).split("-").reverse().join("/");
// Datas digitadas: dd/mm (todos os anos) ou dd/mm/aaaa. Devolve { lista, ruins }.
function lerDatas(texto) {
  const lista = [], ruins = [];
  (texto || "").split(/[\s,;]+/).filter(Boolean).forEach(x => {
    const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(x);
    const t = m && Date.UTC(m[3] ? +m[3] : 2000, m[2] - 1, +m[1]);
    if (!m || +m[2] < 1 || +m[2] > 12 || +m[1] < 1 || new Date(t).getUTCDate() !== +m[1]) ruins.push(x);
    else lista.push({ dia: +m[1], mes: +m[2], ano: m[3] ? +m[3] : 0 });
  });
  return { lista, ruins };
}
const naData = (lista, t) => { const d = new Date(t); return lista.some(x => x.dia === d.getUTCDate() && x.mes === d.getUTCMonth() + 1 && (!x.ano || x.ano === d.getUTCFullYear())); };
// Anos, meses e dias completos entre duas datas (fim não incluído).
function porExtenso(ini, fim) {
  const a = new Date(ini), dia = a.getUTCDate();
  const mais = n => { const y = a.getUTCFullYear(), m = a.getUTCMonth() + n, ult = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return Date.UTC(y, m, Math.min(dia, ult)); };
  let n = 0; while (mais(n + 1) <= fim) n++;
  return { anos: Math.floor(n / 12), meses: n % 12, dias: Math.round((fim - mais(n)) / UM_DIA) };
}
function contarDias(p) {
  const erros = [], de = lerDia(p.inicio), ate = lerDia(p.fim);
  const fora = t => { const a = new Date(t).getUTCFullYear(); return a < ANO_MIN || a > ANO_MAX; };
  if (isNaN(de)) erros.push(["inicio", "Informe a data inicial."]); else if (fora(de)) erros.push(["inicio", `Use datas de ${ANO_MIN} a ${ANO_MAX}.`]);
  if (isNaN(ate)) erros.push(["fim", "Informe a data final."]); else if (fora(ate)) erros.push(["fim", `Use datas de ${ANO_MIN} a ${ANO_MAX}.`]); else if (ate < de) erros.push(["fim", "A data final deve ser igual ou posterior à inicial."]);
  if (!p.uf) erros.push(["uf", "Escolha o estado."]);
  const mais = lerDatas(p.acrescentar), menos = lerDatas(p.retirar);
  if (mais.ruins.length) erros.push(["acrescentar", `Confira: ${mais.ruins.join(", ")}. Use dd/mm ou dd/mm/aaaa.`]);
  if (menos.ruins.length) erros.push(["retirar", `Confira: ${menos.ruins.join(", ")}. Use dd/mm ou dd/mm/aaaa.`]);
  if (erros.length) return { erros };
  const ini = p.contarInicial ? de : de + UM_DIA, sabadoUtil = !!p.sabadoUtil;
  const z = () => ({ corridos: 0, uteis: 0, sabados: 0, domingos: 0, feriados: 0, sabadosFeriado: 0, domingosFeriado: 0 });
  const total = z(), meses = [], feriados = [], anos = {};
  for (let t = ini; t <= ate; t += UM_DIA) {
    const d = new Date(t), a = d.getUTCFullYear(), s = d.getUTCDay(), chave = `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${a}`;
    if (!meses.length || meses[meses.length - 1].mes !== chave) meses.push({ mes: chave, ...z() });
    anos[a] = anos[a] || FERIADOS.doAno(a, p.uf, p.cidade, p.facultativos);
    let f = anos[a].get(t);
    if (!f && naData(mais.lista, t)) f = { nome: "Data acrescentada por você", ambito: "acrescentado" };
    if (f && naData(menos.lista, t)) f = undefined;
    if (f) feriados.push({ data: t, semana: SEMANA[s], ...f });
    [total, meses[meses.length - 1]].forEach(c => {
      c.corridos++;
      if (s === 6) { c.sabados++; if (f) c.sabadosFeriado++; }
      if (s === 0) { c.domingos++; if (f) c.domingosFeriado++; }
      const util = s > 0 && (s < 6 || sabadoUtil);
      if (util) c[f ? "feriados" : "uteis"]++;
    });
  }
  return { de, ate, ini, total, meses, feriados, sabadoUtil, extenso: porExtenso(ini, ate + UM_DIA) };
}
if (typeof document !== "undefined") {
  const f = document.getElementById("calculadora"), saida = document.getElementById("resultado");
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto !== undefined && texto !== "") n.textContent = texto; if (classe) n.className = classe; return n; };
  const v = n => f.elements[n].value, num = n => n.toLocaleString("pt-BR"), pl = (n, um, varios) => `${num(n)} ${n === 1 ? um : varios}`;
  const OUTRA = "Outra cidade";
  const encherCidades = () => {
    const c = f.elements.cidade, lista = FERIADOS.cidades(v("uf"));
    c.replaceChildren(...(v("uf") === "DF" ? ["Todo o Distrito Federal"] : v("uf") ? [...lista, OUTRA] : ["Escolha antes o estado"]).map(n => new Option(n, n)));
    if (v("uf") && v("uf") !== "DF") { c.add(new Option("Escolha a cidade", ""), 0); c.value = ""; }
  };
  const mostrarOutra = () => { document.getElementById("aviso-cidade").hidden = v("cidade") !== OUTRA; };
  const tabela = (cab, linhas) => {
    const t = el("table", "", "tabela-dias"), h = el("thead"), b = el("tbody"), tr = el("tr");
    cab.forEach(x => { const th = el("th", x); th.scope = "col"; tr.append(th); }); h.append(tr);
    linhas.forEach(l => { const r = el("tr"); l.forEach(x => r.append(el("td", String(x)))); b.append(r); }); t.append(h, b); return t;
  };
  const secao = (titulo, n) => { const s = el("section"); s.append(el("h3", titulo), n); return s; };
  const contas = itens => { const dl = el("dl", "", "contas"); itens.forEach(i => { const d = el("div", "", i.soma ? "soma" : ""), dt = el("dt", i.nome); if (i.conta) dt.append(el("small", i.conta)); d.append(dt, el("dd", i.valor)); dl.append(d); }); return dl; };
  const limparErros = () => { f.querySelectorAll(".erro").forEach(n => n.remove()); f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); }); };
  let calculou = false;
  function rodar(focar) {
    const r = contarDias({ inicio: v("inicio"), fim: v("fim"), uf: v("uf"), cidade: v("cidade"), contarInicial: v("contar") === "sim", sabadoUtil: v("sabado") === "util", facultativos: v("facultativos") === "sim", acrescentar: v("acrescentar"), retirar: v("retirar") });
    if (v("uf") && !v("cidade")) (r.erros = r.erros || []).push(["cidade", "Escolha a cidade ou “Outra cidade”."]);
    limparErros(); saida.replaceChildren();
    if (r.erros) {
      saida.hidden = true;
      r.erros.forEach(([campo, msg]) => { const c = f.elements[campo], p = el("span", msg, "erro"); p.id = "erro-" + campo; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); c.after(p); });
      f.querySelectorAll("details").forEach(d => { if (d.querySelector("[aria-invalid]")) d.open = true; });
      if (focar) f.querySelector("[aria-invalid]").focus(); return;
    }
    saida.hidden = false;
    const t = r.total, topo = el("div", "", "total"), h = el("h2", "Dias úteis no período"), dias = r.sabadoUtil ? "segunda a sábado" : "segunda a sexta";
    h.tabIndex = -1;
    topo.append(h, el("p", num(t.uteis), "valor"), el("p", `De ${diaBR(r.de)} a ${diaBR(r.ate)}, em ${pl(t.corridos, "dia corrido", "dias corridos")}.`)); saida.append(topo);
    const tambem = n => n ? `${pl(n, "deles também é feriado", "deles também são feriado")}` : "";
    const itens = [{ nome: "Dias úteis", conta: `De ${dias}, sem feriado`, valor: num(t.uteis) }];
    if (!r.sabadoUtil) itens.push({ nome: "Sábados", conta: tambem(t.sabadosFeriado), valor: num(t.sabados) });
    itens.push({ nome: "Domingos", conta: tambem(t.domingosFeriado), valor: num(t.domingos) }, { nome: `Feriados de ${dias}`, valor: num(t.feriados) }, { nome: "Total de dias corridos", valor: num(t.corridos), soma: true });
    saida.append(secao("Como os dias se dividem", contas(itens)));
    const e = r.extenso, partes = [[e.anos, "ano", "anos"], [e.meses, "mês", "meses"], [e.dias, "dia", "dias"]].filter(x => x[0]).map(x => pl(...x));
    const outras = [];
    if (r.sabadoUtil) outras.push({ nome: "Sábados no período", conta: "Já estão dentro dos dias úteis, menos os que são feriado", valor: num(t.sabados) });
    outras.push({ nome: "Em semanas", valor: t.corridos % 7 ? `${pl(Math.floor(t.corridos / 7), "semana", "semanas")} e ${pl(t.corridos % 7, "dia", "dias")}` : pl(t.corridos / 7, "semana", "semanas") });
    outras.push({ nome: "Em anos, meses e dias", valor: partes.length > 1 ? `${partes.slice(0, -1).join(", ")} e ${partes[partes.length - 1]}` : partes[0] || "0 dia" });
    saida.append(secao("O mesmo período de outra forma", contas(outras)));
    const AMB = { facultativo: "ponto facultativo", acrescentado: "informado" };
    const local = v("uf") === "DF" ? "Distrito Federal" : `${v("cidade") === OUTRA ? "outra cidade" : v("cidade")}, ${v("uf")}`;
    const tf = r.feriados.length ? tabela(["Data", "Dia", "Feriado"], r.feriados.map(x => [diaBR(x.data), x.semana, x.ambito === "acrescentado" ? x.nome : `${x.nome} (${AMB[x.ambito] || x.ambito})`.replace("Feriado municipal (municipal)", "Feriado municipal")])) : el("p", "Nenhum feriado no período.");
    const tm = el("div"), semSab = l => r.sabadoUtil ? l.filter((x, i) => i !== 2) : l;
    tm.append(el("p", `A coluna “Feriados” mostra só os que caem de ${dias}.`, "dica"), tabela(semSab(["Mês", "Úteis", "Sáb.", "Dom.", "Feriados", "Total"]), r.meses.map(m => semSab([m.mes, m.uteis, m.sabados, m.domingos, m.feriados, m.corridos]))));
    const dobra = (titulo, n) => { const d = el("details"); d.append(el("summary", titulo), n); return d; };
    const nf = `Feriados considerados: ${local}`;
    saida.append(r.feriados.length > 20 ? dobra(`${nf} (${r.feriados.length})`, tf) : secao(nf, tf));
    if (r.meses.length > 1) saida.append(dobra("Ver mês a mês", tm));
    const avisos = [];
    if (v("cidade") === OUTRA) avisos.push("Os feriados municipais não foram incluídos. Consulte a prefeitura e acrescente as datas no formulário.");
    else if (v("uf") !== "DF") avisos.push("Os feriados municipais são os da última relação consultada, repetidos nos demais anos. A prefeitura pode mudar, transferir ou criar datas.");
    if (v("uf") === "AC") avisos.push("No Acre, o feriado estadual de terça, quarta ou quinta-feira passa, em regra, para a sexta. O governo pode fixar outra data.");
    if (v("facultativos") !== "sim" && v("uf") !== "RJ") avisos.push("Carnaval e Corpus Christi só aparecem como feriado onde há lei estadual ou municipal. Nos demais lugares, contam como dia útil, salvo se você escolher o contrário.");
    const ul = el("ul"); avisos.forEach(a => ul.append(el("li", a))); if (avisos.length) saida.append(secao("Pontos de atenção", ul));
    if (focar) { h.focus({ preventScroll: true }); saida.scrollIntoView({ block: "start" }); }
  }
  Object.entries(FERIADOS.ESTADOS).forEach(([s, n]) => f.elements.uf.add(new Option(n, s)));
  f.addEventListener("change", ev => { if (ev.target.name === "uf") encherCidades(); mostrarOutra(); if (calculou && !(ev.target.name === "uf" && v("uf") !== "DF")) rodar(false); });
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  encherCidades(); mostrarOutra();
}
if (typeof module !== "undefined") module.exports = { contarDias, lerDatas, porExtenso };
