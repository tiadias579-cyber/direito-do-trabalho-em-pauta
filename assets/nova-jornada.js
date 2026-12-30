/* Simulador da nova jornada. Tudo roda no navegador: nada é enviado nem gravado.
   Mudança de regra: alterar ETAPAS. TETO: limite máximo dos benefícios do INSS, revisto a cada janeiro. */
const ETAPAS = [
  { rotulo: "Até 15/12/26", limite: 44 },
  { rotulo: "Desde 16/12/26", limite: 42, inicio: "2026-12-16" },
  { rotulo: "Desde 16/12/27", limite: 40, inicio: "2027-12-16" }
];
const TETO = { ano: 2026, valor: 8475.55 };
// Dias de trabalho e tamanho do ciclo. Nas escalas de semana fixa, a pessoa informa as horas por semana.
const CICLOS = { "12x36": [1, 2], "5x1": [5, 6], "4x2": [4, 6], "6x2": [6, 8] };

const centavos = v => Math.round((v + Number.EPSILON) * 100) / 100;
const reais = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const numero = v => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const duracao = h => { const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`; };

function simular(e, hoje) {
  const erros = [], ciclo = CICLOS[e.escala], porHora = e.forma === "hora";
  if (!ciclo && !(e.semanais > 0 && e.semanais <= 44)) erros.push(["semanais", "Informe as horas por semana, até 44."]);
  if (ciclo && e.escala !== "12x36" && !(e.diarias > 0 && e.diarias <= 10)) erros.push(["diarias", "Informe as horas por dia, até 10."]);
  if (!(e.salario > 0)) erros.push(["salario", porHora ? "Informe o valor da hora." : "Informe o salário mensal bruto."]);
  if (!(e.adicional >= 50)) erros.push(["adicional", "O adicional não pode ser menor que 50%."]);
  const piso = centavos(TETO.valor * 2.5);
  if (e.caso === "superior" && !porHora && e.salario > 0 && e.salario < piso) erros.push(["caso", `Esta regra exige remuneração mensal de pelo menos ${reais(piso)}, com o teto do INSS de ${TETO.ano}.`]);
  if (erros.length) return { erros };

  const doze = e.escala === "12x36", livre = e.caso === "superior";
  const porDia = doze ? (e.intervalo === "gozado" ? 11 : 12) : e.diarias;
  const media = ciclo ? porDia * ciclo[0] / ciclo[1] * 7 : e.semanais;
  const folgasAntes = ciclo ? 7 * (ciclo[1] - ciclo[0]) / ciclo[1] : e.escala === "6x1" ? 1 : e.escala === "5x2" ? 2 : 0;
  const atual = ETAPAS.reduce((a, x, i) => x.inicio && x.inicio <= hoje ? i : a, 0);

  const etapas = ETAPAS.map((x, i) => {
    const semana = Math.min(media, x.limite), dias = i || e.escala === "5x2" ? 5 : 6;
    // Nas escalas por ciclo, o divisor de jornada menor é discutido: a conta usa o geral
    const divisor = ciclo ? x.limite * 5 : semana * 5;
    // Quem recebe por hora tem a unidade ajustada para manter o ganho do mês (Portaria MTE 2.041/2026, art. 10, § 4º)
    const hora = porHora ? e.salario * Math.min(media, 44) / semana : e.salario / divisor;
    return { rotulo: i === 1 && e.caso === "publico" ? "Após adaptar o contrato" : x.rotulo, limite: x.limite, semana, divisor, hora: centavos(hora), extra: centavos(hora * (1 + e.adicional / 100)),
      porDia: ciclo ? porDia : semana / dias, folgas: i ? Math.max(2, folgasAntes) : folgasAntes, excesso: Math.max(0, media - x.limite) };
  });

  const [antes, agora, depois] = etapas, avisos = [], textos = [];
  const reduz = media > 40;
  if (livre) textos.push("Com diploma de nível superior e essa faixa de remuneração, os limites de duração do trabalho e o controle de jornada não se aplicam, salvo se o empregador ou a norma coletiva previr o contrário. Os dois dias de repouso por semana continuam garantidos.");
  else if (e.escala === "6x1") textos.push(`Trabalhar seis dias e folgar um deixou de ser a regra. Desde 16/12/2026 são dois dias de folga por semana, e as horas passam para cinco dias, em média ${duracao(agora.porDia)} por dia. Menos de duas folgas em uma semana só é possível com compensação prevista em acordo ou convenção coletiva.`);
  else if (e.escala === "5x2") textos.push(media > 42 ? `A escala já tem duas folgas e pode continuar. O que muda é a duração: de ${duracao(antes.porDia)} para até ${duracao(agora.porDia)} por dia, em média.` : reduz ? "A escala já tem duas folgas e pode continuar. A jornada só muda em 16/12/2027, quando o limite cai para 40 horas." : "A escala já tem duas folgas e cabe nos novos limites. A jornada continua igual.");
  else if (doze) textos.push("A escala 12x36 continua permitida, por acordo escrito, convenção ou acordo coletivo. As regras novas falam do limite de horas, contado pela média do mês, mas não dizem de forma expressa como as 36 horas de descanso valem para os dois repousos da semana.");
  else if (e.escala === "4x2") textos.push("A escala 4x2 já garante ao menos dois dias de folga em cada semana e pode continuar, se a média de horas ficar dentro do limite.");
  else if (ciclo) textos.push(`A escala ${e.escala} dá em média ${numero(folgasAntes)} folgas por semana, menos que as duas exigidas desde 16/12/2026. Ela precisa ser ajustada. Um acordo ou convenção coletiva pode mudar o momento das folgas, mas não diminuir a quantidade.`);
  else textos.push("Qualquer que seja a escala, são dois dias de repouso por semana desde 16/12/2026, um deles de preferência no domingo.");

  if (!livre) {
    if (doze) textos.push(media > 42 ? "" : media > 40 ? "Com plantões de 12 horas, a média é de 42 horas por semana. Ela cabe no limite atual. A partir de 16/12/2027, passa em 2 horas do limite de 40, e o excesso deve ser compensado ou pago como hora extra, conforme a norma coletiva." : `Com uma hora de intervalo fora da jornada, a média é de ${duracao(media)} por semana, dentro dos dois limites.`);
    else if (!reduz) textos.push("Jornadas de 40 horas ou menos não são reduzidas na mesma proporção. O direito às duas folgas vale do mesmo jeito.");
    if (!ciclo && e.escala !== "outra" && media > 40 && e.coletiva !== "sim") textos.push("Sem acordo ou convenção coletiva sobre o assunto, até 15/12/2027 a empresa pode dividir as 42 horas em cinco dias de até 8h24, sem adicional pelos 24 minutos acima da oitava hora. Foi o que o STF decidiu.");
  }
  if (e.coletiva === "sim") avisos.push("O acordo ou a convenção coletiva pode distribuir as horas de outra forma, desde que respeite o limite semanal e os dois repousos. As cláusulas incompatíveis perderam efeito em 16/12/2026.");
  if (e.coletiva === "nao_sei") avisos.push("Vale conferir se há acordo ou convenção coletiva da categoria. Ela pode mudar a distribuição das horas e o momento das folgas.");
  if (e.caso === "publico" && !livre) avisos.push("Em contratos da empresa com a administração pública, as duas folgas valem desde 16/12/2026, mas a redução das horas pode esperar o aditivo do contrato. O STF limitou essa espera a 180 dias da publicação da emenda, prazo que termina em abril de 2027. Até a mudança, continuam o limite e o divisor anteriores.");
  if (!ciclo && !livre && e.escala === "6x1" && media <= 40) avisos.push("Se o contrato ou a norma coletiva fixa um número de horas por dia, passar as mesmas horas semanais para cinco dias aumenta a jornada diária. Essa mudança pode ser discutida.");
  if (ciclo && !doze && porDia > 8) avisos.push("Mais de oito horas por dia só com compensação válida ou pagamento de horas extras.");
  if (porHora) avisos.push("O valor da hora sobe para manter o ganho do mês. A regra usa a média da remuneração dos 12 meses anteriores a 16/12/2026. A conta considera só o valor da hora informado, sem extras nem adicionais.");
  if (ciclo && !livre && !porHora) avisos.push("O valor da hora usa o divisor geral de cada período. Nesta escala, o divisor pode ser discutido.");
  else if (!ciclo && !porHora && !livre && media < 40) avisos.push("Para jornadas menores que 40 horas, a conta multiplica as horas semanais por cinco para achar o divisor. A norma coletiva pode prever outro.");
  if (livre) avisos.push("Empregados públicos têm regra própria. O teto do INSS muda todo ano, e o valor mínimo desta regra acompanha a mudança.");

  return { etapas, atual, media, livre, porHora, ciclo: !!ciclo, publico: e.caso === "publico", semDia: !!ciclo || e.escala === "outra", dobra: folgasAntes > 0 && folgasAntes < 2, textos: textos.filter(Boolean), avisos, reduz,
    passa: !livre ? etapas.map(x => x.excesso) : [0, 0, 0] };
}

if (typeof module !== "undefined") module.exports = { simular, duracao };

if (typeof document !== "undefined") {
  const f = document.getElementById("calculadora"), saida = document.getElementById("resultado");
  const v = n => f.elements[n].value;
  const dinheiro = s => {
    s = String(s).replace(/[^\d.,]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return parseFloat(s) || 0;
  };
  // Aceita 8, 8,5, 8:48 e 8h48
  const horas = s => {
    const m = /^(\d+)\s*[:h]\s*([0-5]?\d)?$/.exec(s = s.trim().toLowerCase()); if (m) return +m[1] + (+m[2] || 0) / 60;
    return /^\d+(?:[.,]\d+)?$/.test(s) ? +s.replace(",", ".") : NaN;
  };
  const el = (tag, texto, classe) => { const n = document.createElement(tag); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const mostrar = () => {
    f.querySelectorAll("[data-se]").forEach(b => { const [c, ops] = b.dataset.se.split("="); b.hidden = !ops.split(",").includes(v(c)); });
    f.querySelector("[data-rotulo]").textContent = v("forma") === "hora" ? "Valor da hora antes de 16/12/2026 (R$)" : "Salário mensal bruto (R$)";
  };
  let calculou = false;
  function rodar(focar) {
    const d = new Date(), hoje = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const r = simular({ escala: v("escala"), semanais: horas(v("semanais")), diarias: horas(v("diarias")), intervalo: v("intervalo"), forma: v("forma"), salario: dinheiro(v("salario")),
      adicional: parseFloat(v("adicional").replace(",", ".")), coletiva: v("coletiva"), caso: v("caso") }, hoje);
    f.querySelectorAll(".erro").forEach(n => n.remove());
    f.querySelectorAll("[aria-invalid]").forEach(n => { n.removeAttribute("aria-invalid"); n.removeAttribute("aria-errormessage"); });
    saida.replaceChildren();
    if (r.erros) {
      saida.hidden = true;
      r.erros.forEach(([campo, msg]) => { const c = f.elements[campo], p = el("span", msg, "erro"); p.id = "erro-" + campo; c.setAttribute("aria-invalid", "true"); c.setAttribute("aria-errormessage", p.id); c.after(p); });
      if (focar) f.querySelector("[aria-invalid]").focus();
      return;
    }
    saida.hidden = false;
    const alvo = r.etapas[Math.max(1, r.atual)], antes = r.etapas[0], topo = el("div", "", "total");
    const h = el("h2", r.publico && r.atual < 2 ? "Sua jornada depois da adaptação do contrato" : r.atual < 2 ? "Sua jornada desde 16/12/2026" : "Sua jornada desde 16/12/2027"); h.tabIndex = -1;
    topo.append(h, el("p", r.livre ? "2 folgas por semana" : `${duracao(alvo.semana)} por semana`, "valor"));
    const compara = alvo.hora > antes.hora ? `Sua hora ${r.porHora ? "deve passar" : "passa"} de ${reais(antes.hora)} para ${reais(alvo.hora)}.` : `O valor da hora continua ${reais(alvo.hora)}.`;
    topo.append(el("p", r.livre ? "Sem limite legal de horas. O salário não pode ser reduzido por causa da nova regra."
      : `${r.ciclo ? "Pela média, com" : "Com"} pelo menos dois dias de folga e sem redução do salário. ${compara}`));
    saida.append(topo);

    if (!r.livre) {
      const s = el("section"), t = el("table", "", "etapas"), cab = el("tr"), corpo = el("tbody"), th = el("thead"); s.append(el("h3", "O que muda em cada data"));
      const vazio = el("td"); cab.append(vazio, ...r.etapas.map(x => { const c = el("th", x.rotulo); c.scope = "col"; return c; })); th.append(cab);
      const linha = (nome, fn) => { const tr = el("tr"), c = el("th", nome); c.scope = "row"; tr.append(c, ...r.etapas.map(x => el("td", fn(x)))); corpo.append(tr); };
      linha("Limite da lei por semana", x => duracao(x.limite));
      linha(r.ciclo ? "Sua média por semana" : "Sua jornada por semana", x => duracao(x.semana));
      if (!r.semDia) linha("Média por dia", x => duracao(x.porDia));
      linha("Folgas por semana", x => x.folgas ? numero(x.folgas) : "1 ou mais");
      if (!r.porHora) { linha("Salário do mês", () => "igual"); linha("Divisor", x => numero(x.divisor)); }
      linha("Valor da hora", x => reais(x.hora)); linha("Hora extra", x => reais(x.extra));
      t.append(th, corpo); s.append(t); saida.append(s);
    }
    const s = el("section"); s.append(el("h3", "Sua escala")); r.textos.forEach(x => s.append(el("p", x))); saida.append(s);
    const i = Math.max(1, r.atual), passa = r.passa[i];
    if (passa > .01 && !(r.publico && i === 1)) {
      const c = el("section"), p = el("p", `Se você continuar trabalhando ${duracao(r.media)} por semana, ${duracao(passa)} passam do limite atual. Sem compensação válida, esse tempo é hora extra. ${r.dobra ? "O trabalho em um dia de folga, sem outra folga na mesma semana, é pago em dobro. " : ""}Para estimar o valor com os reflexos, use a `), a = el("a", "calculadora de horas extras");
      a.href = document.getElementById("link-extras").href; p.append(a, "."); c.append(el("h3", "Se a jornada antiga continuar"), p); saida.append(c);
    }
    if (r.avisos.length) { const a = el("section"), ul = el("ul"); a.append(el("h3", "Pontos de atenção")); r.avisos.forEach(x => ul.append(el("li", x))); a.append(ul); saida.append(a); }
    if (focar) { h.focus({ preventScroll: true }); saida.scrollIntoView({ block: "start" }); }
  }
  f.addEventListener("change", ev => {
    if (ev.target.name === "escala" && ["6x1", "5x2", "outra"].includes(v("escala")) && !v("semanais")) f.elements.semanais.value = "44";
    if (ev.target.hasAttribute("data-dinheiro")) { const n = dinheiro(ev.target.value); if (n) ev.target.value = n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    mostrar(); if (calculou) rodar(false);
  });
  f.addEventListener("submit", ev => { ev.preventDefault(); calculou = true; rodar(true); });
  mostrar();
}
