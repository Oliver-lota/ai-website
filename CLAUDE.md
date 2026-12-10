# ai-website – ódýr bjór í Reykjavík

## Bakgrunnur

- **Lærdómsmarkmið (aðalatriðið):** Oliver notar verkefnið til að læra á Claude Code og GitHub með því að byggja vefsíðu í litlum skrefum. Hann vill gera sem minnst handavinnu sjálfur; Claude gerir verkið, útskýrir hvað er gert og kennir (t.d. hvað commit/push gerir).
- **Vefsíðan:** kort af miðbæ Reykjavíkur (og að Háskóla Íslands) sem sýnir **hvar ódýrasti bjórinn á krana er**: barir á korti og í lista, verð á krana, venjulegt verð nema á meðan happy hour stendur yfir, opið/lokað og opnunartímar. Fyrirmynd að útliti og virkni: https://billigöl.se/stockholm (litir eftir lítraverði, listi, 18+ aðvörun).
- Verkefnið byrjaði sem klukka sem sýnir tímann á Íslandi; klukkan er enn í haus síðunnar.

## Reglur og staðlar

- **Tungumál:** samskipti og viðmótstexti á íslensku (`lang="is"`). Kóði og commit-skilaboð á ensku.
- **Commit/push aðeins þegar Oliver biður um það.** Útskýrðu hvað það gerir þegar það á við. Commit-skilaboð enda á `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- **Vinnutölva:** ekki opna netgáttir, ekki breyta eldvegg/kerfisstillingum. Prófunarþjónn bindur alltaf við `127.0.0.1`. Ræstu aðeins það sem þarf, **stöðvaðu alla þjóna/ferla sem þú ræsir** og segðu hvað það var.
- **Hreinskilni:** segðu hvað var prófað og hvað ekki; fullyrtu ekki að eitthvað virki án þess að hafa athugað það.
- **Aldrei giska á verð, tíma eða staðsetningu.** Óstaðfest gildi eru merkt sem slík (í `note`), aldrei birt sem staðreynd. Hver bar með verð hefur `source` og `updated`; opnunartími hefur `hoursSource`/`hoursUpdated`.
- **Engar utanaðkomandi tengingar í síðunni** (CDN, kortaflísar, ytra letur): netið blokkar þær. Kortið er teiknað úr staðbundnum gögnum. Tenglar á Google/Apple Maps eru í lagi því þeir opnast aðeins við smell.
- Hrein HTML/CSS/JS, engin framework eða byggingarskref nema um það sé beðið.
- Tími er alltaf sóttur með `timeZone: "Atlantic/Reykjavik"`, aldrei staðartíma notandans.
- Ekki afrita gögn frá billigöl.se.
- Haltu OpenStreetMap-tilvísuninni sýnilegri á korti (skilyrði ODbL).

## Skrár

| Skrá | Hlutverk |
|---|---|
| `index.html` | Uppbygging: haus með klukku og litaskýringu, tilkynning (`<details>`), leitarstika, listi, kort, handfang (sími) |
| `style.css` | Útlit; símaútlit í `@media (max-width: 720px)`, snertistærðir í `(pointer: coarse)` |
| `script.js` | Klukka, verðlógík, opnunartími, leit, vegalengd, SVG-kort (drag, þysjun, tveggja fingra þysjun), listi, sprettgluggi/kortaspjald |
| `bars.js` | Gögn `BARS` (48 barir). Reitir eru útskýrðir efst í skránni |
| `mapdata.js` | Götur, strönd, vötn, garðar úr OpenStreetMap (**búið til**, ekki handskrifað). Skriptan `build_map.py` sem bjó það til er týnd |
| `labels.js` | Götuheiti (snúin eftir götu), kennileiti, hótel og Tjörnin úr OpenStreetMap (hnit sótt með Overpass 10. des. 2026, ekki ágiskuð). Sýnileiki fer eftir þysjun (`minS` í `script.js`) |
| `tools/collect.py` + `tools/sources.json` | Verðsöfnun af kyrrstæðum vefsíðum (sjá neðar) |
| `tools/out/` | Úttak (`candidates.json`, `research_*.json`); **ekki í git** (`.gitignore`) |
| `.claude/launch.json` | Stilling `site` fyrir prófunarþjón (ekki í git) |

Keyra/prófa: `preview_start` með nafni `site` (keyrir `py -m http.server 8765 --bind 127.0.0.1 --directory C:\AI-WEBSITE`), stöðva með `preview_stop`. Innbyggði vafrinn les ekki `file://`. Node er ekki uppsett; Python (`py`) er það. Notaðu `py -I -X utf8` ef íslenskir stafir bjagast.

