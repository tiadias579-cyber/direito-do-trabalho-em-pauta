/* Liquidação da petição inicial. Tudo roda no navegador: nada é enviado nem gravado.
   Para mudar a lei ou o salário mínimo, alterar REGRAS e MINIMO. Para incluir pedido, acrescentar uma linha em PEDIDOS. */
const DIA = 864e5, utc = (a, m, d) => Date.UTC(a, m - 1, d);
// limite: horas semanais. sexto: reflexo no DSR de 1/6 (Portaria MTE 2.041/2026). repercute: Tema 9 do TST, desde 20/03/2023
const REGRAS = [
  { inicio: utc(1990, 1, 1), limite: 44, sexto: false, repercute: false },
  { inicio: utc(2023, 3, 20), limite: 44, sexto: false, repercute: true },
  { inicio: utc(2026, 12, 16), limite: 42, sexto: true, repercute: true },
  { inicio: utc(2027, 12, 16), limite: 40, sexto: true, repercute: true }
];
const MINIMO = [[utc(2027, 1, 1), 1743], [utc(2026, 1, 1), 1621]]; // do mais novo para o mais antigo

const c2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const reais = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = v => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const dataBR = t => new Date(t).toLocaleDateString("pt-BR", { timeZone: "UTC" });
const minimoEm = t => (MINIMO.find(([d]) => t >= d) || MINIMO[MINIMO.length - 1])[1];
function lerData(s) {
  const m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/.exec(s.trim()) || /^(\d{2})(\d{2})(\d{4})$/.exec(s.trim()); if (!m) return NaN;
  const t = utc(+m[3], +m[2], +m[1]), d = new Date(t); return d.getUTCDate() === +m[1] && d.getUTCMonth() === m[2] - 1 ? t : NaN;
}
function somaMeses(t, n) {
  const d = new Date(t), a = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)), u = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)).getUTCDate();
  return Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), Math.min(d.getUTCDate(), u));
}
function completos(a, x) { const p = new Date(a), q = new Date(x); let n = (q.getUTCFullYear() - p.getUTCFullYear()) * 12 + q.getUTCMonth() - p.getUTCMonth(); while (n > 0 && somaMeses(a, n) > x) n--; return Math.max(0, n); }
const meses = (a, x) => { if (x <= a) return 0; const n = completos(a, x); return n + Math.min(1, (x - somaMeses(a, n)) / DIA / 30); };
const avosFerias = (a, x) => { const n = completos(a, x); return n + ((x - somaMeses(a, n)) / DIA > 14 ? 1 : 0); };
function avos13(a, x, ano) { let n = 0; for (let m = 1; m <= 12; m++) if ((Math.min(x, utc(ano, m + 1, 1)) - Math.max(a, utc(ano, m, 1))) / DIA >= 15) n++; return n; }
// lugar: { uf, cidade }, de assets/feriados.js. Sem estado, só os feriados nacionais
const TABELA_FERIADOS = typeof FERIADOS !== "undefined" ? FERIADOS : require("./feriados.js");
const feriados = (a, lugar) => TABELA_FERIADOS.datas(a, lugar && lugar.uf, lugar && lugar.cidade);
function fatorDsr(s, lugar) {
  if (s.sexto) return 1 / 6; let u = 0, r = 0;
  for (let t = s.de; t < s.x; t += DIA) { const d = new Date(t); if (d.getUTCDay() === 0 || feriados(d.getUTCFullYear(), lugar).has(t)) r++; else u++; }
  return u ? r / u : 0;
}

/* Horas pelos horários. Um dia é { en, sa, int } em minutos; o intervalo fica no meio da jornada.
   jornada: { escala, dias: [domingo a sábado, null na folga], dia (escalas em ciclo), feriados, limiteDia }.
   Com mais de um horário no contrato, jornada é { epocas: [jornada com "de", a data em que começou] }.
   Mesmos critérios da calculadora de horas extras: é extra o que passa do limite do dia ou, sem repetir, da semana. */
const CICLOS = { "12x36": [1, 2], "5x1": [5, 6], "4x2": [4, 6], "6x2": [6, 8] };
const regraEm = t => REGRAS.reduce((a, r) => r.inicio <= t ? r : a, REGRAS[0]), peso = n => n ? 8 / 7 : 1;
// Mesma regra da calculadora de horas extras: 8h, ou 12h na 12x36, salvo a opção "8h24", "8h48" ou um limite em minutos
const limiteDiario = (escala, semanal, limite, opcao) => typeof opcao === "number" && opcao ? opcao : escala === "12x36" ? 720 : limite === 44 && opcao === "8h48" ? 528
  : limite === 42 && (opcao === "8h24" || opcao === "8h48") ? 504 : semanal === limite ? 480 : Math.min(480, semanal * (escala === "5x2" ? 12 : 10));
function minutosDe(d, doze) {
  const fim = d.sa <= d.en ? d.sa + 1440 : d.sa, corta = d.en + Math.floor((fim - d.en - d.int) / 2), l = [];
  // Jornada que cobre toda a noite e continua depois das 5h: Súmula 60, II, do TST, fora da 12x36
  const prorroga = !doze && d.en <= 1320 && d.en > 300 && fim > 1740;
  for (let x = d.en; x < fim; x++) { if (x >= corta && x < corta + d.int) continue; const h = x % 1440; l.push(h >= 1320 || h < 300 || (prorroga && x >= 1740)); }
  return { l, fim, total: l.reduce((a, n) => a + peso(n), 0) };
}
function apurarJornada(j, s, semanais, lugar) {
  const ciclo = CICLOS[j.escala], doze = j.escala === "12x36", q = { d: 0, n: 0, cd: 0, cn: 0, noite: 0, dobra: 0, intra: 0, inter: 0, dias: 0 }, prontos = new Map();
  const pronto = d => { if (!prontos.has(d)) prontos.set(d, minutosDe(d, doze)); return prontos.get(d); };
  // Dias que deveriam ser de repouso: um por semana até 15/12/2026 e dois depois. Domingo primeiro, depois sábado
  const dobras = limite => { if (ciclo) return []; const usados = [0, 6, 5, 4, 3, 2, 1].filter(k => j.dias[k]); return usados.slice(0, Math.max(0, (limite < 44 ? 2 : 1) - (7 - usados.length))); };
  const emDobro = { 44: dobras(44), 42: dobras(42), 40: dobras(40) };
  let acum = 0, tetoSemana = 0, anterior = -Infinity;
  for (let t = s.de - (new Date(s.de).getUTCDay() + 6) % 7 * DIA; t < s.x; t += DIA) {
    const dow = new Date(t).getUTCDay(), { limite } = regraEm(t), semanal = Math.min(limite, semanais), n = t / DIA;
    if (dow === 1) { acum = 0; tetoSemana = semanal * 60; }
    const d = ciclo ? (n % ciclo[1] < ciclo[0] ? j.dia : null) : j.dias[dow], feriado = !doze && feriados(new Date(t).getUTCFullYear(), lugar).has(t);
    if (!d || (feriado && !j.feriados)) continue;
    const { l, fim, total } = pronto(d), vale = t >= s.de, falta = 660 - (n * 1440 + d.en - anterior); anterior = n * 1440 + fim;
    if (vale) {
      q.dias++; if (falta > 0) q.inter += Math.min(660, falta);
      q.intra += Math.max(0, (l.length > 360 ? 60 : l.length > 240 ? 15 : 0) - d.int); l.forEach(x => { if (x) q.noite++; });
    }
    if (feriado || emDobro[limite].includes(dow)) { if (vale) q.dobra += l.length; continue; }
    const teto = limiteDiario(j.escala, semanal, limite, j.limiteDia), tolera = total - teto <= 10.01; // CLT, art. 58, § 1º
    let doDia = 0;
    for (const x of l) {
      if (doDia + peso(x) > teto + .01 && tolera) break;
      const passaDia = doDia + peso(x) > teto + .01, passaSemana = !doze && acum + peso(x) > tetoSemana + .01;
      if (passaSemana || (passaDia && (doze || !j.soAdicional))) { if (vale) q[x ? "n" : "d"]++; }
      // Compensação irregular: dentro do limite da semana, só o adicional (CLT, art. 59-B, e Tema 19 do TST)
      else if (passaDia) { acum += peso(x); if (vale) q[x ? "cn" : "cd"]++; }
      else { doDia += peso(x); if (!doze) acum += peso(x); }
    }
  }
  for (const k of ["d", "n", "cd", "cn", "noite", "dobra", "intra", "inter"]) q[k] /= 60;
  return q;
}
// Pedidos de jornada que saem dos horários: o que somar, em horas da hora normal
const PELOS_HORARIOS = {
  extras: { nome: "horas extras", qtd: q => q.d + q.n * 8 / 7, valor: (q, v, c) => (q.d + q.n * 8 / 7 * (1 + c.adNoturno / 100)) * (1 + v.a / 100) + (q.cd + q.cn * 8 / 7 * (1 + c.adNoturno / 100)) * v.a / 100, fator: v => 1 + v.a / 100 },
  comp: { nome: "horas só com o adicional", qtd: q => q.cd + q.cn * 8 / 7 },
  intra: { nome: "intervalo para refeição não concedido", qtd: q => q.intra, valor: (q, v) => q.intra * (1 + v.a / 100), fator: v => 1 + v.a / 100 },
  inter: { nome: "horas que faltaram entre jornadas", qtd: q => q.inter, valor: (q, v) => q.inter * (1 + v.a / 100), fator: v => 1 + v.a / 100 },
  repouso: { nome: "trabalho em dia de repouso ou feriado", qtd: q => q.dobra, valor: q => q.dobra * 2, fator: () => 2 },
  // A noturna que também é extra já leva o adicional dentro do pedido de horas extras (OJ 97 da SDI-1)
  noturno: { nome: "horas noturnas", qtd: (q, c) => (q.noite - (c.comExtras ? q.n : 0)) * 8 / 7, valor: (q, v, c) => (q.noite - (c.comExtras ? q.n : 0)) * 8 / 7 * v.a / 100, fator: v => v.a / 100 }
};
function pelosHorarios(c, id, v, reflexo) {
  const p = c.periodo(v.m), k = PELOS_HORARIOS[id]; let h = 0, not = 0, comp = 0;
  const partes = p.segs.map(s => { const q = c.apurar(s); h += k.qtd(q, c); not += q.n * 8 / 7; if (id === "extras") comp += PELOS_HORARIOS.comp.qtd(q); return { s, valor: k.valor(q, v, c) * c.hora(s) }; });
  const extra = id === "extras" && not ? `. Delas, ${num(not / p.meses)} h por mês são noturnas e levam também o adicional noturno de ${num(c.adNoturno)}%` : id === "noturno" ? ", já com a hora reduzida" : "";
  if (comp && h < .01) return { partes, conta: `${num(comp / p.meses)} h por mês, em média, pelos horários × ${num(p.meses)} meses × hora de ${c.horas(p)} × ${num(v.a)}%, só o adicional`, reflexo, p };
  return { partes, vazio: h < .01, conta: `${num(h / p.meses)} h por mês, em média, pelos horários × ${num(p.meses)} meses × hora de ${c.horas(p)} × ${num(k.fator(v))}${extra}${comp ? `. Mais ${num(comp / p.meses)} h por mês só com o adicional de ${num(v.a)}%` : ""}`, reflexo, p };
}

