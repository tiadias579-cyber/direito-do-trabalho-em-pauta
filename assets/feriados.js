"use strict";
// Feriados nacionais, estaduais e municipais. Datas municipais conferidas em 31/12/2026, pelas relações de 2027 (SP: relação do TJSP das cidades-sede de comarca) e de 2026 (interior do AC e de RO).
const FERIADOS = (() => {
  const D = 864e5, t = (a, m, d) => Date.UTC(a, m - 1, d), semana = x => new Date(x).getUTCDay();
  function pascoa(a) {
    const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30;
    const i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j;
    const m = 3 + Math.floor((l + 40) / 44); return Date.UTC(a, m - 1, l + 28 - 31 * Math.floor(m / 4));
  }
  const ESTADOS = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };
  const NACIONAIS = [["01/01", "Confraternização Universal"], ["P-2", "Sexta-feira Santa"], ["21/04", "Tiradentes"], ["01/05", "Dia do Trabalho"], ["07/09", "Independência do Brasil"], ["12/10", "Nossa Senhora Aparecida"], ["02/11", "Finados"], ["15/11", "Proclamação da República"], ["20/11", "Consciência Negra", 2024], ["25/12", "Natal"]];
  // [data, nome, primeiro ano, último ano]. "P+n" conta a partir da Páscoa.
  const NEGRA = (de, ate = 2023) => ["20/11", "Consciência Negra", de, ate];
  const ESTADUAIS = {
    AC: [["15/06", "Aniversário do Acre"]],
    AL: [["24/06", "São João"], ["29/06", "São Pedro"], ["16/09", "Emancipação Política de Alagoas"], NEGRA(0), ["30/11", "Dia do Evangélico", 2013]],
    AM: [["05/09", "Elevação do Amazonas a Província"], NEGRA(2010)],
    AP: [["19/03", "São José"], ["15/05", "Dia de Cabralzinho"], ["13/09", "Criação do Território do Amapá"], NEGRA(2008)],
    BA: [["02/07", "Independência da Bahia"]],
    CE: [["25/03", "Data Magna do Ceará"]],
    DF: [["P+60", "Corpus Christi"], ["30/11", "Dia do Evangélico"]],
    ES: [["P+8", "Nossa Senhora da Penha", 2020]],
    GO: [["26/07", "Fundação da Cidade de Goiás"]],
    MA: [["28/07", "Adesão do Maranhão à Independência"]],
    MG: [], MS: [["11/10", "Criação do Estado"]], MT: [NEGRA(2003)],
    PA: [["15/08", "Adesão do Pará à Independência"]],
    PB: [["05/08", "Fundação do Estado"]],
    PE: [["06/03", "Data Magna de Pernambuco", 2018]],
    PI: [["19/10", "Dia do Piauí"]],
    PR: [["19/12", "Emancipação do Paraná", 0, 2013]],
    RJ: [["P-47", "Terça-feira de Carnaval", 2009], ["23/04", "São Jorge", 2008], ["P+60", "Corpus Christi", 2026], NEGRA(2002)],
    RN: [["03/10", "Mártires de Cunhaú e Uruaçu", 2007]],
    RO: [["04/01", "Criação do Estado"]], RR: [["05/10", "Criação do Estado"]],
    RS: [["20/09", "Revolução Farroupilha"]], SC: [],
    SE: [["08/07", "Emancipação Política de Sergipe"]],
    SP: [["09/07", "Revolução Constitucionalista"], NEGRA(2023)],
    TO: [["18/03", "Dia da Autonomia", 0, 2008], ["15/08", "Senhor do Bonfim", 2025], ["08/09", "Nossa Senhora da Natividade"], ["05/10", "Criação do Estado"]]
  };
  // Acre: feriado de terça, quarta ou quinta passa para a sexta (Lei estadual 2.126/2009); se a sexta já é feriado, para a véspera, como em 2026.
  const ACRE = [["23/01", "Dia do Evangélico", 2005], ["20/01", "Dia do Católico", 2017], ["08/03", "Dia da Mulher", 2002], ["05/09", "Dia da Amazônia", 2004], ["17/11", "Tratado de Petrópolis", 0]];
  // CC = Corpus Christi; CARN = terça de Carnaval; Pn = n dias depois da Páscoa.
  const CIDADES = {
  AC: "Rio Branco:28/12|Cruzeiro do Sul:15/08,28/09|Epitaciolândia:20/01,28/04|Feijó:27/06,21/12|Plácido de Castro:30/03,13/07|Sena Madureira:08/04,25/09,08/12",
  AL: "Maceió:CC,27/08,08/12",
  AM: "Manaus:CARN,CC,24/10,08/12",
  AP: "Macapá:04/02",
  BA: "Salvador:CC,24/06,08/12",
  CE: "Fortaleza:19/03,CC,15/08",
  ES: "Vitória:CC,08/09",
  GO: "Goiânia:24/05,CC,24/10",
  MA: "São Luís:CC,29/06,08/09,08/12",
  MG: "Belo Horizonte:CC,15/08,08/12",
  MS: "Campo Grande:13/06,26/08",
  MT: "Cuiabá:08/04,CC,08/12",
  PA: "Belém:CC,08/12",
  PB: "João Pessoa:24/06,08/12",
  PE: "Recife:24/06,16/07,08/12",
  PI: "Teresina:CC,16/08,08/12",
  PR: "Curitiba:CC,08/09",
  RJ: "Rio de Janeiro:20/01",
  RN: "Natal:06/01,CC,21/11",
  RO: "Porto Velho:24/01,24/05,02/10|Ariquemes:04/10,21/11|Buritis:29/07,27/12|Cacoal:26/11|Colorado do Oeste:16/06|Guajará-Mirim:10/04,06/08,08/12|Jaru:24/06,07/11|Ji-Paraná:16/08,11/10,22/11|Machadinho d'Oeste:11/05|Ouro Preto do Oeste:16/06|Pimenta Bueno:13/05,24/11|Presidente Médici:16/06|Rolim de Moura:05/08|São Miguel do Guaporé:06/07,29/09|Vilhena:24/05,23/11",
  RR: "Boa Vista:20/01,CC,29/06,09/07,08/12",
  RS: "Porto Alegre:02/02,CC",
  SC: "Florianópolis:23/03,CC",
  SE: "Aracaju:17/03,CC,24/06,08/12",
  SP: "Adamantina:CC,13/06,08/12|Aguaí:CC,06/08,20/11|Águas de Lindóia:CC,02/07,16/11|Agudos:25/01,CC,27/07|Altinópolis:09/03,15/09,20/11|Americana:CC,13/06|Américo Brasiliense:21/03,CC,20/11|Amparo:08/04,08/09,20/11|Andradina:20/01,11/07,06/08|Angatuba:11/03,20/11|Aparecida:P8,20/11,17/12|Apiaí:CC,13/06,14/08|Araçatuba:CC,20/11,02/12|Araraquara:CC,22/08,20/11|Araras:15/08,20/11|Artur Nogueira:CC,10/04,15/09|Arujá:08/06,06/08,20/11|Assis:CC,01/07,04/10|Atibaia:CC,24/06|Auriflama:CC,20/11|Avaré:CC,15/09|Bananal:10/07,06/08,20/11|Bariri:CC,16/06,15/09|Barra Bonita:19/03,CC,20/11|Barretos:CC,25/08,20/11|Barueri:CC,24/06,20/11|Bastos:CC,18/06,03/12|Batatais:14/03,CC,06/08|Bauru:CC,01/08|Bebedouro:CC,03/05,24/06|Bertioga:19/05,24/06,28/10|Bilac:18/04,CC,08/09|Birigui:CARN,CC,08/12|Boituva:16/08,06/09|Borborema:20/01,21/03,20/11|Botucatu:14/04,CC,26/07|Bragança Paulista:20/11,08/12|Brodowski:CC,22/08,08/12|Brotas:03/05,CC,15/09|Buri:25/01,16/08|Buritama:24/08,20/11,08/12|Cabreúva:24/03,15/09,20/11|Caçapava:14/04,CC,24/06|Cachoeira Paulista:09/03,13/06,20/11|Caconde:27/04,CC,08/12|Cafelândia:11/04,CC,15/08|Caieiras:CC,13/06,14/12|Cajamar:20/01,18/02,CC|Cajuru:20/01,13/05,11/07,18/08|Campinas:CC,12/08,08/12|Campo Limpo Paulista:21/03,CC,07/10,20/11|Campos do Jordão:29/04,01/10,20/11|Cananéia:24/06,12/08,15/08|Cândido Mota:CC,15/09,26/10|Capão Bonito:02/04,20/11,08/12|Capivari:CC,24/06,20/11|Caraguatatuba:20/04,13/06,20/11|Carapicuíba:26/03,29/06,20/11|Cardoso:20/01,CC|Casa Branca:15/09,25/10|Catanduva:14/04,CC,08/08|Cerqueira César:01/10,10/10,20/11|Cerquilho:19/03,03/04,CC|Cesário Lange:03/05,14/09|Chavantes:20/11,04/12|Colina:19/03,20/11,08/12|Conchal:09/04,CC,25/06|Conchas:13/06,06/08,04/12|Cordeirópolis:CC,13/06,20/11|Cosmópolis:CC,30/11|Cotia:02/04,08/09|Cravinhos:19/03,CC,20/11|Cruzeiro:CC,02/10,08/12|Cubatão:09/04,15/08|Cunha:19/03,P1,08/12|Descalvado:20/01,CC,08/09|Diadema:CC,20/11|Dois Córregos:04/02,CC|Dracena:CC,08/12|Duartina:CC,11/12,13/12|Eldorado:10/03,08/09,20/11|Embu das Artes:18/02,07/10,20/11|Embu-Guaçu:28/03,CC,01/10|Espírito Santo do Pinhal:CC,13/12,27/12|Estrela d'Oeste:25/01,25/09|Fartura:31/03,CC,15/09|Fernandópolis:CC,22/05|Ferraz de Vasconcelos:CC,14/10,20/11|Flórida Paulista:CC,25/10,20/11|Franca:CC,20/11,28/11|Francisco Morato:04/06,20/11|Franco da Rocha:CC,20/11,30/11|Gália:19/03,CC,14/04|Garça:CC,05/05,29/06|General Salgado:CC,15/09,08/12|Getulina:25/03,15/08,20/11|Guaíra:20/01,18/05,20/11|Guará:20/01,15/09,20/11|Guararapes:29/06,20/11,08/12|Guararema:CC,19/09|Guaratinguetá:P1,13/06,25/10|Guariba:CC,21/09,20/11|Guarujá:15/01,30/06,20/11|Guarulhos:CC,20/11,08/12|Hortolândia:CC,19/05,20/11|Iacanga:15/04,24/06|Ibaté:CC,24/06,15/08|Ibitinga:CC,04/07,06/08|Ibiúna:24/03,01/06,15/09|Iepê:CC,24/06,30/11|Igarapava:22/05,15/08|Iguape:06/01,05/08,06/08,03/12|Ilhabela:02/02,03/09,20/11|Ilha Solteira:04/10,15/10,20/11|Indaiatuba:02/02,CC,09/12|Ipaussu:CC,06/08,20/09|Ipuã:26/03,CC,26/07|Itaberá:25/04,CC,08/12|Itaí:CC,13/06,31/08|Itajobi:19/03,04/04,CC|Itanhaém:22/04,09/06,20/11|Itapecerica da Serra:CC,08/05,20/11|Itapetininga:CC,05/11|Itapeva:26/07,20/09|Itapevi:18/02,28/10,20/11|Itapira:CC,13/05,08/09,24/10|Itápolis:CC,15/08,20/10|Itaporanga:06/03,24/06,21/08|Itaquaquecetuba:CC,08/09|Itararé:29/06,28/08,20/11|Itariri:09/04,05/05,08/09,20/11|Itatiba:CC,08/09,20/11|Itatinga:CC,24/06,24/07|Itirapina:25/03,13/06,20/11|Itu:02/02,CC,20/11|Ituverava:10/03,16/07|Itupeva:20/01,CC,20/11|Jaboticabal:CC,16/07|Jacareí:03/04,CC,08/12|Jacupiranga:23/06,08/12|Jaguariúna:CC,12/09,20/11|Jales:15/04,CC,15/08|Jandira:20/11,08/12|Jardinópolis:29/06,27/07,06/08|Jarinu:17/04,16/07,20/11|Jaú:CC,15/08,20/11|José Bonifácio:CC,24/06,15/09|Jundiaí:CC,15/08,20/11|Junqueirópolis:CC,13/06|Juquiá:10/04,CC,13/06|Laranjal Paulista:CC,24/06,10/10|Leme:CC,17/06,29/08,20/11|Lençóis Paulista:28/04,CC,15/09|Limeira:CC,15/09,20/11|Lins:CC,13/06|Louveira:20/01,21/03,CC|Lorena:CC,15/08,14/11|Lucélia:CC,24/06,08/12|Macatuba:CC,13/06|Macaubal:02/04,02/05,08/12|Mairinque:19/03,27/10,28/11|Mairiporã:27/03,CC,15/09|Maracaí:04/05,CC,15/08|Marília:04/04,CC,11/07|Martinópolis:13/06,29/06,02/12|Matão:CC,06/08,27/08|Mauá:CC,20/11,08/12|Miguelópolis:14/01,29/09,20/11|Miracatu:CC,15/09,30/11|Mirandópolis:CC,24/06|Mirante do Paranapanema:CC,01/10,29/11|Mirassol:CC,29/06,08/09|Mococa:20/01,05/04,20/11|Mogi das Cruzes:CC,26/07,01/09|Mogi Guaçu:09/04,20/11,08/12|Mogi Mirim:19/03,CC,22/10|Mongaguá:CC,07/12|Monte Alto:15/05,06/08|Monte Aprazível:10/03,06/08|Monte Azul Paulista:CC,29/06,06/08|Monte Mor:24/03,15/08,20/11|Morro Agudo:06/01,CC,19/03|Nazaré Paulista:10/06,29/06,21/11|Neves Paulista:22/05,30/11|Nhandeara:06/01,CC,24/06|Nova Granada:22/03,05/10,20/11|Nova Odessa:15/09,20/11|Novo Horizonte:19/03,CC,28/10|Nuporanga:03/05,CC,15/08,09/09|Olímpia:02/03,24/06|Orlândia:19/03,30/03|Osasco:19/02,CC,13/06|Osvaldo Cruz:19/03,CC,06/06|Ourinhos:CC,06/08,13/12|Ouroeste:24/06,20/11,27/12|Pacaembu:06/01,02/04,27/11|Palestina:30/05,CC,24/06|Palmeira d'Oeste:CC,13/12|Palmital:20/01,CC,20/11|Panorama:19/03,20/11|Paraguaçu Paulista:12/03,CC,09/07|Paraibuna:CC,13/06,10/07|Paranapanema:20/04,15/08,20/11|Pariquera-Açu:CC,29/06,11/10|Patrocínio Paulista:10/03,28/07,20/11|Paulínia:28/02,CC,P68,09/07|Paulo de Faria:06/08,20/11,30/11|Pederneiras:20/01,22/05,CC|Pedregulho:18/03,15/08,20/11|Pedreira:CC,26/07,31/10|Penápolis:CC,04/10,25/10|Pereira Barreto:CC,11/08,03/12|Peruíbe:18/02,24/06,20/11|Piedade:20/05,CC,15/08|Pilar do Sul:CC,06/08,05/11|Pindamonhangaba:P1,CC,08/09|Pinhalzinho:03/05,24/09|Piquete:CC,15/06,29/09|Piracaia:13/06,16/06|Piracicaba:13/06,20/11,08/12|Piraju:20/01,CC|Pirajuí:20/01,29/03,13/06|Pirangi:07/03,13/06,CC|Pirapozinho:09/04,CC,24/06|Pirassununga:CC,06/08,08/12|Piratininga:18/05,CC,29/07|Pitangueiras:20/01,27/07|Poá:26/03,CC|Pompéia:CC,17/09,07/10|Pontal:CC,10/08,18/10|Porangaba:04/06,13/06,20/11|Porto Feliz:15/08,13/10|Porto Ferreira:20/01,CC,29/07|Potirendaba:21/03,CC,06/08|Praia Grande:CC,29/06|Presidente Bernardes:CC,08/12|Presidente Epitácio:27/03,CC,29/06,15/08|Presidente Prudente:20/01,14/09,08/12|Presidente Venceslau:13/05,CC,02/09|Promissão:CC,29/11|Quatá:CC,13/06|Queluz:04/03,CC,24/06|Rancharia:CC,13/06,08/12|Regente Feijó:CC,28/06,08/12|Registro:CC,30/11,03/12|Ribeirão Bonito:05/03,CC,06/08|Ribeirão Pires:19/03,CC,20/11|Ribeirão Preto:20/01,19/06|Rio Claro:CC,24/06,20/11|Rio das Pedras:10/07,06/08,20/11|Rio Grande da Serra:20/01,03/05,20/11|Rosana:02/02,05/11|Roseira:21/03,26/07,20/11|Salesópolis:28/02,19/03,CC|Salto:CC,16/06,08/09|Salto de Pirapora:CC,24/06,20/11,30/12|Santa Adélia:22/03,CC,16/12|Santa Bárbara d'Oeste:CC,04/12|Santa Branca:22/05,CC,26/09|Santa Cruz das Palmeiras:03/05,14/09,20/11|Santa Cruz do Rio Pardo:20/01,13/05,CC|Santa Fé do Sul:CC,24/06|Santa Isabel:CC,04/07,20/11|Santa Rita do Passa Quatro:22/05,CC|Santa Rosa de Viterbo:22/05,CC,04/09|Santana de Parnaíba:CC,26/07,14/11|Santo Anastácio:22/01,19/11,08/12|Santo André:08/04,CC,20/11|Santos:26/01,08/09,20/11|São Bento do Sapucaí:P1,11/07,16/08|São Bernardo do Campo:CC,20/08,20/11|São Caetano do Sul:CC,28/07,20/11|São Carlos:CC,15/08,04/11|São João da Boa Vista:CC,24/06,20/11|São Joaquim da Barra:30/05,CC,26/07|São José dos Campos:19/03,CC,27/07|São José do Rio Pardo:19/03,CC,15/08|São José do Rio Preto:19/03,CC,08/12|São Luiz do Paraitinga:P1,08/05,19/08,08/12|São Manuel:17/06,15/08|São Miguel Arcanjo:01/04,CC,29/09|São Paulo:25/01,CC,20/11|São Pedro:22/02,29/06,20/11|São Roque:CC,16/08,20/11|São Sebastião:20/01,16/03,CC|São Sebastião da Grama:20/01,04/11|São Simão:13/06,28/10,20/11|São Vicente:22/01,CC,20/11|Serra Negra:23/09,01/11,20/11|Serrana:10/04,CC,15/09|Sertãozinho:CC,05/12|Socorro:CC,09/08,15/08,20/11|Sorocaba:CC,15/08,20/11|Sumaré:CC,26/07,20/11|Suzano:20/01,02/04,20/11|Tabapuã:CC,11/10,27/11|Taboão da Serra:19/02,CC,01/10|Tambaú:CC,16/06,20/08|Tanabi:04/07,08/12|Taquaritinga:20/01,CC,16/08|Taquarituba:CC,16/08|Tatuí:CC,11/08|Taubaté:05/02,P1,04/10|Teodoro Sampaio:21/03,CC,27/06|Tietê:08/03,CC,15/08|Tremembé:CC,06/08,26/11|Tupã:CC,29/06|Tupi Paulista:CC,15/08,28/08|Ubatuba:29/06,14/09,28/10|Urânia:13/06,05/10,08/12|Urupês:CC,10/08,24/09|Valinhos:20/01,CC,28/05|Valparaíso:24/05,30/05,15/08|Vargem Grande do Sul:CC,26/07,26/09|Vargem Grande Paulista:CC,27/11|Várzea Paulista:21/03,15/09,20/11|Vinhedo:02/04,CC,26/07|Viradouro:23/03,04/04,29/06|Votorantim:CC,20/11,08/12|Votuporanga:CC,08/08",
  TO: "Palmas:19/03,20/05"
  };
  const doMunicipio = {};
  Object.entries(CIDADES).forEach(([uf, s]) => { doMunicipio[uf] = {}; s.split("|").forEach(c => { const [n, d] = c.split(":"); doMunicipio[uf][n] = d.split(","); }); });
  const quando = (a, d) => {
    if (d === "CC") d = "P+60"; if (d === "CARN") d = "P-47";
    if (d[0] === "P") return pascoa(a) + Number(d.slice(1)) * D;
    const [dia, mes] = d.split("/").map(Number); return t(a, mes, dia);
  };
  const cidades = uf => Object.keys(doMunicipio[uf] || {}).sort((a, b) => a.localeCompare(b, "pt-BR"));
  // Devolve Map: data -> { nome, ambito }. Em data repetida vale o âmbito mais amplo.
  function doAno(a, uf, cidade, facultativos) {
    const r = new Map(), por = (x, nome, ambito) => { if (!r.has(x)) r.set(x, { nome, ambito }); };
    const vale = f => a >= (f[2] || 0) && a <= (f[3] || 9999);
    NACIONAIS.filter(vale).forEach(f => por(quando(a, f[0]), f[1], "nacional"));
    const amb = uf === "DF" ? "distrital" : "estadual";
    (ESTADUAIS[uf] || []).filter(vale).forEach(f => por(quando(a, f[0]), f[1], amb));
    if (uf === "AC") ACRE.filter(vale).forEach(f => {
      let x = quando(a, f[0]); const s = semana(x);
      if (a >= 2009 && s >= 2 && s <= 4) { x += (5 - s) * D; while (r.has(x)) x -= D; }
      por(x, f[1], amb);
    });
    if (uf === "PE" && a >= 2008 && a < 2018) { const x = t(a, 3, 1); por(x + (7 - semana(x)) % 7 * D, "Data Magna de Pernambuco", amb); }
    if (uf === "SC") [["11/08", "Dia de Santa Catarina", 2005], ["25/11", "Santa Catarina de Alexandria", 2005]].forEach(f => { const x = quando(a, f[0]); por(a >= f[2] ? x + (7 - semana(x)) % 7 * D : x, f[1], amb); });
    ((doMunicipio[uf] || {})[cidade] || []).forEach(d => por(quando(a, d), { CC: "Corpus Christi", CARN: "Terça-feira de Carnaval", "20/11": "Consciência Negra" }[d] || "Feriado municipal", "municipal"));
    if (facultativos) [["P-48", "Segunda-feira de Carnaval"], ["P-47", "Terça-feira de Carnaval"], ["P+60", "Corpus Christi"]].forEach(f => por(quando(a, f[0]), f[1], "facultativo"));
    return r;
  }
  // Só as datas de um ano, para as calculadoras de jornada. Sem estado, valem as nacionais
  const prontos = {};
  const datas = (a, uf, cidade) => prontos[[a, uf || "", cidade || ""]] ||= new Set(doAno(a, uf, cidade).keys());
  // Liga duas listas da página: o estado enche a lista de cidades. As duas são opcionais
  function ligar(uf, cidade) {
    const encher = () => {
      const l = cidades(uf.value); cidade.parentNode.hidden = !l.length || uf.value === "DF";
      cidade.replaceChildren(new Option("Outra cidade ou não sei", ""), ...l.map(n => new Option(n, n)));
    };
    uf.replaceChildren(new Option("Só os feriados nacionais", ""), ...Object.entries(ESTADOS).map(([k, n]) => new Option(n, k)));
    uf.addEventListener("change", encher); encher();
  }
  return { ESTADOS, cidades, doAno, datas, ligar, pascoa };
})();
if (typeof module !== "undefined") module.exports = FERIADOS;
