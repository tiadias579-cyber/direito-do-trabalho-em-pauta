/* Calculadora de rescisão. Tudo roda no navegador: nada é enviado nem gravado.
   Ao sair tabela nova de INSS ou IR, alterar só o objeto TABELAS. */
const TABELAS = {
  // Portaria Interministerial MPS/MF nº 13/2026
  inss: [[1621.00, .075], [2902.84, .09], [4354.27, .12], [8475.55, .14]],
  inssVigenteAte: "2026-12-31",
  // Tabela mensal desde 05/2025 e redução da Lei nº 15.270/2025
  ir: [[2428.80, 0, 0], [2826.65, .075, 182.16], [3751.05, .15, 394.16], [4664.68, .225, 675.49], [Infinity, .275, 908.73]],
  irDependente: 189.59, irSimplificado: 607.20,
  dataMinima: "2026-01-01", dataMaxima: "2027-12-31"
};

const DIA = 864e5;
const lerData = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); return m ? Date.UTC(+m[1], m[2] - 1, +m[3]) : NaN; };
const ano = t => new Date(t).getUTCFullYear();
const mes = t => new Date(t).getUTCMonth();
const dataBR = t => new Date(t).toLocaleDateString("pt-BR", { timeZone: "UTC" });
const centavos = v => Math.round((v + Number.EPSILON) * 100) / 100;
function somaMeses(t, n) {
  const d = new Date(t), alvo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  return Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth(), Math.min(d.getUTCDate(), ultimo));
}
// Meses completos entre a data de início e o dia seguinte ao fim
function mesesCompletos(inicio, fimExcl) {
  let n = (ano(fimExcl) - ano(inicio)) * 12 + mes(fimExcl) - mes(inicio);
  while (n > 0 && somaMeses(inicio, n) > fimExcl) n--;
  return Math.max(0, n);
}
// Férias: 1/12 por mês, ou fração superior a 14 dias, contado do aniversário do contrato
function avosFerias(inicio, fimExcl) {
  const n = mesesCompletos(inicio, fimExcl);
  return n + ((fimExcl - somaMeses(inicio, n)) / DIA > 14 ? 1 : 0);
}
// Dias de férias conforme as faltas injustificadas no período (CLT, art. 130)
const diasFerias = f => f > 32 ? 0 : f > 23 ? 12 : f > 14 ? 18 : f > 5 ? 24 : 30;
// 13º: 1/12 por mês do calendário com 15 dias ou mais
function avos13(inicio, fimExcl, a) {
  let n = 0;
  for (let m = 0; m < 12; m++) {
    const de = Math.max(inicio, Date.UTC(a, m, 1)), ate = Math.min(fimExcl, Date.UTC(a, m + 1, 1));
    if ((ate - de) / DIA >= 15) n++;
  }
  return n;
}
function inss(v) {
  let total = 0, piso = 0;
  for (const [teto, aliq] of TABELAS.inss) { if (v > piso) total += (Math.min(v, teto) - piso) * aliq; piso = teto; }
  return centavos(total);
}
function irrf(bruto, contribuicao, dependentes) {
  const base = bruto - Math.max(contribuicao + dependentes * TABELAS.irDependente, TABELAS.irSimplificado);
  if (base <= 0) return 0;
  const [, aliq, deduzir] = TABELAS.ir.find(f => base <= f[0]);
  const imposto = base * aliq - deduzir;
  const reducao = bruto <= 5000 ? imposto : bruto <= 7350 ? 978.62 - .133145 * bruto : 0;
  return centavos(Math.max(0, imposto - Math.max(0, reducao)));
}