/* Campos: [nome, rótulo, tipo, padrão, ajuda]. Tipos: r reais, n número, m meses (em branco usa todo o período), ou lista de opções.
   calc recebe o caso (c) e os valores (v) e devolve { valor, conta, reflexo }.
   reflexo: "variavel" (com DSR), "mensal" (sem DSR), "gorjeta", "fgts" (só FGTS e multa) ou nada (indenizatória). */
const M = ["m", "Meses", "m", "", "Em branco, usa todo o período não prescrito."];
const mensal = (id, nome, rotulo, reflexo, ajuda, extra) => ({ id, nome, campos: [["v", rotulo, "r", "", ajuda], M], calc: (c, v) => { const p = c.periodo(v.m); return { partes: p.segs.map(s => ({ s, valor: v.v * s.meses })), conta: `${reais(v.v)} × ${num(p.meses)} meses`, reflexo, p }; }, ...extra });
const horas = (id, nome, fator, reflexo, extra = {}) => ({ id, nome, campos: [["h", "Horas por mês", "n", "", extra.ajuda], ...(extra.campos || []), M], semReflexo: extra.semReflexo, nota: extra.nota,
  calc: (c, v) => { if (c.apurar && PELOS_HORARIOS[id]) return pelosHorarios(c, id, v, reflexo); const p = c.periodo(v.m), f = fator(v); return { partes: p.segs.map(s => ({ s, valor: v.h * s.meses * c.hora(s) * f })), conta: `${num(v.h)} h por mês × ${num(p.meses)} meses × hora de ${c.horas(p)} × ${num(f)}`, reflexo, p }; } });
const unico = (id, nome, rotulo = "Valor (R$)", ajuda) => ({ id, nome, campos: [["v", rotulo, "r", "", ajuda]], calc: (c, v) => ({ valor: v.v, conta: "Valor informado" }) });
const adic50 = ["a", "Adicional (%)", "n", "50"];

