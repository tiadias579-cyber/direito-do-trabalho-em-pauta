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
// lugar: { uf, cidade }, de assets/feriados.js. Sem estado, só os feriados nacionais
const TABELA_FERIADOS = typeof FERIADOS !== "undefined" ? FERIADOS : require("./feriados.js");
const feriados = (a, lugar) => [...TABELA_FERIADOS.datas(a, lugar && lugar.uf, lugar && lugar.cidade)];
// Dias úteis de segunda a sábado; repousos são domingos e feriados
function calendario(de, ate, locais, lugar) {
  const fer = feriados(new Date(de).getUTCFullYear(), lugar);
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
  if (!erros.length && !ps.some((p, i) => ["diurnas", "noturnas", "repouso", "compD", "compN"].some(c => e.horas[i]?.[c] > 0))) erros.push(["diurnas0", "Informe ao menos uma quantidade de horas."]);
  if (["indenizado", "acordo"].includes(e.fim) && !(e.diasAviso >= 30 && e.diasAviso <= 90)) erros.push(["diasAviso", "O aviso prévio vai de 30 a 90 dias."]);
  if (erros.length) return { erros };

  const fa = 1 + e.adicional / 100, fn = 1 + e.noturno / 100;
  let baseReflexo = 0, baseFgts = 0, usouCalendario = false, usouSexto = false, reduzido = false;
  const blocos = [];
  ps.forEach((p, i) => {
    const h = e.horas[i] || {}, itens = [];
    if (!(h.diurnas > 0 || h.noturnas > 0 || h.repouso > 0 || h.compD > 0 || h.compN > 0)) return;
    const maximo = p.limite * 5;
    const pedido = { maxima: maximo, outra: e.semanais * 5, divisor: e.divisor }[e.jornada] ?? +e.jornada * 5;
    const divisor = porHora ? 0 : Math.min(maximo, pedido);
    if (!porHora && pedido > maximo) reduzido = true;
    const hora = porHora ? e.salario : (e.salario + (e.parcelas || 0)) / divisor;
    const por = (nome, valor, conta, chave = "extras") => { valor = centavos(valor); if (valor > 0) itens.push({ nome, valor, conta, chave }); return valor; };
    const d = por("Horas extras diurnas", (h.diurnas || 0) * hora * fa, `${numero(h.diurnas || 0)} h × ${reais(hora)} + ${numero(e.adicional)}%`);
    const n = por("Horas extras noturnas", (h.noturnas || 0) * 8 / 7 * hora * fn * fa,
      `${numero(h.noturnas || 0)} h de relógio = ${numero((h.noturnas || 0) * 8 / 7)} h noturnas × ${reais(hora)} + ${numero(e.noturno)}%, e mais ${numero(e.adicional)}% sobre o resultado`);
    const hc = (h.compD || 0) + (h.compN || 0) * 8 / 7;
    const k = por("Horas de compensação, só o adicional", ((h.compD || 0) + (h.compN || 0) * 8 / 7 * fn) * hora * (fa - 1), `${numero(hc)} h${h.compN ? ", com a hora noturna reduzida e o adicional noturno," : ""} × ${reais(hora)} × ${numero(e.adicional)}%`);
    const r = por("Trabalho em repouso ou feriado, em dobro", (h.repouso || 0) * hora * 2, `${numero(h.repouso || 0)} h × ${reais(hora)} × 2`, "repouso");
    let dsr = 0;
    if (e.habituais && d + n + k > 0) {
      if (p.dsr === "sexto") { usouSexto = true; dsr = por("Reflexo no repouso semanal (DSR)", (d + n + k) / 6, `${reais(centavos(d + n + k))} ÷ 6`, "dsr"); }
      else {
        usouCalendario = true;
        const c = calendario(p.de, p.ate, e.horas[i].feriados, e.lugar);
        dsr = por("Reflexo no repouso semanal (DSR)", (d + n + k) / c.uteis * c.repousos, `${reais(centavos(d + n + k))} ÷ ${c.uteis} dias úteis × ${c.repousos} domingos e feriados`, "dsr");
      }
    }
    const comDsr = d + n + k + r + (p.repercute ? dsr : 0);
    if (e.habituais) baseReflexo += comDsr;
    baseFgts += comDsr;
    blocos.push({ de: p.de, ate: p.ate, limite: p.limite, divisor, hora, itens, total: centavos(d + n + k + r + dsr) });
    if (e.habituais && dsr && !p.repercute) avisos.push("Até 19/03/2023, o aumento do repouso semanal causado pelas horas extras não repercute em férias, 13º e FGTS (OJ 394 e Tema 9 do TST).");
  });

  const reflexos = [];
  const mais = (nome, valor, conta) => { valor = centavos(valor); if (valor > 0) reflexos.push({ nome, valor, conta }); return valor; };
  const comAviso = e.fim === "indenizado" || e.fim === "acordo", pct = { indenizado: .4, trabalhado: .4, acordo: .2 }[e.fim] || 0;
  const base = reais(centavos(baseReflexo));
  let decimo = 0, ferias = 0, aviso = 0;
  if (e.habituais) {
    decimo = mais("Reflexo no 13º salário", baseReflexo / 12, `${base} ÷ 12`);
    ferias = mais("Reflexo nas férias com um terço", baseReflexo / 12 * 4 / 3, `${base} ÷ 12, mais um terço`);
    if (comAviso) aviso = mais("Reflexo no aviso prévio indenizado" + (e.fim === "acordo" ? " (metade)" : ""), baseReflexo / 12 / 30 * e.diasAviso / (e.fim === "acordo" ? 2 : 1), `${base} ÷ 12 ÷ 30 × ${e.diasAviso} dias${e.fim === "acordo" ? " ÷ 2" : ""}`);
  }
  // Férias indenizadas não têm FGTS; as tiradas durante o contrato têm
  const antesAviso = baseFgts + decimo + (pct ? 0 : ferias);
  const partes = !e.habituais ? "as horas" : pct ? `as horas, o repouso${aviso ? ", o 13º e o aviso" : " e o 13º"}` : "as horas, o repouso, o 13º e as férias";
  mais("Reflexo no FGTS", (antesAviso + aviso) * .08, `8% sobre ${partes}. Vai para a conta do fundo`);
  if (pct) mais(`Reflexo na multa de ${pct * 100}% do FGTS`, antesAviso * .08 * pct, aviso ? "Sem contar o FGTS do aviso prévio indenizado" : "Sobre o FGTS destas horas");

  // Avisos conforme o caso
  const fim = blocos[blocos.length - 1], novo = fim.limite < 44;
  if (blocos.some(b => b.limite === 42)) avisos.push("Na jornada de 42 horas em cinco dias, o trabalho até 8h24 por dia não gera adicional de hora extra pelos 24 minutos acima da oitava hora. A regra vale até 15/12/2027 e foi fixada pelo STF para quando não há acordo ou convenção coletiva sobre o assunto.");
  if (novo && porHora) avisos.push("Para quem recebe por hora, a redução da jornada não pode diminuir o ganho mensal. Confira se o valor da hora foi ajustado a partir de 16/12/2026.");
  if (blocos.some(b => b.limite === 42) && e.ano * 12 + e.mes <= 2027 * 12 + 4) avisos.push("Empregados que trabalham em contratos com a administração pública podem ter prazo próprio de adaptação à jornada de 42 horas. Nesse caso, o divisor pode ser outro.");
  if (reduzido) avisos.push("A jornada ou o divisor informado passa do máximo permitido no período. A conta usou o limite legal.");
  if (usouSexto) avisos.push("A partir de 16/12/2026, o reflexo no repouso é de um sexto das horas extras, mesmo com dois dias de descanso (Portaria MTE nº 2.041/2026, art. 11, § 7º). A regra é recente, há quem defenda um valor maior e a portaria é questionada no STF. Feriados não foram somados a essa fração.");
  if (usouCalendario) avisos.push("Até 15/12/2026, o reflexo no repouso divide as horas extras pelos dias úteis, com o sábado, e multiplica pelos domingos e feriados. É o critério mais comum, mas há decisões que usam um sexto.");
  if (e.escala === "12x36" && !porHora && novo) avisos.push("Na escala 12x36, o TST aplicava o divisor 220 até a mudança da jornada. Ainda não há posição firme sobre o divisor depois de 16/12/2026, e a conta usa o geral.");
  if (e.jornada === "outra" && !porHora) avisos.push("A conta multiplica as horas semanais por cinco para achar o divisor. Para algumas jornadas reduzidas, os tribunais divergem.");
  if (e.habituais && comAviso) avisos.push("O reflexo no aviso prévio usa a média de 12 meses. Ele vale para as horas feitas no último ano do contrato. Os avos de 13º e férias gerados pela projeção do aviso não estão na conta.");
  if (e.habituais && pct) avisos.push("A conta trata as férias como pagas na rescisão, sem FGTS sobre elas. Se foram tiradas durante o contrato, o FGTS é um pouco maior.");
  if (!e.habituais) avisos.push("Sem habitualidade, as horas extras não entram no repouso, no 13º nem nas férias. O FGTS incide mesmo assim (Súmula 63 do TST).");

  const total = centavos(blocos.reduce((s, b) => s + b.total, 0)), outros = centavos(reflexos.reduce((s, b) => s + b.valor, 0));
  const junta = (chave, nome, conta) => {
    const l = blocos.flatMap(b => b.itens.filter(i => i.chave === chave));
    return l.length ? [{ nome, valor: centavos(l.reduce((s, i) => s + i.valor, 0)), conta }] : [];
  };
  const resumo = [...junta("extras", "Horas extras"), ...junta("repouso", "Trabalho em repouso ou feriado, em dobro"), ...junta("dsr", "Reflexo no repouso semanal (DSR)"), ...reflexos];
  return { blocos, reflexos, resumo, avisos, total, outros, geral: centavos(total + outros) };
}

