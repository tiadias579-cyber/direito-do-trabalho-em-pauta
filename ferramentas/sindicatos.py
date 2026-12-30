"""Gera assets/sindicatos/UF.json com os sindicatos de trabalhadores de cada estado.
Fonte: planilha do CNES (Ministério do Trabalho), em
https://dados.gov.br/dados/conjuntos-dados/cadastro-nacional-de-entidades-sindicais (licença PDDL, uso livre).
Uso: baixar a planilha em outra pasta e rodar  python3 ferramentas/sindicatos.py planilha.xlsx AAAA-MM
Não leva para o site dados de dirigentes nem telefones e e-mails."""
import json, pathlib, re, sys, unicodedata, urllib.request
import openpyxl
UFS = {"Acre":"AC","Alagoas":"AL","Amapá":"AP","Amazonas":"AM","Bahia":"BA","Ceará":"CE","Distrito Federal":"DF","Espírito Santo":"ES","Goiás":"GO","Maranhão":"MA","Mato Grosso":"MT","Mato Grosso do Sul":"MS","Minas Gerais":"MG","Pará":"PA","Paraíba":"PB","Paraná":"PR","Pernambuco":"PE","Piauí":"PI","Rio de Janeiro":"RJ","Rio Grande do Norte":"RN","Rio Grande do Sul":"RS","Rondônia":"RO","Roraima":"RR","Santa Catarina":"SC","São Paulo":"SP","Sergipe":"SE","Tocantins":"TO"}
CLASSES = {"Empregados":"E","Empregados e Avulsos":"E","Rural":"R","Rural - Carta do Milho":"R","Categoria Diferenciada":"D","Servidores públicos":"S","Profissionais Liberais":"L","Trabalhadores Avulsos":"A","Autônomos":"U"}
# Grafia da planilha -> grafia do IBGE
GRAFIAS = {"DONA EUSEBIA":"DONA EUZEBIA","BARAO DE MONTE ALTO":"BARAO DO MONTE ALTO","SAO THOME DAS LETRAS":"SAO TOME DAS LETRAS","SANTO ANTONIO DO LEVERGER":"SANTO ANTONIO DE LEVERGER","GOVERNADOR EDISON LOBAO":"RIBEIRAOZINHO DO MARANHAO","ACU":"ASSU","PICARRAS":"BALNEARIO PICARRAS","ARES":"AREZ","AUGUSTO SEVERO":"CAMPO GRANDE","BOA SAUDE":"JANUARIO CICCO","AMPARO DE SAO FRANCISCO":"AMPARO DO SAO FRANCISCO","GRACHO CARDOSO":"GRACCHO CARDOSO","FORTALEZA DO TABOCAO":"TABOCAO","SAO LUIZ":"SAO LUIZ DO ANAUA"}
def norm(t):
    t = unicodedata.normalize("NFD", str(t)).encode("ascii", "ignore").decode().upper()
    return re.sub(r"[^A-Z0-9]+", " ", t).strip()
def municipios(uf):
    req = urllib.request.Request(f"https://brasilapi.com.br/api/ibge/municipios/v1/{uf}?providers=dados-abertos-br,gov,wikipedia", headers={"User-Agent": "gerador-de-lista"})
    return sorted({m["nome"] for m in json.load(urllib.request.urlopen(req, timeout=40))}, key=norm)
def main(arquivo, mes):
    linhas = openpyxl.load_workbook(arquivo, read_only=True).worksheets[0].iter_rows(values_only=True)
    cab = next(linhas); regs = [dict(zip(cab, l)) for l in linhas]
    cidades = {uf: municipios(uf) for uf in UFS.values()}
    indice = {uf: {norm(c): i for i, c in enumerate(v)} for uf, v in cidades.items()}
    saida = {uf: [] for uf in UFS.values()}; perdidos = {}; sem_base = 0; outros = {}
    for r in regs:
        if r["Grau"] != "Sindicato" or r["Cadastro"] != "Ativo" or r["Grupo"] != "Trabalhador": continue
        base = str(r["Base Territorial"] or ""); partes = re.split(r"\*([^*]+)\*", base)
        if len(partes) < 3: sem_base += 1; continue
        classe = CLASSES.get(r["Classe"], "E")
        for nome_uf, lista in zip(partes[1::2], partes[2::2]):
            alvo = list(UFS.values()) if norm(nome_uf) in ("NACIONAL", "BRASIL") else [UFS.get(nome_uf.strip())]
            if alvo == [None]: outros[nome_uf] = outros.get(nome_uf, 0) + 1; continue
            for uf in alvo:
                onde = 0
                if lista.strip().startswith(":") and uf != "DF":
                    onde = []
                    for c in lista.strip(" :.").split(","):
                        c = re.sub(r"(\s+e)?\s*$", "", c)
                        pedacos = [c] if norm(c) in indice[uf] or norm(c) in GRAFIAS else re.split(r"\s+e\s+", c)
                        for p in pedacos:
                            n = norm(p); n = n if n in indice[uf] else GRAFIAS.get(n, n)
                            if not n: continue
                            if n in indice[uf]: onde.append(indice[uf][n])
                            else: perdidos[(uf, n)] = perdidos.get((uf, n), 0) + 1
                    if not onde: continue
                    onde = sorted(set(onde))
                nome = re.sub(r"\s+", " ", str(r["Denominação"] or r["Razão social"])).strip()
                cat = re.sub(r"\s+", " ", str(r["Categoria"] or "")).strip()
                saida[uf].append([nome, cat, classe, re.sub(r"\D", "", r["CNPJ"]), onde])
    pasta = pathlib.Path(__file__).resolve().parent.parent / "assets/sindicatos"; pasta.mkdir(exist_ok=True)
    for uf, s in saida.items():
        (pasta / f"{uf}.json").write_text(json.dumps({"mes": mes, "cidades": cidades[uf], "sindicatos": s}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("sem base:", sem_base, "| UF não reconhecida:", outros)
    print("cidades não reconhecidas:", len(perdidos), sorted(perdidos.items(), key=lambda x: -x[1])[:60])
if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
