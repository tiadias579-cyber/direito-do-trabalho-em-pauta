/* Calculadora de férias e 13º. Tudo roda no navegador: nada é enviado nem gravado.
   Tabelas de INSS e IR, faixas de faltas e contas de desconto: assets/calculadora.js, carregado antes. */
const REGRA = typeof module !== "undefined" ? require("./calculadora.js") : { inss, irrf, diasFerias, TABELAS, centavos, lerData };

function calcularFeriasDecimo(e) {
  const c2 = REGRA.centavos, R = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const erros = [], avisos = [], comFerias = e.oque !== "decimo", comDecimo = e.oque !== "ferias", dep = e.dependentes || 0;
  if (!(e.salario > 0)) erros.push(["salario", "Informe o salário mensal bruto."]);
  const rem = (e.salario || 0) + (e.media || 0);
  const direito = REGRA.diasFerias(e.faltas || 0), abono = e.vender ? direito / 3 : 0, restam = direito - abono, dias = e.dias ?? restam;
  if (comFerias && direito && (dias < 5 || dias > restam))
    erros.push(["dias", dias > restam ? `São no máximo ${restam} dias${e.vender ? ", porque um terço foi vendido" : ""}.` : "Nenhum período de férias pode ter menos de cinco dias."]);
  if (comDecimo && !(e.meses >= 1 && e.meses <= 12)) erros.push(["meses", "Informe de 1 a 12 meses."]);
  if (erros.length) return { erros };

  const r = { avisos };
  const item = (nome, valor, conta) => ({ nome, valor: c2(valor), conta });
  const soma = l => c2(l.reduce((s, i) => s + i.valor, 0));
  const fechar = (verbas, descontos) => { descontos = descontos.filter(d => d.valor > 0); const bruto = soma(verbas), desc = soma(descontos); return { verbas, descontos, bruto, desc, liquido: Math.max(0, c2(bruto - desc)) }; };

  if (comFerias && !direito) { r.semFerias = true; avisos.push("Com mais de 32 faltas injustificadas no período, o direito a essas férias se perde (CLT, art. 130)."); }
  else if (comFerias) {
    const verbas = [item(`Férias, ${dias} dias`, rem / 30 * dias, `${R(rem)} ÷ 30 × ${dias}`)];
    verbas.push(item("Um terço das férias", verbas[0].valor / 3, `${R(verbas[0].valor)} ÷ 3`));
    let tercoAbono = 0;
    if (abono) {
      const v = item(`Venda de ${abono} dias`, rem / 30 * abono, `${R(rem)} ÷ 30 × ${abono}`), t = item("Um terço dos dias vendidos", v.valor / 3, `${R(v.valor)} ÷ 3`);
      verbas.push(v, t); tercoAbono = t.valor;
    }
    // INSS: férias tiradas e seu terço. IR: em separado do salário, também sobre o terço dos dias vendidos (Cosit 209/2021)
    const base = c2(verbas[0].valor + verbas[1].valor), previdencia = REGRA.inss(base), baseIr = c2(base + tercoAbono);
    r.ferias = fechar(verbas, [item("INSS", previdencia, `Tabela progressiva sobre ${R(base)}`), item("Imposto de renda", REGRA.irrf(baseIr, previdencia, dep), `Em separado do salário, sobre ${R(baseIr)}`)]);
    Object.assign(r.ferias, { dias, abono, sobram: restam - dias });
    if (direito < 30) avisos.push(`Pelas faltas injustificadas, o período dá direito a ${direito} dias de férias, e não a 30 (CLT, art. 130).`);
    if (dias < restam) avisos.push(`Ainda sobram ${restam - dias} dias desse período. As férias podem ser divididas em até três partes, se o empregado concordar: uma de 14 dias ou mais, e as outras de cinco dias ou mais.`);
    if (dias < 30) avisos.push("Os dias trabalhados no mês das férias são pagos como salário, à parte. O INSS do mês é calculado sobre a soma, e por isso o desconto do contracheque pode ser um pouco maior.");
    if (abono) avisos.push("A venda de um terço das férias é escolha do empregado, que deve pedir até 15 dias antes do fim do período de 12 meses que deu direito às férias. A empresa não pode impor.");
  }
  if (comDecimo) {
    const total = item("13º salário", rem / 12 * e.meses, `${e.meses}/12 de ${R(rem)}`);
    const primeira = e.primeira > 0 ? Math.min(c2(e.primeira), total.valor) : c2(total.valor / 2);
    const previdencia = REGRA.inss(total.valor), ir = REGRA.irrf(total.valor, previdencia, dep);
    r.decimo = fechar([total], [item("INSS", previdencia, "Em separado do salário"), item("Imposto de renda", ir, "Em separado do salário")]);
    r.decimo.parcelas = [item("Primeira parcela", primeira, e.primeira > 0 ? "Valor informado, sem descontos" : "Metade do 13º, sem descontos"),
      item("Segunda parcela", Math.max(0, r.decimo.liquido - primeira), "O restante, com todos os descontos")];
    if (e.primeira > r.decimo.liquido) avisos.push("A primeira parcela informada passa do valor líquido do 13º. Confira os valores.");
    if (e.media > 0) avisos.push("Quem recebe parcelas variáveis tem o 13º conferido até 10 de janeiro, quando entra na conta o valor de dezembro.");
  }
  if ((e.hoje || Date.now()) > REGRA.lerData(REGRA.TABELAS.inssVigenteAte) + 864e5) avisos.push("A conta usa a tabela do INSS de 2026, porque a de 2027 ainda não foi publicada. O desconto pode mudar um pouco.");
  return r;
}