**Prófunarhjálp:** `?t=17:00` og `?d=0-6` í slóðinni herma eftir tíma og vikudegi (t.d. `?t=21:00&d=5`). Eftir breytingu á JS/gagnaskrá heldur vafrinn stundum gömlu eintaki; sæktu aftur með `fetch(url,{cache:'reload'})` og endurhlaða. Ef `Bash`-skipun hafnast af hook (grunur um drifslóð) skaltu skrifa skriptuna í skrá í scratchpad og keyra hana þaðan.

## Gagnasnið (`bars.js`)

- `regular` (kr.) = venjulegt verð á krana; `null` = óþekkt (sýnt grátt „?“ með dæmigerðu verði 1.700–1.900, `TYPICAL_REGULAR`). `happy` = gluggar `{ days?, from, to, price }` (`days` 0 = sunnudagur).
- `ml`/`mlAssumed`: stærð glass; `mlAssumed: true` = óstaðfest (500 ml ágiskun). Óljóst magn eða „krani eða dós“ er skráð í `note` með „MAGN ÓLJÓST“/„ÓSTAÐFEST“.
- `hours`: `{0..6: [opnar, lokar] | null}`; lokar < opnar = lokað eftir miðnætti; `"24:00"` = miðnætti. Sleppt = óþekkt (ekkert sagt um opið/lokað). Aldrei skrá `null` fyrir dag sem er aðeins óþekktur.
- Litur: verð á lítra, grænt < 3.500, gult < 4.500, rautt þar fyrir ofan (`GREEN_BELOW`/`RED_FROM`).
- Hnit: OpenStreetMap. Nominatim (1 beiðni/sek, auðkenndu þig í User-Agent) finnur oft ekki íslensk heimilisföng; Overpass `maps.mail.ru/osm/tools/overpass/api/interpreter` virkar (`overpass-api.de` bannar svæðið). Hnit sumra bara eru áætluð (nágrannanúmer) og merkt í `note`.

### Verðsöfnun
`tools/collect.py` (aðeins staðalsafn, engin AI, kostar ekkert) sækir síður úr `tools/sources.json`, finnur bjórlínur með verði og skrifar **tillögur** í `tools/out/candidates.json`; hún breytir aldrei `bars.js`. Virkar á kyrrstæðar síður (American Bar, English Pub, Íslenski barinn, Forréttabarinn, Veður); JS-síður og PDF skila engu. Yfirfara tillögur (kokteilar, vín, happy hour slæðast með) áður en verð fer í `bars.js`.

## Agentar

Engir fastir agentar. Rannsóknir eru keyrðar sem tímabundnir `general-purpose` undiragentar (sonnet), ~8–9 barir á hvern, í samhliða hópum. Þeir lesa aðeins (WebFetch/WebSearch), breyta engum skrám og skila JSON með heimild og dagsetningu. Reglur í fyrirmælum: aldrei giska, ódýrasti bjór á krana á venjulegu verði, `volume_status`/`tap_status` „unclear“ þegar óljóst, „frá X kr.“ er happy hour-verð. Niðurstöður eru yfirfarnar áður en neitt fer í `bars.js`.

## Ákvarðanir

