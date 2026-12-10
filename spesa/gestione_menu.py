import os
import re
import json
import glob
import random
import time
from datetime import datetime
import requests
import sys

print("--- 👨‍🍳 AVVIO GESTORE MENU ---")

API_KEY = os.environ.get("GEMINI_KEY")
if not API_KEY:
    print("❌ Chiave mancante. Controlla che la secret 'GEMINI_KEY' sia impostata su GitHub (Settings > Secrets and variables > Actions).")
    sys.exit(1)

MODELS = [
    "gemini-flash-latest",
    "gemini-2.5-flash",
    "gemini-3-flash-preview",
    "gemini-2.5-flash-lite",
]
MAX_RETRIES_PER_MODEL = 2
RETRY_DELAY_SECONDS = 5

CATEGORIE = ["mediterranea", "vegetariana", "mondo", "senza_glutine"]
PASTI = ["colazione", "pranzo", "cena", "merenda"]
MAX_PER_PASTO = 40          # oltre questo numero le ricette dell'AI piu' vecchie lasciano il posto alle nuove
NUOVE_PER_PASTO = 2         # ricette nuove per categoria e pasto ogni settimana

BASE = os.path.dirname(os.path.abspath(__file__))
FILE_DATI = os.path.join(BASE, "dati_settimanali.json")

# Riconosce gli ingredienti "da volantino": marche e nomi commerciali in MAIUSCOLO
MARCA = re.compile(r"\b[A-ZÀ-Ü&]{3,}(?:\s+[A-ZÀ-Ü&']{2,})+")


def pulisci_ingrediente(s):
    """Toglie quantita' e note tra parentesi, 'q.b.' e spazi doppi."""
    s = re.sub(r"\([^)]*\)", "", str(s))
    s = re.sub(r"\b(q\.?b\.?|quanto basta)\b", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip(" ,;.-")
    return s[:1].upper() + s[1:] if s else s


def pulisci_json(text, apri="{", chiudi="}"):
    text = text.replace("```json", "").replace("```", "").strip()
    s, e = text.find(apri), text.rfind(chiudi) + 1
    return text[s:e] if s != -1 and e > 0 else text


def estrai_testo_risposta(res_json):
    try:
        parts = res_json["candidates"][0]["content"]["parts"]
        return "".join(p.get("text", "") for p in parts if "text" in p)
    except (KeyError, IndexError, TypeError):
        return ""


def chiama_gemini(model_name, prompt_text, temperatura=0.9):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
    payload = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {"temperature": temperatura, "responseMimeType": "application/json"},
    }
    headers = {"Content-Type": "application/json", "x-goog-api-key": API_KEY}
    for tentativo in range(1, MAX_RETRIES_PER_MODEL + 1):
        try:
            res = requests.post(url, headers=headers, json=payload, timeout=120)
        except requests.exceptions.RequestException as e:
            print(f"   ⚠️ Errore di rete con {model_name} (tentativo {tentativo}): {e}")
            time.sleep(RETRY_DELAY_SECONDS)
            continue
        if res.status_code == 200:
            return res.json()
        if res.status_code == 404:
            print(f"   ⚠️ Modello '{model_name}' non disponibile (404). Passo al prossimo.")
            return None
        if res.status_code == 429:
            print(f"   ⏳ Rate limit (429) su {model_name}, riprovo tra {RETRY_DELAY_SECONDS}s...")
            time.sleep(RETRY_DELAY_SECONDS)
            continue
        print(f"   ⚠️ Errore HTTP {res.status_code} con {model_name}: {res.text[:300]}")
        return None
    return None


def chiedi_json(prompt, temperatura=0.9):
    for model in MODELS:
        res = chiama_gemini(model, prompt, temperatura)
        if not res:
            continue
        txt = estrai_testo_risposta(res)
        try:
            return json.loads(pulisci_json(txt)), model
        except json.JSONDecodeError as e:
            print(f"   ❌ JSON non valido dal modello '{model}': {e}")
    return None, None


def get_ingredienti_offerte():
    """Nomi dei prodotti in offerta (ignora le chiavi tecniche come '_fonti')."""
    try:
        with open(os.path.join(BASE, "offerte.json"), "r", encoding="utf-8") as f:
            data = json.load(f)
        return [p["name"] for k, v in data.items() if not k.startswith("_") and isinstance(v, list)
                for p in v if isinstance(p, dict) and p.get("name")]
    except Exception:
        return []


def carica_db():
    try:
        with open(FILE_DATI, "r", encoding="utf-8") as f:
            return json.load(f).get("database_ricette", DB_BACKUP)
    except Exception:
        return DB_BACKUP


def importa_ricette_utenti(db):
    """Compatibilita': ricette caricate nella vecchia cartella spesa/ricette_utenti."""
    for f in glob.glob(os.path.join(BASE, "ricette_utenti", "*.json")):
        try:
            with open(f, "r", encoding="utf-8") as fo:
                j = json.load(fo)
            r = j.get("recipe")
            if not r:
                continue
            for c in j.get("categories", [j.get("category")]):
                for t in j.get("types", [j.get("type")]):
                    if c and t:
                        lista = db.setdefault(c, {}).setdefault(t, [])
                        if not any(x["title"] == r["title"] for x in lista):
                            lista.append(r)
        except Exception:
            pass
    return db


