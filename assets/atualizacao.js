// Índices mensais em %, do Banco Central do Brasil (SGS). Uma linha por ano.
// Manutenção: a cada mês, acrescentar o novo valor no fim de cada lista.
const CONFERIDO = "30/12/2026";
const INDICES = {
  ipcae: { serie: 7478, inicio: "2015-01", valores: [
    0.89, 1.33, 1.24, 1.07, 0.6, 0.99, 0.59, 0.43, 0.39, 0.66, 0.85, 1.18,
    0.92, 1.42, 0.43, 0.51, 0.86, 0.4, 0.54, 0.45, 0.23, 0.19, 0.26, 0.19,
    0.31, 0.54, 0.15, 0.21, 0.24, 0.16, -0.18, 0.35, 0.11, 0.34, 0.32, 0.35,
    0.39, 0.38, 0.1, 0.21, 0.14, 1.11, 0.64, 0.13, 0.09, 0.58, 0.19, -0.16,
    0.3, 0.34, 0.54, 0.72, 0.35, 0.06, 0.09, 0.08, 0.09, 0.09, 0.14, 1.05,
    0.71, 0.22, 0.02, -0.01, -0.59, 0.02, 0.3, 0.23, 0.45, 0.94, 0.81, 1.06,
    0.78, 0.48, 0.93, 0.6, 0.44, 0.83, 0.72, 0.89, 1.14, 1.2, 1.17, 0.78,
    0.58, 0.99, 0.95, 1.73, 0.59, 0.69, 0.13, -0.73, -0.37, 0.16, 0.53, 0.52,
    0.55, 0.76, 0.69, 0.57, 0.51, 0.04, -0.07, 0.28, 0.35, 0.21, 0.33, 0.4,
    0.31, 0.78, 0.36, 0.21, 0.44, 0.39, 0.3, 0.19, 0.13, 0.54, 0.62, 0.34,
    0.11, 1.23, 0.64, 0.43, 0.36, 0.26, 0.33, -0.14, 0.48, 0.18, 0.2, 0.25,
    0.2, 0.84, 0.44, 0.89, 0.62, 0.41, 0.06, -0.4, 0.7, 0.32, 0.22, 0.67
  ] },
  ipca: { serie: 433, inicio: "2015-01", valores: [
    1.24, 1.22, 1.32, 0.71, 0.74, 0.79, 0.62, 0.22, 0.54, 0.82, 1.01, 0.96,
    1.27, 0.9, 0.43, 0.61, 0.78, 0.35, 0.52, 0.44, 0.08, 0.26, 0.18, 0.3,
    0.38, 0.33, 0.25, 0.14, 0.31, -0.23, 0.24, 0.19, 0.16, 0.42, 0.28, 0.44,
    0.29, 0.32, 0.09, 0.22, 0.4, 1.26, 0.33, -0.09, 0.48, 0.45, -0.21, 0.15,
    0.32, 0.43, 0.75, 0.57, 0.13, 0.01, 0.19, 0.11, -0.04, 0.1, 0.51, 1.15,
    0.21, 0.25, 0.07, -0.31, -0.38, 0.26, 0.36, 0.24, 0.64, 0.86, 0.89, 1.35,
    0.25, 0.86, 0.93, 0.31, 0.83, 0.53, 0.96, 0.87, 1.16, 1.25, 0.95, 0.73,
    0.54, 1.01, 1.62, 1.06, 0.47, 0.67, -0.68, -0.36, -0.29, 0.59, 0.41, 0.62,
    0.53, 0.84, 0.71, 0.61, 0.23, -0.08, 0.12, 0.23, 0.26, 0.24, 0.28, 0.56,
    0.42, 0.83, 0.16, 0.38, 0.46, 0.21, 0.38, -0.02, 0.44, 0.56, 0.39, 0.52,
    0.16, 1.31, 0.56, 0.43, 0.26, 0.24, 0.26, -0.11, 0.48, 0.09, 0.18, 0.33,
    0.33, 0.7, 0.88, 0.67, 0.58, 0.16, 0.07, -0.32, 0.82, 0.14, 0.36
  ] },
  selic: { serie: 4390, inicio: "2015-01", valores: [
    0.94, 0.82, 1.04, 0.95, 0.99, 1.07, 1.18, 1.11, 1.11, 1.11, 1.06, 1.16,
    1.06, 1, 1.16, 1.06, 1.11, 1.16, 1.11, 1.22, 1.11, 1.05, 1.04, 1.12,
    1.09, 0.87, 1.05, 0.79, 0.93, 0.81, 0.8, 0.8, 0.64, 0.64, 0.57, 0.54,
    0.58, 0.47, 0.53, 0.52, 0.52, 0.52, 0.54, 0.57, 0.47, 0.54, 0.49, 0.49,
    0.54, 0.49, 0.47, 0.52, 0.54, 0.47, 0.57, 0.5, 0.46, 0.48, 0.38, 0.37,
    0.38, 0.29, 0.34, 0.28, 0.24, 0.21, 0.19, 0.16, 0.16, 0.16, 0.15, 0.16,
    0.15, 0.13, 0.2, 0.21, 0.27, 0.31, 0.36, 0.43, 0.44, 0.49, 0.59, 0.77,
    0.73, 0.76, 0.93, 0.83, 1.03, 1.02, 1.03, 1.17, 1.07, 1.02, 1.02, 1.12,
    1.12, 0.92, 1.17, 0.92, 1.12, 1.07, 1.07, 1.14, 0.97, 1, 0.92, 0.89,
    0.97, 0.8, 0.83, 0.89, 0.83, 0.79, 0.91, 0.87, 0.84, 0.93, 0.79, 0.93,
    1.01, 0.99, 0.96, 1.06, 1.14, 1.1, 1.28, 1.16, 1.22, 1.28, 1.05, 1.22,
    1.16, 1, 1.21, 1.09, 1.07, 1.12, 1.22, 1.09, 1.08, 1.07, 0.97
  ] },
  tr: { serie: 7811, inicio: "2015-01", valores: [
    0.0878, 0.0168, 0.1296, 0.1074, 0.1153, 0.1813, 0.2305, 0.1867, 0.192, 0.179, 0.1297, 0.225,
    0.132, 0.0957, 0.2168, 0.1304, 0.1533, 0.2043, 0.1621, 0.2545, 0.1575, 0.1601, 0.1428, 0.1849,
    0.17, 0.0302, 0.1519, 0, 0.0764, 0.0536, 0.0623, 0.0509, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.0488,
    0.0605, 0, 0.0971, 0.0555, 0.1663, 0.1484, 0.1631, 0.2409, 0.1805, 0.1494, 0.1507, 0.2072,
    0.2081, 0.083, 0.2392, 0.0821, 0.2147, 0.1799, 0.1581, 0.216, 0.113, 0.1056, 0.0775, 0.069,
    0.0875, 0.0079, 0.0331, 0.1023, 0.087, 0.0365, 0.0739, 0.0707, 0.0675, 0.0977, 0.0649, 0.0822,
    0.169, 0.1324, 0.1092, 0.1689, 0.1712, 0.1699, 0.1758, 0.1722, 0.1742, 0.1758, 0.1634, 0.1742,
    0.1718, 0.1207, 0.1735, 0.1679, 0.1687, 0.1709, 0.1729, 0.1693, 0.169, 0.1616, 0.1196, 0.1705
  ] },
  legal: { serie: 29543, inicio: "2024-08", valores: [
    0.605306, 0.676227, 0.704241, 0.385874, 0.171924,
    0.589427, 0.902209, 0, 0.321969, 0.6232, 0.775982, 0.83488, 0.942622, 1.30598, 0.736394, 1.09376, 0.851001,
    0.96751, 0.962232, 0.155714, 0.768672, 0.198293, 0.450641, 0.706607, 1.15453, 1.49912, 0.37902, 0.749583, 0.747751
  ] }
};
const NOMES = { ipcae: "IPCA-E", ipca: "IPCA", selic: "SELIC", tr: "TRD", legal: "taxa legal" };
const MARCO = "2024-08-30", INICIO = "2015-01-01", FOLGA = 3; // meses aceitos depois do último índice publicado

