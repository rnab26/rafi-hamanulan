"""Traductions du site (français, anglais) — demande de Rafi du 7 déc. 2026.

Principe : build.py est lancé une fois par langue (variable SITE_LANG = he / fr / en, le run hébreu lance les deux autres).
- Textes de MISE EN PAGE : écrits directement dans build.py avec t("עברית", "français", "english").
- Textes de DONNÉES (villes, services, prix, guides…) : restent en hébreu dans build.py (source unique) et passent par
  tr("…") qui cherche la traduction dans i18n_fr.json / i18n_en.json (clé = le texte hébreu exact).
  Une donnée hébraïque modifiée ou ajoutée sans traduction FAIT ÉCHOUER le build fr/en (liste des textes manquants) :
  ajouter alors la clé dans les deux fichiers JSON.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
LANG = os.environ.get("SITE_LANG", "he")
LANGS = ("he", "fr", "en")
assert LANG in LANGS, f"SITE_LANG inconnu : {LANG}"

def _load(code):
    p = os.path.join(HERE, f"i18n_{code}.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}

TR = _load(LANG) if LANG != "he" else {}
MISSING = []

def t(he, fr, en):
    """Texte de mise en page : choisit la version de la langue en cours."""
    return {"he": he, "fr": fr, "en": en}[LANG]

def tr(s):
    """Texte de données (hébreu) -> traduction de la langue en cours (ou le texte hébreu en hébreu)."""
    if LANG == "he" or not s:
        return s
    v = TR.get(s)
    if v is None:
        if s not in MISSING:
            MISSING.append(s)
        return s
    return v

def fname(slug, lang=None):
    """Nom du fichier publié : hébreu = slug.html ; fr/en = slug-fr.html (accueil : fr.html / en.html)."""
    lang = lang or LANG
    if lang == "he":
        return f"{slug}.html"
    return f"{lang}.html" if slug == "index" else f"{slug}-{lang}.html"
