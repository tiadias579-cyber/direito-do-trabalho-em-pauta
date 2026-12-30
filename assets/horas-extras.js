/* Calculadora de horas extras. Tudo roda no navegador: nada é enviado nem gravado.
   Mudança de lei: acrescentar ou alterar uma linha em REGRAS. */
const DIA = 864e5;
const utc = (a, m, d) => Date.UTC(a, m - 1, d);
/* limite: horas semanais. dsr "calendario": Lei 605/49, dias úteis e repousos do período; "sexto": Portaria MTE 2.041/2026, art. 11, § 7º.
   repercute: DSR majorado entra em 13º, férias e FGTS (Tema 9 do TST, desde 20/03/2023). */
const REGRAS = [
  { inicio: utc(2022, 1, 1), limite: 44, dsr: "calendario", repercute: false },
  { inicio: utc(2023, 3, 20), limite: 44, dsr: "calendario", repercute: true },
  { inicio: utc(2026, 12, 16), limite: 42, dsr: "sexto", repercute: true },
  { inicio: utc(2027, 12, 16), limite: 40, dsr: "sexto", repercute: true }
];
const ANO_MIN = 2022, ANO_MAX = 2028;

const centavos = v => Math.round((v + Number.EPSILON) * 100) / 100;
const dataBR = t => new Date(t).toLocaleDateString("pt-BR", { timeZone: "UTC" });
const reais = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const numero = v => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