/* Planilha de ponto. Horários em minutos desde a meia-noite; null quando em branco. */
const ESCALAS = { "5x2": null, "6x1": null, "12x36": [1, 2], "5x1": [5, 6], "4x2": [4, 6], "6x2": [6, 8], outra: null };
const regraEm = t => REGRAS.reduce((a, r) => r.inicio <= t ? r : a, REGRAS[0]);
const diaSemana = t => new Date(t).getUTCDay();
const inicioSemana = t => t - (diaSemana(t) + 6) % 7 * DIA;

// Dias do mês, mais os do mês anterior que completam a primeira semana
function montarPlanilha(ano, mes, escala, horario, primeiro, lugar) {
  const de = utc(ano, mes, 1), ate = utc(ano, mes + 1, 1) - DIA, ciclo = ESCALAS[escala], dias = [];
  const dosFeriados = [...feriados(ano - 1, lugar), ...feriados(ano, lugar)], base = utc(ano, mes, primeiro || 1);
  for (let t = inicioSemana(de); t <= ate; t += DIA) {
    const s = diaSemana(t), doisRepousos = regraEm(t).limite < 44;
    let tipo, trabalha, antes;
    if (ciclo) {
      trabalha = (((t - base) / DIA) % ciclo[1] + ciclo[1]) % ciclo[1] < ciclo[0];
      tipo = trabalha ? "trabalho" : escala === "12x36" ? "folga" : "repouso";
    } else {
      tipo = s === 0 ? "repouso" : s === 6 && (doisRepousos || escala !== "6x1") ? (doisRepousos ? "repouso" : "folga") : "trabalho";
      trabalha = escala === "6x1" ? s !== 0 : escala === "5x2" && tipo === "trabalho";
    }
    // Na 12x36, os feriados se consideram compensados (CLT, art. 59-A, parágrafo único)
    if (escala !== "12x36" && tipo !== "repouso" && dosFeriados.includes(t)) { antes = tipo; tipo = "feriado"; trabalha = false; }
    dias.push({ t, tipo, m: trabalha && horario ? [...horario] : [null, null, null, null], doMes: t >= de, antes });
  }
  dias.escala = escala;
  return dias;
}
// Troca de estado ou cidade: marca os novos feriados e devolve o tipo anterior aos que saíram. Diz quantos dias marcados já tinham horário
function trocarFeriados(dias, antigo, novo) {
  let comHorario = 0; const anos = [...new Set(dias.map(d => new Date(d.t).getUTCFullYear()))], de = new Set(anos.flatMap(a => feriados(a, antigo))), para = new Set(anos.flatMap(a => feriados(a, novo)));
  if (dias.escala === "12x36") return 0;
  dias.forEach(d => {
    if (de.has(d.t) && !para.has(d.t) && d.tipo === "feriado") d.tipo = d.antes || "trabalho";
    else if (para.has(d.t) && !de.has(d.t) && d.tipo !== "repouso" && d.tipo !== "feriado") { d.antes = d.tipo; d.tipo = "feriado"; if (d.doMes && d.m.some(x => x !== null)) comHorario++; }
  });
  return comHorario;
}
// Limite diário, em minutos: 8h, ou 12h na 12x36. "8h24" e "8h48" são as opções com compensação em cinco dias; número é o limite informado
function limiteDiario(escala, semanal, limite, opcao) {
  if (typeof opcao === "number" && opcao) return opcao;
  if (escala === "12x36") return 720;
  if (limite === 44 && opcao === "8h48") return 528;
  if (limite === 42 && (opcao === "8h24" || opcao === "8h48")) return 504;
  return semanal === limite ? 480 : Math.min(480, semanal * (escala === "5x2" ? 12 : 10));
}
// Conta minuto a minuto: é extra o que passa do limite do dia ou, sem repetir, do limite da semana
function apurar(dias, o) {
  const ps = periodos(o.ano, o.mes), doze = o.escala === "12x36", fer = [...feriados(o.ano - 1, o.lugar), ...feriados(o.ano, o.lugar)];
  const horas = ps.map(() => ({ diurnas: 0, noturnas: 0, compD: 0, compN: 0, repouso: 0, feriados: 0, total: 0 })), linhas = [], erros = [], avisos = [];
  let semana = NaN, acumulado = 0, semIntervalo = 0, longos = 0;
  const trabalhou = [];
  dias.forEach((d, i) => {
    const limite = regraEm(d.t).limite, semanal = Math.min(limite, o.semanal || limite), linha = { extra: 0, comp: 0, dobra: 0 };
    linhas.push(linha);
    if (inicioSemana(d.t) !== semana) { semana = inicioSemana(d.t); acumulado = 0; }
    const tetoSemana = Math.min(regraEm(semana).limite, o.semanal || 44); // a semana segue a regra em que começou
    const p = d.doMes ? horas[ps.findIndex(p => d.t >= p.de && d.t <= p.ate)] : null;
    if (p && d.tipo === "feriado" && diaSemana(d.t) !== 0 && !fer.includes(d.t)) p.feriados++;
    const m = d.m.filter(x => x !== null);
    if (!m.length) return;
    if (m.length % 2) { erros.push([i, "Falta um horário neste dia."]); return; }
    for (let k = 1; k < m.length; k++) while (m[k] <= m[k - 1]) m[k] += 1440;
    if (m[m.length - 1] - m[0] > 1440) { erros.push([i, "Confira a ordem dos horários deste dia."]); return; }
    trabalhou.push(d.t);
    const fim = m[m.length - 1], minutos = [];
    // Jornada que cobre toda a noite e continua depois das 5h: Súmula 60, II, do TST, fora da 12x36
    const prorroga = !doze && m[0] <= 1320 && fim > 1740 && m[0] > 300;
    for (let k = 0; k < m.length; k += 2) for (let x = m[k]; x < m[k + 1]; x++) { const h = x % 1440; minutos.push(h >= 1320 || h < 300 || (prorroga && x >= 1740)); }
    if (p && minutos.length > 360 && (m.length < 4 || m[2] - m[1] < 60)) semIntervalo++;
    if (p && minutos.length > 600 && !doze) longos++;
    if (d.tipo === "repouso" || d.tipo === "feriado") { linha.dobra = minutos.length; if (p) { p.repouso += minutos.length / 60; p.total += minutos.length / 60; } return; }
    const peso = n => n ? 8 / 7 : 1, total = minutos.reduce((s, n) => s + peso(n), 0);
    const teto = doze && d.tipo === "folga" ? 0 : limiteDiario(o.escala, semanal, limite, o.limiteDia);
    // Variação de até dez minutos no dia (CLT, art. 58, § 1º)
    const tolera = teto > 0 && total - teto <= 10.01;
    let doDia = 0;
    for (const n of minutos) {
      if (doDia + peso(n) > teto + .01 && tolera) break;
      const passaDia = doDia + peso(n) > teto + .01, extra = (!doze && acumulado + peso(n) > tetoSemana * 60 + .01) || (passaDia && (doze || !o.soAdicional));
      if (extra) { linha.extra++; if (p) p[n ? "noturnas" : "diurnas"] += 1 / 60; }
      // Compensação irregular: dentro do limite da semana, só o adicional (CLT, art. 59-B, e Tema 19 do TST)
      else if (passaDia) { linha.comp++; acumulado += peso(n); if (p) p[n ? "compN" : "compD"] += 1 / 60; }
      else { doDia += peso(n); if (!doze) acumulado += peso(n); }
      if (p) p.total += peso(n) / 60;
    }
  });
  if (semIntervalo) avisos.push(`Há ${semIntervalo} dia(s) com mais de seis horas de trabalho e intervalo menor que uma hora. O tempo de intervalo suprimido pode gerar um pagamento próprio, com acréscimo de 50%, que não está nesta conta.`);
  if (longos) avisos.push(`Há ${longos} dia(s) com mais de dez horas de trabalho, limite comum da jornada com horas extras. Todas as horas são devidas mesmo assim.`);
  if (o.escala === "5x2" && !o.limiteDia && (o.semanal || 44) > 40) {
    if (ps.some(p => p.limite === 44)) avisos.push("Até 15/12/2026, a conta presume o limite de oito horas por dia. Se havia acordo válido para compensar o sábado, escolha 8h48 ou informe o limite combinado.");
    if (ps.some(p => p.limite === 42)) avisos.push("Depois de 16/12/2026, a conta também presume o limite de oito horas por dia. Se a empresa divide as 42 horas em cinco dias, escolha o limite de 8h24. Se você já trabalhava 8 horas por dia em cinco dias, mantenha o limite de 8 horas.");
  }
  if (!doze) {
    let semanas = 0;
    for (let t = dias[0].t; t + 6 * DIA <= dias[dias.length - 1].t; t += 7 * DIA)
      if (regraEm(t).limite < 44 && trabalhou.filter(x => x >= t && x < t + 7 * DIA).length > 5) semanas++;
    if (semanas) avisos.push(`Há ${semanas} semana(s) com menos de dois dias de descanso. Desde 16/12/2026, a lei garante dois repousos por semana, e só convenção ou acordo coletivo pode compensá-los de outra forma. Se houve compensação válida, troque o tipo do dia de “Repouso” para “Trabalho”.`);
  } else {
    ps.forEach((p, i) => {
      const sobra = horas[i].total - horas[i].diurnas - horas[i].noturnas * 8 / 7 - p.limite / 7 * ((p.ate - p.de) / DIA + 1);
      if (p.limite < 44 && sobra > .1) avisos.push(`Na 12x36, a média do período passou do limite de ${p.limite} horas semanais em cerca de ${numero(sobra)} hora(s). O Decreto nº 13.173/2026 garante a compensação ou o pagamento desse excesso como hora extra. Ele não está somado.`);
    });
    avisos.push("Na 12x36, a conta trata como extra o que passa de 12 horas no dia e o trabalho nos dias de folga. Os feriados se consideram compensados (CLT, art. 59-A).");
  }
  horas.forEach(h => { for (const c of ["diurnas", "noturnas", "compD", "compN", "repouso"]) h[c] = Math.round(h[c] * 60) / 60; });
  return { horas, linhas, erros, avisos };
}

