# ai-website – ódýr bjór í Reykjavík

## Markmið

1. **Lærdómsmarkmið (aðalatriðið):** Notandinn (Oliver) notar verkefnið til að læra á Claude Code og GitHub með því að byggja vefsíðu í litlum skrefum. Hann vill gera sem minnst handavinnu sjálfur; Claude á að gera verkið, útskýra hvað er gert og kenna (t.d. hvað commit/push/revert gera).
2. **Vefsíðan:** Kort af miðbæ Reykjavíkur sem sýnir **hvar ódýrasti bjórinn á krana er**: barir á korti, verð á bjór á krana, venjulegt verð nema á meðan happy hour stendur yfir. Fyrirmynd: https://billigöl.se/stockholm (kort með litum eftir lítraverði, listi, 18+ aðvörun).

Verkefnið byrjaði sem einföld klukka sem sýnir tímann á Íslandi. Klukkan er enn í haus síðunnar.

## Staða (10. des. 2026)

Virkt og pushað á GitHub (`main`):
- Teiknað SVG-kort af miðbænum (götur, strönd, vötn, garðar), með dragi, þysjun (músarhjól og +/−), merkjum og sprettglugga.
- ~41 barir. Merki sýnir verð núna; litur eftir verði á lítra; grátt „?“ þegar venjulegt verð er óþekkt.
- Verð eftir tíma dags (íslenskur tími): venjulegt verð, en happy hour-verð á meðan happy hour er í gangi. Uppfærist á mínútu fresti. Listi raðast eftir verði núna.
- Verðsöfnunarskripta (`tools/collect.py`), sjá neðar.

Raunveruleg **venjuleg** verð eru aðeins til fyrir örfáa bari (American Bar, The English Pub, Íslenski barinn, Forréttabarinn). Happy hour-verð eru til fyrir ~10 bari (að mestu úr Guide to Iceland, 4. des. 2026). **Flestir barir hafa óþekkt venjulegt verð**, og það er stærsti galli síðunnar núna.

### Næstu skref (tillögur)
- Fylla inn raunveruleg venjuleg verð fyrir sem flesta bari. Skoða: JS-síður (Dillon, Prikið, Skúli, Bakken, Lebowski) með vafra, PDF-matseðil Sæta Svínsins, eða láta Oliver skrá verð.
- Mögulega eyðublað „Stinga upp á verði/bar“ (eins og „Föreslå ställe“ hjá sænsku síðunni) eða einfalt admin-form.
- Laga Micro Bar (er nú á Vesturgötu 2; hnit í `bars.js` eru enn á Austurstræti 6 og röng).
- Misræmi: The English Pub happy hour 770 kr. (Guide to Iceland) vs. 1.750 kr. á vefsíðu staðarins. Staðfesta á staðnum.
- Stærð glass er víðast ágiskun (500 ml); staðfesta.
- Skýra/aðlaga litamörk (nú lenda happy hour-verð öll í grænu).

## Uppbygging

- `index.html` – uppbygging síðunnar (haus með klukku og skýringu, listi, kort)
- `style.css` – útlit
- `script.js` – klukka (`Atlantic/Reykjavik`), verðlógík eftir tíma, SVG-kort, listi, sprettgluggi
- `bars.js` – gögn um bari (`BARS`), sjá reiti í haus skráarinnar
- `mapdata.js` – götur, strönd, vötn og garðar úr OpenStreetMap (búið til, ekki handskrifað; © OpenStreetMap-þátttakendur, ODbL)
- `tools/collect.py` + `tools/sources.json` – verðsöfnun (sjá neðar)
- `.claude/launch.json` – staðbundinn prófunarþjónn (ekki í git, sjá `.gitignore`)

Hrein HTML/CSS/JS án byggingarskrefa. **Engar utanaðkomandi tengingar í síðunni**: notandinn er á neti sem lokar á utanaðkomandi tengla (unpkg, kortaflísar o.fl.), svo kortið er teiknað úr staðbundnum gögnum. Ekki bæta við CDN-söfnum, ytri flísum eða ytri letri.

## Gögn og verð