function calcular(e) {
  const erros = [], avisos = [];
  const adm = lerData(e.admissao), fim = lerData(e.saida);
  if (!(e.salario > 0)) erros.push(["salario", "Informe o salário mensal bruto."]);
  if (isNaN(adm)) erros.push(["admissao", "Informe a data de admissão."]);
  if (isNaN(fim)) erros.push(["saida", "Informe o último dia de trabalho."]);
  else if (fim < lerData(TABELAS.dataMinima) || fim > lerData(TABELAS.dataMaxima))
    erros.push(["saida", `Informe uma data entre ${dataBR(lerData(TABELAS.dataMinima))} e ${dataBR(lerData(TABELAS.dataMaxima))}. As tabelas de desconto usadas aqui valem para esse período.`]);
  if (fim < adm) erros.push(["saida", "O último dia de trabalho não pode ser anterior à admissão."]);
  // Contrato a prazo: com cláusula assecuratória exercida, valem as regras do prazo indeterminado (CLT, art. 481)
  const aPrazo = e.contrato === "experiencia" || e.contrato === "determinado";
  const antesDoFim = aPrazo && ["semjusta", "pedido", "indireta"].includes(e.tipo);
  const regraPrazo = aPrazo && e.clausula !== "sim";
  const termo = e.tipo === "termo" ? fim : antesDoFim ? lerData(e.termo) : NaN;
  if (antesDoFim && !e.clausula) erros.push(["clausula", "Informe se o contrato tem a cláusula assecuratória."]);
  if (antesDoFim && isNaN(termo)) erros.push(["termo", "Informe a data prevista para o fim do contrato."]);
  else if (antesDoFim && termo === fim) erros.push(["termo", "Se o contrato acabou na data prevista, escolha essa opção em “Como o contrato terminou”."]);
  else if (antesDoFim && termo < fim) erros.push(["termo", "O trabalho continuou depois da data prevista. Nesse caso, em regra, o contrato passa a ser por prazo indeterminado: mude o tipo de contrato."]);
  if (erros.length) return { erros };

  const x = fim + DIA, a = ano(fim), rem = e.salario + (e.media || 0);
  const anos = Math.floor(mesesCompletos(adm, x) / 12);
  if ((e.vencidas || 0) > anos)
    return { erros: [["vencidas", anos ? `Pelo tempo de contrato, há no máximo ${anos} período(s) completo(s) de férias.` : "Com menos de um ano de contrato ainda não há período completo de férias. Deixe zero."]] };

  const comAviso = !regraPrazo && ["semjusta", "indireta", "acordo"].includes(e.tipo);
  const justa = e.tipo === "justacausa";
  const avisoTotal = 30 + 3 * Math.min(20, anos);
  const cumprido = e.aviso === "trabalhado" ? Math.min(avisoTotal, e.diasAviso ?? 30) : 0;
  const indenizado = comAviso ? avisoTotal - cumprido : 0;
  const projX = x + indenizado * DIA;
  const verbas = [], descontos = [];
  const por = (lista, nome, valor, conta) => { valor = centavos(valor); if (valor > 0) lista.push({ nome, valor, conta }); return valor > 0 ? valor : 0; };
  const R = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  // Saldo de salário
  const inicioMes = Date.UTC(a, mes(fim), 1), de = Math.max(adm, inicioMes);
  const mesCheio = de === inicioMes && x === Date.UTC(a, mes(fim) + 1, 1);
  const dias = mesCheio ? 30 : Math.min(30, (x - de) / DIA);
  const saldo = por(verbas, "Saldo de salário", e.salario / 30 * dias, mesCheio ? "Mês completo" : `${dias} dia(s): ${R(e.salario)} ÷ 30 × ${dias}`);

  // Aviso prévio indenizado
  let aviso = 0;
  if (indenizado) {
    const metade = e.tipo === "acordo";
    aviso = por(verbas, "Aviso prévio indenizado" + (metade ? " (metade)" : ""), rem / 30 * indenizado / (metade ? 2 : 1),
      `${indenizado} dias: ${R(rem)} ÷ 30 × ${indenizado}${metade ? " ÷ 2" : ""}`);
  }

  // 13º salário
  let decimo = 0, decimoTrab = 0;
  if (!justa) {
    const trab = e.decimo === "integral" ? 0 : avos13(adm, x, a);
    let total = e.decimo === "integral" ? 0 : avos13(adm, projX, a);
    for (let y = a + 1; y <= ano(projX - DIA); y++) total += avos13(adm, projX, y);
    decimoTrab = por(verbas, "13º salário proporcional", rem / 12 * trab, `${trab}/12 de ${R(rem)}`);
    decimo = decimoTrab + por(verbas, "13º salário sobre o aviso prévio", rem / 12 * (total - trab), `${total - trab}/12 pela projeção do aviso`);
  }

  // Férias
  if (e.vencidas) {
    // Um item por período, do mais antigo para o mais novo
    const ds = Array.from({ length: e.vencidas }, (_, i) => diasFerias((e.faltasVencidas || [])[i] || 0));
    // Dias já tirados ou vendidos saem do período mais antigo
    let tirados = e.diasTirados || 0; ds.forEach((d, i) => { const k = Math.min(d, tirados); ds[i] -= k; tirados -= k; });
    const v = ds.reduce((s, d) => s + rem / 30 * d, 0);
    por(verbas, "Férias vencidas", v, ds.every(d => d === 30) ? `${e.vencidas} período(s) de ${R(rem)}` : `${ds.join(" + ")} dias de férias: ${R(rem)} ÷ 30 × ${ds.reduce((s, d) => s + d, 0)}`);
    por(verbas, "Um terço das férias vencidas", v / 3, `${R(v)} ÷ 3`);
    // Período k completa no aniversário k e deve ser gozado até o aniversário k+1
    let dobra = 0, diasDobra = 0;
    for (let k = anos - e.vencidas + 1; k <= anos; k++) if (x > somaMeses(adm, 12 * (k + 1))) { const d = ds[k - anos + e.vencidas - 1]; if (d) dobra++; diasDobra += d; }
    if (dobra) por(verbas, "Dobra das férias fora do prazo", rem / 30 * diasDobra * 4 / 3, `${dobra} período(s) com prazo de concessão encerrado, com um terço`);
  }
  if (!justa) {
    const base = somaMeses(adm, 12 * anos), trab = avosFerias(base, x), extra = Math.max(0, avosFerias(base, projX) - trab);
    const df = diasFerias(e.faltas || 0), fr = rem * df / 30;
    const v1 = por(verbas, "Férias proporcionais", fr / 12 * trab, df < 30 ? `${trab}/12 de ${df} dias: ${R(rem)} ÷ 30 × ${df} ÷ 12 × ${trab}` : `${trab}/12 de ${R(rem)}`);
    const v2 = por(verbas, "Férias sobre o aviso prévio", fr / 12 * extra, `${extra}/12 pela projeção do aviso`);
    por(verbas, "Um terço das férias proporcionais", fr / 12 * (trab + extra) / 3, `${R(centavos(v1 + v2))} ÷ 3`);
  }

  // Contrato a prazo sem cláusula, encerrado antes pela empresa ou por falta grave dela (CLT, art. 479)
  const antecipada = regraPrazo && ["semjusta", "indireta"].includes(e.tipo);
  const faltam = (termo - fim) / DIA;
  if (antecipada) {
    por(verbas, "Indenização pelo fim antecipado", rem / 30 * faltam / 2, `Metade da remuneração dos ${faltam} dias que faltavam`);
  }

  // Descontos
  const inssSaldo = por(descontos, "INSS sobre o saldo de salário", inss(saldo), "Tabela progressiva");
  const inss13 = por(descontos, "INSS sobre o 13º", inss(decimo), "Cálculo separado do salário");
  por(descontos, "Imposto de renda sobre o saldo de salário", irrf(saldo, inssSaldo, e.dependentes || 0), "Tabela mensal com a redução em vigor");
  por(descontos, "Imposto de renda sobre o 13º", irrf(decimo, inss13, e.dependentes || 0), "Cálculo separado do salário");
  const adiantado = e.decimo === "primeira" && !justa ? Math.min(e.primeira || 0, decimo) : 0;
  por(descontos, "Primeira parcela do 13º já recebida", adiantado, "Valor informado");
  if (e.tipo === "pedido" && !regraPrazo && e.avisoPedido === "naocumprido")
    por(descontos, "Aviso prévio não cumprido", e.salario / 30 * Math.min(30, e.diasFaltantes ?? 30), `${Math.min(30, e.diasFaltantes ?? 30)} dias de salário`);

  const soma = l => centavos(l.reduce((s, i) => s + i.valor, 0));
  const bruto = soma(verbas), desc = soma(descontos);

  // FGTS
  const fgts = [];
  const mesesAntes = de === adm ? 0 : (() => { const n = mesesCompletos(adm, inicioMes); return n + (inicioMes - somaMeses(adm, n)) / DIA / 30; })();
  let avosPagos = 0;
  for (let y = ano(adm); y < a; y++) avosPagos += avos13(adm, x, y);
  if (e.decimo === "integral") avosPagos += avos13(adm, Date.UTC(a + 1, 0, 1), a);
  const estimado = !(e.fgts > 0);
  const conta = estimado ? centavos(.08 * (rem * mesesAntes + rem / 12 * avosPagos + adiantado)) : e.fgts;
  const depTrab = centavos(.08 * (saldo + Math.max(0, decimoTrab - adiantado)));
  const depTotal = centavos(.08 * (saldo + aviso + Math.max(0, decimo - adiantado)));
  fgts.push({ nome: estimado ? "Saldo da conta (estimado)" : "Saldo da conta (informado)", valor: conta, conta: estimado ? "8% da remuneração atual por mês de contrato, sem juros nem correção" : "Até o mês anterior à saída" });
  fgts.push({ nome: "Depósito sobre a rescisão", valor: depTotal, conta: "8% sobre saldo de salário, aviso indenizado e 13º" });
  const pct = { semjusta: .4, indireta: .4, acordo: .2 }[e.tipo] || 0;
  const multa = centavos((conta + depTrab) * pct);
  if (pct) fgts.push({ nome: `Multa de ${pct * 100}%`, valor: multa, conta: "Sem contar a projeção do aviso indenizado" });
  const saque = { semjusta: "Permite o saque do FGTS, com a multa.", indireta: "Permite o saque do FGTS, com a multa.",
    acordo: "Permite o saque de até 80% do saldo do FGTS. Não dá direito ao seguro-desemprego.", termo: "Permite o saque do FGTS, sem multa.",
    pedido: "O saldo continua na conta do FGTS, sem saque imediato por esse motivo.", justacausa: "O saldo continua na conta do FGTS, sem saque imediato por esse motivo." }[e.tipo];

  // Avisos conforme o caso
  if (fim > lerData(TABELAS.inssVigenteAte)) avisos.push("A tabela do INSS de 2027 ainda não foi publicada. O desconto foi calculado pela tabela de 2026 e pode mudar um pouco.");
  if (justa) avisos.push("Na justa causa, o TST tem afastado o 13º e as férias proporcionais, e por isso eles não entraram na conta. O tema será decidido pelo TST em recurso repetitivo (Tema 96), e há tribunal regional que reconhece essas parcelas.");
  if (e.tipo === "indireta") avisos.push("Se a empresa não reconhece a falta grave, a rescisão indireta depende de decisão da Justiça do Trabalho.");
  if (e.tipo === "acordo" && indenizado) avisos.push("No acordo, a conta usa o aviso prévio inteiro para a projeção de férias e 13º e paga metade do seu valor. Há cálculos que projetam só a metade dos dias.");
  if (antesDoFim && e.clausula === "sim") avisos.push("Com a cláusula assecuratória, a saída antecipada segue as regras do prazo indeterminado: há aviso prévio e não se aplica a indenização pela metade dos dias que faltavam (CLT, art. 481, e Súmula 163 do TST).");
  if (antecipada) {
    avisos.push("Sem a cláusula assecuratória, não há aviso prévio. A empresa paga metade da remuneração dos dias que faltavam (CLT, art. 479).");
    avisos.push("O TST admite somar a multa de 40% do FGTS a essa indenização, e a conta segue esse entendimento. Há decisões de tribunais regionais em sentido contrário.");
  }
  if (e.tipo === "pedido" && regraPrazo) avisos.push(`Sem a cláusula assecuratória, não há desconto de aviso prévio. A empresa pode cobrar indenização pela saída antecipada se provar prejuízo, limitada, neste caso, a ${R(centavos(rem / 30 * faltam / 2))} (CLT, art. 480). Esse valor não foi descontado.`);
  if (antesDoFim && e.clausula === "naosei") avisos.push("A conta foi feita como se não houvesse a cláusula. Se o contrato tiver a cláusula, o resultado muda: confira o documento e refaça.");
  if (e.contrato === "experiencia" && (termo - adm) / DIA + 1 > 90) avisos.push("O contrato de experiência não pode passar de 90 dias, já contada a prorrogação. Acima disso, em regra, vale como contrato por prazo indeterminado, e a conta deve ser refeita.");
  if (e.contrato === "determinado" && termo + DIA > somaMeses(adm, 24)) avisos.push("O contrato por prazo determinado da CLT tem limite de dois anos. Acima disso, em regra, vale como contrato por prazo indeterminado, e a conta deve ser refeita.");
  if (desc > bruto) avisos.push("Os descontos passaram do valor das verbas. A lei limita a compensação na rescisão a um mês de remuneração.");
  if ((!justa && e.faltas > 5) || (e.vencidas && (e.faltasVencidas || []).slice(0, e.vencidas).some(n => n > 5))) avisos.push("Mais de cinco faltas injustificadas no período reduziram os dias de férias (CLT, art. 130). Com mais de 32, o direito às férias daquele período se perde. Faltas justificadas não contam.");
  if (pct || e.tipo === "termo") avisos.push("Quem aderiu ao saque-aniversário do FGTS segue regra própria para sacar o saldo.");

  return { verbas, descontos, fgts, avisos, saque, bruto, desc, liquido: Math.max(0, centavos(bruto - desc)), multa,
    avisoTotal: comAviso ? avisoTotal : 0, indenizado, fimProjetado: projX - DIA, prazo: fim + 10 * DIA, anos };
}