const PEDIDOS = [
  { grupo: "Verbas do fim do contrato", itens: [
    { id: "saldo", nome: "Saldo de salário", fim: true, calc: c => { const d = c.diasSaldo; return { valor: c.sal / 30 * d, conta: `${d} dias × ${reais(c.sal)} ÷ 30`, reflexo: "fgts" }; } },
    { id: "aviso", nome: "Aviso prévio indenizado", fim: true, quando: c => c.comAviso, porque: "O aviso prévio indenizado cabe na dispensa sem justa causa, na rescisão indireta e no acordo.", calc: c => ({ valor: c.sal / 30 * c.diasAviso / (c.tipo === "acordo" ? 2 : 1), conta: `${c.diasAviso} dias × ${reais(c.sal)} ÷ 30${c.tipo === "acordo" ? " ÷ 2" : ""}`, reflexo: "fgtsAviso" }) },
    { id: "decimo", nome: "13º salário proporcional", fim: true, quando: c => c.tipo !== "justacausa", porque: "Na dispensa por justa causa não há 13º proporcional. Se o pedido for de reversão, escolha dispensa sem justa causa.", calc: c => ({ valor: c.sal / 12 * c.avos13, conta: `${c.avos13}/12 de ${reais(c.sal)}${c.proj ? ", com a projeção do aviso" : ""}`, reflexo: "fgts" }) },
    { id: "ferprop", nome: "Férias proporcionais com um terço", fim: true, quando: c => c.tipo !== "justacausa", porque: "Na dispensa por justa causa não há férias proporcionais. Se o pedido for de reversão, escolha dispensa sem justa causa.", calc: c => ({ valor: c.sal / 12 * c.avosFer * 4 / 3, conta: `${c.avosFer}/12 de ${reais(c.sal)}, mais um terço${c.proj ? ", com a projeção do aviso" : ""}` }) },
    { id: "fervenc", nome: "Férias vencidas com um terço", campos: [["q", "Períodos não pagos", "n", "1"]], calc: (c, v) => ({ valor: c.sal * v.q * 4 / 3, conta: `${num(v.q)} × ${reais(c.sal)}, mais um terço` }) },
    { id: "multafgts", nome: "Multa do FGTS sobre os depósitos do contrato", fim: true, quando: c => c.pct > 0, porque: "A multa do FGTS cabe na dispensa sem justa causa, na rescisão indireta e no acordo.", campos: [["v", "Saldo dos depósitos (R$)", "r?", "", "Em branco, estima 8% do salário por mês de contrato, com o 13º."]],
      calc: (c, v) => { const s = v.v || c.somaSal() * .08 * 13 / 12; return { valor: s * c.pct, conta: `${c.pct * 100}% de ${reais(c2(s))}${v.v ? "" : ", saldo estimado"}` }; } },
    { id: "m477", nome: "Multa do art. 477, § 8º, por atraso no pagamento", fim: true, campos: [["m", "Média por mês de horas extras, comissões e outras variáveis (R$)", "r?", "", "Some o que era pago com habitualidade. A multa inclui essas médias (Tema 142 do TST)."]],
      calc: (c, v) => ({ valor: c.sal + (v.m || 0), conta: v.m ? `Um salário: ${reais(c.sal)} + ${reais(v.m)} de média das parcelas variáveis (Tema 142 do TST)` : "Um salário, sem média de parcelas variáveis" }) },
    { id: "m467", nome: "Multa do art. 467, sobre verbas incontroversas", fim: true, depois: true, calc: (c, v, r) => { const b = c2(["saldo", "aviso", "decimo", "ferprop", "fervenc", "multafgts"].reduce((a, k) => a + (r[k] || 0), 0)); return { valor: b / 2, conta: `50% de ${reais(b)}, soma das verbas do fim do contrato marcadas` }; } },
    { id: "art479", nome: "Fim antecipado do contrato a prazo (art. 479)", fim: true, campos: [["d", "Dias que faltavam", "n", ""]], calc: (c, v) => ({ valor: c.sal / 30 * v.d / 2, conta: `Metade de ${num(v.d)} dias × ${reais(c.sal)} ÷ 30` }) },
    { id: "l7238", nome: "Indenização por dispensa nos 30 dias antes da data-base", fim: true, calc: c => ({ valor: c.sal, conta: "Um salário (Lei 7.238/1984, art. 9º)" }) },
    { id: "seguro", nome: "Indenização do seguro-desemprego não recebido", fim: true, campos: [["q", "Número de parcelas", "n", "", "De 3 a 5."], ["v", "Valor de cada parcela (R$)", "r", ""]], calc: (c, v) => ({ valor: v.q * v.v, conta: `${num(v.q)} × ${reais(v.v)}` }) },
    { id: "atrasados", nome: "Salários atrasados", campos: [["q", "Número de salários", "n", ""]], calc: (c, v) => ({ valor: c.sal * v.q, conta: `${num(v.q)} × ${reais(c.sal)}`, reflexo: "fgts" }) },
    { id: "dec_ant", nome: "13º salário de anos anteriores", campos: [["q", "Quantos", "n", "1"]], calc: (c, v) => ({ valor: c.sal * v.q, conta: `${num(v.q)} × ${reais(c.sal)}`, reflexo: "fgts" }) },
    { id: "dobra", nome: "Dobra das férias concedidas fora do prazo", campos: [["q", "Períodos", "n", "1"]], calc: (c, v) => ({ valor: c.sal * v.q * 4 / 3, conta: `${num(v.q)} × ${reais(c.sal)}, mais um terço, além do valor simples` }) }
  ] },
  { grupo: "Jornada de trabalho", itens: [
    horas("extras", "Horas extras", v => 1 + v.a / 100, "variavel", { campos: [adic50] }),
    { id: "intra", nome: "Intervalo para refeição não concedido", campos: [["t", "Minutos suprimidos por dia", "n", "60"], ["d", "Dias por mês", "n", "22"], adic50, M], calc: (c, v) => { if (c.apurar) return pelosHorarios(c, "intra", v); const p = c.periodo(v.m), h = v.t / 60 * v.d, f = 1 + v.a / 100; return { partes: p.segs.map(s => ({ s, valor: h * s.meses * c.hora(s) * f })), conta: `${num(h)} h por mês × ${num(p.meses)} meses × hora de ${c.horas(p)} × ${num(f)}`, p }; } },
    horas("inter", "Intervalo de 11 horas entre jornadas não respeitado", v => 1 + v.a / 100, "", { campos: [adic50], ajuda: "Só as horas que faltaram para completar as 11." }),
    horas("espec", "Intervalos especiais (câmara fria, amamentação, digitação)", v => 1 + v.a / 100, "variavel", { campos: [adic50] }),
    horas("repouso", "Domingos e feriados trabalhados, em dobro", () => 2, "mensal", { ajuda: "Sem folga compensatória." }),
    horas("noturno", "Adicional noturno", v => 8 / 7 * v.a / 100, "variavel", { campos: [["a", "Adicional (%)", "n", "20"]], ajuda: "Horas de relógio, entre 22h e 5h. A hora reduzida entra na conta." }),
    horas("sobreaviso", "Sobreaviso", () => 1 / 3, "variavel"),
    horas("prontidao", "Prontidão", () => 2 / 3, "variavel")
  ] },
  { grupo: "Adicionais", itens: [
    { id: "insal", nome: "Adicional de insalubridade", campos: [["g", "Grau", [["10", "Mínimo, 10%"], ["20", "Médio, 20%"], ["40", "Máximo, 40%"]]], ["b", "Base (R$)", "r?", "", "Em branco, usa o salário mínimo."], M], calc: (c, v) => { const p = c.periodo(v.m), b = v.b || c.minimo; return { partes: p.segs.map(s => ({ s, valor: b * v.g / 100 * s.meses })), conta: `${v.g}% de ${reais(b)} × ${num(p.meses)} meses`, reflexo: "mensal", p }; } },
    { id: "peric", nome: "Adicional de periculosidade", campos: [["b", "Salário-base (R$)", "r?", "", "Em branco, usa o salário mensal, sem as outras parcelas."], M], calc: (c, v) => { const p = c.periodo(v.m); return { partes: p.segs.map(s => ({ s, valor: (v.b || s.basico) * .3 * s.meses })), conta: `30% de ${v.b ? reais(v.b) : c.salarios(p, "basico")} × ${num(p.meses)} meses`, reflexo: "mensal", p }; } },
    { id: "transf", nome: "Adicional de transferência", campos: [["a", "Adicional (%)", "n", "25"], M], calc: (c, v) => { const p = c.periodo(v.m); return { partes: p.segs.map(s => ({ s, valor: s.sal * v.a / 100 * s.meses })), conta: `${num(v.a)}% de ${c.salarios(p, "sal")} × ${num(p.meses)} meses`, reflexo: "mensal", p }; } },
    mensal("outroad", "Outro adicional ou gratificação de norma coletiva", "Valor por mês (R$)", "mensal", "Tempo de serviço, quebra de caixa, função e outros.")
  ] },
  { grupo: "Salário e diferenças", itens: [
    mensal("equip", "Equiparação salarial", "Diferença por mês (R$)", "mensal"),
    mensal("desvio", "Desvio de função", "Diferença por mês (R$)", "mensal"),
    mensal("acumulo", "Acúmulo de função", "Acréscimo por mês (R$)", "mensal"),
    mensal("subst", "Salário de substituição", "Diferença por mês (R$)", "mensal"),
    mensal("piso", "Diferença de piso ou reajuste da categoria", "Diferença por mês (R$)", "mensal"),
    mensal("reducao", "Redução ilegal do salário", "Diferença por mês (R$)", "mensal"),
    mensal("comissao", "Comissões não pagas ou estornadas", "Valor por mês (R$)", "variavel"),
    mensal("porfora", "Salário pago por fora, só os reflexos", "Valor por mês (R$)", "mensal", "O valor já foi recebido. O pedido é da integração.", { soReflexo: true }),
    mensal("comfora", "Comissões pagas por fora, só os reflexos", "Valor por mês (R$)", "variavel", "", { soReflexo: true }),
    mensal("gorjeta", "Integração das gorjetas, só os reflexos", "Valor por mês (R$)", "gorjeta", "", { soReflexo: true })
  ] },
  { grupo: "FGTS e benefícios", itens: [
    { id: "fgts", nome: "FGTS não depositado", campos: [M], calc: (c, v) => { const p = c.periodo(v.m); return { valor: p.segs.reduce((a, s) => a + s.sal * s.meses, 0) * .08 * 13 / 12, conta: `8% de ${c.salarios(p, "sal")} × ${num(p.meses)} meses, com o 13º`, reflexo: "multa" }; } },
    { id: "vt", nome: "Vale-transporte não fornecido", campos: [["v", "Gasto por dia (R$)", "r", ""], ["d", "Dias por mês", "n", "22"], M], calc: (c, v) => { const p = c.periodo(v.m); return { valor: p.segs.reduce((a, s) => a + Math.max(0, v.v * v.d - s.basico * .06) * s.meses, 0), conta: `(${reais(v.v)} × ${num(v.d)} dias − 6% do salário) × ${num(p.meses)} meses` }; } },
    mensal("vr", "Vale-refeição ou vale-alimentação", "Valor por mês (R$)", ""),
    mensal("cesta", "Cesta básica", "Valor por mês (R$)", ""),
    mensal("saude", "Plano de saúde", "Valor por mês (R$)", ""),
    mensal("familia", "Salário-família", "Valor por mês (R$)", ""),
    unico("plr", "Participação nos lucros (PLR)"),
    { id: "convenc", nome: "Multa por descumprimento de norma coletiva", campos: [["v", "Valor da multa (R$)", "r", ""], ["q", "Quantas", "n", "1"]], calc: (c, v) => ({ valor: v.v * v.q, conta: `${num(v.q)} × ${reais(v.v)}` }) },
    unico("descontos", "Devolução de descontos indevidos"),
    mensal("reemb", "Reembolso de despesas do trabalho", "Valor por mês (R$)", "", "Veículo, celular, uniforme, ferramentas, trabalho em casa.")
  ] },
  { grupo: "Estabilidade e discriminação", itens: [
    { id: "estab", nome: "Indenização do período de estabilidade", campos: [["t", "Motivo", [["gestante", "Gestante"], ["acidente", "Acidente ou doença do trabalho"], ["cipa", "Membro da CIPA"], ["sindical", "Dirigente sindical"], ["norma", "Norma coletiva ou outro"]]], ["q", "Meses que faltavam", "n", "", "Da dispensa ao fim da estabilidade."]], calc: (c, v) => ({ valor: c.sal * v.q, conta: `${num(v.q)} meses × ${reais(c.sal)}`, reflexo: "estab" }) },
    { id: "discr", nome: "Dispensa discriminatória, remuneração em dobro", campos: [["q", "Meses de afastamento", "n", "", "Da dispensa até a data estimada da sentença."]], calc: (c, v) => ({ valor: c.sal * v.q * 2, conta: `${num(v.q)} meses × ${reais(c.sal)} × 2` }) }
  ] },
  { grupo: "Indenizações", itens: [
    unico("moral", "Dano moral", "Valor (R$)", "O art. 223-G da CLT serve de orientação ao juiz, não de teto."),
    unico("assediom", "Dano moral por assédio moral"), unico("assedios", "Dano moral por assédio sexual"), unico("acidente", "Dano moral por acidente ou doença do trabalho"),
    unico("estetico", "Dano estético"), unico("existencial", "Dano existencial"), unico("ricochete", "Dano moral de familiares"),
    unico("medicas", "Despesas médicas e de tratamento"), unico("cessantes", "Lucros cessantes"), unico("chance", "Perda de uma chance"),
    { id: "pensao", nome: "Pensão por redução da capacidade", campos: [["a", "Redução da capacidade (%)", "n", ""], ["q", "Meses de pensão", "n", "", "Até a idade ou a expectativa de vida pedida."], ["d", "Desconto pela parcela única (%)", "n", "0"]], calc: (c, v) => ({ valor: c.sal * v.a / 100 * v.q * 13 / 12 * (1 - v.d / 100), conta: `${num(v.a)}% de ${reais(c.sal)} × ${num(v.q)} meses, com o 13º${v.d ? `, menos ${num(v.d)}%` : ""}` }) }
  ] },
  { grupo: "Outros pedidos com valor", itens: [1, 2, 3].map(i => ({ id: "outro" + i, nome: `Outro pedido ${i}`, campos: [["x", "Nome do pedido", "t", ""], ["v", "Valor (R$)", "r", ""]], calc: (c, v) => ({ valor: v.v, conta: "Valor informado", nome: v.x }) })) }
];
// Parte já paga pela empresa: sai do pedido antes dos reflexos, sobre o total do período (OJ 415 da SDI-1 do TST)
const COM_PAGO = "saldo aviso decimo ferprop fervenc multafgts atrasados dec_ant dobra extras intra inter espec repouso noturno sobreaviso prontidao insal peric transf outroad comissao fgts vt vr cesta saude familia".split(" ");
PEDIDOS.forEach(g => g.itens.forEach(p => { if (COM_PAGO.includes(p.id)) p.campos = [...(p.campos || []), ["pago", "Valor já recebido (R$)", "r?", "", "Se a empresa pagou só uma parte. Some tudo o que recebeu no período."]]; }));
const SEM_VALOR = ["Reconhecimento do vínculo de emprego", "Anotação ou retificação da carteira de trabalho", "Reversão da justa causa", "Rescisão indireta do contrato", "Nulidade do pedido de demissão", "Reintegração no emprego", "Entrega das guias do FGTS e do seguro-desemprego", "Entrega ou retificação do PPP", "Unicidade contratual", "Reconhecimento de grupo econômico", "Responsabilidade subsidiária ou solidária", "Nulidade do banco de horas ou da compensação", "Restabelecimento do plano de saúde", "Tutela de urgência", "Justiça gratuita", "Exibição de documentos", "Juros e correção monetária"];