if (typeof module !== "undefined") module.exports = { montarPlanilha, limiteDiario, apurar, calcular, periodos, calendario, trocarFeriados, feriados, utc };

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
  // Planilha: um modelo por mês, para não perder o que já foi digitado ao trocar de mês
  const NOMES = { trabalho: "Trabalho", repouso: "Repouso", feriado: "Feriado", folga: "Folga ou falta" }, SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  FERIADOS.ligar(f.elements.uf, f.elements.cidade);
  const lugar = () => ({ uf: v("uf"), cidade: v("cidade") }); let ondeEstava = lugar();
  const guardadas = new Map(), corpo = document.getElementById("dias"), recado = document.getElementById("recado");
  const lerHora = s => {
    s = String(s).trim().toLowerCase(); if (!s) return null;
    const m = /^(\d{1,2})(?:[:h.](\d{2})?(?::\d{2})?)?$/.exec(s) || /^(\d{1,2})(\d{2})$/.exec(s); if (!m) return NaN;
    const h = +m[1], n = +(m[2] || 0); return h > 24 || n > 59 || (h === 24 && n) ? NaN : (h % 24) * 60 + n;
  };
  const escreve = m => m === null ? "" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const duracao = m => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
  const planilha = () => {
    const chave = v("ano") + "-" + v("mes");
    if (!guardadas.has(chave)) guardadas.set(chave, montarPlanilha(+v("ano"), +v("mes"), "outra", null, 1, lugar()));
    return guardadas.get(chave);
  };
  const semanal = () => v("forma") === "hora" || v("jornada") === "maxima" ? 0 : v("jornada") === "outra" ? num("semanais") || 0 : v("jornada") === "divisor" ? (num("divisor") || 0) / 5 : +v("jornada");
  const opcaoDia = () => v("regraDia") === "outro" ? lerHora(v("limiteDia")) || 0 : v("regraDia");
  const conferePonto = () => apurar(planilha(), { ano: +v("ano"), mes: +v("mes"), escala: v("escala"), semanal: semanal(), limiteDia: opcaoDia(), soAdicional: v("compensa") === "adicional", lugar: lugar() });
  const atualizaExtras = () => {
    const a = conferePonto();
    [...corpo.rows].forEach((tr, i) => {
      const l = a.linhas[i], erro = a.erros.find(e => e[0] === i), o = tr.querySelector("output");
      o.textContent = erro ? erro[1] : !planilha()[i].doMes ? "" : l.dobra ? duracao(l.dobra) + " em dobro" : [l.extra && duracao(l.extra), l.comp && duracao(l.comp) + " só adicional"].filter(Boolean).join(" e ");
      o.className = erro ? "erro" : "";
    });
    return a;
  };
  let desenhada = null;
  const desenhar = forcar => {
    const dias = planilha(); if (desenhada === dias && !forcar) return; desenhada = dias;
    corpo.replaceChildren(...dias.map((d, i) => {
      const tr = el("tr", "", d.doMes ? "" : "antes"), nome = `${SEMANA[diaSemana(d.t)]} ${dataBR(d.t).slice(0, 5)}`, th = el("th", nome); th.scope = "row";
      const sel = el("select"); sel.dataset.i = i; sel.setAttribute("aria-label", "Tipo do dia, " + nome);
      for (const [k, n] of Object.entries(NOMES)) { const o = el("option", n); o.value = k; sel.append(o); } sel.value = d.tipo;
      const td = el("td"); td.append(sel); tr.append(th, td);
      ["Entrada", "Saída", "Entrada após o intervalo", "Saída final"].forEach((r, k) => {
        const c = el("td"), n = el("input"); n.dataset.i = i; n.dataset.k = k; n.maxLength = 8; n.placeholder = k % 2 ? "saída" : "entrada"; n.value = escreve(d.m[k]);
        n.setAttribute("aria-label", `${r}, ${nome}`); c.append(n); tr.append(c);
      });
      const f = el("td", "", "extras"); f.append(el("output")); tr.append(f); return tr;
    }));
    atualizaExtras();
  };
  const celula = (i, k) => corpo.querySelector(`input[data-i="${i}"][data-k="${k}"]`);
  const gravar = (i, k, texto) => {
    const n = celula(i, k); if (!n) return; const m = lerHora(texto), ruim = Number.isNaN(m);
    planilha()[i].m[k] = ruim ? null : m; n.value = ruim ? texto : escreve(m); n.toggleAttribute("aria-invalid", ruim); if (ruim) n.setAttribute("aria-invalid", "true");
  };
  corpo.addEventListener("paste", ev => {
    const texto = ev.clipboardData.getData("text"); if (!/[\t\n]/.test(texto) || ev.target.dataset.k === undefined) return;
    ev.preventDefault();
    texto.replace(/\r/g, "").replace(/\n$/, "").split("\n").forEach((l, a) => l.split("\t").forEach((c, b) => gravar(+ev.target.dataset.i + a, +ev.target.dataset.k + b, c.trim())));
    atualizaExtras(); if (calculou) rodar(false);
  });
  corpo.addEventListener("keydown", ev => {
    if (ev.key !== "Enter" || ev.target.dataset.k === undefined) return;
    ev.preventDefault(); (celula(+ev.target.dataset.i + 1, ev.target.dataset.k) || ev.target).focus();
  });
  document.getElementById("preencher").addEventListener("click", () => {
    const h = ["h0", "h1", "h2", "h3"].map(n => lerHora(v(n)));
    f.querySelectorAll("#habitual .erro").forEach(n => n.remove());
    const cheios = h.filter(x => x !== null);
    if (h.some(Number.isNaN) || cheios.length % 2) { const p = el("span", "Preencha a entrada e a saída no formato 08:00.", "erro"); f.elements.h0.after(p); f.elements.h0.focus(); return; }
    const primeiro = Math.min(31, Math.max(1, parseInt(v("primeiro"), 10) || 1));
    guardadas.set(v("ano") + "-" + v("mes"), montarPlanilha(+v("ano"), +v("mes"), v("escala"), cheios.length ? h : null, primeiro, lugar()));
    recado.className = ""; desenhar(); recado.textContent = cheios.length ? "Planilha preenchida. Ajuste os dias em que o horário foi diferente." : "Os dias foram marcados pela escala. Faltam os horários.";
    if (calculou) rodar(false);
  });
  document.getElementById("baixar").addEventListener("click", () => {
    const linhas = [["Dia", "Tipo", "Entrada", "Saída", "Entrada", "Saída"], ...planilha().map(d => [dataBR(d.t), NOMES[d.tipo], ...d.m.map(escreve)])];
    const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + linhas.map(l => l.join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    a.download = `horas-${v("ano")}-${v("mes").padStart(2, "0")}.csv`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  });
  document.getElementById("arquivo").addEventListener("change", async ev => {
    ev.stopPropagation(); const arq = ev.target.files[0]; if (!arq) return;
    const bytes = await arq.arrayBuffer(); let texto;
    try { texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { texto = new TextDecoder("windows-1252").decode(bytes); }
    const linhas = texto.replace(/^\ufeff/, "").split(/\r?\n/).map(l => l.split(/[;\t]/.test(l) ? /[;\t]/ : ",").map(c => c.trim().replace(/^"|"$/g, "")))
      .map(c => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(c[0]); return m && { t: utc(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]), c }; }).filter(Boolean);
    ev.target.value = "";
    const ultimo = linhas.length ? new Date(Math.max(...linhas.map(l => l.t))) : null;
    if (!ultimo || ultimo.getUTCFullYear() < ANO_MIN || ultimo.getUTCFullYear() > ANO_MAX) { recado.textContent = "Não foi possível ler o arquivo. Use a planilha baixada aqui e salve no formato CSV, com as datas na primeira coluna."; return; }
    f.elements.mes.value = ultimo.getUTCMonth() + 1; f.elements.ano.value = ultimo.getUTCFullYear();
    mostrar(); const dias = planilha(); let lidos = 0;
    linhas.forEach(({ t, c }) => {
      const i = dias.findIndex(d => d.t === t); if (i < 0) return; lidos++;
      const tipo = Object.keys(NOMES).find(k => (c[1] || "").toLowerCase().startsWith(k)); if (tipo) { dias[i].tipo = tipo; corpo.rows[i].querySelector("select").value = tipo; }
      for (let k = 0; k < 4; k++) gravar(i, k, c[k + 2] || "");
    });
    atualizaExtras(); recado.textContent = `Planilha carregada: ${lidos} dias.`; if (calculou) rodar(false);
  });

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
      b.hidden = !p || v("modo") !== "total"; if (!p) return;
      b.querySelector("legend").textContent = ps.length > 1 ? `Horas de ${intervalo(p)}` : "Horas do mês";
      f.elements["feriados" + i].closest("label").hidden = p.dsr !== "calendario" || v("habituais") !== "sim";
    });
    if (ps.length > 1 && v("modo") === "dias") regra.textContent = "A regra muda no meio deste mês. A planilha aplica a de cada data.";
    const L = ps.map(p => duracao(Math.round(limiteDiario(v("escala"), Math.min(p.limite, semanal() || p.limite), p.limite, opcaoDia()))));
    document.getElementById("limite-auto").textContent = `Neste mês: ${[...new Set(L)].join(" e depois ")} por dia.`;
    if (v("modo") === "dias") desenhar();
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
    const dias = v("modo") === "dias", ponto = dias ? atualizaExtras() : null;
    if (recado.className) { recado.className = ""; recado.textContent = ""; }
    if (dias) {
      const ruim = corpo.querySelector("[aria-invalid]") || (ponto.erros.length && celula(ponto.erros[0][0], 0));
      const nada = !ponto.horas.some(h => h.diurnas + h.noturnas + h.repouso + h.compD + h.compN > 0), vazia = !planilha().some(d => d.m.some(x => x !== null));
      if (ruim || nada) {
        saida.hidden = true; recado.className = "erro";
        recado.textContent = ruim ? "Há dias com horário incompleto ou fora do formato 08:00." : vazia ? "Preencha os horários na planilha." : "Pelos horários informados, não há horas extras neste mês.";
        if (focar) { recado.scrollIntoView({ block: "center" }); if (ruim) ruim.focus(); }
        return;
      }
    }
    const r = calcular({ lugar: lugar(), escala: dias ? v("escala") : "", mes: +v("mes"), ano: +v("ano"), forma: v("forma"), salario: dinheiro(v("salario")), parcelas: dinheiro(v("parcelas")), jornada: v("jornada"),
      semanais: num("semanais"), divisor: num("divisor"), adicional: num("adicional"), noturno: num("noturno"), habituais: v("habituais") === "sim", fim: v("fim"), diasAviso: parseInt(v("diasAviso"), 10),
      horas: dias ? ponto.horas : [0, 1].map(i => ({ diurnas: horas(v("diurnas" + i)), noturnas: horas(v("noturnas" + i)), repouso: horas(v("repouso" + i)), feriados: Math.max(0, parseInt(v("feriados" + i), 10) || 0) })) });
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
    if (ponto) r.avisos.unshift(...ponto.avisos);
    const topo = el("div", "", "total"), h = el("h2", "Horas extras do mês com os reflexos, valor bruto estimado"); h.tabIndex = -1;
    topo.append(h, el("p", reais(r.geral), "valor"), el("p", `${reais(r.total)} das horas${v("habituais") === "sim" ? " e do repouso semanal" : ""}, mais ${reais(r.outros)} de reflexos em outras parcelas.`));
    saida.append(topo);
    saida.append(tabela("Horas extras e reflexos", r.resumo, "Total", r.geral, v("habituais") === "sim" ? "Os reflexos são o que as horas deste mês acrescentam a cada parcela, que tem data própria de pagamento." : ""));
    r.blocos.forEach(b => saida.append(tabela(r.blocos.length > 1 ? `Conta de ${intervalo(b)}` : "Conta das horas e do repouso", b.itens, "Total do período", b.total,
      b.divisor ? `Hora normal: ${reais(b.hora)}. Divisor ${numero(b.divisor)}, com jornada máxima legal de ${b.limite} horas por semana.` : `Hora normal: ${reais(b.hora)}, conforme informado.`)));
    if (r.avisos.length) { const s = el("section"); s.append(el("h3", "Pontos de atenção")); const l = el("ul"); r.avisos.forEach(t => l.append(el("li", t))); s.append(l); saida.append(s); }
    if (focar) h.focus();
  }
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; mostrar(); rodar(true); });
  f.addEventListener("change", ev => {
    const { i, k } = ev.target.dataset;
    if (i !== undefined) { if (k === undefined) planilha()[i].tipo = ev.target.value; else gravar(+i, +k, ev.target.value); atualizaExtras(); if (calculou) rodar(false); return; }
    if (/^(h\d|limiteDia)$/.test(ev.target.name)) { const m = lerHora(ev.target.value); if (m !== null && !Number.isNaN(m)) ev.target.value = escreve(m); if (desenhada) atualizaExtras(); }
    if (ev.target.dataset.dinheiro !== undefined && ev.target.value) { const n = dinheiro(ev.target.value); ev.target.value = n ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""; }
    if (/^(uf|cidade)$/.test(ev.target.name)) {
      let n = 0; guardadas.forEach(d => { const k = trocarFeriados(d, ondeEstava, lugar()); if (d === desenhada) n = k; }); ondeEstava = lugar();
      recado.className = ""; recado.textContent = n ? `Os feriados do lugar foram marcados na planilha, ${n > 1 ? `e ${n} deles têm` : "e um deles tem"} horário lançado. Se houve folga, apague o horário.` : "";
      if (desenhada) desenhar(true);
    }
    mostrar(); if (desenhada) atualizaExtras(); if (calculou) rodar(false);
  });
  mostrar();
}
