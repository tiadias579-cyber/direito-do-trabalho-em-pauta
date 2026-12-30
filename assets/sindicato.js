/* Consulta de sindicato por CNPJ. Os dados da empresa vêm de APIs públicas com a base da Receita Federal.
   Os sindicatos vêm do CNES (Ministério do Trabalho), em assets/sindicatos/UF.json, gerado por ferramentas/sindicatos.py.
   O Mediador (MTE) tem reCAPTCHA e não pode ser consultado pela página: a confirmação fica com quem consulta. */
const MEDIADOR = "https://mediador.trabalho.gov.br/sistemas/mediador/ConsultarInstColetivo";
const FONTES = ["https://brasilapi.com.br/api/cnpj/v1/", "https://minhareceita.org/"];

/* Regras por atividade. Chave: começo do CNAE (vale a mais longa).
   m: palavras para o campo "Categoria" do Mediador; f: descrição típica da categoria; r: indício mais fraco; n: descarta.
   Os textos são comparados em minúsculas e sem acento. */
const IND = "(ind|industrias?)\\b[^|]{0,60}";
const METAL = { m: ["metalúrgicas"], f: /metalurgic|siderurgic|material (eletrico|eletronico)|ind\w* (de )?mecanic/, r: /metal|mecanic/, n: /oficinas? mecanic|aposentad/ };
const TI = { m: ["processamento de dados", "tecnologia da informação"], f: /processamentos? de dados|tecnologia da informacao/, r: /informatica|software/ };
const SAUDE = { m: ["saúde", "hospitais"], f: /(estab\w*|servicos?|empregados|trabalhadores|profissionais) (de|em|dos|da|na area da) (servicos? de )?saude|casas de saude|hospita/, r: /saude|clinicas/, n: /agentes? comunitari|endemias|animal|veterinari|cooperativas? (medicas|de servicos medic)|hospitalidade|lavanderia|securitari|asseio/ };
const FILANTROPIA = { m: ["beneficentes", "assistência social"], f: /beneficen|beneficien|filantrop|assistencia social/, r: /entidades culturais|senalba|assistencia ao menor/ };
const FORA_TRANSP = /^[^|]*escritorio|cargas proprias|proprias|autonomos|auto ?-?escola|moto escola|formacao de condutores|ambulanci|motocicl|tipo moto|motoboy|taxi|transportes? escolar|lixo|guincho|maritim|marinha/;
const CARGAS = { m: ["cargas", "transportes rodoviários"], f: /transportes? rodoviarios?( de| em)? cargas?|rodoviarios de cargas?|cargas secas/, r: /transportes? rodoviarios?|condutores|rodoviarios/, n: FORA_TRANSP, d: true };
const ONIBUS = { m: ["passageiros", "transportes rodoviários"], f: /transportes? (rodoviarios?|coletivos?|urbanos?)[^|]{0,30}passageiros|onibus|transportes? coletivos?/, r: /transportes? rodoviarios?|rodoviarios|condutores/, n: FORA_TRANSP, d: true };
const COMERCIO = { m: ["comércio"], f: /(empregados|empreg|emp|trabalhadores|trab)\.? (no|do|em) com(ercio)?\b(?! (hotel|de min|de drog|de cafe|armaz|de deriv|de comb))|comerciari/, r: /comercio (varejista|atacadista|lojista)/, n: /agentes? autonomos?|vendedores|entidades sindicais|nos sindicatos|hoteleir/ };
const REGRAS = {
  "01": { m: ["rurais"], f: /trabalhador(es|as)?( e trabalhadoras)? (na agricultura|rura)|empregados rurais|assalariad\w+ rurais|\bstr\b/, r: /rural|rurais|agricultura/ }, "03": { m: ["pesca", "pescadores"], f: /pescador|\bpesca\b/ },
  "05": { m: ["mineração", "extrativas"], f: /mineracao|mineiros|extrativ|extracao/ }, "06": { m: ["petróleo"], f: /petroleiros|petroleo/, n: /comercio|postos de|hotelaria/ }, "09": { m: ["petróleo", "extrativas"], f: /petroleiros|petroleo|extrativ/, n: /comercio|postos de|hotelaria/ },
  "10": { m: ["alimentação"], f: new RegExp(IND + "(aliment|laticin|carnes|panifica|acucar)|industrias da alimentacao"), r: /alimentacao|alimenticia/, n: /refeicoes|abastecimento|fast food|cestas/ }, "1091": { m: ["panificação", "alimentação"], f: /panific|padaria|confeitaria/, r: /ind\w*[^|]{0,30}alimenta/, n: /maritim/ }, "11": { m: ["bebidas"], f: /bebidas|cerveja/, r: /ind\w*[^|]{0,30}alimenta/, n: /comercio|depositos/ }, "12": { m: ["fumo"], f: /\bfumo|tabaco/ },
  "13": { m: ["têxteis", "fiação"], f: /texte?il|texteis|fiacao|tecelagem/ }, "14": { m: ["vestuário", "confecções"], f: /vestuario|confeccoes|costureir|alfaiat/, r: /roupas/ }, "15": { m: ["calçados", "couro"], f: /calcad|sapateir|couro/, n: /comercio/ }, "16": { m: ["madeira", "mobiliário"], f: /madeira|mobiliario|serraria|marcene/, n: /papel/ }, "17": { m: ["papel", "papelão"], f: /papel|celulose/ }, "18": { m: ["gráficas"], f: /grafic/, n: /cinemato|fotogra|geografic/ },
  "19": { m: ["petróleo"], f: /petroleiros|petroleo|alcool|etanol/, n: /comercio|postos de|hotelaria/ }, "20": { m: ["químicas"], f: /quimic/, r: /plastic/ }, "21": { m: ["farmacêuticas", "químicas"], f: /ind\w*[^|]{0,60}farmaceutic|quimic/, n: /comercio|farmaceuticos profissionais/ }, "22": { m: ["plásticas", "borracha"], f: /plastic|borracha/, r: /quimic/ }, "23": { m: ["cerâmica", "cimento"], f: /ceramic|cimento|vidro|olaria|marmore/, r: /construcao/ },
  "24": METAL, "25": METAL, "26": METAL, "27": METAL, "28": METAL, "29": METAL, "30": METAL, "33": METAL, "31": { m: ["mobiliário", "móveis"], f: /mobiliario|moveis|marcene/, n: /comercio/ }, "32": { m: ["indústrias"], f: /brinquedos|joalher|instrumentos musicais/, r: /trabalhadores nas industrias/ },
  "35": { m: ["energia"], f: /energia|eletricitari|urbanitari/, r: /eletric/, n: /material eletric|instala/ }, "36": { m: ["água", "saneamento"], f: /saneamento|agua[^|]{0,15}esgoto|urbanitari|purificacao/ }, "37": { m: ["esgoto", "saneamento"], f: /saneamento|esgoto|urbanitari/ }, "38": { m: ["limpeza urbana", "asseio"], f: /limpeza (publica|urbana)|asseio/, r: /limpeza/ },
  "41": { m: ["construção civil"], f: /construcao civil/, r: /construcao/, n: /comercio/ }, "42": { m: ["construção pesada", "construção"], f: /construcao pesada|construcao de estradas|pavimentacao|terraplen/, r: /construcao/, n: /comercio/ }, "43": { m: ["construção civil", "instalações"], f: /construcao civil/, r: /construcao|instalac/, n: /comercio/ },
  "45": COMERCIO, "4520": { m: ["reparação de veículos", "metalúrgicas"], f: /reparacao de veiculos|oficinas? mecanic/, r: /metalurgic|comerciari|empregados no comercio/ }, "46": COMERCIO, "47": COMERCIO, "4731": { m: ["combustíveis", "postos"], f: /postos de|\bcombustive/, n: /exceto os de postos|metalurg/ }, "4771": { m: ["farmácias", "drogas"], f: /farmacia(s)?\b|drogaria|comercio de drogas/, r: COMERCIO.f, n: /farmaceuticos profissionais|animal|agentes? autonomos?|hoteleir/ },
  "49": CARGAS, "4911": { m: ["ferroviárias"], f: /ferrov/ }, "4921": ONIBUS, "4922": ONIBUS, "4923": { m: ["táxi"], f: /\btaxi/ }, "4924": { m: ["transporte escolar"], f: /transportes? escolar/, r: /rodoviarios/ }, "4929": ONIBUS, "4930": CARGAS, "50": { m: ["marítimos", "aquaviários"], f: /maritim|aquaviari|fluvia|marinha mercante|marinheir/ }, "51": { m: ["aeroviários", "aeronautas"], f: /aeroviari|aeronaut|transportes? aereo/ },
  "52": { m: ["logística", "armazéns"], f: /logistica|armaze|armagens gerais/, r: /transportes? rodoviarios?|portuari/, n: /cafe/ }, "5223": { m: ["estacionamentos"], f: /estacionament|garage/ }, "53": { m: ["entregas", "correios"], f: /correios|entregas|logistica postal|motociclist|mensageir/ },
  "55": { m: ["hotéis"], f: /hoteis|hotel|hospedagem/, n: /pet ?shop|canis/ }, "56": { m: ["restaurantes", "bares"], f: /restaurantes|bares|hoteis|hoteleir|gastronom/, r: /refeicoes/, n: /pet ?shop|canis/ }, "58": { m: ["jornais", "editoras"], f: /jorna(l|is)|editora|edit\.? livros/, n: /jornalistas|jornaleir/ }, "59": { m: ["cinema", "audiovisual"], f: /cinemato|audiovisual|videogra/ }, "60": { m: ["rádio", "televisão"], f: /radiodifusao|televisao|radialist/, n: /assinatura/ }, "61": { m: ["telecomunicações"], f: /telecomunicac|telefonic/ },
  "62": TI, "63": TI, "64": { m: ["bancos", "bancários"], f: /bancari|\bbancos\b/, r: /financeir|financiari|credito/ }, "6424": { m: ["cooperativas de crédito", "bancos"], f: /cooperativas? de credito/, r: /bancari|cooperativas/ }, "65": { m: ["seguros", "securitários"], f: /seguros|securitari/, n: /corretores/ }, "66": { m: ["seguros", "agentes autônomos"], f: /agentes autonomos|assessoramento/, r: /securitari|seguros|mercado de capitais/, n: /corretores/ }, "68": { m: ["imóveis"], f: /imoveis|imobiliari|secovi/, r: /condominio/, n: /corretores/ },
  "69": { m: ["agentes autônomos", "assessoramento"], f: /assessoramento|agentes autonomos|contabil/, n: /contadores|contabilistas|^[^|]*(seguros|securitari)/ }, "6911": { m: ["escritórios de advocacia", "agentes autônomos"], f: /advocacia|sociedades de advogados/, r: /assessoramento|agentes autonomos/, n: /^[^|]*(seguros|securitari)/ }, "70": { m: ["assessoramento", "agentes autônomos"], f: /assessoramento|agentes autonomos/, n: /^[^|]*(seguros|securitari)/ }, "71": { m: ["engenharia"], f: /engenharia consultiva|empresas de (arquitetura|engenharia)|consultoria/, r: /assessoramento/ }, "72": { m: ["pesquisa"], f: /pesquisas?\b/, n: /miner|petrol/ }, "73": { m: ["publicidade", "propaganda"], f: /publicitari|agencias? de (publicidade|propaganda)|empresas? de propaganda/, n: /propagandistas/ }, "74": { m: ["assessoramento", "agentes autônomos"], f: /assessoramento|agentes autonomos/, n: /^[^|]*(seguros|securitari)/ }, "75": { m: ["veterinárias", "pet shops"], f: /pet shop|veterinari/ },
  "77": { m: ["locação"], f: /locadora|locacao/, n: /imoveis/ }, "78": { m: ["trabalho temporário", "terceirizados"], f: /trabalho temporario|temporarios|terceiriza/, r: /asseio/ }, "79": { m: ["turismo"], f: /turismo|agencias de viage/, n: /guias/ }, "80": { m: ["vigilância", "segurança"], f: /vigilan|seguranca privada|seguranca e vigil/, n: /sanitaria/ }, "81": { m: ["asseio", "conservação"], f: /asseio|limpeza/, r: /conservacao/, n: /elevador|industrias? de|construcao|assistencia tecnica/ }, "8112": { m: ["condomínios", "edifícios"], f: /condominio|edificios/ }, "82": { m: ["assessoramento", "agentes autônomos"], f: /assessoramento|agentes autonomos/, n: /^[^|]*(seguros|securitari)/ }, "8220": { m: ["telemarketing", "teleatendimento"], f: /telemarketing|teleatend/, r: /telecomunicac|telefonic/ },
  "85": { m: ["ensino", "escolar"], f: /administracao escolar|professores|(estabelecimentos|instituicoes|entidades) (particulares )?de ensino|ensino particular/, r: /ensino|educacao/, n: /municipal de|publico|estadua(l|is) de educ|educacao fisica/ }, "8591": { m: ["academias", "esportivos"], f: /academias|esportiv/ }, "86": SAUDE, "87": SAUDE, "8800": FILANTROPIA, "88": FILANTROPIA,
  "90": { m: ["artistas", "diversões"], f: /artistas|espetaculos|casas de diversoes|teatra/ }, "93": { m: ["clubes", "academias"], f: /clubes|academias|diversoes|esportiv/, n: /atletas|treinador/ }, "94": { m: ["entidades", "beneficentes"], f: /entidades (culturais|sindicais)|senalba|beneficen|religios|associacoes/ }, "95": { m: ["assistência técnica", "manutenção"], f: /assistencia tecnica/, r: /reparacao|manutencao/, n: /elevador/ },
  "9601": { m: ["lavanderias"], f: /lavanderia/ }, "9602": { m: ["beleza", "cabeleireiros"], f: /beleza|cabeleireir/, n: /autonomos/ }, "9603": { m: ["funerárias"], f: /funerari|cemiterio/ }, "97": { m: ["domésticos"], f: /domestic/ }
};
const COPIAS = { "02": "01", "07": "05", "08": "05", "39": "81" };
function regra(cnae) {
  for (const n of [4, 2]) { const k = String(cnae).slice(0, n); if (REGRAS[k]) return REGRAS[k]; if (COPIAS[k]) return REGRAS[COPIAS[k]]; }
  return null;
}
const plano = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const nomeCidade = t => plano(t).replace(/[^a-z0-9]+/g, " ").trim();
/* O que vem depois de "exceto" é o que o sindicato NÃO representa: fica fora da comparação. */
const semExcecao = t => plano(t).split(/\bexceto|\bexcetua|\bexclu/)[0];