function caso(e) {
  const erros = [], falta = (k, m) => erros.push([k, m]);
  if (!(e.salario > 0)) falta("salario", "Informe o salário mensal bruto.");
  if (Number.isNaN(e.admissao)) falta("admissao", "Informe a data completa, como 10/05/2024.");
  if (Number.isNaN(e.ajuizamento)) falta("ajuizamento", "Informe a data completa, como 10/05/2024.");
  const ativo = e.tipo === "andamento";
  if (!ativo && Number.isNaN(e.saida)) falta("saida", "Informe a data completa, como 10/05/2024.");
  if (!(e.semanais > 0 && e.semanais <= 44)) falta("semanais", "Informe as horas por semana, até 44.");
  if (erros.length) return { erros };
  const fim = ativo ? e.ajuizamento : e.saida, antes = [...(e.anteriores || [])].sort((a, b) => a.ate - b.ate);
  antes.forEach((s, i) => {
    if (!(s.salario > 0)) falta(`sal${s.k}_v`, "Informe o salário.");
    if (Number.isNaN(s.ate)) falta(`sal${s.k}_ate`, "Informe a data completa, como 10/05/2024.");
    else if (s.ate < e.admissao) falta(`sal${s.k}_ate`, "A data precisa ser depois da admissão.");
    else if (s.ate >= fim) falta(`sal${s.k}_ate`, "A data precisa ser antes do fim do contrato. O último salário vai no campo do começo.");
    else if (i && s.ate === antes[i - 1].ate) falta(`sal${s.k}_ate`, "Já há um salário com esta data.");
  });
  if (erros.length) return { erros };
  if (fim < e.admissao) return { erros: [[ativo ? "ajuizamento" : "saida", "A data precisa ser depois da admissão."]] };
  if (!ativo && e.ajuizamento < e.saida) return { erros: [["ajuizamento", "O ajuizamento precisa ser depois da saída. Se o contrato continua, escolha essa opção."]] };
  const x = fim + DIA, adm = e.admissao, anos = Math.floor(completos(adm, x) / 12), comAviso = ["semjusta", "indireta", "acordo"].includes(e.tipo);
  const diasAviso = 30 + 3 * Math.min(20, anos), fimAviso = x + (comAviso ? diasAviso * DIA : 0), corte = somaMeses(e.ajuizamento, -60), ini = Math.max(adm, corte);
  const sal = c2(e.salario + e.parcelas), d = new Date(fim), a = d.getUTCFullYear(), i0 = utc(a, d.getUTCMonth() + 1, 1), base = somaMeses(adm, 12 * anos);
  let v13 = 0; for (let y = a; y <= new Date(fimAviso - DIA).getUTCFullYear(); y++) v13 += avos13(adm, fimAviso, y);
  // Salário de cada época: cada anterior vale até a sua data; o atual, desde o dia seguinte ao último
  const faixas = [...antes.map(s => ({ x: s.ate + DIA, sal: c2(s.salario + s.parcelas), basico: s.salario })), { x: Infinity, sal, basico: e.salario }].map((s, i, l) => ({ ...s, de: i ? l[i - 1].x : -Infinity }));
  const c = { faixas, sal, basico: e.salario, lugar: { uf: e.uf, cidade: e.cidade }, adm, fim, x, ativo, tipo: e.tipo, anos, comAviso, proj: comAviso, diasAviso, corte, ini, prescrito: corte > adm, minimo: e.minimo, integra: () => 0,
    mesesContrato: meses(adm, x), pct: { semjusta: .4, indireta: .4, acordo: .2 }[e.tipo] || 0,
    diasSaldo: i0 >= adm && x === utc(a, d.getUTCMonth() + 2, 1) ? 30 : Math.min(30, (x - Math.max(i0, adm)) / DIA), avos13: v13, avosFer: Math.min(24, avosFerias(base, fimAviso)) };
  c.periodo = n => {
    const de = Math.max(ini, n ? somaMeses(x, -Math.floor(n)) - Math.round((n % 1) * 30) * DIA : ini, c.soUltimoAno ? somaMeses(x, -12) : ini);
    const segs = REGRAS.flatMap((r, i) => faixas.map(f => ({ ...r, sal: f.sal, basico: f.basico, de: Math.max(de, r.inicio, f.de), x: Math.min(x, f.x, i + 1 < REGRAS.length ? REGRAS[i + 1].inicio : Infinity) }))).filter(s => s.x > s.de);
    // Média para o aviso prévio: quantidade dos últimos 12 meses pelo último salário e pelo último valor da hora (Súmula 347 do TST)
    if (c.soUltimoAno) segs.forEach(s => { s.sal = sal; s.basico = e.salario; s.limiteHora = segs[segs.length - 1].limite; });
    const total = meses(de, x); segs.forEach(s => { s.meses = meses(de, s.x) - meses(de, s.de); });
    return { meses: total, segs };
  };
  c.somaSal = () => faixas.reduce((a, f) => a + f.sal * Math.max(0, meses(adm, Math.min(x, f.x)) - meses(adm, Math.max(adm, f.de))), 0);
  c.salarios = (p, k) => { const l = [...new Set(p.segs.map(s => s[k]))]; return l.length > 1 ? "cada salário, conforme a época," : reais(l[0]); };
  if (e.jornada) {
    const feitos = {}, l = e.jornada.epocas || [e.jornada];
    c.horarios = l.map((j, i) => ({ ...j, de: Math.max(ini, i ? j.de : ini), x: Math.min(x, i + 1 < l.length ? l[i + 1].de : x) })).filter(j => j.x > j.de);
    c.apurar = s => feitos[s.de + "|" + s.x] ||= c.horarios.reduce((q, j) => {
      const de = Math.max(s.de, j.de), ate = Math.min(s.x, j.x); if (ate <= de) return q;
      const r = apurarJornada(j, { de, x: ate }, e.semanais, c.lugar); for (const k in r) q[k] += r[k]; return q;
    }, { d: 0, n: 0, cd: 0, cn: 0, noite: 0, dobra: 0, intra: 0, inter: 0, dias: 0 });
  }
  c.divisor = s => Math.min(s.limiteHora || s.limite, e.semanais) * 5;
  c.hora = s => (s.sal + c.integra(s)) / c.divisor(s);
  c.horas = p => { const l = [...new Set(p.segs.map(s => reais(c2(c.hora(s)))))]; return l.length > 3 ? `${l[0]} a ${l[l.length - 1]}, conforme a época,` : l.join(" e depois "); };
  return c;
}