if (typeof module !== "undefined") module.exports = { calcular, diasFerias, inss, irrf, lerData, TABELAS, centavos };

if (typeof document !== "undefined" && document.getElementById("calculadora")) {
  const f = document.getElementById("calculadora"), saida = document.getElementById("resultado");
  const R = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const dinheiro = s => {
    s = String(s).replace(/[^\d.,]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return parseFloat(s) || 0;
  };
  const v = n => f.elements[n].value, inteiro = n => { const k = parseInt(v(n), 10); return isNaN(k) ? undefined : Math.max(0, k); };
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };

  const mostrar = () => {
    const tipos = f.elements.tipo, aPrazo = v("contrato") !== "indeterminado";
    for (const o of tipos.options) o.hidden = o.disabled = o.dataset.contrato ? (o.dataset.contrato === "prazo") !== aPrazo : false;
    if (tipos.selectedOptions[0]?.disabled ?? true) tipos.value = "semjusta";
    f.elements.regra.value = aPrazo && v("clausula") !== "sim" ? "prazo" : "comum";
    f.querySelectorAll("[data-se]").forEach(b => {
    b.hidden = !b.dataset.se.split(";").every(c => { const [campo, ops] = c.split("="); return ops.split(",").includes(v(campo)); });
    });
  };
  const tabela = (titulo, itens, rotuloTotal, total) => {
    const s = el("section"); s.append(el("h3", titulo));
    const dl = el("dl", "", "contas");
    const linha = (i, classe) => { const d = el("div", "", classe), dt = el("dt", i.nome); if (i.conta) dt.append(el("small", i.conta)); d.append(dt, el("dd", R(i.valor))); dl.append(d); };
    itens.forEach(i => linha(i));
    if (rotuloTotal) linha({ nome: rotuloTotal, valor: total }, "soma");
    s.append(dl); return s;
  };
  let calculou = false;
  function rodar(focar) {
    const r = calcular({ contrato: v("contrato"), clausula: v("clausula"), tipo: v("tipo"), admissao: v("admissao"), saida: v("saida"), termo: v("termo"), salario: dinheiro(v("salario")), media: dinheiro(v("media")),
      aviso: v("aviso"), diasAviso: inteiro("diasAviso"), avisoPedido: v("avisoPedido"), diasFaltantes: inteiro("diasFaltantes"),
      vencidas: inteiro("vencidas"), faltas: inteiro("faltas") || 0, diasTirados: inteiro("diasTirados") || 0, faltasVencidas: [1, 2, 3, 4, 5].map(i => inteiro("faltas" + i) || 0), decimo: v("decimo"), primeira: dinheiro(v("primeira")), dependentes: inteiro("dependentes"), fgts: dinheiro(v("fgts")) });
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
    const topo = el("div", "", "total"); const h = el("h2", "Valor líquido estimado da rescisão"); h.tabIndex = -1;
    topo.append(h, el("p", R(r.liquido), "valor"));
    topo.append(el("p", r.multa ? `Fora esse valor, a multa do FGTS é estimada em ${R(r.multa)} e vai para a conta do fundo.` : "O FGTS aparece separado, porque fica na conta do fundo."));
    saida.append(topo, tabela("Verbas", r.verbas, "Total bruto", r.bruto));
    if (r.descontos.length) saida.append(tabela("Descontos", r.descontos, "Total dos descontos", r.desc));
    const fg = tabela("FGTS", r.fgts); fg.append(el("p", r.saque)); saida.append(fg);
    const p = el("section"); p.append(el("h3", "Datas"));
    const ul = el("ul");
    ul.append(el("li", `Prazo para a empresa pagar e entregar os documentos: até ${dataBR(r.prazo)}, contado do último dia de trabalho.${r.indenizado ? " No aviso indenizado, parte das decisões do TST conta os dez dias do fim do aviso." : ""}`));
    if (r.avisoTotal) ul.append(el("li", `Aviso prévio total: ${r.avisoTotal} dias.`));
    if (r.indenizado) ul.append(el("li", `Fim do contrato com a projeção do aviso: ${dataBR(r.fimProjetado)}.`));
    p.append(ul); saida.append(p);
    if (r.avisos.length) { const s = el("section"); s.append(el("h3", "Pontos de atenção")); const l = el("ul"); r.avisos.forEach(t => l.append(el("li", t))); s.append(l); saida.append(s); }
    if (focar) h.focus();
  }
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  f.addEventListener("change", ev => {
    if (ev.target.dataset.dinheiro !== undefined && ev.target.value) { const n = dinheiro(ev.target.value); ev.target.value = n ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""; }
    mostrar(); if (calculou) rodar(false);
  });
  mostrar();
}