const DIA = 864e5;
const utc = d => Date.parse(d + "T00:00:00Z"), iso = t => new Date(t).toISOString().slice(0, 10);
const soma = (d, n) => iso(utc(d) + n * DIA), dias = (a, b) => Math.round((utc(b) - utc(a)) / DIA) + 1;
const dataBR = d => d.split("-").reverse().join("/");
const nMes = m => +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1, mesDe = n => `${Math.floor(n / 12)}-${String(n % 12 + 1).padStart(2, "0")}`;
const fimMes = m => soma(mesDe(nMes(m) + 1) + "-01", -1), max = (a, b) => a > b ? a : b, min = (a, b) => a < b ? a : b;
const cent = n => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;
const ultimo = k => mesDe(nMes(INDICES[k].inicio) + INDICES[k].valores.length - 1);

// Data completa (10/05/2024) ou só o mês (05/2024)
function lerData(s) {
  s = String(s).trim(); let m = /^(\d{1,2})[\/.-](\d{4})$/.exec(s);
  if (m) return +m[1] >= 1 && +m[1] <= 12 ? { mes: `${m[2]}-${m[1].padStart(2, "0")}` } : null;
  m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(s) || /^(\d{2})(\d{2})(\d{4})$/.exec(s);
  if (!m) { const i = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!i) return null; m = [0, i[3], i[2], i[1]]; }
  const d = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`, t = utc(d);
  return Number.isNaN(t) || iso(t) !== d ? null : { dia: d };
}
// Juros: desde o dia 1º do mês seguinte ao trabalhado ou o dia seguinte à data.
// Correção: meses inteiros, a partir do mês seguinte (ou do próprio mês, se a pessoa escolher), como no PJe-Calc.
const comecoCorrecao = (p, proprio) => mesDe(nMes(p.mes || p.dia) + (p.dia && proprio ? 0 : 1)) + "-01";
const comeco = p => p.mes ? mesDe(nMes(p.mes) + 1) + "-01" : soma(p.dia, 1);

// ctx.repetidos guarda os índices ainda não publicados; ctx.zerar conta como zero as taxas negativas
function taxa(k, mes, ctx) {
  const t = INDICES[k], i = nMes(mes) - nMes(t.inicio), u = t.valores.length - 1;
  if (i < 0 || i > u + FOLGA) return NaN;
  if (i > u) ctx.repetidos.add(k);
  return t.valores[Math.min(i, u)];
}

// Critério da SDI-1 do TST depois da ADC 58 e da Lei 14.905/2024
function criterio(ajuizamento, inicio, fim) {
  if (!ajuizamento || ajuizamento > fim) return [{ de: inicio, ate: fim, correcao: "ipcae", juros: "tr" }];
  const p = [];
  if (inicio < ajuizamento) p.push({ de: inicio, ate: soma(ajuizamento, -1), correcao: "ipcae", juros: "tr" });
  const j = max(inicio, ajuizamento);
  if (j < MARCO) p.push({ de: j, ate: min(fim, "2024-08-29"), correcao: "", juros: "selic" });
  if (fim >= MARCO) p.push({ de: max(j, MARCO), ate: fim, correcao: "ipca", juros: "legal" });
  return p;
}

// Variação de um índice ou percentual entre duas datas. "mes": % ao mês; "periodo": % no período inteiro
function variacao(tipo, perc, p, de, ate, composto, ctx) {
  if (!tipo || de > ate) return 0;
  const piso = x => ctx.zerar ? Math.max(0, x) : x;
  if (tipo === "periodo") return piso(perc) / 100 * dias(de, ate) / dias(p.de, p.ate);
  let f = 1, s = 0;
  for (let a = de; a <= ate;) {
    const m = a.slice(0, 7), b = min(fimMes(m), ate), t = piso(tipo === "mes" ? perc : taxa(tipo, m, ctx)) / 100 * dias(a, b) / +fimMes(m).slice(8);
    f *= 1 + t; s += t; a = soma(b, 1);
  }
  return composto ? f - 1 : s;
}

// Correção e juros acumulados de uma parcela até o dia t
function acumular(e, periodos, p, t, ctx) {
  const ini = comeco(p), iniC = comecoCorrecao(p, e.proprio), passos = []; let f = 1, j = 0, coberto = 0;
  periodos.forEach((q, n) => {
    const de = max(ini, q.de), ate = min(t, q.ate); if (de > ate) return;
    // O índice do mês inicial e o do mês de t entram inteiros; nas mudanças de critério, na proporção dos dias
    const ind = !!INDICES[q.correcao], primeiro = !periodos.slice(0, n).some(k => k.ate >= ini), limite = q.ate >= e.fim ? fimMes(e.fim.slice(0, 7)) : q.ate;
    const c = ind ? variacao(q.correcao, 0, q, max(iniC, primeiro ? iniC : q.de), min(fimMes(t.slice(0, 7)), limite), true, ctx) : variacao(q.correcao, q.percCorrecao, q, de, ate, true, ctx);
    const x = variacao(q.juros, q.percJuros, q, de, ate, e.composto, ctx);
    f *= 1 + c; j = e.composto ? (1 + j) * (1 + x) - 1 : j + x; coberto += dias(de, ate);
    passos.push({ de, ate, correcao: q.correcao, juros: q.juros, c, x });
  });
  return { f, j, coberto, passos };
}

const TIPOS = { principal: "Principal", dano: "Dano moral", fgts: "FGTS", inss: "INSS", ir: "Imposto de renda", custas: "Custas", honorarios: "Honorários", outro: "Outro" };
const tipoPeloNome = s => /danos? (morais|moral|existencia|est[eé]tico)/i.test(s) ? "dano" : /fgts/i.test(s) ? "fgts" : /inss|previdenci/i.test(s) ? "inss" : /imposto de renda|\birr?f?\b/i.test(s) ? "ir" : /custas/i.test(s) ? "custas" : /honor[aá]rio/i.test(s) ? "honorarios" : "principal";
// O pagamento só alcança parcelas da mesma verba já vencidas na data em que foi feito
const alcanca = (g, p) => (g.tipo === "todos" || g.tipo === (p.tipo || "principal")) && (p.mes ? p.mes <= g.data.slice(0, 7) : p.dia <= g.data);

// Abate um pagamento dos saldos, já atualizados até a data dele, na proporção do saldo de cada parcela
function abater(g, itens, proporcional) {
  const alvos = itens.filter(i => alcanca(g, i)), pos = alvos.filter(i => i.p + i.a + i.j > 0), junta = (l, ks) => cent(l.reduce((s, i) => s + ks.reduce((y, k) => y + i[k], 0), 0));
  const antes = junta(alvos, ["p", "a", "j"]), usado = cent(Math.max(0, Math.min(g.valor, antes))), juros = junta(pos, ["a", "j"]), tudo = junta(pos, ["p", "a", "j"]);
  const nosJuros = !usado ? 0 : cent(proporcional ? usado * juros / tudo : Math.min(usado, juros));
  const reparte = (v, ks) => {
    const partes = pos.flatMap(i => ks.filter(k => i[k] > 0).map(k => [i, k])); let base = cent(partes.reduce((s, [i, k]) => s + i[k], 0)), resta = v;
    partes.forEach(([i, k]) => { const x = base ? cent(resta * i[k] / base) : 0; base = cent(base - i[k]); resta = cent(resta - x); i[k] = cent(i[k] - x); i.abatido = cent(i.abatido + x); });
  };
  reparte(nosJuros, ["a", "j"]); reparte(cent(usado - nosJuros), ["p"]);
  return { ...g, antes, usado, nosJuros, noPrincipal: cent(usado - nosJuros), depois: cent(antes - usado), sobra: cent(g.valor - usado) };
}

// Dano moral: desde o ajuizamento, e não do arbitramento (SDI-1 do TST, E-RR 202-65.2011.5.04.0030, depois da ADC 58)
const danoDesdeAcao = (parcelas, ajuizamento) => parcelas.map(p => ajuizamento && p.tipo === "dano" ? { ...p, mes: undefined, dia: soma(ajuizamento, -1), desdeAcao: true } : p);

function calcular(e) {
  const repetidos = new Set(), ctx = { repetidos, zerar: e.zerar }, avisos = [];
  e = { ...e, parcelas: danoDesdeAcao(e.parcelas, e.manual ? null : e.ajuizamento) };
  const danos = e.parcelas.some(p => p.desdeAcao);
  const inicio = e.parcelas.map(comeco).reduce(min);
  const periodos = e.manual || criterio(e.ajuizamento, inicio, e.fim);
  // Desconto do INSS antes dos juros: só a parte do principal que não é INSS rende juros. O total continua bruto
  // p: principal; a: juros já somados antes, que recebem só a correção; j: juros desta conta
  const itens = e.parcelas.map(p => ({ ...p, inicio: comeco(p), p: p.valor, a: p.juros || 0, j: 0, rende: e.semInss && p.valor ? 1 - (p.inss || 0) / p.valor : 1, f0: 1, j0: 0, correcao: 0, acrescido: 0, abatido: 0 }));
  const avancar = (i, t) => {
    const s = acumular(e, periodos, i, t, ctx), g = s.f / i.f0, x = e.composto ? (1 + s.j) / (1 + i.j0) - 1 : s.j - i.j0;
    const p = cent(i.p * g), a = cent(i.a * g), j = cent(i.j * g * (e.composto ? 1 + x : 1) + i.p * g * i.rende * x);
    i.correcao = cent(i.correcao + p - i.p + a - i.a); i.acrescido = cent(i.acrescido + j - i.j);
    Object.assign(i, { p, a, j, f0: s.f, j0: s.j }); return s;
  };
  const pagamentos = [...(e.pagamentos || [])].sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : 0).map(g => { itens.forEach(i => avancar(i, g.data)); return abater(g, itens, e.proporcional); });
  itens.forEach(i => {
    const s = avancar(i, e.fim);
    Object.assign(i, { fator: s.f, taxaJuros: s.j, passos: s.passos, corrigido: i.p, anteriores: i.a, jurosNovos: i.j, total: cent(i.p + i.a + i.j), falta: i.inicio <= e.fim ? dias(i.inicio, e.fim) - s.coberto : 0 });
  });
  const t = k => cent(itens.reduce((a, i) => a + (i[k] || 0), 0));
  const r = { itens, periodos, principal: t("valor"), jurosAntes: t("juros"), corrigido: t("corrigido"), anteriores: t("anteriores"), jurosNovos: t("jurosNovos"), total: t("total"), correcao: t("correcao"), acrescido: t("acrescido"), abatido: t("abatido"), pagamentos, avisos };
  if (itens.some(i => Number.isNaN(i.total))) return { erro: "Há datas sem índice disponível." };
  if (repetidos.size) avisos.push(`Ainda sem índice publicado até a data final: ${[...repetidos].map(k => `${NOMES[k]} (último: ${ultimo(k).split("-").reverse().join("/")})`).join(", ")}. Nos meses que faltam, a conta repete o último valor conhecido.`);
  if (itens.some(i => i.falta > 0)) avisos.push("Há dias sem nenhum período manual correspondente. Neles, a conta não aplica correção nem juros.");
  if (itens.some(i => i.inicio > e.fim)) avisos.push("Há parcela com data posterior à data final. Ela entrou na soma sem atualização.");
  if (danos) avisos.push("O dano moral foi atualizado desde o ajuizamento, como decide a SDI-1 do TST depois da ADC 58. O critério da Súmula 439, com correção só a partir da decisão que fixou o valor, foi superado. Se a decisão do processo mandar contar de outra data, escolha a verba “Outro”.");
  if (e.semInss) avisos.push(itens.some(i => i.inss) ? "Os juros incidiram sobre o valor corrigido sem a parte do INSS do empregado. O INSS continua dentro do total, porque só saiu da base dos juros. Os tribunais se dividem sobre esse desconto." : "Foi escolhido descontar o INSS antes dos juros, mas nenhuma parcela tem INSS informado. Os juros incidiram sobre o valor inteiro.");
  if (itens.some(i => i.valor < 0)) avisos.push("As parcelas com valor negativo foram atualizadas pelo mesmo critério e descontadas do total. Para abater um pagamento já feito, use a parte de pagamentos.");
  if (!e.zerar && itens.some(i => i.fator < 1)) avisos.push("Os índices negativos deixaram a correção de alguma parcela abaixo do valor original. Há decisões que mandam manter o valor nominal nesse caso.");
  pagamentos.filter(g => g.sobra > 0).forEach(g => avisos.push(`O pagamento de ${dataBR(g.data)} passou do saldo que podia abater. A diferença de ${g.sobra.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} ficou fora da conta.`));
  if (itens.some(i => /^(inss|ir|custas|honorarios)$/.test(i.tipo))) avisos.push("INSS, imposto de renda, custas e honorários podem seguir índices próprios. Aqui, foram atualizados pelo mesmo critério das demais parcelas.");
  return r;
}

// Arquivo .pjc do PJe-Calc: um ZIP com um único XML
async function abrirZip(buf) {
  const b = new Uint8Array(buf), d = new DataView(buf);
  if (b.length < 4 || d.getUint32(0, true) !== 0x04034b50) return b;
  let i = b.length - 22; while (i >= 0 && d.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error("zip");
  const c = d.getUint32(i + 16, true); if (d.getUint32(c, true) !== 0x02014b50) throw new Error("zip");
  const metodo = d.getUint16(c + 10, true), tam = d.getUint32(c + 20, true), real = d.getUint32(c + 24, true), l = d.getUint32(c + 42, true);
  if (real > 3e8) throw new Error("tamanho");
  const ini = l + 30 + d.getUint16(l + 26, true) + d.getUint16(l + 28, true), dados = b.subarray(ini, ini + tam);
  if (metodo === 0) return dados; if (metodo !== 8) throw new Error("zip");
  return new Uint8Array(await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
}
const filhos = (n, tag) => n ? [...n.children].filter(c => !tag || c.tagName === tag) : [];
const desce = (n, caminho) => caminho.split("/").reduce((a, t) => a && filhos(a, t)[0], n);
function lerPjc(raiz) {
  const txt = (n, c) => { const x = desce(n, c), s = x ? x.textContent.trim() : ""; return s === "null" ? "" : s; };
  const val = (n, c) => parseFloat(txt(n, c)) || 0, data = (n, c) => /^-?\d+$/.test(txt(n, c)) ? iso(+txt(n, c)) : "";
  if (!raiz || raiz.tagName !== "Calculo") return null;
  const r = { ajuizamento: data(raiz, "dataAjuizamento"), saldo: null, verbas: [], fora: 0, indice: txt(raiz, "parametrosDeAtualizacao/ParametrosDeAtualizacao/indiceTrabalhista"), juros: txt(raiz, "parametrosDeAtualizacao/ParametrosDeAtualizacao/juros") };
  // Saldo: cada registro traz o valor no início do período, o índice, a taxa e o que foi pago
  const c = filhos(desce(raiz, "atualizacao/Atualizacao/listaCreditosDoReclamante/List"), "CreditosDoReclamante").filter(x => data(x, "dataFinalPeriodo")).sort((a, b) => +txt(a, "dataFinalPeriodo") - +txt(b, "dataFinalPeriodo")).pop();
  if (c) {
    const i = val(c, "indiceDeCorrecao") || 1, k = val(c, "indiceDeCorrecaoFgts") || i, t = val(c, "taxaDeJuros") / 100, tf = val(c, "taxaDeJurosFgts") / 100;
    const p = val(c, "valorPrincipal") * i, g = val(c, "valorFgts") * k;
    const s = { data: data(c, "dataFinalPeriodo"), principal: cent(p - val(c, "pagoPrincipal")),
      juros: cent(val(c, "juroPrincipal") * i + (p - val(c, "valorDescontoInss")) * t - val(c, "pagoJuroDeMoraPrincipal") - val(c, "pagoJuroDeMoraPrincipalPeriodoAtual")),
      fgts: cent(g - val(c, "pagoFgts")), jurosFgts: cent(val(c, "juroFgts") * k + g * tf - val(c, "pagoJuroDeMoraFgts") - val(c, "pagoJuroDeMoraFgtsPeriodoAtual")), arquivo: val(c, "totalDiferenca") };
    s.total = cent(s.principal + s.juros + s.fgts + s.jurosFgts); r.saldo = s;
  }
  // Uma verba que serve de base a outra vem gravada dentro dela, e a lista traz só uma referência (internalRef) no lugar
  const lista = filhos(desce(raiz, "verbas/Set")), diretas = lista.filter(n => n.tagName !== "internalRef"), refs = lista.length - diretas.length;
  const dentro = refs ? [...raiz.querySelectorAll("Calculada, Informada, Reflexo")].filter(n => desce(n, "ocorrencias") && !diretas.includes(n)) : [];
  r.semLer = Math.max(0, refs - dentro.length);
  [...diretas, ...dentro].forEach(vb => {
    if (txt(vb, "ativo") === "false") return;
    filhos(desce(vb, "ocorrencias/List"), "OcorrenciaDeVerba").forEach(o => {
      const valor = cent(val(o, "devido") - val(o, "pago")), d = data(o, "dataFinal"); if (!valor || !d || txt(o, "ativo") === "false") return;
      if ((txt(o, "comporPrincipal") || txt(vb, "comporPrincipal")) === "NAO") { r.fora++; return; }
      r.verbas.push({ nome: txt(vb, "nome") || txt(vb, "descricao") || "Verba", valor, ...((txt(o, "ocorrenciaDePagamento") || txt(vb, "ocorrenciaDePagamento")) === "MENSAL" ? { mes: d.slice(0, 7) } : { dia: d }) });
    });
  });
  return r.saldo || r.verbas.length ? r : null;
}

if (typeof module !== "undefined") module.exports = { lerPjc, abrirZip, INDICES, lerData, criterio, calcular, comeco, tipoPeloNome };

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id), f = $("calculadora"), saida = $("resultado"), corpo = $("parcelas"), pagos = $("pagamentos"), manuais = $("periodos"), v = n => f.elements[n].value;
  const reais = n => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pct = n => (n * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + "%";
  const fat = n => n.toLocaleString("pt-BR", { minimumFractionDigits: 6, maximumFractionDigits: 6 });
  const numero = s => {
    s = String(s).replace(/−/g, "-"); const neg = /^\s*(R\$)?\s*(-|\()/.test(s); s = s.replace(/[^\d.,]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return (neg ? -1 : 1) * parseFloat(s);
  };
  const percentual = s => /^\s*-?\d+([.,]\d+)?\s*%?\s*$/.test(s) ? parseFloat(s.replace(",", ".")) : NaN;
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const campo = (rotulo, nome, extra = {}) => { const l = el("label", rotulo), i = el("input"); i.dataset.c = nome; Object.assign(i, extra); l.append(i); return l; };
  const escolha = (rotulo, nome, ops) => { const l = el("label", rotulo), s = el("select"); s.dataset.c = nome; ops.forEach(([a, b]) => s.add(new Option(b, a))); l.append(s); return l; };
  const pega = (linha, nome) => linha.querySelector(`[data-c="${nome}"]`);
  const OPCOES = [["", "Nenhum"], ["ipcae", "IPCA-E"], ["ipca", "IPCA"], ["selic", "SELIC"], ["tr", "TRD"], ["legal", "Taxa legal"], ["mes", "Outro, % ao mês"], ["periodo", "Outro, % no período"]];
  let calculou = false, ultimoCalculo = null;

  const remover = (linha, alvo, minimo, nova) => { const b = el("button", "Remover", "botao botao-claro"); b.type = "button"; b.addEventListener("click", () => { linha.remove(); if (alvo.children.length < minimo) nova(); numerar(); refazer(); (alvo.querySelector("input") || alvo.parentNode.querySelector("button")).focus(); }); return b; };
  const numerar = () => [[corpo, "Parcela"], [pagos, "Pagamento"], [manuais, "Período"]].forEach(([c, n]) => [...c.children].forEach((l, i) => { l.setAttribute("aria-label", `${n} ${i + 1}`); l.querySelector("button").setAttribute("aria-label", `Remover ${n.toLowerCase()} ${i + 1}`); }));
  function novaParcela(d = {}) {
    const l = el("div", "", "linha linha-parcela"); l.setAttribute("role", "group");
    l.append(campo("Descrição", "nome", { value: d.nome || "" }), escolha("Verba", "tipo", Object.entries(TIPOS)), campo("Mês ou data", "data", { value: d.data || "", placeholder: "05/2024", inputMode: "text" }),
      campo("Valor (R$)", "valor", { value: d.valor || "" }), campo("Juros antes (R$)", "juros", { value: d.juros || "" }), campo("INSS do empregado (R$ ou %)", "inss", { placeholder: "150,00 ou 9%" }), remover(l, corpo, 1, novaParcela));
    pega(l, "tipo").value = d.tipo || tipoPeloNome(d.nome || ""); pega(l, "inss").parentNode.hidden = v("baseJuros") !== "seminss"; corpo.append(l); numerar(); return l;
  }
  function novoPagamento() {
    const l = el("div", "", "linha linha-pagamento"); l.setAttribute("role", "group");
    l.append(campo("Data do pagamento", "data", { placeholder: "10/03/2025", inputMode: "numeric" }), campo("Valor pago (R$)", "valor"), escolha("Abater de", "tipo", [["todos", "Todo o débito"], ...Object.entries(TIPOS)]),
      campo("Observação", "obs", { maxLength: 200, placeholder: "Alvará, guia ou recibo" }), remover(l, pagos, 0));
    pagos.append(l); numerar(); return l;
  }
  function novoPeriodo(d = {}) {
    const l = el("div", "", "linha linha-periodo"); l.setAttribute("role", "group");
    l.append(campo("De", "de", { value: d.de || "", placeholder: "01/01/2024", inputMode: "numeric" }), campo("Até", "ate", { value: d.ate || "", placeholder: "31/12/2024", inputMode: "numeric" }),
      escolha("Correção", "correcao", OPCOES), campo("Correção (%)", "percCorrecao", { inputMode: "decimal" }), escolha("Juros", "juros", OPCOES), campo("Juros (%)", "percJuros", { inputMode: "decimal" }), remover(l, manuais, 1, novoPeriodo));
    pega(l, "correcao").value = d.correcao || ""; pega(l, "juros").value = d.juros || "";
    manuais.append(l); numerar(); mostrar(); return l;
  }
  function mostrar() {
    [...corpo.children].forEach(l => { pega(l, "inss").parentNode.hidden = v("baseJuros") !== "seminss"; });
    f.querySelectorAll("[data-se]").forEach(n => { const [c, x] = n.dataset.se.split("="); n.hidden = v(c) !== x || n.dataset.pronto === "nao"; });
    [...manuais.children].forEach(l => [["correcao", "percCorrecao"], ["juros", "percJuros"]].forEach(([a, b]) => { pega(l, b).parentNode.hidden = !/^(mes|periodo)$/.test(pega(l, a).value); }));
  }
  const falha = (c, msg) => { if (c.hasAttribute("aria-invalid")) return; const p = el("span", msg, "erro"); p.id = "erro-" + Math.random().toString(36).slice(2); c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); c.after(p); };
  const limpar = () => { f.querySelectorAll("span.erro").forEach(n => n.remove()); f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); }); };
  const vazia = l => ["nome", "data", "valor", "juros"].every(k => !pega(l, k).value.trim());
  const dia = (c, msg) => { const d = lerData(c.value); if (d && d.dia) return d.dia; falha(c, msg || "Informe a data completa, como 10/05/2024."); return null; };

  function lerParcelas() {
    const linhas = [...corpo.children].filter(l => !vazia(l));
    if (!linhas.length) falha(pega(corpo.children[0], "valor"), "Informe ao menos uma parcela.");
    return linhas.map((l, i) => {
      const semData = !pega(l, "data").value.trim() && v2(l, "tipo") === "dano" && v("modo") === "auto" && v("ajuizada") === "sim", d = semData ? { dia: (lerData(v("ajuizamento")) || {}).dia || "2020-01-01" } : lerData(pega(l, "data").value), valor = numero(pega(l, "valor").value), si = v("baseJuros") === "seminss" ? pega(l, "inss").value.trim() : "", inss = !si ? 0 : cent(/%\s*$/.test(si) ? valor * percentual(si) / 100 : numero(si)), js = pega(l, "juros").value.trim(), juros = js ? numero(js) : 0;
      if (!d) falha(pega(l, "data"), "Use o mês, como 05/2024, ou a data, como 10/05/2024.");
      if (Number.isNaN(valor)) falha(pega(l, "valor"), "Informe o valor.");
      if (Number.isNaN(juros)) falha(pega(l, "juros"), "Informe só o valor em reais.");
      if (Number.isNaN(inss)) falha(pega(l, "inss"), "Informe o valor ou o percentual, como 9%.");
      else if (inss < 0 || (inss && inss > valor)) falha(pega(l, "inss"), "O INSS não pode ser maior que o valor da parcela.");
      return { nome: pega(l, "nome").value.trim() || `Parcela ${i + 1}`, tipo: v2(l, "tipo"), ...d, valor, juros, inss };
    });
  }
  function lerPagamentos(parcelas, fim) {
    return [...pagos.children].filter(l => ["data", "valor", "obs"].some(k => pega(l, k).value.trim())).map(l => {
      const g = { data: dia(pega(l, "data"), "Informe a data completa, como 10/03/2025."), valor: Math.abs(numero(pega(l, "valor").value)), tipo: v2(l, "tipo"), obs: pega(l, "obs").value.trim() };
      if (!(g.valor > 0)) falha(pega(l, "valor"), "Informe o valor pago.");
      if (g.data && fim && g.data > fim) falha(pega(l, "data"), "O pagamento é posterior à data final da conta.");
      else if (g.data && parcelas.every(p => p.mes || p.dia) && !parcelas.some(p => alcanca(g, p))) falha(pega(l, "tipo"), "Não há parcela desta verba vencida até a data do pagamento.");
      return g;
    });
  }
  function lerPeriodos() {
    const ps = [...manuais.children].map(l => {
      const p = { l, de: dia(pega(l, "de")), ate: dia(pega(l, "ate")), correcao: v2(l, "correcao"), juros: v2(l, "juros") };
      [["correcao", "percCorrecao"], ["juros", "percJuros"]].forEach(([a, b]) => { if (/^(mes|periodo)$/.test(p[a])) { p[b] = percentual(pega(l, b).value); if (Number.isNaN(p[b])) falha(pega(l, b), "Informe o percentual, como 0,5."); } });
      if (p.de && p.ate && p.ate < p.de) falha(pega(l, "ate"), "O fim precisa ser depois do início.");
      return p;
    }).sort((a, b) => (a.de || "") < (b.de || "") ? -1 : 1);
    ps.forEach((p, i) => { if (i && p.de && ps[i - 1].ate && p.de <= ps[i - 1].ate) falha(pega(p.l, "de"), "Este período começa antes do fim do anterior."); });
    return ps;
  }
  const v2 = (l, k) => pega(l, k).value;

  // Datas fora das tabelas só são aceitas quando o percentual é informado pela pessoa
  function conferirAlcance(parcelas, periodos, fim) {
    for (const q of periodos) for (const k of new Set([q.correcao, q.juros])) {
      if (!INDICES[k]) continue;
      const ini = parcelas.map(comeco).reduce(min), de = max(q.de, ini), ate = min(q.ate, fim); if (de > ate) continue;
      if ((k === q.correcao ? min(de, ini.slice(0, 7) + "-01") : de) < INDICES[k].inicio + "-01") return `A tabela de ${NOMES[k]} desta página começa em ${INDICES[k].inicio.split("-").reverse().join("/")}. Para datas anteriores, use o modo manual com percentual informado.`;
      if (nMes(ate) > nMes(ultimo(k)) + FOLGA) return `Não há ${NOMES[k]} publicado para a data final. O último índice é de ${ultimo(k).split("-").reverse().join("/")}.`;
    }
    return "";
  }

  const lista = (titulo, itens, nota) => {
    const s = el("section"); s.append(el("h3", titulo)); if (nota) s.append(el("p", nota));
    const dl = el("dl", "", "contas");
    itens.forEach(i => { const d = el("div", "", i.classe), dt = el("dt", i.nome); (i.contas || []).forEach(c => dt.append(el("small", c))); d.append(dt, el("dd", i.valor)); dl.append(d); });
    s.append(dl); return s;
  };
  const rotulo = (k, x) => !k ? "nenhum" : `${/^(mes|periodo)$/.test(k) ? "percentual informado" : NOMES[k]}, ${pct(x)}`;
  const intervalo = p => `${dataBR(p.de)} a ${dataBR(p.ate)}`;

  function rodar(focar) {
    limpar(); saida.replaceChildren(); saida.hidden = true; ultimoCalculo = null;
    const manual = v("modo") === "manual", fim = dia(f.elements.fim), aj = !manual && v("ajuizada") === "sim" ? dia(f.elements.ajuizamento) : null, parcelas = danoDesdeAcao(lerParcelas(), aj);
    const ps = manual ? lerPeriodos() : null, pagamentos = lerPagamentos(parcelas, fim);
    if (!f.querySelector("[aria-invalid]")) {
      const msg = conferirAlcance(parcelas, ps || criterio(aj, parcelas.map(comeco).reduce(min), fim), fim);
      if (msg) falha(msg.startsWith("Não há") ? f.elements.fim : pega([...corpo.children].find(l => !vazia(l)), "data"), msg);
    }
    const ruim = f.querySelector("[aria-invalid]"); if (ruim) { if (focar) ruim.focus(); return; }
    const r = calcular({ parcelas, fim, ajuizamento: aj, manual: ps, proprio: v("inicioCorrecao") === "proprio", composto: manual && v("soma") === "composto", zerar: v("negativas") === "zerar", semInss: v("baseJuros") === "seminss", pagamentos, proporcional: v("ordem") === "proporcional" });
    ultimoCalculo = r; saida.hidden = false;
    const topo = el("div", "", "total"), h = el("h2", `Valor atualizado até ${dataBR(fim)}, estimado`); h.tabIndex = -1;
    topo.append(h, el("p", reais(r.total), "valor"), el("p", `${reais(r.correcao)} de correção e ${reais(r.acrescido)} de juros acrescentados.${r.abatido ? ` ${reais(r.abatido)} de pagamentos abatidos.` : ""}`));
    saida.append(topo);
    const resumo = [{ nome: "Valor informado", valor: reais(r.principal) }];
    if (r.jurosAntes) resumo.push({ nome: "Juros já somados antes", valor: reais(r.jurosAntes) });
    resumo.push({ nome: "Correção monetária", valor: reais(r.correcao) }, { nome: "Juros", valor: reais(r.acrescido) }, ...(r.pagamentos.length ? [{ nome: "Pagamentos abatidos", valor: reais(-r.abatido) }] : []), { nome: r.pagamentos.length ? "Saldo atualizado" : "Total atualizado", valor: reais(r.total), classe: "soma" });
    saida.append(lista("Resumo", resumo));
    if (r.pagamentos.length) saida.append(lista("Pagamentos", r.pagamentos.map(g => ({ nome: `${dataBR(g.data)}, ${g.tipo === "todos" ? "todo o débito" : TIPOS[g.tipo]}${g.obs ? `: ${g.obs}` : ""}`, valor: reais(g.valor),
      contas: [`Saldo na data: ${reais(g.antes)}`, `Abatido dos juros: ${reais(g.nosJuros)}. Do principal: ${reais(g.noPrincipal)}`, `Saldo depois do pagamento: ${reais(g.depois)}`] })), "O saldo é o das verbas que o pagamento alcança. Depois de cada data, correção e juros incidem só sobre o que restou."));
    saida.append(lista("Conta de cada parcela", r.itens.map(i => ({ nome: `${i.nome} (${i.desdeAcao ? "desde o ajuizamento" : i.mes ? i.mes.split("-").reverse().join("/") : dataBR(i.dia)})`, valor: reais(i.total),
      contas: i.abatido ? [`Valor original: ${reais(i.valor)}${i.juros ? `, mais ${reais(i.juros)} de juros anteriores` : ""}`, `Correção: ${reais(i.correcao)}. Juros${i.rende < 1 ? ", sem o INSS na base" : ""}: ${reais(i.acrescido)}`, `Pagamentos abatidos: ${reais(i.abatido)}`, `Saldo do principal: ${reais(i.corrigido)}. Saldo dos juros: ${reais(cent(i.anteriores + i.jurosNovos))}`] : [`Corrigido: ${reais(i.valor)} × ${fat(i.fator)} = ${reais(i.corrigido)}`, `Juros: ${pct(i.taxaJuros)}${i.rende < 1 ? ` sobre ${reais(cent(i.corrigido * i.rende))}, sem o INSS,` : ""} = ${reais(i.jurosNovos)}`].concat(i.juros ? [`Juros já somados: ${reais(i.juros)} × ${fat(i.fator)} = ${reais(i.anteriores)}`] : []) }))));
    const antiga = r.itens.reduce((a, b) => b.inicio < a.inicio ? b : a), s = el("section");
    s.append(el("h3", "Índices de cada período"), el("p", `Acumulados da parcela mais antiga, ${antiga.nome}.`));
    const t = el("table"), th = el("tr"); ["Período", "Correção", "Juros"].forEach(x => th.append(el("th", x))); const tb = el("tbody"), hd = el("thead"); hd.append(th);
    antiga.passos.forEach(p => { const tr = el("tr"); [intervalo(p), rotulo(p.correcao, p.c), rotulo(p.juros, p.x)].forEach(x => tr.append(el("td", x))); tb.append(tr); });
    t.append(hd, tb); s.append(t);
    const b = el("button", "Baixar memória de cálculo", "botao botao-escuro"); b.type = "button"; b.addEventListener("click", baixar); s.append(b); saida.append(s);
    { const a = el("section"), ul = el("ul"); a.append(el("h3", "Pontos de atenção")); [...r.avisos, "O resultado pode ser diferente do PJe-Calc, principalmente nos juros. Antes de usar o valor em um processo, confira no PJe-Calc."].forEach(x => ul.append(el("li", x))); a.append(ul); saida.append(a); }
    if (focar) h.focus();
  }
  function baixar() {
    const n = (x, c) => x.toLocaleString("pt-BR", { useGrouping: false, minimumFractionDigits: c, maximumFractionDigits: c });
    const t = s => { s = String(s); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
    const pg = ultimoCalculo.pagamentos, ci = ultimoCalculo.itens.some(i => i.rende < 1), L = [["Parcela", "Verba", "Mês ou data", "Valor", ...(ci ? ["INSS fora da base dos juros"] : []), "De", "Até", "Correção", "Correção %", "Juros", "Juros %", "Fator final", "Juros % total", ...(pg.length ? ["Pagamentos abatidos", "Saldo do principal", "Saldo dos juros anteriores", "Saldo dos juros", "Saldo total"] : ["Corrigido", "Juros anteriores corrigidos", "Juros", "Total"])].map(t).join(";")];
    ultimoCalculo.itens.forEach(i => (i.passos.length ? i.passos : [null]).forEach((p, k) => L.push([t(i.nome), t(TIPOS[i.tipo]), t(i.desdeAcao ? "Desde o ajuizamento" : i.mes ? i.mes.split("-").reverse().join("/") : dataBR(i.dia)), k ? "" : n(i.valor, 2), ...(ci ? [k ? "" : n(i.inss || 0, 2)] : []),
      ...(p ? [dataBR(p.de), dataBR(p.ate), t(p.correcao ? NOMES[p.correcao] || "Informado" : "Nenhuma"), n(p.c * 100, 6), t(p.juros ? NOMES[p.juros] || "Informado" : "Nenhum"), n(p.x * 100, 6)] : ["", "", "", "", "", ""]),
      ...(k ? Array(pg.length ? 7 : 6).fill("") : [n(i.fator, 8), n(i.taxaJuros * 100, 6), ...(pg.length ? [n(i.abatido, 2)] : []), n(i.corrigido, 2), n(i.anteriores, 2), n(i.jurosNovos, 2), n(i.total, 2)])].join(";"))));
    L.push([t("Total"), "", "", n(ultimoCalculo.principal, 2), ...(ci ? [""] : []), "", "", "", "", "", "", "", "", ...(pg.length ? [n(ultimoCalculo.abatido, 2)] : []), n(ultimoCalculo.corrigido, 2), n(ultimoCalculo.anteriores, 2), n(ultimoCalculo.jurosNovos, 2), n(ultimoCalculo.total, 2)].join(";"));
    if (pg.length) L.push("", ["Data do pagamento", "Abatido de", "Observação", "Valor pago", "Saldo na data", "Abatido dos juros", "Abatido do principal", "Saldo depois"].map(t).join(";"),
      ...pg.map(g => [dataBR(g.data), t(g.tipo === "todos" ? "Todo o débito" : TIPOS[g.tipo]), t(g.obs), ...[g.valor, g.antes, g.nosJuros, g.noPrincipal, g.depois].map(x => n(x, 2))].join(";")));
    const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + L.join("\r\n")], { type: "text/csv" })); a.download = "memoria-de-calculo.csv";
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  }
  const refazer = () => { if (calculou) rodar(false); };

  let pjc = null;
  const ditoPjc = (msg, erro) => { $("recado-pjc").className = erro ? "erro" : ""; $("recado-pjc").textContent = msg; };
  const nomeIndice = s => ({ TAXA_LEGAL: "taxa legal", IPCA: "IPCA", IPCAE: "IPCA-E", IPCA_E: "IPCA-E", TR: "TR" })[s] || s.toLowerCase().replace(/_/g, " ");
  function usarPjc() {
    const s = v("origem") === "saldo" ? pjc.saldo : null, n = x => x.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    corpo.replaceChildren();
    if (s) {
      novaParcela({ nome: "Principal", data: dataBR(s.data), valor: n(s.principal), juros: s.juros ? n(s.juros) : "" });
      if (s.fgts || s.jurosFgts) novaParcela({ nome: "FGTS", data: dataBR(s.data), valor: n(s.fgts), juros: s.jurosFgts ? n(s.jurosFgts) : "" });
    } else pjc.verbas.forEach(p => novaParcela({ nome: p.nome, data: p.mes ? p.mes.split("-").reverse().join("/") : dataBR(p.dia), valor: n(p.valor) }));
    if (pjc.ajuizamento) { f.elements.ajuizada.value = "sim"; f.elements.ajuizamento.value = dataBR(pjc.ajuizamento); }
    const m = [s ? `Saldo em ${dataBR(s.data)}: ${reais(s.total)}.` : `Parcelas lidas: ${pjc.verbas.length}.`];
    if (s && Math.abs(s.total - s.arquivo) > Math.max(1, Math.abs(s.arquivo) * .001)) m.push(`O total que consta no arquivo é ${reais(s.arquivo)}. A diferença pode ser de multas ou de outros créditos, que não são lidos.`);
    if (!s && pjc.fora) m.push(`Fora da leitura, por não integrarem o principal no arquivo: ${pjc.fora}.`);
    if (!s && pjc.semLer) m.push(`Não foi possível ler ${pjc.semLer} verba(s) do arquivo. Compare com o relatório do PJe-Calc e lance o que faltar.`);
    if (!s) m.push("O FGTS e os pagamentos já feitos não são lidos nesta opção. Lance os pagamentos na parte própria.");
    if (pjc.indice || pjc.juros) m.push(`Critério usado no arquivo: ${[pjc.indice, pjc.juros].filter(Boolean).map(nomeIndice).join(" e ")}.`);
    ditoPjc(m.concat("Confira tudo antes de atualizar.").join(" ")); mostrar(); refazer();
  }
  $("pjc").addEventListener("change", async ev => {
    const a = ev.target.files[0]; ev.target.value = ""; if (!a) return;
    try {
      const b = await abrirZip(await a.arrayBuffer()), cod = (/encoding=["']([\w-]+)/.exec(new TextDecoder("latin1").decode(b.subarray(0, 200))) || [])[1] || "utf-8";
      const x = lerPjc(new DOMParser().parseFromString(new TextDecoder(cod).decode(b), "application/xml").documentElement);
      if (!x) throw new Error("conteudo");
      pjc = x; const o = f.elements.origem; o.replaceChildren();
      if (x.saldo) o.add(new Option("Saldo da última atualização", "saldo")); if (x.verbas.length) o.add(new Option("Verbas originais, desde o vencimento", "verbas"));
      $("escolha-origem").dataset.pronto = "sim"; usarPjc();
    } catch (e) { ditoPjc("Não foi possível ler este arquivo. Exporte o cálculo de novo no PJe-Calc ou preencha as parcelas abaixo.", true); }
  });
  f.elements.origem.addEventListener("change", ev => { ev.stopPropagation(); usarPjc(); });

  $("mais-parcela").addEventListener("click", () => pega(novaParcela(), "nome").focus());
  $("mais-pagamento").addEventListener("click", () => pega(novoPagamento(), "data").focus());
  $("mais-periodo").addEventListener("click", () => {
    const u = lerData(pega(manuais.lastElementChild, "ate").value);
    pega(novoPeriodo(u && u.dia ? { de: dataBR(soma(u.dia, 1)) } : {}), "de").focus();
  });
  $("copiar").addEventListener("click", () => {
    const recado = $("recado"), fim = lerData(v("fim")), aj = v("ajuizada") === "sim" ? lerData(v("ajuizamento")) : null;
    const ds = [...corpo.children].map(l => lerData(pega(l, "data").value)).filter(Boolean);
    if (!fim || !fim.dia || !ds.length || (v("ajuizada") === "sim" && !(aj && aj.dia))) { recado.className = "erro"; recado.textContent = "Preencha antes as datas das parcelas, a data final e a do ajuizamento."; return; }
    const ini = ds.map(comeco).reduce(min);
    recado.className = ""; recado.textContent = "";
    if (ini > fim.dia) { recado.className = "erro"; recado.textContent = "As parcelas são posteriores à data final."; return; }
    manuais.replaceChildren(); criterio(aj && aj.dia, ini, fim.dia).forEach(p => novoPeriodo({ ...p, de: dataBR(p.de), ate: dataBR(p.ate) }));
    recado.textContent = "Períodos preenchidos. Altere o que for diferente no seu caso."; refazer();
  });
  corpo.addEventListener("paste", ev => {
    const txt = ev.clipboardData.getData("text"); if (!/[\t\n]/.test(txt.trim())) return;
    ev.preventDefault();
    const linhas = txt.replace(/\r/g, "").split("\n").filter(x => x.trim()).map(x => x.split("\t").map(c => c.trim()));
    let l = ev.target.closest(".linha"), colunas = ["nome", "data", "valor", "juros"];
    const de = colunas.indexOf(ev.target.dataset.c);
    linhas.forEach((c, i) => { if (i) l = l.nextElementSibling || novaParcela(); c.forEach((x, k) => { const n = colunas[de + k]; if (n) pega(l, n).value = x; }); if (!de) pega(l, "tipo").value = tipoPeloNome(c[0]); });
    refazer();
  });
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  f.addEventListener("change", ev => {
    const c = ev.target.dataset.c;
    if (c === "nome") { const s = pega(ev.target.closest(".linha"), "tipo"); if (s.value === "principal") s.value = tipoPeloNome(ev.target.value); }
    if ((c === "valor" || c === "juros") && ev.target.tagName === "INPUT" && ev.target.value.trim()) { const n = numero(ev.target.value); if (!Number.isNaN(n)) ev.target.value = n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    if (/^(data|de|ate)$/.test(c) || /^(fim|ajuizamento)$/.test(ev.target.name)) { const d = lerData(ev.target.value); if (d) ev.target.value = d.dia ? dataBR(d.dia) : d.mes.split("-").reverse().join("/"); }
    mostrar(); refazer();
  });
  const h = new Date(), hoje = `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
  f.elements.fim.value = dataBR(min(hoje, fimMes(["ipcae", "ipca", "selic", "tr", "legal"].map(ultimo).reduce(min))));
  $("ultimos").textContent = `Tabelas conferidas em ${CONFERIDO}. Últimos índices: ${Object.keys(INDICES).map(k => `${NOMES[k]} de ${ultimo(k).split("-").reverse().join("/")}`).join(", ")}.`;
  novaParcela(); novoPeriodo(); mostrar();
}