function reflexos(c, r, nome) {
  const out = [], mais = (n, valor, conta) => { valor = c2(valor); if (valor > 0) out.push({ nome: n, valor, conta }); return valor; };
  const fgts = (b, bAviso = 0) => { const f = mais("FGTS", (b + bAviso) * .08, "8%"); if (c.pct && f) mais(`Multa de ${c.pct * 100}% do FGTS`, b * .08 * c.pct, bAviso ? "Sem contar o aviso prévio" : "Sobre o FGTS deste pedido"); };
  if (r.reflexo === "fgts") fgts(r.valor);
  else if (r.reflexo === "fgtsAviso") fgts(0, r.valor);
  else if (r.reflexo === "multa") { if (c.pct) mais(`Multa de ${c.pct * 100}% do FGTS`, r.valor * c.pct, "Sobre os depósitos deste pedido"); }
  else if (r.reflexo === "estab") {
    const d = mais("13º salário do período", r.valor / 12, "Um doze avos por mês"); mais("Férias com um terço do período", r.valor / 12 * 4 / 3, "Um doze avos por mês, mais um terço");
    const f = mais("FGTS do período", (r.valor + d) * .08, "8% sobre salários e 13º"); mais("Multa de 40% do FGTS", f * .4, "Sobre o FGTS do período");
  } else if (["variavel", "mensal", "gorjeta"].includes(r.reflexo)) {
    const somar = l => l.reduce((a, { s, valor }) => { const q = r.reflexo === "variavel" ? valor * fatorDsr(s, c.lugar) : 0; a.dsr += q; a.base += valor + (s.repercute ? q : 0); return a; }, { base: 0, dsr: 0 });
    const { base, dsr } = somar(r.partes);
    if (dsr) mais("Repouso semanal (DSR)", dsr, "Dias úteis, domingos e feriados até 15/12/2026; depois, um sexto");
    const t = mais("13º salário", base / 12, "Média de 12 meses"), fe = mais("Férias com um terço", base / 12 * 4 / 3, "Média de 12 meses, mais um terço");
    // Aviso prévio: média dos últimos 12 meses do contrato (CLT, art. 487, §§ 3º e 5º, e critério do PJe-Calc)
    const media = r.ultimoAno ? somar(r.ultimoAno).base / Math.min(12, c.mesesContrato) : 0, av = c.comAviso && r.reflexo !== "gorjeta" ? mais("Aviso prévio", media / 30 * c.diasAviso / (c.tipo === "acordo" ? 2 : 1), `${c.diasAviso} dias pela média dos últimos 12 meses, com o último salário${c.tipo === "acordo" ? ", pela metade" : ""}`) : 0;
    // Férias indenizadas não têm FGTS: no contrato encerrado, os últimos 12 meses ficam fora
    const gozadas = c.ativo ? fe : fe * Math.max(0, r.p.meses - 12) / r.p.meses;
    fgts(base + t + gozadas, av);
  }
  return out;
}

function liquidar(e) {
  const c = caso(e); if (c.erros) return c;
  const avisos = [], itens = [], valores = {}, erros = [];
  const todos = PEDIDOS.flatMap(g => g.itens.map(i => ({ ...i, grupo: g.grupo }))).filter(i => e.pedidos[i.id]);
  // Adicional pedido entra na base da hora (Súmulas 132, 139 e 264 do TST); só o maior, porque não se somam
  const mensalDe = (id, s) => { const p = todos.find(i => i.id === id); if (!p) return 0; const v = e.pedidos[id]; return id === "insal" ? (v.b || c.minimo) * v.g / 100 : (v.b || s.basico) * .3; };
  c.integra = s => Math.max(mensalDe("insal", s), mensalDe("peric", s));
  c.comExtras = !!e.pedidos.extras; c.adNoturno = e.pedidos.noturno ? e.pedidos.noturno.a : 20;
  todos.sort((a, b) => !!a.depois - !!b.depois).forEach(p => {
    if (p.fim && c.ativo) { erros.push([p.id, "O contrato está em andamento. Mude a forma de saída ou desmarque o pedido."]); return; }
    if (p.quando && !p.quando(c)) { erros.push([p.id, p.porque]); return; }
    const r = p.calc(c, e.pedidos[p.id], valores);
    if (r.vazio) { erros.push([p.id, p.id === "noturno" && c.comExtras && c.periodo(0).segs.some(s => c.apurar(s).noite) ? "Todas as horas noturnas já estão no pedido de horas extras, com o adicional. Desmarque este." : `Pelos horários informados, não há ${PELOS_HORARIOS[p.id].nome}. Confira os horários ou desmarque o pedido.`]); return; }
    const v = e.pedidos[p.id], somaPartes = l => l.reduce((a, s) => a + s.valor, 0);
    if (r.partes && c.comAviso && r.reflexo) { c.soUltimoAno = true; r.ultimoAno = p.calc(c, v, valores).partes; c.soUltimoAno = false; }
    if (r.partes) r.valor = somaPartes(r.partes);
    if (v.pago) {
      const cheio = r.valor, resta = cheio > 0 ? Math.max(0, 1 - v.pago / cheio) : 0;
      if (v.pago >= c2(cheio)) avisos.push(`O valor já recebido cobre todo o pedido “${p.nome}”, que ficou zerado. Confira ou desmarque.`);
      r.valor = cheio * resta; r.conta = `${r.conta} = ${reais(c2(cheio))}, menos ${reais(v.pago)} já recebidos`;
      [r.partes, r.ultimoAno].forEach(l => (l || []).forEach(s => { s.valor *= resta; }));
    }
    r.valor = c2(r.valor); const ref = reflexos(c, r), principal = p.soReflexo ? 0 : r.valor;
    valores[p.id] = principal;
    itens.push({ id: p.id, grupo: p.grupo, nome: r.nome || p.nome, conta: r.conta, valor: principal, reflexos: ref, total: c2(principal + ref.reduce((a, x) => a + x.valor, 0)), so: p.soReflexo, base: r.valor });
  });
  if (erros.length) return { erros };
  const ordem = PEDIDOS.flatMap(g => g.itens.map(i => i.id)); itens.sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id));
  const ins = itens.find(i => i.id === "insal"), per = itens.find(i => i.id === "peric");
  if (ins && per) { const menor = ins.total <= per.total ? ins : per; menor.fora = true; avisos.push("Insalubridade e periculosidade não se acumulam (Tema 17 do TST). A soma considera só o pedido de maior valor, e o outro pode ser feito de forma sucessiva."); }
  const total = c2(itens.reduce((a, i) => a + (i.fora ? 0 : i.total), 0));
  if (c.prescrito) avisos.push(`As parcelas anteriores a ${dataBR(c.corte)} estão prescritas pela regra dos cinco anos e ficaram fora das contas mensais.`);
  if (!c.ativo && e.ajuizamento > somaMeses(c.fim, 24)) avisos.push("A ação passa do prazo de dois anos depois do fim do contrato. Em regra, os pedidos com valor estão prescritos.");
  if (itens.some(i => i.id === "m477") && !e.pedidos.m477.m) avisos.push("A multa do art. 477 inclui todas as parcelas de natureza salarial, como a média de horas extras e comissões (Tema 142 do TST). Se havia parcelas variáveis, informe a média no pedido.");
  if (itens.some(i => i.id === "m467") && c.tipo === "indireta") avisos.push("O TST tem afastado a multa do art. 467 quando a rescisão indireta depende de decisão judicial.");
  if (itens.some(i => i.id === "m467") && !["saldo", "aviso", "decimo", "ferprop", "fervenc", "multafgts"].some(k => valores[k])) avisos.push("A multa do art. 467 ficou zerada porque nenhuma verba do fim do contrato foi marcada.");
  if (itens.some(i => i.id === "estab") && itens.some(i => ["aviso", "decimo", "ferprop"].includes(i.id))) avisos.push("A indenização da estabilidade e as verbas do fim do contrato podem se sobrepor em parte. Confira as datas de cada pedido.");
  if (itens.some(i => i.id === "fgts") && itens.some(i => i.id === "multafgts")) avisos.push("Se os depósitos do FGTS não foram feitos, o saldo estimado na multa pode contar duas vezes o mesmo valor. Informe o saldo real da conta.");
  if (itens.some(i => ["inter"].includes(i.id))) avisos.push("O TST cancelou a OJ 355 em 2025, mas decisões recentes continuam a pagar as horas que faltaram entre jornadas, sem reflexos.");
  if (c.apurar && itens.some(i => PELOS_HORARIOS[i.id])) {
    const js = c.horarios, tem = f => js.some(f), nova = j => j.x > utc(2026, 12, 16), p = c.periodo(0), soma = f => p.segs.reduce((a, s) => a + f(c.apurar(s), c), 0) / p.meses;
    avisos.push((js.length > 1 ? `A conta usou ${js.length} horários: ${js.map(j => `de ${dataBR(j.de)} a ${dataBR(j.x - DIA)}`).join("; ")}.` : "As horas partem do mesmo horário em todo o período.") + " Férias, faltas e afastamentos não foram descontados. Para descontar, informe menos meses no pedido, que contam do fim do contrato para trás.");
    const fora = Object.entries(PELOS_HORARIOS).filter(([k, x]) => k !== "comp" && !e.pedidos[k] && soma(x.qtd) >= .1).map(([, x]) => `${x.nome} (${num(soma(x.qtd))} h por mês)`);
    if (fora.length) avisos.push(`Os horários também indicam ${fora.length > 1 ? fora.slice(0, -1).join(", ") + " e " + fora[fora.length - 1] : fora[0]}, sem pedido marcado.`);
    const sem = j => j.escala === "5x2" && !j.limiteDia && e.semanais > 40 && c.comExtras;
    if (tem(j => sem(j) && j.de < utc(2026, 12, 16))) avisos.push("Até 15/12/2026, a conta presume o limite de oito horas por dia. Se havia acordo válido para compensar o sábado, escolha 8h48 ou informe o limite combinado.");
    if (tem(j => sem(j) && nova(j))) avisos.push("Depois de 16/12/2026, a conta também presume o limite de oito horas por dia. Até 15/12/2027, o STF admite 8h24 em cinco dias, sem adicional pelos 24 minutos, quando não há acordo ou convenção coletiva. Nesse caso, escolha 8h24. Se você já trabalhava 8 horas por dia em cinco dias, mantenha o limite de 8 horas.");
    if (tem(j => nova(j) && ["5x1", "6x2"].includes(j.escala))) avisos.push("Desde 16/12/2026 são dois repousos por semana. Na escala informada, algumas semanas têm menos que isso, e a dobra desses dias não está na conta.");
    if (tem(j => nova(j) && !CICLOS[j.escala] && j.dias.filter(Boolean).length > 5)) avisos.push("Desde 16/12/2026 são dois repousos por semana. Sem compensação válida, o trabalho no segundo dia de repouso é pago em dobro, e a conta o separa das horas extras.");
    if (tem(j => j.escala === "12x36")) avisos.push("Na 12x36, é extra só o que passa de 12 horas no plantão. Os feriados se consideram compensados (CLT, art. 59-A).");
  }
  if (total <= e.minimo * 2) avisos.push(`Até ${reais(e.minimo * 2)}, dois salários mínimos, o processo segue o rito sumário, com recurso restrito.`);
  else if (total <= e.minimo * 40) avisos.push(`Até ${reais(e.minimo * 40)}, 40 salários mínimos, a causa segue em regra o rito sumaríssimo. Nele, Turmas do TST limitam a condenação ao valor de cada pedido.`);
  else avisos.push("Acima de 40 salários mínimos, a causa segue o rito ordinário. O TST tem tratado os valores da petição como estimativa, mas há divergência e o Tema 35 está pendente. Indique na petição que os valores são estimados.");
  return { itens, total, honorarios: c2(total * (e.honorarios || 0) / 100), semValor: e.semValor || [], avisos, caso: c };
}