/* Sindicatos com base na cidade. Cada registro: [nome, categoria, classe, cnpj, cidades (0 = estado inteiro)]. */
const daCidade = (dados, i) => dados.sindicatos.filter(s => s[4] === 0 || s[4].includes(i));
function pontuar(s, g) {
  const nome = semExcecao(s[0]), cat = semExcecao(s[1]).slice(0, 700), t = nome + " | " + cat;
  if (g.n && g.n.test(t)) return 0;
  let p = 0;
  if (g.f.test(nome)) p += 6; if (g.f.test(cat.slice(0, 160))) p += 5; else if (g.f.test(cat)) p += 3;
  if (!p && g.r) p = (g.r.test(nome) ? 2 : 0) + (g.r.test(cat) ? 2 : 0);
  if (!p) return 0;
  if (s[2] === "D" && !g.d) p -= 2;
  if (s[4] !== 0) p += s[4].length <= 5 ? 1.5 : s[4].length <= 100 ? 1 : 0.5;
  return p;
}
function provaveis(lista, cnae) {
  const g = regra(cnae); if (!g) return [];
  const p = lista.filter(s => "ERD".includes(s[2])).map(s => [pontuar(s, g), s]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
  if (!p.length) return [];
  const corte = p[0][0] >= 5 ? Math.max(4.5, p[0][0] - 5) : 0;
  const r = p.filter(x => x[0] >= corte).slice(0, 5).map(x => x[1]);
  r.fracos = !corte; return r; /* fracos: só houve indício indireto */
}

/* Aceita o CNPJ com letras, emitido desde julho de 2026: cada caractere vale o código ASCII menos 48. */
const limparCNPJ = t => String(t).toUpperCase().replace(/[^0-9A-Z]/g, "");
function cnpjValido(c) {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const dv = b => { let p = 2, s = 0; for (let i = b.length - 1; i >= 0; i--) { s += (b.charCodeAt(i) - 48) * p; p = p === 9 ? 2 : p + 1; } return s % 11 < 2 ? 0 : 11 - s % 11; };
  const a = dv(c.slice(0, 12)); return c.slice(12) === `${a}${dv(c.slice(0, 12) + a)}`;
}
const formatarCNPJ = c => c.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
const formatarCNAE = c => c.replace(/^(\d{4})(\d)(\d{2})$/, "$1-$2/$3");
/* O nome de empresário individual pode terminar com o CPF do dono: não mostrar. */
const semCPF = n => String(n || "").replace(/[\s-]*\d{3}\.?\d{3}\.?\d{3}-?\d{2}\s*$/, "").trim();
const cod = n => n ? String(n).replace(/\D/g, "").padStart(7, "0") : "";
function lerEmpresa(d) {
  return { nome: semCPF(d.razao_social), fantasia: semCPF(d.nome_fantasia), situacao: String(d.descricao_situacao_cadastral || "").toLowerCase(), cidade: d.municipio || "", uf: d.uf || "",
    cnae: cod(d.cnae_fiscal), atividade: d.cnae_fiscal_descricao || "", matriz: d.identificador_matriz_filial === 1, publica: /^1/.test(String(d.codigo_natureza_juridica || "")) };
}

/* Devolve { empresa }, { ausente: true } ou { falha: true }. */
async function buscarEmpresa(cnpj, pedir) {
  let ausente = false;
  for (const fonte of FONTES) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
    try {
      const r = await pedir(fonte + cnpj, { signal: c.signal, referrerPolicy: "no-referrer", credentials: "omit" });
      if (r.ok) { const d = await r.json(); if (d && d.razao_social) return { empresa: lerEmpresa(d) }; }
      else if (r.status === 404) ausente = true;
    } catch (e) { /* tenta a próxima fonte */ } finally { clearTimeout(t); }
  }
  return ausente ? { ausente } : { falha: true };
}