// Períodos do mês: um só, ou dois quando a regra muda no meio dele
function periodos(ano, mes) {
  const de = utc(ano, mes, 1), ate = utc(ano, mes + 1, 1) - DIA;
  return REGRAS.map((r, i) => ({ ...r, de: Math.max(de, r.inicio), ate: Math.min(ate, i + 1 < REGRAS.length ? REGRAS[i + 1].inicio - DIA : Infinity) }))
    .filter(p => p.de <= p.ate);
}
function pascoa(a) {
  const c = a % 19, b = Math.floor(a / 100), d = a % 100, e = Math.floor(b / 4), f = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * c + b - e - g + 15) % 30, i = Math.floor(d / 4), k = d % 4, l = (32 + 2 * f + 2 * i - h - k) % 7, m = Math.floor((c + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return utc(a, Math.floor(n / 31), n % 31 + 1);
}
function feriados(a) {
  const l = [[1, 1], [4, 21], [5, 1], [9, 7], [10, 12], [11, 2], [11, 15], [12, 25]].map(([m, d]) => utc(a, m, d));
  if (a >= 2024) l.push(utc(a, 11, 20)); // Lei nº 14.759/2023
  l.push(pascoa(a) - 2 * DIA);
  return l;
}
// Dias úteis de segunda a sábado; repousos são domingos e feriados
function calendario(de, ate, locais) {
  const fer = feriados(new Date(de).getUTCFullYear());
  let uteis = 0, repousos = 0;
  for (let t = de; t <= ate; t += DIA) if (new Date(t).getUTCDay() === 0 || fer.includes(t)) repousos++; else uteis++;
  const n = Math.min(locais || 0, uteis - 1);
  return { uteis: uteis - n, repousos: repousos + n };
}

function calcular(e) {
  const erros = [], avisos = [];
  const ps = periodos(e.ano, e.mes);
  if (!(e.ano >= ANO_MIN && e.ano <= ANO_MAX) || !(e.mes >= 1 && e.mes <= 12)) return { erros: [["mes", "Escolha o mês e o ano."]] };
  const porHora = e.forma === "hora";
  if (!(e.salario > 0)) erros.push(["salario", porHora ? "Informe o valor da hora normal." : "Informe o salário mensal bruto."]);
  if (!porHora && e.jornada === "outra" && !(e.semanais > 0 && e.semanais <= 44)) erros.push(["semanais", "Informe as horas por semana, até 44."]);
  if (!porHora && e.jornada === "divisor" && !(e.divisor >= 60 && e.divisor <= 220)) erros.push(["divisor", "Informe um divisor entre 60 e 220."]);
  if (!(e.adicional >= 50)) erros.push(["adicional", "O adicional não pode ser menor que 50%."]);
  if (!(e.noturno >= 20)) erros.push(["noturno", "O adicional noturno urbano não pode ser menor que 20%."]);
  ps.forEach((p, i) => {
    for (const c of ["diurnas", "noturnas", "repouso"]) {
      const h = e.horas[i]?.[c];
      if (Number.isNaN(h)) erros.push([c + i, "Use o formato 10,5 ou 10:30."]);
      else if (h > ((p.ate - p.de) / DIA + 1) * 24) erros.push([c + i, "Há mais horas do que cabem no período."]);
    }
  });
  if (!erros.length && !ps.some((p, i) => ["diurnas", "noturnas", "repouso"].some(c => e.horas[i]?.[c] > 0))) erros.push(["diurnas0", "Informe ao menos uma quantidade de horas."]);
  if (["indenizado", "acordo"].includes(e.fim) && !(e.diasAviso >= 30 && e.diasAviso <= 90)) erros.push(["diasAviso", "O aviso prévio vai de 30 a 90 dias."]);
  if (erros.length) return { erros };

  const fa = 1 + e.adicional / 100, fn = 1 + e.noturno / 100;
  let baseReflexo = 0, baseFgts = 0, usouCalendario = false, usouSexto = false, reduzido = false;
  const blocos = [];
  ps.forEach((p, i) => {
    const h = e.horas[i] || {}, itens = [];
    if (!(h.diurnas > 0 || h.noturnas > 0 || h.repouso > 0)) return;
    const maximo = p.limite * 5;
    const pedido = { maxima: maximo, outra: e.semanais * 5, divisor: e.divisor }[e.jornada] ?? +e.jornada * 5;
    const divisor = porHora ? 0 : Math.min(maximo, pedido);
    if (!porHora && pedido > maximo) reduzido = true;
    const hora = porHora ? e.salario : (e.salario + (e.parcelas || 0)) / divisor;
    const por = (nome, valor, conta) => { valor = centavos(valor); if (valor > 0) itens.push({ nome, valor, conta }); return valor; };
    const d = por("Horas extras diurnas", (h.diurnas || 0) * hora * fa, `${numero(h.diurnas || 0)} h × ${reais(hora)} + ${numero(e.adicional)}%`);
    const n = por("Horas extras noturnas", (h.noturnas || 0) * 8 / 7 * hora * fn * fa,
      `${numero(h.noturnas || 0)} h de relógio = ${numero((h.noturnas || 0) * 8 / 7)} h noturnas × ${reais(hora)} + ${numero(e.noturno)}%, e mais ${numero(e.adicional)}% sobre o resultado`);
    const r = por("Trabalho em repouso ou feriado, em dobro", (h.repouso || 0) * hora * 2, `${numero(h.repouso || 0)} h × ${reais(hora)} × 2`);
    let dsr = 0;
    if (e.habituais && d + n > 0) {
      if (p.dsr === "sexto") { usouSexto = true; dsr = por("Reflexo no repouso semanal (DSR)", (d + n) / 6, `${reais(centavos(d + n))} ÷ 6`); }
      else {
        usouCalendario = true;
        const c = calendario(p.de, p.ate, e.horas[i].feriados);
        dsr = por("Reflexo no repouso semanal (DSR)", (d + n) / c.uteis * c.repousos, `${reais(centavos(d + n))} ÷ ${c.uteis} dias úteis × ${c.repousos} domingos e feriados`);
      }
    }
    const comDsr = d + n + r + (p.repercute ? dsr : 0);
    if (e.habituais) baseReflexo += comDsr;
    baseFgts += comDsr;
    blocos.push({ de: p.de, ate: p.ate, limite: p.limite, divisor, hora, itens, total: centavos(d + n + r + dsr) });
    if (e.habituais && dsr && !p.repercute) avisos.push("Até 19/03/2023, o aumento do repouso semanal causado pelas horas extras não repercute em férias, 13º e FGTS (OJ 394 e Tema 9 do TST).");
  });

  const reflexos = [];
  const mais = (nome, valor, conta) => { valor = centavos(valor); if (valor > 0) reflexos.push({ nome, valor, conta }); return valor; };
  const comAviso = e.fim === "indenizado" || e.fim === "acordo", pct = { indenizado: .4, trabalhado: .4, acordo: .2 }[e.fim] || 0;
  const base = reais(centavos(baseReflexo));
  let decimo = 0, ferias = 0, aviso = 0;
  if (e.habituais) {
    decimo = mais("13º salário", baseReflexo / 12, `${base} ÷ 12`);
    ferias = mais("Férias com um terço", baseReflexo / 12 * 4 / 3, `${base} ÷ 12, mais um terço`);
    if (comAviso) aviso = mais("Aviso prévio indenizado" + (e.fim === "acordo" ? " (metade)" : ""), baseReflexo / 12 / 30 * e.diasAviso / (e.fim === "acordo" ? 2 : 1), `${base} ÷ 12 ÷ 30 × ${e.diasAviso} dias${e.fim === "acordo" ? " ÷ 2" : ""}`);
  }
  // Férias indenizadas não têm FGTS; as tiradas durante o contrato têm
  const antesAviso = baseFgts + decimo + (pct ? 0 : ferias);
  const partes = !e.habituais ? "as horas" : pct ? `as horas, o repouso${aviso ? ", o 13º e o aviso" : " e o 13º"}` : "as horas, o repouso, o 13º e as férias";
  mais("FGTS", (antesAviso + aviso) * .08, `8% sobre ${partes}. Vai para a conta do fundo`);
  if (pct) mais(`Multa de ${pct * 100}% do FGTS`, antesAviso * .08 * pct, aviso ? "Sem contar o FGTS do aviso prévio indenizado" : "Sobre o FGTS destas horas");

  // Avisos conforme o caso
  const fim = blocos[blocos.length - 1], novo = fim.limite < 44;
  if (blocos.some(b => b.limite === 42)) avisos.push("Na jornada de 42 horas em cinco dias, o trabalho até 8h24 por dia não gera adicional de hora extra pelos 24 minutos acima da oitava hora. A regra vale até 15/12/2027 e foi fixada pelo STF para quando não há acordo ou convenção coletiva sobre o assunto.");
  if (novo && porHora) avisos.push("Para quem recebe por hora, a redução da jornada não pode diminuir o ganho mensal. Confira se o valor da hora foi ajustado a partir de 16/12/2026.");
  if (blocos.some(b => b.limite === 42) && e.ano * 12 + e.mes <= 2027 * 12 + 4) avisos.push("Empregados que trabalham em contratos com a administração pública podem ter prazo próprio de adaptação à jornada de 42 horas. Nesse caso, o divisor pode ser outro.");
  if (reduzido) avisos.push("A jornada ou o divisor informado passa do máximo permitido no período. A conta usou o limite legal.");
  if (usouSexto) avisos.push("A partir de 16/12/2026, o reflexo no repouso é de um sexto das horas extras, mesmo com dois dias de descanso (Portaria MTE nº 2.041/2026, art. 11, § 7º). A regra é recente, há quem defenda um valor maior e a portaria é questionada no STF. Feriados não foram somados a essa fração.");
  if (usouCalendario) avisos.push("Até 15/12/2026, o reflexo no repouso divide as horas extras pelos dias úteis, com o sábado, e multiplica pelos domingos e feriados. É o critério mais comum, mas há decisões que usam um sexto.");
  if (e.jornada === "outra" && !porHora) avisos.push("A conta multiplica as horas semanais por cinco para achar o divisor. Para algumas jornadas reduzidas, os tribunais divergem.");
  if (e.habituais && comAviso) avisos.push("O reflexo no aviso prévio usa a média de 12 meses. Ele vale para as horas feitas no último ano do contrato. Os avos de 13º e férias gerados pela projeção do aviso não estão na conta.");
  if (e.habituais && pct) avisos.push("A conta trata as férias como pagas na rescisão, sem FGTS sobre elas. Se foram tiradas durante o contrato, o FGTS é um pouco maior.");
  if (!e.habituais) avisos.push("Sem habitualidade, as horas extras não entram no repouso, no 13º nem nas férias. O FGTS incide mesmo assim (Súmula 63 do TST).");

  const total = centavos(blocos.reduce((s, b) => s + b.total, 0)), outros = centavos(reflexos.reduce((s, b) => s + b.valor, 0));
  return { blocos, reflexos, avisos, total, outros, geral: centavos(total + outros) };
}

if (typeof module !== "undefined") module.exports = { calcular, periodos, calendario, pascoa, utc };

if (typeof document !== "undefined") {
  const f = document.getElementById("calculadora"), saida = document.getElementById("resultado"), regra = document.getElementById("regra");
  const v = n => f.elements[n].value;
  const dinheiro = s => {
    s = String(s).replace(/[^\d.,]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return parseFloat(s) || 0;
  };
  // Aceita 10, 10,5, 10.5, 10:30 e 10h30
  const horas = s => {
    s = s.trim().toLowerCase(); if (!s) return 0;
    let m = /^(\d+)\s*[:h]\s*([0-5]?\d)?\s*(?:m|min)?$/.exec(s); if (m) return +m[1] + (+m[2] || 0) / 60;
    m = /^\d+(?:[.,]\d+)?$/.exec(s); return m ? +s.replace(",", ".") : NaN;
  };
  const num = n => parseFloat(v(n).replace(",", "."));
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const hoje = new Date();
  f.elements.mes.value = hoje.getMonth() + 1;
  f.elements.ano.value = Math.min(ANO_MAX, Math.max(ANO_MIN, hoje.getFullYear()));

  const intervalo = p => p.de === p.ate ? dataBR(p.de) : `${dataBR(p.de)} a ${dataBR(p.ate)}`;
  const mostrar = () => {
    f.querySelectorAll("[data-se]").forEach(b => {
      b.hidden = !b.dataset.se.split(";").every(c => { const [campo, ops] = c.split("="); return ops.split(",").includes(v(campo)); });
    });
    f.querySelector("[data-rotulo]").textContent = v("forma") === "hora" ? "Valor da hora normal (R$)" : "Salário mensal bruto (R$)";
    const ps = periodos(+v("ano"), +v("mes"));
    regra.textContent = ps.length > 1 ? "A regra muda no meio deste mês. Informe as horas de cada período em separado."
      : ps[0].limite === 44 ? "Até 15/12/2026: jornada máxima de 44 horas por semana e divisor 220."
      : ps[0].limite === 42 ? "A partir de 16/12/2026: jornada máxima de 42 horas por semana e divisor 210."
      : "A partir de 16/12/2027: jornada máxima de 40 horas por semana e divisor 200.";
    [0, 1].forEach(i => {
      const b = document.getElementById("periodo" + i), p = ps[i];
      b.hidden = !p; if (!p) return;
      b.querySelector("legend").textContent = ps.length > 1 ? `Horas de ${intervalo(p)}` : "Horas do mês";
      f.elements["feriados" + i].closest("label").hidden = p.dsr !== "calendario" || v("habituais") !== "sim";
    });
  };
  const tabela = (titulo, itens, rotuloTotal, total, nota) => {
    const s = el("section"); s.append(el("h3", titulo)); if (nota) s.append(el("p", nota));
    const dl = el("dl", "", "contas");
    const linha = (i, classe) => { const d = el("div", "", classe), dt = el("dt", i.nome); if (i.conta) dt.append(el("small", i.conta)); d.append(dt, el("dd", reais(i.valor))); dl.append(d); };
    itens.forEach(i => linha(i));
    if (rotuloTotal) linha({ nome: rotuloTotal, valor: total }, "soma");
    s.append(dl); return s;
  };
  let calculou = false;
  function rodar(focar) {
    const r = calcular({ mes: +v("mes"), ano: +v("ano"), forma: v("forma"), salario: dinheiro(v("salario")), parcelas: dinheiro(v("parcelas")), jornada: v("jornada"),
      semanais: num("semanais"), divisor: num("divisor"), adicional: num("adicional"), noturno: num("noturno"), habituais: v("habituais") === "sim", fim: v("fim"), diasAviso: parseInt(v("diasAviso"), 10),
      horas: [0, 1].map(i => ({ diurnas: horas(v("diurnas" + i)), noturnas: horas(v("noturnas" + i)), repouso: horas(v("repouso" + i)), feriados: Math.max(0, parseInt(v("feriados" + i), 10) || 0) })) });
    f.querySelectorAll(".erro").forEach(n => n.remove());
    f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); });
    saida.replaceChildren();
    if (r.erros) {
      saida.hidden = true;
      r.erros.forEach(([campo, msg]) => { const c = f.elements[campo]; if (c.hasAttribute("aria-invalid")) return; const p = el("span", msg, "erro"); p.id = "erro-" + campo; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); c.after(p); });
      if (focar) f.querySelector("[aria-invalid]").focus();
      return;
    }
    saida.hidden = false;
    const topo = el("div", "", "total"), h = el("h2", "Horas extras do mês com os reflexos, valor bruto estimado"); h.tabIndex = -1;
    topo.append(h, el("p", reais(r.geral), "valor"), el("p", `${reais(r.total)} das horas${v("habituais") === "sim" ? " e do repouso semanal" : ""}, mais ${reais(r.outros)} de reflexos em outras parcelas.`));
    saida.append(topo);
    r.blocos.forEach(b => saida.append(tabela(intervalo(b), b.itens, "Total do período", b.total,
      b.divisor ? `Hora normal: ${reais(b.hora)}. Divisor ${numero(b.divisor)}, com jornada máxima legal de ${b.limite} horas por semana.` : `Hora normal: ${reais(b.hora)}, conforme informado.`)));
    saida.append(tabela("Reflexos em outras parcelas", r.reflexos, "Total dos reflexos", r.outros, v("habituais") === "sim" ? "É o que as horas deste mês acrescentam a cada parcela, que tem data própria de pagamento." : ""));
    if (r.avisos.length) { const s = el("section"); s.append(el("h3", "Pontos de atenção")); const l = el("ul"); r.avisos.forEach(t => l.append(el("li", t))); s.append(l); saida.append(s); }
    if (focar) h.focus();
  }
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; mostrar(); rodar(true); });
  f.addEventListener("change", ev => {
    if (ev.target.dataset.dinheiro !== undefined && ev.target.value) { const n = dinheiro(ev.target.value); ev.target.value = n ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""; }
    mostrar(); if (calculou) rodar(false);
  });
  mostrar();
}