- Kortið er teiknað sjálft (SVG) því ytri flísar eru blokkaðar.
- Aðeins staðfest gildi birt; óstaðfest merkt. Heimildir sem stangast á eru ekki skráðar sem verð (t.d. English Pub happy hour 770 kr. vs 1.750 kr.; Ellý happy hour).
- Vefleit finnur fá verð (4 af 34 í fyrstu lotu). Flestir barir birta ekkert verð á netinu, aðeins á myndum, í PDF, JS-síðum eða á staðnum.
- Opnunartími er aðeins skráður úr eigin vefsíðu staðarins eða tveimur samhljóða heimildum; hjá hinum er hann óþekktur.
- Kortahnappar leita eftir nafni+heimilisfangi (ekki hnitum) því hnit sumra bara eru áætluð.
- Staðsetning notanda er aðeins í vafranum, hvergi send eða vistuð; krefst https eða localhost.
- Útilokaðir sem óstaðfestir/lokaðir: Kantrýbarinn, Reykjavík Sportbar, Pablo Discobar, Bad Mickey, Bird, Röntgen (sami staður og Mikkeller), BrewDog, Fröken Reykjavík og Bodega (hnit fundust ekki). Stuðst er við OSM-lista sem getur verið úreltur.
- Óstaðfest happy hour-verð úr Grapevine (10. sept. 2026) eru á Public House, Bingo Drinkery, Gilligogg, Uppi og Stúkunni; ekki víst að þau eigi við krana.

## Staða (10. des. 2026)

**Lokið** (allt pushað á `main`, nýjasta `0d9b17f`):
- Kort, merki, listi, sprettgluggi/kortaspjald; verð eftir tíma dags; 48 barir.
- Leit (broddstafalaus), aldur verðs („staðfest fyrir X“, „gamalt“ > 180 daga), „happy hour byrjar eftir X mín.“, vegalengd og röðun eftir fjarlægð, Google/Apple Maps hnappar.
- Opið/lokað og vikuyfirlit (15 barir með tíma), „Fela lokaða bari“.
- Símaútlit (kort efst, listaskúffa, kortaspjald, tveggja fingra þysjun); prófað í 375×812 vafraglugga, ekki á raunverulegum síma.
- Venjuleg verð til fyrir 8 bari (American Bar, English Pub, Íslenski barinn, Forréttabarinn, Kaffibarinn, Slippbarinn, Den Danske Kro, Lemmy); Slippbarinn (990 kr.) og Lemmy/Den Danske Kro (magn óljóst) eru óstaðfest.
- Staðfest úr eigin vefsíðu 10. des.: Dillon (JS-matseðill á dillon.is/drinks) og Lebowski (flipinn „Drykkir“ á lebowskibar.is/menu). Prikið, Skúli (Untappd, án verðs) og Bakken sýna engin bjórverð; Mikkeller-síðan er með 18+ aldurshlið (ekki opnuð). 9 barir fengu **óstaðfest** verð úr odyrastibjorinn.is (3. aðili, getur verið umreiknað úr 0,4 l); winniey.com hefur matseðil aðeins fyrir Kaffibarinn.

**Næsta skref:** fylla inn venjuleg verð fyrir bari sem vantar (~40). Tillaga: (1) lesa Sæta Svínið-PDF (`saetasvinid.is/wp-content/uploads/SAE-Drykkjasedill-vefur-161126.pdf`) og matseðilsmynd Stúdentakjallarans með Python/vafra; (2) prófa JS-síður (Dillon, Prikið, Skúli, Bakken, Lebowski, Mikkeller) með innbyggða vafranum; (3) búa til rúntlista fyrir Oliver með börum í göngufæri svo hann taki myndir af krana-verðlistum og Claude lesi verðin; (4) Miami var aldrei leitaður almennilega.

**Önnur atriði / opið:**
- Kortið er fátæklegt kringum Háskólann (aðeins stærstu götur); hægt að sækja fleiri götur úr OSM og bæta í `mapdata.js`.
- Merki liggja þétt í miðbænum og erfitt er að smella á þau (hugsanlega þyrpa merkjum).
- Mögulegt eyðublað „Stinga upp á verði/bar“ (t.d. GitHub issue-sniðmát); ræða fyrst vegna reglu um engar ytri tengingar.
- Staðfesta á staðnum: English Pub happy hour, Slippbarinn 990 kr., Lemmy/Den Danske Kro stærð, Dubliner heimilisfang (Naustin 1 vs Hafnarstræti 4), SKÝ Bar/Kex happy hour-tíma.
- Aðlaga litamörk (happy hour-verð lenda öll í grænu).

## Git

- Remote: `origin` → https://github.com/Oliver-lota/ai-website.git; aðalgrein `main`.
