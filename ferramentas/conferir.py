"""Confere todas as publicações antes de ir ao ar. Sai com erro se houver problema."""
import re, sys, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent
proibidos = ["entre em contato", "agende", "consulta gratuita", "fale conosco", "whatsapp", "melhor advogado",
             "causa ganha", "garantimos", "contrate", "sem custo", "ligue agora", "clique aqui"]
calcs = (raiz / "_data/calculadoras.yml").read_text(encoding="utf-8")
erros, titulos = [], {}
for p in sorted((raiz / "_posts").glob("*.md")):
    t = p.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n(.*)", t, re.S)
    if not m or not re.match(r"\d{4}-\d\d-\d\d-[a-z0-9-]+\.md$", p.name):
        erros.append(f"{p.name}: cabeçalho ou nome de arquivo inválido"); continue
    cab, corpo = m.groups()
    for c in ("title", "description", "date", "tema"):
        if not re.search(rf"^{c}: *\S", cab, re.M): erros.append(f"{p.name}: falta {c}")
    if len(re.findall(r'^\s+url: *"https://', cab, re.M)) < 2: erros.append(f"{p.name}: menos de duas fontes")
    calc = re.search(r"^calculadora: *(\S+)", cab, re.M)
    if calc and not re.search(rf"^{re.escape(calc[1])}:", calcs, re.M): erros.append(f"{p.name}: calculadora desconhecida '{calc[1]}'")
    n = len(corpo.split())
    if not 220 <= n <= 900: erros.append(f"{p.name}: {n} palavras")
    for x in proibidos:
        if x in t.lower(): erros.append(f"{p.name}: expressão vedada '{x}'")
    tit = re.search(r"^title: *(.*)", cab, re.M)
    if tit and titulos.setdefault(tit[1].lower(), p.name) != p.name: erros.append(f"{p.name}: título repetido")
# Guias: mesmas expressões vedadas, e toda dúvida frequente com base legal
for nome in ("demissao.html", "documentos.html", "duvidas.html", "_data/duvidas.yml", "_data/guias.yml"):
    t = (raiz / nome).read_text(encoding="utf-8").lower()
    for x in proibidos:
        if x in t: erros.append(f"{nome}: expressão vedada '{x}'")
duv = (raiz / "_data/duvidas.yml").read_text(encoding="utf-8")
for bloco in re.split(r"^    - id: ", duv, flags=re.M)[1:]:
    if 'url: "https://' not in bloco: erros.append(f"duvidas.yml: '{bloco.split()[0]}' sem base")
notas = sorted((raiz / "_noticias").glob("*.md"))
tipos = ("Lei", "Decreto", "Portaria", "Súmula ou tese", "Decisão", "Projeto de lei", "Outros atos")
for p in notas:
    t = p.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n(.*)", t, re.S)
    if not m or not re.match(r"\d{4}-\d\d-\d\d-[a-z0-9-]+\.md$", p.name):
        erros.append(f"{p.name}: cabeçalho ou nome de arquivo inválido"); continue
    cab, corpo = m.groups()
    for c in ("title", "date", "tipo", "conferido"):
        if not re.search(rf"^{c}: *\S", cab, re.M): erros.append(f"{p.name}: falta {c}")
    tipo = re.search(r'^tipo: *"?([^"\n]+)', cab, re.M)
    if tipo and tipo[1].strip() not in tipos: erros.append(f"{p.name}: tipo desconhecido '{tipo[1]}'")
    hosts = re.findall(r'^\s+url: *"https://([^/"]+)', cab, re.M)
    if not any(re.search(r"\.(jus|gov|leg)\.br$", h) for h in hosts): erros.append(f"{p.name}: falta fonte oficial (.jus.br, .gov.br ou .leg.br)")
    n = len(corpo.split())
    if not 40 <= n <= 160: erros.append(f"{p.name}: {n} palavras (notícia: de 40 a 160)")
    for x in proibidos:
        if x in t.lower(): erros.append(f"{p.name}: expressão vedada '{x}'")
cfg = (raiz / "_config.yml").read_text(encoding="utf-8")
if "--no-ar" in sys.argv:
    for c in ("nome", "oab"):
        if re.search(rf'^  {c}: *""', cfg, re.M): erros.append(f"_config.yml: preencher {c} do advogado")
print("\n".join(erros) or f"Tudo certo: {len(titulos)} publicações e {len(notas)} notícias conferidas."); sys.exit(bool(erros))
