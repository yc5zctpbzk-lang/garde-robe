"""Ouvre l'appli avec des données abîmées et vérifie qu'elle démarre toujours.
Lancer avant chaque mise en ligne : pip install playwright && playwright install chromium && python3 tests/robuste.py [nombre]"""
import datetime, functools, http.server, json, os, random, sys, threading
from playwright.sync_api import sync_playwright
ICI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class S(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
srv = S(("127.0.0.1", 0), functools.partial(H, directory=ICI))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/"
PIECES = [*range(1, 50), *range(51, 55), *range(57, 94), 101, 102, 999]
MAUVAIS = [None, 0, "", "x", [], {}, {"del": 1}]
def donnees(r):
    p = lambda k: r.sample(PIECES, k)
    jour = lambda: (datetime.date(2026, 12, 20) + datetime.timedelta(r.randint(0, 20))).isoformat()
    wx = lambda: r.choice([None, {}, {"tmin": 5, "tmax": 9, "rain": r.random() < .5, "wind": False, "m": "5° / 9°"}, {"tmax": None}])
    d = {
        "gr-edits": {str(n): r.choice([{"del": 1}, {"name": "<b>Test</b>"}, {"group": "Z"}, {"color": "rouge"}, *MAUVAIS]) for n in p(r.randint(0, 40))},
        "gr-looks": {str(r.randint(1, 80)): r.choice([{"p": p(4), "name": "Essai", "occ": "Bureau"}, {"p": []}, {"p": None}, *MAUVAIS]) for _ in range(r.randint(0, 40))},
        "gr-plan": {jour(): r.choice([{"k": r.randint(1, 90), "wx": wx()}, {"k": None}, {"wx": wx()}, *MAUVAIS]) for _ in range(r.randint(0, 14))},
        "gr-worn": {jour(): r.choice([r.randint(1, 90), None, "x"]) for _ in range(r.randint(0, 10))},
        "gr-rate": {jour(): r.choice([1, -1, None, "x"]) for _ in range(r.randint(0, 8))},
        "gr-out": {str(n): r.choice(["lavage", "cote", None]) for n in p(r.randint(0, 30))},
        "gr-adds": {str(n): r.choice([{"group": "P", "shape": "pant", "name": "Ajout", "color": "#858179", "ph": "ph-a1"}, {"group": "?"}, *MAUVAIS]) for n in (101, 102)},
    }
    s = {k: json.dumps(v) for k, v in d.items() if r.random() < .85}
    if r.random() < .2: s[r.choice(list(d))] = "{pas du json"
    if r.random() < .2: s[r.choice(list(d))] = "null"
    return s
def ouvre(b, s, page=None):
    c = b.new_context(viewport=random.choice([{"width": 390, "height": 844}, {"width": 1280, "height": 800}]), service_workers="block", timezone_id="Europe/Paris")
    p = c.new_page(); p.erreurs = []; p.on("pageerror", lambda e: p.erreurs.append((e.stack or str(e))[:300]))
    p.on("console", lambda m: p.erreurs.append(m.text[:300]) if m.type == "error" and "ERR_" not in m.text and "Failed to load" not in m.text else None)
    p.route("**/*", lambda r: r.fulfill(content_type="text/html", body=page) if page and r.request.url.split("#")[0] == URL else r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    p.clock.install(time=datetime.datetime.fromisoformat(random.choice(["2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-31"]) + "T10:00:00+01:00"))
    p.add_init_script("".join(f"if(!localStorage.getItem({json.dumps(k)}))localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k, v in s.items()))
    p.goto(URL); p.wait_for_timeout(120); return p
def main(n):
    rate = 0
    with sync_playwright() as q:
        b = q.chromium.launch()
        for g in range(n):
            r = random.Random(g); random.seed(g); s = donnees(r); p = ouvre(b, s); etape = "démarrage"
            try:
                assert p.evaluate("window.GR_OK===1"), "pas démarrée"; assert p.locator("#week .wd").count() >= 3, "semaine vide"; assert p.locator("#chips button").count() == 8, "filtres absents"
                etape = "réglages"; p.evaluate("location.hash='reglages'"); p.wait_for_timeout(80); assert "Réglages" in p.inner_text("#zc"); p.keyboard.press("Escape"); p.wait_for_timeout(60)
                etape = "changer"; p.locator("[data-ch]").first.click(timeout=6000); p.locator("#wpr [data-k]").last.click(timeout=6000); p.wait_for_timeout(40)
                if p.locator("[data-q=both]").is_visible(): p.click("[data-q=both]")
                etape = "tenue"; p.evaluate("location.hash='tenues'"); p.wait_for_timeout(60); p.locator("#looks .card").first.click(timeout=6000); p.click("[data-sh]", timeout=6000); p.keyboard.press("Escape"); p.wait_for_timeout(60)
                etape = "pièce"; p.evaluate("location.hash='pieces'"); p.wait_for_timeout(60); p.evaluate("document.getElementById(\"toast\").hidden=true"); p.locator("#cat .it").nth(2).click(timeout=6000); p.keyboard.press("Escape")
                assert not p.erreurs, p.erreurs[0]
            except Exception as e:
                rate += 1; print(f"ÉCHEC graine {g}, {etape} : {str(e)[:260]} {p.erreurs[:1]}")
            p.context.close()
        h = open(os.path.join(ICI, "index.html"), encoding="utf-8").read()
        p = ouvre(b, {}, h.replace("essai('annonces',()=>{", "essai('annonces',()=>{throw Error('panne voulue');"))
        ok = p.locator("#week .wd").count() >= 3 and not p.locator("#grko").count(); p.evaluate("location.hash='reglages'"); p.wait_for_timeout(80); ok = ok and "panne voulue" in p.inner_text("#zc"); rate += not ok; print("une zone en panne, le reste marche :", ok)
        p = ouvre(b, {}, h.replace("window.GR_OK=1;", "throw Error('arrêt voulu');"))
        ok = p.locator("#grko").is_visible() and "arrêt voulu" in p.inner_text("#grko"); rate += not ok; print("arrêt complet, message affiché :", ok); b.close()
    print(n, "ouvertures,", rate, "échec(s)"); return rate
if __name__ == "__main__": sys.exit(bool(main(int(sys.argv[1]) if len(sys.argv) > 1 else 40)))