if (typeof module !== "undefined") module.exports = { apurarJornada, PEDIDOS, SEM_VALOR, liquidar, lerData, fatorDsr, utc };

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id), f = $("calculadora"), saida = $("resultado"), lista = $("pedidos"), v = n => f.elements[n].value;
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const dinheiro = s => { s = String(s).replace(/[^\d.,]/g, ""); if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); return parseFloat(s); };
  const numero = s => { const h = /^\s*(\d+)[:h](\d{1,2})\s*$/.exec(s); return h ? +h[1] + h[2] / 60 : /^\s*\d+([.,]\d+)?\s*%?\s*$/.test(s) ? parseFloat(s.replace(",", ".")) : NaN; };
  const formata = n => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let calculou = false, ultimo = null;

  // Lista de pedidos, montada a partir de PEDIDOS
  const marca = (nome, texto) => { const l = el("label", "", "marca"), i = el("input"); i.type = "checkbox"; i.name = nome; l.append(i, el("span", texto)); return l; };
  const conta = d => { const n = d.querySelectorAll(".marca input:checked").length; d.querySelector("summary span").textContent = n ? ` ${n} ${n > 1 ? "marcados" : "marcado"}` : ""; };
  const grupo = nome => { const d = el("details", "", "grupo largo"), s = el("summary", nome); s.append(el("span")); d.append(s); lista.append(d); return d; };
  PEDIDOS.forEach(g => {
    const d = grupo(g.grupo); if (g.grupo === "Jornada de trabalho") d.append($("jornada"));
    g.itens.forEach(p => {
      const b = el("div", "", "pedido"); b.append(marca("p_" + p.id, p.nome));
      if (p.campos) {
        const k = el("div", "", "campos"); k.id = "c_" + p.id; k.hidden = true;
        p.campos.forEach(([n, rot, tipo, padrao, ajuda]) => {
          const l = el("label", rot), i = el(Array.isArray(tipo) ? "select" : "input"); i.name = `${p.id}_${n}`;
          if (Array.isArray(tipo)) tipo.forEach(([a, t]) => i.add(new Option(t, a))); else { i.value = padrao || ""; if (tipo !== "t") i.inputMode = "decimal"; if (tipo[0] === "r") i.dataset.dinheiro = ""; }
          if (PELOS_HORARIOS[p.id] && ["h", "t", "d"].includes(n)) l.dataset.manual = "";
          l.append(i); if (ajuda) l.append(el("small", ajuda)); k.append(l);
        });
        b.append(k);
      }
      d.append(b);
    });
  });
  const semv = grupo("Pedidos sem valor próprio"); SEM_VALOR.forEach((t, i) => { const b = el("div", "", "pedido"); b.append(marca("s_" + i, t)); semv.append(b); });
  // Salários anteriores, um por linha
  const antigos = $("salarios"); let feitas = 0;
  const lerAntigos = () => [...antigos.children].filter(l => [...l.querySelectorAll("input")].some(i => i.value.trim())).map(l => { const x = n => v(`sal${l.dataset.k}_${n}`); return { k: l.dataset.k, salario: dinheiro(x("v")), parcelas: dinheiro(x("p")) || 0, ate: lerData(x("ate")) }; });
  function novoSalario() {
    const l = el("div", "", "linha linha-salario"), k = l.dataset.k = ++feitas; l.setAttribute("role", "group"); l.setAttribute("aria-label", "Salário anterior");
    [["v", "Salário bruto (R$)", "dinheiro", ""], ["p", "Parcelas fixas (R$)", "dinheiro", ""], ["ate", "Valeu até", "data", "30/04/2025"]].forEach(([n, r, d, m]) => { const a = el("label", r), i = el("input"); i.name = `sal${k}_${n}`; i.inputMode = d === "data" ? "numeric" : "decimal"; i.placeholder = m; i.dataset[d] = ""; a.append(i); l.append(a); });
    const b = el("button", "Remover", "botao botao-claro"); b.type = "button"; b.addEventListener("click", () => { l.remove(); $("mais-salario").focus(); if (calculou) rodar(false); });
    l.append(b); antigos.append(l); return l;
  }
  $("mais-salario").addEventListener("click", () => novoSalario().querySelector("input").focus());
  FERIADOS.ligar(f.elements.uf, f.elements.cidade);
  // Horários de trabalho
  const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"], corpo = $("semana");
  const DA_ESCALA = { "5x2": [1, 2, 3, 4, 5], "6x1": [1, 2, 3, 4, 5, 6], "7x0": [1, 2, 3, 4, 5, 6, 0] };
  [1, 2, 3, 4, 5, 6, 0].forEach(k => {
    const tr = el("tr"), th = el("th", SEMANA[k].slice(0, 3)); th.scope = "row"; th.setAttribute("aria-label", SEMANA[k]); tr.append(th);
    [["en", "Entrada"], ["sa", "Saída"], ["in", "Intervalo em minutos"]].forEach(([c, r]) => { const td = el("td"), i = el("input"); i.name = `j${k}_${c}`; i.inputMode = "numeric"; i.maxLength = 8; i.dataset.hora = c; i.setAttribute("aria-label", `${r}, ${SEMANA[k]}`); td.append(i); tr.append(td); });
    const td = el("td"); td.append(el("output")); tr.append(td); corpo.append(tr);
  });
  const lerHora = s => {
    s = s.trim().toLowerCase(); if (!s) return null;
    const m = /^(\d{1,2})(?:[:h.](\d{2})?)?$/.exec(s) || /^(\d{1,2})(\d{2})$/.exec(s); if (!m) return NaN;
    const h = +m[1], n = +(m[2] || 0); return h > 24 || n > 59 || (h === 24 && n) ? NaN : h % 24 * 60 + n;
  };
  // Intervalo em minutos; aceita 1h, 1:00 e até 4 como horas
  const lerIntervalo = s => { s = s.trim().toLowerCase(); if (!s) return 0; const m = /^(\d)[:h](\d{2})?$/.exec(s); if (m) return m[1] * 60 + +(m[2] || 0); return /^\d{1,3}$/.test(s) ? (+s <= 4 ? s * 60 : +s) : NaN; };
  const escreve = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, duracao = m => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, "0")}`;
  // Devolve null na folga, { erro: [campo, mensagem] } ou o dia
  const lerDia = k => {
    const en = lerHora(v(`j${k}_en`)), sa = lerHora(v(`j${k}_sa`)), int = lerIntervalo(v(`j${k}_in`)), e = (c, m) => ({ erro: [`j${k}_${c}`, m] });
    if (en === null && sa === null) return null;
    if (en === null || Number.isNaN(en)) return e("en", "Use 08:00."); if (sa === null || Number.isNaN(sa)) return e("sa", "Use 17:00.");
    const vao = sa <= en ? sa + 1440 - en : sa - en; if (Number.isNaN(int) || int >= vao) return e("in", "Use minutos, como 60."); return { en, sa, int };
  };
  const emCiclo = () => !!CICLOS[v("escala")], porHorarios = () => v("modoJornada") === "horarios";
  const preencher = () => { const usa = DA_ESCALA[v("escala")]; if (!usa) return; [0, 1, 2, 3, 4, 5, 6].forEach(k => ["en", "sa", "in"].forEach(c => { f.elements[`j${k}_${c}`].value = usa.includes(k) ? v(`jh_${c}`) : ""; })); };
  // Épocas: a tela mostra um horário por vez; os outros ficam guardados em epocas
  const CAMPOS_J = ["deEpoca", "escala", "feriados", "regraDia", "limiteDia", "compensa", ...["h", 0, 1, 2, 3, 4, 5, 6].flatMap(k => ["en", "sa", "in"].map(c => `j${k}_${c}`))];
  const epocas = [{}]; let atual = 0;
  const guardar = () => { CAMPOS_J.forEach(n => { epocas[atual][n] = v(n); }); };
  const abrir = i => { atual = i; CAMPOS_J.forEach(n => { f.elements[n].value = epocas[i][n]; }); };
  const nomear = () => {
    const s = f.elements.epoca; s.replaceChildren(...epocas.map((e, i) => new Option(`Horário ${i + 1}, ${i ? (lerData(e.deEpoca) ? "desde " + e.deEpoca : "sem data") : "do começo do contrato"}`, i))); s.value = atual;
    $("campo-epoca").hidden = $("tira-epoca").hidden = epocas.length < 2; $("campo-de").hidden = !atual;
  };
  const limparJornada = () => { $("jornada").querySelectorAll("span.erro").forEach(n => n.remove()); $("jornada").querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); }); };
  function lerJornada() {
    guardar(); const volta = atual, l = []; let erros = null, antes = lerData(v("admissao"));
    for (let i = 0; i < epocas.length; i++) {
      abrir(i); const j = lerHorario(), er = j.erros || [];
      if (i) {
        j.de = lerData(v("deEpoca")); const fim = lerData(v(v("tipo") === "andamento" ? "ajuizamento" : "saida"));
        if (!j.de) er.unshift(["deEpoca", "Informe a data completa, como 10/05/2024."]);
        else if (j.de <= antes) er.unshift(["deEpoca", i > 1 ? "A data precisa ser depois do começo do horário anterior." : "A data precisa ser depois da admissão."]);
        else if (j.de > fim) er.unshift(["deEpoca", "A data precisa ser antes do fim do contrato."]);
        antes = j.de || antes;
      }
      if (er.length) { erros = er; break; } l.push(j);
    }
    const onde = atual; abrir(volta); return erros ? { erros, onde } : { epocas: l };
  }
  function lerHorario() {
    const j = { escala: v("escala"), feriados: v("feriados") === "sim", soAdicional: v("compensa") === "adicional", dias: [], dia: null }, outro = v("regraDia") === "outro", lim = outro ? lerHora(v("limiteDia")) : 0, erros = [];
    if (Number.isNaN(lim)) erros.push(["limiteDia", "Use o formato 08:00."]); j.limiteDia = outro ? lim || 0 : v("regraDia");
    if (emCiclo()) { const d = lerDia("h"); if (!d) erros.push(["jh_en", "Informe a entrada e a saída."]); else if (d.erro) erros.push(d.erro); else j.dia = d; }
    else { j.dias = [0, 1, 2, 3, 4, 5, 6].map(lerDia); j.dias.forEach(d => { if (d && d.erro) erros.push(d.erro); }); if (!j.dias.some(Boolean)) erros.push([DA_ESCALA[v("escala")] ? "jh_en" : "j1_en", "Informe os horários."]); }
    return erros.length ? { erros } : j;
  }
  function resumirJornada() {
    const alvo = $("resumo-jornada"), j = porHorarios() ? lerJornada() : { erros: [] }; alvo.replaceChildren();
    [1, 2, 3, 4, 5, 6, 0].forEach((k, i) => { const d = lerDia(k); corpo.rows[i].querySelector("output").textContent = !d ? "folga" : d.erro ? "" : duracao(minutosDe(d).l.length); });
    if (j.erros) return;
    const c = caso({ salario: 1, parcelas: 0, admissao: lerData(v("admissao")), saida: lerData(v("saida")), ajuizamento: lerData(v("ajuizamento")), tipo: v("tipo"), semanais: numero(v("semanais")), minimo: 1, jornada: j, uf: v("uf"), cidade: v("cidade") });
    if (c.erros) { alvo.append(el("p", "Preencha as datas do contrato, no começo da página, para ver as horas por mês.", "dica")); return; }
    const p = c.periodo(0), varios = c.horarios.length > 1, nomes = [["extras", "Horas extras"], ["comp", "Horas só com o adicional"], ["repouso", "Repouso ou feriado, em dobro"], ["noturno", "Horas noturnas"], ["intra", "Intervalo para refeição não concedido"], ["inter", "Horas que faltaram entre jornadas"]];
    c.comExtras = f.elements.p_extras.checked;
    const media = segs => {
      const m = segs.reduce((a, s) => a + s.meses, 0);
      return nomes.map(([k, nome]) => [k === "noturno" && c.comExtras ? "Horas noturnas que não são extras" : nome, segs.reduce((a, s) => a + PELOS_HORARIOS[k].qtd(c.apurar(s), c), 0) / m]).filter(([, h]) => h >= .01).map(([nome, h]) => ({ nome, valor: `${num(h)} h` }));
    };
    const quadro = (titulo, itens) => itens.length ? linhas(titulo, itens) : [el("h3", titulo), el("p", "Não há horas a pedir.", "dica")];
    if (varios) c.horarios.forEach(j => alvo.append(...[quadro(`Por mês, de ${dataBR(j.de)} a ${dataBR(j.x - DIA)}`, media(p.segs.map(s => ({ ...s, de: Math.max(s.de, j.de), x: Math.min(s.x, j.x) })).filter(s => s.x > s.de).map(s => ({ ...s, meses: p.meses * (s.x - s.de) / (c.x - c.ini) }))))].flat()));
    const itens = media(p.segs);
    if (!itens.length) { alvo.replaceChildren(el("p", "Pelos horários informados, não há horas a pedir.", "dica")); return; }
    alvo.append(linhas(varios ? "Média por mês, em todo o período" : "Média por mês, pelos horários", itens), el("p", "Marque abaixo os pedidos que quer incluir.", "dica"));
    if (j.epocas.length > c.horarios.length) alvo.append(el("p", "Um dos horários é anterior aos últimos cinco anos e ficou fora da conta.", "dica"));
  }
  const mostrar = () => {
    const hor = porHorarios(); $("horarios").hidden = !hor; lista.querySelectorAll("[data-manual]").forEach(l => { l.hidden = hor; });
    $("horario-habitual").hidden = v("escala") === "outra"; $("tabela-semana").hidden = emCiclo(); $("campo-feriados").hidden = v("escala") === "12x36"; $("campo-compensa").hidden = v("escala") === "12x36"; $("campo-limite").hidden = v("regraDia") !== "outro";
    PEDIDOS.forEach(g => g.itens.forEach(p => { if (p.campos) $("c_" + p.id).hidden = !f.elements["p_" + p.id].checked; }));
    lista.querySelectorAll("details").forEach(conta); $("campo-saida").hidden = v("tipo") === "andamento";
  };
  const falha = (nome, msg) => { const c = f.elements[nome]; if (!c || c.hasAttribute("aria-invalid")) return; const p = el("span", msg, "erro"); p.id = "erro-" + nome; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); (c.type === "checkbox" ? c.parentNode : c).after(p); const d = c.closest("details"); if (d) d.open = true; };

  function ler() {
    const pedidos = {}, hor = porHorarios(); let ok = true, jornada = null;
    PEDIDOS.forEach(g => g.itens.forEach(p => {
      if (!f.elements["p_" + p.id].checked) return; const o = pedidos[p.id] = {};
      (p.campos || []).forEach(([n, , tipo]) => {
        const nome = `${p.id}_${n}`, s = v(nome).trim();
        if (hor && PELOS_HORARIOS[p.id] && ["h", "t", "d"].includes(n)) return;
        if (Array.isArray(tipo)) o[n] = isNaN(+s) ? s : +s;
        else if (tipo === "t") { o[n] = s; if (!s) { falha(nome, "Informe o nome do pedido."); ok = false; } }
        else if (!s && (tipo === "m" || tipo === "r?")) o[n] = 0;
        else { o[n] = tipo[0] === "r" ? dinheiro(s) : numero(s); if (!(o[n] >= 0) || (!o[n] && n !== "d" && n !== "pago")) { falha(nome, tipo[0] === "r" ? "Informe o valor." : "Informe um número maior que zero."); ok = false; } }
      });
    }));
    if (hor && Object.keys(pedidos).some(k => PELOS_HORARIOS[k])) { const j = lerJornada(); if (j.erros) { abrir(j.onde); nomear(); mostrar(); j.erros.forEach(([k, m]) => falha(k, m)); ok = false; } else jornada = j; }
    return { ok, dados: { jornada, anteriores: lerAntigos(), uf: v("uf"), cidade: v("cidade"), salario: dinheiro(v("salario")), parcelas: dinheiro(v("parcelas")) || 0, admissao: lerData(v("admissao")), saida: lerData(v("saida")), ajuizamento: lerData(v("ajuizamento")), tipo: v("tipo"), semanais: numero(v("semanais")), minimo: dinheiro(v("minimo")) || minimoEm(lerData(v("ajuizamento")) || Date.now()), honorarios: +v("honorarios"), pedidos, semValor: SEM_VALOR.filter((t, i) => f.elements["s_" + i].checked) } };
  }
  const juntar = l => l.length > 1 ? `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}` : l[0];
  const semMultas = r => r.map(x => x.nome.replace(/ do período$/, "")).map(n => /^(FGTS|13º)/.test(n) ? n : n[0].toLowerCase() + n.slice(1));
  function texto(r) {
    const letra = i => (i >= 26 ? String.fromCharCode(96 + Math.floor(i / 26)) : "") + String.fromCharCode(97 + i % 26); let k = 0;
    const L = r.itens.map(i => `${letra(k++)}) ${i.nome}${i.reflexos.length ? `, com reflexos em ${juntar(semMultas(i.reflexos))}` : ""}: ${reais(i.total)}${i.fora ? " (pedido sucessivo, fora da soma)" : ""};`).concat(r.semValor.map(t => `${letra(k++)}) ${t}: sem valor próprio;`));
    if (r.honorarios) L.push(`${letra(k++)}) Honorários de sucumbência de ${v("honorarios")}%: ${reais(r.honorarios)} (fora da soma);`);
    return `${L.join("\n")}\n\nValor estimado da causa: ${reais(r.total)}. Os valores são estimados.`;
  }
  const linhas = (titulo, itens) => { const s = el("section"); s.append(el("h3", titulo)); const dl = el("dl", "", "contas"); itens.forEach(i => { const d = el("div", "", i.classe), dt = el("dt", i.nome); if (i.conta) dt.append(el("small", i.conta)); d.append(dt, el("dd", typeof i.valor === "string" ? i.valor : reais(i.valor))); dl.append(d); }); s.append(dl); return s; };

  function rodar(focar) {
    f.querySelectorAll("span.erro").forEach(n => n.remove()); f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); });
    saida.replaceChildren(); saida.hidden = true; $("recado").textContent = ""; $("recado").className = "";
    const { ok, dados } = ler(), r = ok ? liquidar(dados) : caso(dados);
    if (r.erros) r.erros.forEach(([k, m]) => falha(f.elements[k] ? k : "p_" + k, m));
    const nada = !Object.keys(dados.pedidos).length;
    if (nada) { $("recado").className = "erro"; $("recado").textContent = "Marque ao menos um pedido com valor."; }
    if (!ok || r.erros || nada) { if (focar) { const x = f.querySelector("[aria-invalid]"); if (x) x.focus(); else $("recado").scrollIntoView({ block: "center" }); } return; }
    ultimo = r; saida.hidden = false;
    const topo = el("div", "", "total"), h = el("h2", "Valor estimado da causa"); h.tabIndex = -1;
    topo.append(h, el("p", reais(r.total), "valor"), el("p", `${r.itens.length} ${r.itens.length > 1 ? "pedidos" : "pedido"} com valor${r.semValor.length ? ` e ${r.semValor.length} sem valor próprio` : ""}. Valores brutos, sem juros nem correção.`)); saida.append(topo);
    saida.append(linhas("Valor de cada pedido", r.itens.map(i => ({ nome: i.nome, valor: i.total, conta: [i.reflexos.length ? `Com reflexos em ${juntar(semMultas(i.reflexos))}` : "", i.fora ? "Fora da soma" : ""].filter(Boolean).join(". ") })).concat({ nome: "Valor estimado da causa", valor: r.total, classe: "soma" })));
    if (r.honorarios) saida.append(linhas("Honorários de sucumbência", [{ nome: `${v("honorarios")}% sobre o total`, valor: r.honorarios, conta: "Não incluídos no valor da causa" }]));
    if (r.semValor.length) { const s = el("section"), u = el("ul"); s.append(el("h3", "Pedidos sem valor próprio")); r.semValor.forEach(t => u.append(el("li", t))); s.append(u); saida.append(s); }
    const b = el("button", "Copiar lista de pedidos", "botao botao-escuro"), aviso = el("p"); b.type = "button"; aviso.setAttribute("role", "status");
    b.addEventListener("click", async () => { const t = texto(ultimo); try { await navigator.clipboard.writeText(t); aviso.textContent = "Lista copiada. Cole na petição e revise."; } catch (e) { const a = el("textarea"); a.value = t; a.rows = 10; a.readOnly = true; a.className = "copia"; aviso.textContent = "Selecione e copie o texto abaixo."; aviso.after(a); a.select(); } });
    saida.append(b, aviso);
    saida.append(el("h2", "Conta de cada pedido"));
    r.itens.forEach(i => saida.append(linhas(i.nome, [i.so ? { nome: "Base dos reflexos", valor: i.base, conta: `${i.conta}. Já recebido, fora da soma` } : { nome: i.reflexos.length ? "Principal" : "Valor", valor: i.valor, conta: i.conta }].concat(i.reflexos, i.reflexos.length ? { nome: "Total do pedido", valor: i.total, classe: "soma" } : []))));
    if (r.avisos.length) { const s = el("section"), u = el("ul"); s.append(el("h3", "Pontos de atenção")); r.avisos.forEach(t => u.append(el("li", t))); s.append(u); saida.append(s); }
    if (focar) h.focus();
  }
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  f.addEventListener("change", ev => {
    const t = ev.target;
    if (t.dataset.dinheiro !== undefined && t.value.trim()) { const n = dinheiro(t.value); if (n >= 0) t.value = formata(n); }
    if (t.dataset.data !== undefined) { const d = lerData(t.value); if (d) t.value = dataBR(d); }
    if (t.name === "ajuizamento") { const d = lerData(t.value); if (d) f.elements.minimo.value = formata(minimoEm(d)); }
    if (t.dataset.hora !== undefined && t.value.trim()) { const m = t.dataset.hora === "in" ? lerIntervalo(t.value) : lerHora(t.value); if (!Number.isNaN(m)) t.value = t.dataset.hora === "in" ? m : escreve(m); }
    if (t.name === "epoca") { guardar(); limparJornada(); abrir(+t.value); }
    if (t.name === "escala" || /^jh_/.test(t.name)) preencher();
    guardar(); nomear(); mostrar(); resumirJornada(); if (calculou) rodar(false);
  });
  const trocar = foco => { limparJornada(); nomear(); mostrar(); resumirJornada(); foco.focus(); };
  $("mais-epoca").addEventListener("click", () => { guardar(); epocas.splice(atual + 1, 0, { ...epocas[atual], deEpoca: "" }); abrir(atual + 1); trocar(f.elements.deEpoca); });
  $("tira-epoca").addEventListener("click", () => { epocas.splice(atual, 1); epocas[0].deEpoca = ""; abrir(Math.max(0, atual - 1)); trocar(f.elements.escala); });
  const h = new Date(), hoje = utc(h.getFullYear(), h.getMonth() + 1, h.getDate());
  f.elements.ajuizamento.value = dataBR(hoje); f.elements.minimo.value = formata(minimoEm(hoje)); guardar(); nomear(); mostrar(); resumirJornada();
}