- Síðan sýnir **venjulegt verð** (`regular`), nema á meðan happy hour stendur yfir (`happy`: gluggar með `from`/`to`/`days`/`price`; `days` 0 = sunnudagur).
- `regular: null` = óþekkt. Þá er sýnt grátt „?“ og „Verð óþekkt“, með dæmigerðu verði í Reykjavík (1.700–1.900 kr., `TYPICAL_REGULAR` í `script.js`) sem upplýsingu. **Aldrei giska á eða búa til verð einstakra bara.** Hver bar með verð á að hafa `source` og `updated`.
- `mlAssumed: true` þegar heimild nefnir ekki stærð glass (gert ráð fyrir 500 ml).
- Litur merkis: verð á lítra, grænt < 3.500, gult < 4.500, rautt þar fyrir ofan (`GREEN_BELOW`/`RED_FROM`).
- Prófun á tíma: `?t=17:00` og `?d=0-6` í slóðinni herma eftir tíma og vikudegi (t.d. `?t=21:00&d=5`).
- Hnit bara: sótt úr OpenStreetMap (Overpass/Nominatim) út frá heimilisfangi. Overpass-þjónninn `overpass-api.de` bannar þetta svæði; `maps.mail.ru/osm/tools/overpass/api/interpreter` virkaði. Nominatim: 1 beiðni/sek, auðkenna sig í User-Agent.

### Verðsöfnun
`tools/collect.py` er Python-skripta (aðeins staðalsafn, **engin AI-notkun, núll kostnaður**) sem sækir vefsíður bara (listi í `tools/sources.json`), fylgir hlekkjum á matseðil, finnur bjórlínur með verði og skrifar **tillögur** í `tools/out/candidates.json`. Hún breytir aldrei `bars.js`: farið er yfir tillögurnar (kokteilar, vín og happy hour geta slæðst með) og staðfest verð fært í `bars.js`. Keyra: `py tools/collect.py` eða `py tools/collect.py "American Bar"`. Virkar á kyrrstæðar síður (American Bar, English Pub, Íslenski barinn, Forréttabarinn, Veður); JS-síður og PDF-matseðlar skila engu. Notaðu `py -I -X utf8` ef íslenskir stafir bjagast í prentun.

## Reglur og óskir notandans

- Tungumál: **samskipti og viðmótstexti á íslensku** (`lang="is"`). Kóði og commit-skilaboð á ensku.
- Tími er alltaf sóttur með `timeZone: "Atlantic/Reykjavik"`, aldrei staðartíma notandans.
- Haltu þessu einföldu: engin framework nema um það sé beðið.
- **Commit-aðu og pushaðu aðeins þegar notandinn biður um það.** Útskýrðu hvað commit/push gerir þegar það á við (hann er að læra).
- **Þetta er vinnutölva.** Notandinn vill ekki opna netgáttir né breyta eldvegg/kerfisstillingum. Prófunarþjónn á alltaf að binda við `127.0.0.1`; ræstu aðeins það sem þarf og **stöðvaðu alla þjóna/ferla sem þú ræsir** og segðu hvað það var. (Python fékk einu sinni óvart leyfi í eldvegg; notandinn fjarlægði það.)
- Segðu alltaf hreinskilnislega hvað var prófað og hvað ekki. Ekki fullyrða að eitthvað virki án þess að hafa athugað það.
- Verð og staðsetningar sem eru ekki staðfest skal merkja sem slík, aldrei birta ágiskun sem staðreynd.
- Ekki afrita gögn frá billigöl.se; notaðu hana aðeins sem fyrirmynd að útliti og virkni.

## Prófun

- Prófunarþjónn: stilling `site` í `.claude/launch.json` (`py -m http.server 8765 --bind 127.0.0.1 --directory C:\AI-WEBSITE`). Ræstu með `preview_start`, stöðvaðu með `preview_stop`.
- Innbyggði vafrinn getur ekki lesið `file://`-síður; notaðu þjóninn.
- Node er ekki uppsett; Python (`py`) er það.

## Git

- Remote: `origin` → https://github.com/Oliver-lota/ai-website.git
- Aðalgrein: `main`
- Commit-skilaboð enda á `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
