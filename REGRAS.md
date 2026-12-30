# Regras de cada publicação

1. Um texto por dia, de 350 a 700 palavras, em português do Brasil, linguagem simples, resposta logo na primeira frase.
2. Fontes: no mínimo duas, lidas no dia por meio do conector do Jusbrasil ou de site oficial. Abrir o inteiro teor ou o texto do artigo antes de citar. Nunca citar lei, súmula, tema ou processo de memória. Sem fonte aberta, a afirmação não entra.
3. Conferir se a norma ou o entendimento continua vigente: buscar decisões recentes do TST e do STF. Atenção à EC 141/2026 em qualquer texto sobre jornada, repouso ou divisor.
4. Se não for possível conferir, trocar de tema. Se nenhum tema puder ser conferido, não publicar e avisar.
5. OAB (Provimento 205/2021 e Código de Ética): tom informativo e sóbrio. Proibido: convite para contratar, promessa de resultado, preço, gratuidade, comparação com colegas, autoelogio, resultados obtidos, caso de cliente, sensacionalismo.
6. Não citar nome de parte de processo.
7. Não repetir tema: conferir `_posts/` e a lista em `PAUTA.md`.
8. Se houver calculadora do site ligada ao tema, pôr no cabeçalho `calculadora:` com a chave de `_data/calculadoras.yml` (exemplo: `calculadora: rescisao`). O link aparece no fim do texto, e o texto aparece na página da calculadora.
9. Os guias (`demissao.html`, `documentos.html` e `duvidas.html`, listados em `_data/guias.yml`) seguem as mesmas regras de fontes e de OAB, sem telefone no rodapé (`sem_telefone: true`). Ao mudar uma lei ou entendimento citado neles, corrigir a página e a data de conferência.
10. Rodar `python3 ferramentas/conferir.py` e só publicar se passar.

# Regras das notícias (página /noticias/)

1. Cada nota é um arquivo `_noticias/AAAA-MM-DD-titulo.md`, com a data oficial do ato (publicação ou julgamento), de 40 a 160 palavras. Cabeçalho: `title`, `date`, `tipo` (Lei, Decreto, Portaria, Súmula ou tese, Decisão, Projeto de lei, Outros atos), `conferido` e `fontes`.
2. Só entra o que foi aberto e lido em fonte oficial (.gov.br, .jus.br ou .leg.br). Imprensa serve para descobrir a novidade, nunca como única fonte. Sem fonte oficial aberta, a nota espera.
3. Entram mudanças que afetam trabalhadores ou empregadores em geral: leis, decretos, portarias, súmulas, teses vinculantes e decisões do STF e do TST. Decisão de Turma ou de TRT só com relevância clara, dizendo que vale para aquele caso.
4. Dizer sempre a partir de quando vale, ou em que fase está (projeto, liminar, acórdão não publicado).
5. No máximo 3 notas por dia. Sem novidade confirmada, não há nota.
6. Escrever com palavras próprias. Valem também as regras 5 e 6 dos textos (OAB e nome de partes).