if (typeof module !== "undefined") module.exports = { calcularFeriasDecimo };

if (typeof document !== "undefined") {
  const f = document.getElementById("ferias-decimo"), saida = document.getElementById("resultado");
  const R = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const dinheiro = s => {
    s = String(s).replace(/[^\d.,]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return parseFloat(s) || 0;
  };
  const v = n => f.elements[n].value, inteiro = n => { const k = parseInt(v(n), 10); return isNaN(k) ? undefined : Math.max(0, k); };
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const mostrar = () => f.querySelectorAll("[data-se]").forEach(b => { b.hidden = !b.dataset.se.split(",").includes(v("oque")); });
  const contas = (titulo, itens, rotulo, total) => {
    const s = el("section"), dl = el("dl", "", "contas"); s.append(el("h3", titulo));
    const linha = (i, classe) => { const d = el("div", "", classe), dt = el("dt", i.nome); if (i.conta) dt.append(el("small", i.conta)); d.append(dt, el("dd", R(i.valor))); dl.append(d); };
    itens.forEach(i => linha(i)); if (rotulo) linha({ nome: rotulo, valor: total }, "soma");
    s.append(dl); return s;
  };
  let calculou = false;
  function rodar(focar) {
    const r = calcularFeriasDecimo({ oque: v("oque"), salario: dinheiro(v("salario")), media: dinheiro(v("media")), dependentes: inteiro("dependentes"), faltas: inteiro("faltas"),
      vender: v("vender") === "sim", dias: inteiro("dias"), meses: inteiro("meses"), primeira: dinheiro(v("primeira")) });
    f.querySelectorAll(".erro").forEach(n => n.remove());
    f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); });
    saida.replaceChildren(); saida.hidden = !!r.erros;
    if (r.erros) {
      r.erros.forEach(([campo, msg]) => { const c = f.elements[campo], p = el("span", msg, "erro"); p.id = "erro-" + campo; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); c.after(p); });
      if (focar) f.querySelector("[aria-invalid]").focus();
      return;
    }
    const bloco = (titulo, valor, texto) => { const t = el("div", "", "total"), h = el("h2", titulo); h.tabIndex = -1; t.append(h, el("p", valor, "valor"), el("p", texto)); saida.append(t); };
    if (r.semFerias) bloco("Férias", "Sem direito", "As faltas injustificadas informadas afastam as férias desse período.");
    if (r.ferias) {
      const x = r.ferias; bloco("Valor líquido estimado das férias", R(x.liquido), `São ${x.dias} dias de descanso${x.abono ? `, com ${x.abono} dias vendidos` : ""}. O pagamento deve ser feito até dois dias antes do início.`);
      saida.append(contas("O que entra nas férias", x.verbas, "Total bruto", x.bruto)); if (x.descontos.length) saida.append(contas("Descontos das férias", x.descontos, "Total dos descontos", x.desc));
    }
    if (r.decimo) {
      const x = r.decimo; bloco("Valor líquido estimado do 13º", R(x.liquido), "A primeira parcela é paga até 30 de novembro, e a segunda, até 20 de dezembro.");
      saida.append(contas("13º salário", x.verbas)); if (x.descontos.length) saida.append(contas("Descontos do 13º", x.descontos, "Total dos descontos", x.desc));
      saida.append(contas("As duas parcelas", x.parcelas, "Total líquido", x.liquido));
    }
    if (r.avisos.length) { const s = el("section"), l = el("ul"); s.append(el("h3", "Pontos de atenção")); r.avisos.forEach(t => l.append(el("li", t))); s.append(l); saida.append(s); }
    if (focar) saida.querySelector("h2").focus();
  }
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  f.addEventListener("change", ev => {
    if (ev.target.dataset.dinheiro !== undefined && ev.target.value) { const n = dinheiro(ev.target.value); ev.target.value = n ? n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ""; }
    mostrar(); if (calculou) rodar(false);
  });
  mostrar();
}