def ripulisci_marche(db):
    """Una tantum: trasforma gli ingredienti 'da volantino' (marche, maiuscolo) in nomi generici."""
    da_pulire = sorted({i for c in db.values() for t in c.values() for r in t
                        for i in r.get("ingredients", []) if MARCA.search(str(i))})
    if not da_pulire:
        return db
    print(f"🧽 Ripulisco {len(da_pulire)} ingredienti con nomi di marca...")
    mappa = {}
    for k in range(0, len(da_pulire), 120):
        blocco = da_pulire[k:k + 120]
        prompt = (
            "Per ogni voce della lista restituisci il nome GENERICO dell'ingrediente in italiano, "
            "come lo scriveresti in una lista della spesa: senza marca, senza nome commerciale, senza quantità, "
            "iniziale maiuscola, poche parole (es. 'SASHIMI DI SALMONE SAPORI & IDEE CONAD limone' -> 'Salmone'; "
            "'Olio Classico SAGRA extra vergine di oliva' -> 'Olio extravergine di oliva').\n"
            "Rispondi SOLO con un oggetto JSON {\"voce originale\": \"nome generico\"}.\n\n"
            + json.dumps(blocco, ensure_ascii=False)
        )
        res, _ = chiedi_json(prompt, temperatura=0.1)
        if isinstance(res, dict):
            mappa.update({k2: str(v).strip() for k2, v in res.items() if str(v).strip()})
    for c in db.values():
        for t in c.values():
            for r in t:
                r["ingredients"] = [mappa.get(i, i) for i in r.get("ingredients", [])]
    print(f"   ✅ {len(mappa)} ingredienti ripuliti.")
    return db


def genera_nuove(ingr):
    print("🍳 Chef AI genera nuove idee...")
    context = ""
    if ingr:
        sample = random.sample(ingr, min(len(ingr), 12))
        context = ("Prendi spunto da questi prodotti oggi in offerta, ma negli ingredienti scrivi solo il nome "
                   f"generico (es. 'Salmone', non la marca): {'; '.join(sample)}.")
    prompt = f"""
    Sei uno chef italiano creativo ma pratico: ricette da casa, con ingredienti facili da trovare al supermercato.
    Inventa {NUOVE_PER_PASTO} ricette nuove per ogni categoria e per ogni pasto. {context}
    Categorie: mediterranea, vegetariana (niente carne né pesce), mondo, senza_glutine (solo riso, mais, grano saraceno, patate: VIETATI grano, pasta normale, pane normale, farro, orzo).
    Pasti: colazione, pranzo, cena, merenda.
    Regole per gli ingredienti: nomi generici in italiano, niente marche, niente quantità, niente parentesi, massimo 8 ingredienti.
    Rispondi SOLO con JSON in questo formato:
    {{ "mediterranea": {{ "pranzo": [{{ "title": "...", "ingredients": ["...", "..."] }}], "cena": [...], "colazione": [...], "merenda": [...] }}, "vegetariana": {{...}}, "mondo": {{...}}, "senza_glutine": {{...}} }}
    """
    data, model = chiedi_json(prompt)
    if not isinstance(data, dict):
        print("❌ Nessun modello ha prodotto ricette valide. Il menu esistente resta invariato.")
        return {}
    print(f"   ✅ Nuove ricette generate con '{model}'.")
    return data


def valida(nuove):
    """Tiene solo categorie/pasti conosciuti e ricette ben formate, con ingredienti ripuliti."""
    out = {}
    oggi = datetime.now().strftime("%Y-%m-%d")
    for c, pasti in (nuove or {}).items():
        if c not in CATEGORIE or not isinstance(pasti, dict):
            continue
        for t, ricette in pasti.items():
            if t not in PASTI or not isinstance(ricette, list):
                continue
            for r in ricette:
                if not isinstance(r, dict) or not str(r.get("title", "")).strip():
                    continue
                ingr = [pulisci_ingrediente(i) for i in r.get("ingredients", []) if isinstance(i, str)]
                ingr = [i for i in dict.fromkeys(ingr) if i]
                if ingr:
                    out.setdefault(c, {}).setdefault(t, []).append(
                        {"title": str(r["title"]).strip(), "ingredients": ingr, "added": oggi})
    return out


def unisci(old, new):
    for c in new:
        for t in new[c]:
            lista = old.setdefault(c, {}).setdefault(t, [])
            for r in new[c][t]:
                if not any(x["title"].lower() == r["title"].lower() for x in lista):
                    lista.append(r)
    return old


def pulisci_db(db):
    """Ingredienti senza parentesi/quantita' e al massimo MAX_PER_PASTO ricette per pasto
    (le ricette scritte da voi non vengono mai tolte)."""
    for c in db.values():
        for t, lista in c.items():
            for r in lista:
                ingr = [pulisci_ingrediente(i) for i in r.get("ingredients", [])]
                r["ingredients"] = [i for i in dict.fromkeys(ingr) if i]
            mie = [r for r in lista if r.get("isCustom")]
            ai = [r for r in lista if not r.get("isCustom")]
            spazio = max(0, MAX_PER_PASTO - len(mie))
            c[t] = mie + ai[-spazio:] if spazio else mie
    return db


DB_BACKUP = {
    "mediterranea": {"pranzo": [{"title": "Pasta al pomodoro", "ingredients": ["Pasta", "Pomodoro"]}]},
    "senza_glutine": {"pranzo": [{"title": "Risotto allo zafferano", "ingredients": ["Riso", "Zafferano"]}]}
}

if __name__ == "__main__":
    db = carica_db()
    db = importa_ricette_utenti(db)
    db = ripulisci_marche(db)
    db = unisci(db, valida(genera_nuove(get_ingredienti_offerte())))
    db = pulisci_db(db)

    out = {"data_aggiornamento": datetime.now().strftime("%d/%m/%Y %H:%M"), "database_ricette": db}
    with open(FILE_DATI, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=4, ensure_ascii=False)
    tot = sum(len(t) for c in db.values() for t in c.values())
    print(f"✅ Menu aggiornato: {tot} ricette nell'archivio.")