if (typeof document !== "undefined") {
  const f = document.getElementById("consulta"), saida = document.getElementById("resultado"), andamento = document.getElementById("andamento"), campo = f.elements.cnpj, botao = f.querySelector("button");
  const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
  const TIPOS = { E: "Empregados", R: "Trabalho rural", D: "Categoria diferenciada", S: "Servidores públicos", L: "Profissionais liberais", A: "Trabalhadores avulsos", U: "Autônomos" };
  const pasta = document.currentScript.src.replace(/[^/]*$/, "sindicatos/"), guardados = {};
  const el = (t, texto, classe) => { const n = document.createElement(t); if (texto) n.textContent = texto; if (classe) n.className = classe; return n; };
  const copiado = el("p", "", "copiado"); copiado.setAttribute("role", "status");
  let apagar;
  const copiar = texto => {
    const b = el("button", texto, "copiar"); b.type = "button"; b.setAttribute("aria-label", `Copiar ${texto}`);
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(texto); copiado.textContent = `Copiado: ${texto}`; } catch (e) { copiado.textContent = `Não foi possível copiar. Digite: ${texto}`; }
      clearTimeout(apagar); apagar = setTimeout(() => { copiado.textContent = ""; }, 4000);
    });
    return b;
  };
  const item = (...partes) => { const li = el("li"); li.append(...partes); return li; };
  const contas = itens => { const dl = el("dl", "", "contas dados"); itens.forEach(([n, val, nota]) => { const d = el("div"), dt = el("dt", n); if (nota) dt.append(el("small", nota)); d.append(dt, el("dd", val)); dl.append(d); }); return dl; };
  const seletor = (rotulo, opcoes, valor) => { const l = el("label", rotulo + " "), s = el("select"); opcoes.forEach(([v, t]) => { const o = el("option", t); o.value = v; s.append(o); }); if (valor !== undefined) s.value = valor; l.append(s); return [l, s]; };
  const erro = msg => { const p = el("span", msg, "erro"); p.id = "erro-cnpj"; campo.setAttribute("aria-invalid", "true"); campo.setAttribute("aria-errormessage", p.id); campo.after(p); campo.focus(); };
  const carregar = async uf => { if (!guardados[uf]) { const r = await fetch(`${pasta}${uf}.json`); if (!r.ok) throw new Error(r.status); guardados[uf] = await r.json(); } return guardados[uf]; };
  const minusculas = t => t.toLowerCase().replace(/(^|[\s(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (D[aeo]s?|E) /g, m => m.toLowerCase()).replace(/ (D[aeo]s?|E) /g, m => m.toLowerCase());
  const curto = (t, n) => t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + "…" : t;
  const onde = s => s[4] === 0 ? "todo o estado" : s[4].length === 1 ? "só esta cidade" : `${s[4].length} cidades do estado`;
  const ficha = s => {
    const li = el("li"); li.append(el("strong", s[0]), el("span", s[1] ? `Categoria: ${curto(s[1], 330)}` : "Categoria não informada na lista."));
    const p = el("p", `${TIPOS[s[2]]}. Alcance: ${onde(s)}. CNPJ `); p.append(copiar(formatarCNPJ(s[3]))); li.append(p); return li;
  };

  function mostrar(cnpj, e) {
    saida.replaceChildren(); saida.hidden = false;
    const h = el("h2", e ? e.nome : "Consulta pela cidade"); h.tabIndex = -1; saida.append(h);
    if (e) {
      const linhas = [["CNPJ", formatarCNPJ(cnpj), e.matriz ? "Matriz" : "Filial"]];
      if (e.fantasia) linhas.push(["Nome fantasia", e.fantasia]);
      linhas.push(["Cidade", `${e.cidade}/${e.uf}`], ["Atividade principal", e.atividade, `CNAE ${formatarCNAE(e.cnae)}`]);
      if (e.situacao) linhas.push(["Situação na Receita", e.situacao]);
      saida.append(contas(linhas));
      if (e.situacao && e.situacao !== "ativa") saida.append(el("p", "A empresa não está ativa na Receita. Na pesquisa de documentos, procure também os não vigentes, da época do contrato."));
      if (e.publica) saida.append(el("p", "É um órgão ou entidade pública, com regras próprias. Os sindicatos indicados podem não servir."));
    } else saida.append(el("p", "Não foi possível ler os dados deste CNPJ agora, e por isso o sindicato não pode ser indicado. Confira a conexão com a internet e tente de novo. Se preferir, escolha a cidade abaixo."));

    const local = el("div", "", "formulario local"), [lu, su] = seletor("Estado do trabalho", [["", "Escolha"], ...UFS.map(u => [u, u])], e ? e.uf : ""), [lc, sc] = seletor("Cidade do trabalho", [["", "Escolha"]]);
    local.append(lu, lc); const atividade = e ? e.cnae : "";
    const lista = el("section"); lista.setAttribute("aria-live", "polite"); saida.append(local, lista);
    let vez = 0;
    async function cidades(cidade) {
      const esta = ++vez, uf = su.value; sc.replaceChildren(new Option("Escolha", "")); lista.replaceChildren();
      if (!UFS.includes(uf)) return;
      try {
        const d = await carregar(uf); if (esta !== vez) return;
        d.cidades.forEach((c, i) => sc.add(new Option(minusculas(c), i)));
        const i = cidade ? d.cidades.findIndex(c => nomeCidade(c) === nomeCidade(cidade)) : -1; if (i >= 0) sc.value = i;
        listar();
      } catch (x) { if (esta === vez) lista.replaceChildren(el("p", "Não foi possível abrir a lista de sindicatos. Confira a conexão e tente de novo.")); }
    }
    function listar() {
      const d = guardados[su.value]; lista.replaceChildren(); if (!d) return;
      if (sc.value === "") { lista.append(el("p", "Escolha a cidade do trabalho para ver os sindicatos.")); return; }
      const todos = daCidade(d, +sc.value).filter(s => s[2] !== "P"), bons = atividade ? provaveis(todos, atividade) : [], cidade = minusculas(d.cidades[+sc.value]);
      if (bons.length) {
        const ul = el("ul", "", "fichas"), outros = bons.slice(1);
        lista.append(el("h3", bons.fracos ? `Sindicato mais próximo da atividade em ${cidade}` : `Sindicato da atividade registrada em ${cidade}`));
        if (bons.fracos) lista.append(el("p", "Nenhum sindicato tem categoria igual à atividade registrada. Este é o mais próximo."));
        ul.append(ficha(bons[0])); lista.append(ul);
        if (outros.length) { const det = el("details"), u = el("ul", "", "fichas"); outros.forEach(s => u.append(ficha(s))); det.append(el("summary", outros.length === 1 ? "Outro sindicato possível" : `Outros sindicatos possíveis (${outros.length})`), u); lista.append(det); }
        const p = el("p", "", "aviso-calculo"); p.append(el("strong", "Simples consulta, pela atividade registrada."), ` Foi usada só a atividade principal que a empresa declarou à Receita Federal: ${e.atividade}. Se na prática ela faz outra coisa, ou se a profissão tem sindicato próprio, o sindicato pode ser outro. O advogado deve confirmar o enquadramento.`); lista.append(p);
      } else {
        const l = el("label", "Palavra da categoria "), q = el("input"), ul = el("ul", "", "fichas"), n = el("p"), caixa = el("div", "", "formulario"); q.type = "search"; q.placeholder = "Exemplo: hoteleiro"; l.append(q); caixa.append(l);
        lista.append(el("h3", atividade ? "Nenhum sindicato encontrado para essa atividade" : "Procure pela atividade"), el("p", atividade ? "A categoria pode ser representada por uma federação ou estar registrada com outro nome. Procure por uma palavra." : "Sem os dados do CNPJ, digite uma palavra que descreva a atividade da empresa."), caixa, n, ul);
        q.addEventListener("input", () => {
          const t = plano(q.value).split(/\s+/).filter(x => x.length > 2), r = t.length ? todos.filter(s => { const x = semExcecao(s[0]) + " " + semExcecao(s[1]); return t.every(y => x.includes(y)); }) : [];
          ul.replaceChildren(...r.slice(0, 15).map(ficha)); n.textContent = r.length > 15 ? `Mostrando 15 de ${r.length}. Digite mais uma palavra.` : r.length || !t.length ? "" : "Nada encontrado com essas palavras.";
        });
      }
      const [ano, mes] = d.mes.split("-"); lista.append(el("p", `Lista do Ministério do Trabalho de ${mes}/${ano}. Sindicatos criados ou alterados depois não aparecem.`, "nota-lista"));
    }
    su.addEventListener("change", () => cidades()); sc.addEventListener("change", listar); cidades(e && e.cidade);

    const s2 = el("section"), ol = el("ol"), g = e && regra(e.cnae); s2.append(el("h3", "Confirme no Mediador"), el("p", "O Mediador é o sistema oficial em que ficam os acordos e as convenções coletivas."));
    ol.append(item("Copie o CNPJ do sindicato, abra o Mediador, marque “CNPJ/CAEPF” e cole o número."), item("Em “Vigência”, escolha “Vigentes” e clique em “Pesquisar”."),
      item("Abra o documento e veja a cláusula “Abrangência”: ela deve citar a categoria e a cidade do trabalho."),
      item("Repita a pesquisa com o CNPJ da empresa, ", copiar(formatarCNPJ(cnpj)), ". Se houver acordo próprio, ele mostra o sindicato que o assinou."));
    if (g) { const li = item("Se nada aparecer, pesquise só por “Categoria”, com "); g.m.forEach((p, i) => li.append(i ? " ou " : "", copiar(p))); li.append("."); ol.append(li); }
    const a = el("a", "Abrir o Mediador", "botao botao-escuro"); a.href = MEDIADOR; a.target = "_blank"; a.rel = "noopener noreferrer";
    s2.append(ol, a); saida.append(s2, copiado);
    h.focus({ preventScroll: true }); saida.scrollIntoView({ block: "start" });
  }

  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    if (botao.disabled) return;
    f.querySelectorAll(".erro").forEach(n => n.remove()); campo.removeAttribute("aria-invalid"); campo.removeAttribute("aria-errormessage"); saida.hidden = true;
    const c = limparCNPJ(campo.value);
    if (!cnpjValido(c)) return erro(c.length === 14 ? "Confira o CNPJ: os dígitos finais não batem." : "O CNPJ tem 14 caracteres.");
    campo.value = formatarCNPJ(c); botao.disabled = true; andamento.textContent = "Consultando…";
    const r = await buscarEmpresa(c, (u, o) => fetch(u, o));
    botao.disabled = false; andamento.textContent = "";
    if (r.ausente) return erro("Esse CNPJ não foi encontrado na base consultada. Empresas abertas há pouco tempo podem demorar a aparecer.");
    mostrar(c, r.empresa);
  });
}
