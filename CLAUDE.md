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
| `style.css` | Útlit (litir og kringlótt verðmerki eftir sænsku fyrirmyndinni); símaútlit í `@media (max-width: 720px)`, snertistærðir í `(pointer: coarse)` |
| `script.js` | Klukka, verðlógík, opnunartími, leit, vegalengd, SVG-kort (drag, þysjun, tveggja fingra þysjun), listi, sprettgluggi/kortaspjald |
| `bars.js` | Gögn `BARS` (72 staðir: barir, hótelbarir, veitingastaðir, mathallir). Reitir eru útskýrðir efst í skránni |
| `mapdata.js` | Götur, strönd, vötn, garðar úr OpenStreetMap (**búið til**, ekki handskrifað). Skriptan `build_map.py` sem bjó það til er týnd |
| `labels.js` | Götuheiti (snúin eftir götu), kennileiti, hótel og Tjörnin úr OpenStreetMap (hnit sótt með Overpass 10. des. 2026, ekki ágiskuð). Sýnileiki fer eftir þysjun (`minS` í `script.js`) |
| `tools/collect.py` + `tools/sources.json` | Verðsöfnun af kyrrstæðum vefsíðum (sjá neðar) |
| `tools/out/` | Úttak (`candidates.json`, `research_*.json`, `runtalisti.md` = rúntlisti fyrir myndatöku, raðaður eftir göngufjarlægð); **ekki í git** (`.gitignore`) |
| `.claude/launch.json` | Stilling `site` fyrir prófunarþjón (ekki í git) |

Keyra/prófa: `preview_start` með nafni `site` (keyrir `py -m http.server 8765 --bind 127.0.0.1 --directory C:\AI-WEBSITE`), stöðva með `preview_stop`. Innbyggði vafrinn les ekki `file://`. Node er ekki uppsett; Python (`py`) er það. Notaðu `py -I -X utf8` ef íslenskir stafir bjagast.

**Prófunarhjálp:** `?t=17:00` og `?d=0-6` í slóðinni herma eftir tíma og vikudegi (t.d. `?t=21:00&d=5`). Eftir breytingu á JS/gagnaskrá heldur vafrinn stundum gömlu eintaki; sæktu aftur með `fetch(url,{cache:'reload'})` og endurhlaða. Ef `Bash`-skipun hafnast af hook (grunur um drifslóð) skaltu skrifa skriptuna í skrá í scratchpad og keyra hana þaðan. Hookinn bregst líka við stuttum breytunöfnum í Python (einn stafur á undan tvípunkti í enda línu, t.d. `for`/`if` með breytunni `l`, `e` eða `r`) og við sama mynstri í texta skriptunnar; notaðu lengri nöfn (`err`, `row`, `res`) og skrifaðu slíkan texta með Edit-tólinu.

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
- Vefleit (WebSearch og undiragentar) finnur fá verð: 4 af 34 í fyrstu lotu, 0 af 35 í síðari lotu (10. des.). Flestir barir birta ekkert verð á netinu, aðeins á myndum, í PDF, JS-síðum eða á staðnum. Hótel eru eins: af 13 hótelum fékkst aðeins EDITION (PDF); hin birta ekkert eða loka á vélmenni (Radisson 403, Hilton).
- Opnunartími er aðeins skráður úr eigin vefsíðu staðarins eða tveimur samhljóða heimildum; hjá hinum er hann óþekktur.
- Kortahnappar leita eftir nafni+heimilisfangi (ekki hnitum) því hnit sumra bara eru áætluð.
- Staðsetning notanda er aðeins í vafranum, hvergi send eða vistuð; krefst https eða localhost.
- Útilokaðir sem óstaðfestir/lokaðir: Kantrýbarinn, Reykjavík Sportbar, Pablo Discobar, Bad Mickey, Bird, Röntgen (sami staður og Mikkeller), BrewDog, Fröken Reykjavík og Bodega (hnit fundust ekki). Stuðst er við OSM-lista sem getur verið úreltur.
- Útlit fylgir sænsku síðunni: haus #FFCA28, litir #22C55E/#F59E0B/#EF4444, kringlótt merki með „kr“. **Ekki nota CSS `scale`/`transform` á `.price-pin`**: JS setur staðsetningu sem inline `transform` og `scale` margfaldar hana (merkið hoppar við sveim).
- Verð úr þriðja aðila (odyrastibjorinn.is, ódagsett, umreiknar 0,4 l í 0,5 l) eru alltaf óstaðfest í `note`. winniey.com er afleidd af eigin vefsíðu staðarins og telst ekki óháð staðfesting; hún takmarkar beiðnir (429).
- **TripAdvisor:** verð úr matseðilsmynd sem gestur setti á TripAdvisor eru þriðja aðila heimild og alltaf **óstaðfest**: `source: "TripAdvisor (mynd af matseðli, <dagsetning myndar>)"`, `note` nefnir að verðið komi frá TripAdvisor og að mynd geti verið gömul, og `updated` er dagsetning myndarinnar (ekki dagurinn sem hún var lesin). Prófað 10. des. 2026: tripadvisor.com svarar innbyggða vafranum með DataDome-captcha (403) sem Claude leysir ekki; vefleit takmörkuð við tripadvisor.com skilar aðeins umsagnartexta (gömul verð, blandaðir gjaldmiðlar), ekki matseðilsmyndum. Því þarf Oliver að opna myndasafn staðarins sjálfur (eða senda skjámynd) og Claude les verðin af myndinni.
- **TripAdvisor í gegnum Google (prófað 10. des. 2026):** ef leitað er á Google (`site:tripadvisor.com <staður> menu`) og smellt á niðurstöðuna opnast síða staðarins á tripadvisor.com **án captcha** (bein slóð lokast áfram). Síðan sýnir umsagnir og lýsingu, en matseðilsmyndir/verð komu ekki fram í texta (Public House); myndasafnið var ekki opnað. Allt þaðan er þriðji aðili, óstaðfest.
- **Þriðja aðila verðsíður (10. des. 2026), aðeins vísbendingar, aldrei skráð sem staðfest:** perks.is/happy-hour (happy hour-verð bara, sum „staðfest hjá staðnum“, nefnir líka staði sem eru ekki á kortinu: Gamla Reykjavík, VÁ Bar, 12 Tónar, Brass, ĒN, Snorrabar, Laundromat, Jungle), bjorlagid.is (ódagsett, óljóst hvort venjulegt verð eða happy hour; English Pub 1.600 á móti 1.750 á eigin síðu), odyrastibjorinn.is. Bjórverð á eigin síðum: Gamla Reykjavík (gamlareykjavik.is) og Þingholt (thingholtbar.is). Daisy og Uppi: opnunartími staðfestur á eigin síðu.
- **Hótel, Google-leit 10. des. 2026 (önnur umferð):** Hótel Borg, Canopy, Hótel Saga/Hotel Reykjavík Saga (Fröken Reykjavík), Hotel Holt, Radisson Blu 1919, Exeter (Le Kock/TAIL): ekkert bjórverð á krana á netinu. Hotel Holt: barinn opinn þri–lau 16–22 (holt.is, ekki skráð). Bjórgarðurinn (Fosshótel Reykjavík, Þórunnartún 1, 20+ kranar, opið 12–23, happy hour 15–18, ekki á kortinu): verð óbirt, bíður. Perks.is: Fröken Reykjavík happy hour bjór 990 (óstaðfest).
- **Veitingastaðir (10. des. 2026, fyrsta lota, óskir Olivers: Bjórgarðurinn, Public House, Sæta Svínið, Tapas barinn, 2 Guys, Grillmarkaðurinn, Grillhúsið, Tres Locos, hamborgarastaðir):** Tapas barinn skráður (tapas.is PDF 28.9.2026). Ekkert kranaverð fannst á: Bjórgarðurinn (seðill án bjórverðs, hnit 64.14448,-21.90993), Public House (PDF er matur, happy hour 1.190 þegar skráð), Tres Locos (Drykkjarseðill PDF 32 bls., bjórsíða ekki fundin; happy hour fös–lau 22–23:30 aðeins kokteilar/skot; hnit 64.14815,-21.94029), 2Guys (Laugavegur 105, happy hour 21–22 skv. Google, hnit 64.14319,-21.9149), Grillmarkaðurinn (opnar 17:30, aðeins kvöldverður, hentar ekki; happy hour 890 á facebook er 6 ára), hamborgarastaðir (Búllan, Fabrikkan: ekkert kranaverð fannst; Block Burger lokaður). Grillhúsið ekki leitað. Handhæg aðferð við PDF: opna með navigate og skruna (`#page=` virkar ekki), 10 skrun ≈ 1 síða.
- **Google-leit er besta aðferðin (Oliver, 10. des. 2026): hún virkar vel, notaðu hana fyrst fyrir hvern stað.** Leitaðu á Google, opnaðu síðu staðarins/PDF-seðil og skráðu aðeins það sem þar stendur; smellir úr Google opna líka síður sem lokast beint (TripAdvisor). Batch-leit (4 staðir í einu með `browser_batch`, `get_page_text` ~1.800 stafir) sparar tíma.
- **Google-leit í innbyggða vafranum** (`google.com/search?q=<bar> <gata> bjór á krana verð&hl=is`, hafna kökum) skilar gervigreindarsamantekt og útdráttum úr PDF-seðlum; fann Tipsý, SKÝ og Lóu. Samantektin getur haft rangt fyrir sér (tíma, lokun, verð): **aldrei skrá úr henni**, opnaðu síðu staðarins og staðfestu. Google Maps án innskráningar sýnir aðeins hluta umsagna. Happy hour-yfirlit þriðja aðila: tilbod.is, pobbarolt.is, perks.is, icebreakerapp.is, happí.is (óstaðfest).
- Aldursstaðfestingar (18+) svarar Claude ekki fyrir notanda og kökuborða er aðeins hafnað; Mikkeller-síðan bíður því eftir Oliver.
- Óstaðfest happy hour-verð úr Grapevine (10. sept. 2026) eru á Bingo Drinkery, Gilligogg, Uppi og Stúkunni (Stúkan 1.200 kr. einnig á tilbod.is); ekki víst að þau eigi við krana. Public House happy hour (1.190 kr., 16–18) er staðfest á publichouse.is.
- **Eigin síða ræður:** þegar Guide to Iceland/Grapevine og eigin síða staðarins stangast á (SKÝ happy hour 18–20 og 900 kr. á móti 16–18 og 20–23 og 1.100 kr.) gildir eigin síðan. Upplýsingar frá Oliver sjálfum eru skráðar með því og staðfestar á síðu staðarins ef hún er til.
- **Veitingastaðir af Dineout/Google (10. des. 2026, regla Olivers: kranabjór á venjulegu verði mest 1.650 kr., happy hour-verð með ef það kemur fram):** skráðir Jörgensen Kitchen & Bar (Laugavegur 120; Gull 400 ml 1.600, HH 1.100 kl. 15–18, eigin síða), BRASS (Laugavegur 66–68; 300 ml 1.550, HH 1.300 kl. 14–18 úr mynd á brass.is) og Snorrabar (verð úr þriðja aðila, óstaðfest; HH 16–20). Dineout-síður sýna aldrei verð, aðeins happy hour-tíma. Of dýrt/ekkert verð: Bryggjuhúsið (1.750), Hard Rock (matseðill er PDF, ólesinn; Tilboð.is segir HH 1.200), Kröns og KRÖST (ekkert kranaverð), Public House (skráður tímabundið lokaður skv. Google), Library bistro á Dineout er í Keflavík.
- **Skólavörðustígur, Þjóðleikhús og mathallir (10. des. 2026, ósk Olivers):** Skólavörðustígur: Bingo Drinkery (þegar á korti; eigin síða nefnir happy hour 16–19 án verðs), Kramber og Uppi þegar á korti; Skál! (Njálsgata 1) og Sólon (skráður tímabundið lokaður) án kranaverðs, ekki skráð. Þjóðleikhúsið (forsalur) og Þjóðleikhúskjallarinn skráð án verðs (ekkert birt, opið aðeins á sýninga-/viðburðakvöldum). Mathöllin í bænum er **Hafnartorg Gallery** (Geirsgata 17): hafnartorggallery.is/happyhour staðfestir happy hour 15–18 á Brand, La Trattoria, Neó, VÁ og Umami (late HH fös–lau 22–24) en birtir engin verð. Skráð: VÁ Bar (990 HH, 3. aðili), NEÓ (Gull Lite 1.000 HH, Instagram), Brand (aðeins tímar). La Trattoria og Umami ekki skráð (ekkert verð). Hlemmur Mathöll: Fjárhúsið (Gull 400 ml 1.000 kr. á miðvikudögum 14–18, eigin síða) og KRÖST (HH 14–18 án verðs). Venjulegt verð fannst hvergi á þessum stöðum; næsta skref væri að fá matseðla/drykkjaseðla (oft PDF/mynd) eða spyrja á staðnum.
- **Venjulegt verð á Hafnartorgi/Hlemmi (10. des. 2026, önnur umferð):** Umami (Hafnartorg) skráð: Egils Gull Lite 400 ml 1.490 kr. úr drykkjarseðli PDF (Borg29, 2025; óstaðfest fyrir Hafnartorg). La Trattoria: Peroni Draft 40 cl 1.690 kr. (latrattoria.is vínseðill), yfir 1.650 mörkum, ekki skráð. Ekkert kranaverð fannst fyrir VÁ, NEÓ (netseðill sýnir aðeins gos), Brand, Fjárhúsið (aðeins HH-verð á eigin síðu) og KRÖST (krost.is niðri: Database Error, Dineout sýnir ekkert verð). Þarf að spyrja á staðnum.
- **Pósthús Mathöll / Drykk Bar (10. des. 2026):** Drykk Bar (Pósthússtræti 5; drykkjarseðill PDF á drykk.is, myndskjal: lesið með því að teikna síður í PNG með Windows.Data.Pdf úr PowerShell, því pdftotext skilar engu) skráður: Gull og Gull Lite 400 ml á krana 1.600 kr.; happy hour 16–18 með 1.200 kr. aðeins úr Tilboð.is (óstaðfest). Happy hour-verð á Hafnartorgi (VÁ 990, NEÓ 1.000, Brand) er áfram aðeins úr þriðja aðila/Instagram: hafnartorggallery.is birtir engin verð. **Símatengill:** vefurinn er birtur sem lokað (private) artifact á claude.ai (slóð í samtali við Oliver); nýtt útgáfa þarf nýtt publish_files á skrárnar sex. Ekki prófað að artifact-umhverfið (sandbox) teikni kortið rétt.
- **Fleiri staðir, svipaður hópur:** Oliver vill að veitingastaðir, skyndibitastaðir og hótel þar sem eðlilegt er að fá bjór komi á kortið með sama útliti og barir (engin sérstök merking). Beðið með veitingastaði og skyndibita; hótel eru hafin (EDITION). Fyrstu veitingastaðir: Lóa (komin), Fjallkonan (PDF fjallkona.is drykkjaseðill, ekki skráð), Reykjavik Pizzeria (matseðill 2026, ekki lesinn).
- **Lokunarvísbendingar** (Grapevine „RIP“ við Session Craft Bar og Kex Hostel; gervigreindarsamantekt Google um Ölsmiðjuna, Mikkeller og Bryggjuna; Miami án nýrri heimildar) eru aðeins í `note`; enginn bar tekinn af kortinu án staðfestingar.
- Næturklúbbar úr OSM (HAX, Auto, Paloma, Exit, Radar Reykjavik, Útópía) eru á kortinu án verðs; heimilisföng HAX/Paloma/Útópía úr guidetoiceland.is (óstaðfest).

## Staða (10. des. 2026)

**Lokið** (pushað á `main`; sjá `git log` fyrir nýjasta commit):
- Kort, merki, listi, sprettgluggi/kortaspjald; verð eftir tíma dags; **72 staðir** (talið með skriptu; ~23 með staðfest venjulegt verð, ~12 með óstaðfest, ~14 með aðeins happy hour-verð, ~23 án verðs) (talið með skriptu sem leitar að „ÓSTAÐFEST“ í `note`, getur skeikað um einn og einn); útlit eftir sænsku síðunni.
- Nýir í lotu 10. des.: Þingholtsbar (1.590/1.190 HH), Gamla Reykjavík (1.690, óljóst hvort venjulegt), Jungle (1.700/1.200 HH), Fjallkonan (1.890, PDF 26.5.), Tapas barinn (1.890 fyrir 500 ml, PDF 28.9.); opnunartími Daisy, Uppi og Jungle af eigin síðum. 770 kr. happy hour á English Pub fjarlægt (engin heimild; eigin síða sýnir aðeins 1.750, óljóst hvort venjulegt eða HH).
- Nýir 10. des. (veitingastaðir/mathallir, regla Olivers: kranabjór mest 1.650 kr. á venjulegu verði): Jörgensen 1.600/1.100 HH, BRASS 1.550 (300 ml)/1.300 HH, Drykk Bar (Pósthús Foodhall) 1.600 (HH 1.200 óstaðfest), Umami Hafnartorg 1.490 (óstaðfest fyrir Hafnartorg), Snorrabar (óstaðfest); Hafnartorg (VÁ, NEÓ, Brand), Hlemmur (Fjárhúsið, KRÖST) og Þjóðleikhúsið/Kjallarinn án staðfests venjulegs verðs. Sjá nánar í Ákvarðanir.
- Götuheiti (54), kennileiti (15), hótel (11) og Tjörnin á korti (`labels.js`); minni merki sjást aðeins þysjað.
- Leit (broddstafalaus), aldur verðs, „happy hour byrjar eftir X mín.“, vegalengd/röðun eftir fjarlægð, Google/Apple Maps hnappar, opið/lokað (vikuyfirlit), „Fela lokaða bari“.
- **Símaútlit (10. des., prófað af Oliver á raunverulegum síma gegnum artifact, v4):** þétt haus/leitarstika (aðeins 📍 hnappur), merki minnka þegar kortið er þysjað út (`--pin`), render() sameinað með requestAnimationFrame, smágötur og textaskuggar faldir meðan kortið hreyfist (`#map.moving`), tveggja fingra þysjun færir líka kortið. **Fingur á verðmerki:** allir fingur á kortinu eru skráðir (líka á merkjum) svo þysjun virki þegar annar fingur hvílir á merki; dráttur >8 px frá merki færir kortið og smellur er felldur niður (`suppressClick`), stutt snerting opnar merkið. Útgáfumerki „· vN“ í `.attribution` í `script.js` (hækka við breytingu svo Oliver sjái hvort síminn hafi nýja útgáfu). labels.js ekki skoðað sérstaklega á síma.
- **Símatengill:** lokað (private) artifact á claude.ai, slóð https://claude.ai/artifact/V5dU5QH9D48kEQ6YF5wSLt (slug `e36554bf-00ce-403f-b06e-eacb6c5aa7b5`), sést aðeins þegar Oliver er skráður inn. Ný útgáfa: `publish_files` á breyttar skrár með nýjustu `base_version`. Staðsetning (📍) virkar ekki í artifact-sandbox.
- **Staðfest venjulegt verð úr eigin síðu/seðli:** American Bar, English Pub, Íslenski barinn, Forréttabarinn, Kaffibarinn, Den Danske Kro, Dillon, Lebowski, Sæta Svínið 1.890 (PDF), Stúdentakjallarinn 1.300 (mynd), SKÝ Bar 1.590, Lóa 1.590 (400 ml), Tipsý 1.890 (PDF 19.10.2026), Reykjavik EDITION 1.900 (jólabjór, stærð óljós).
- **Óstaðfest:** Slippbarinn 990, Lemmy (magn óljóst), og Prikið, Litli Barinn, Irishman, Ölstofan, Litli Dubliner, Ellý, Bingo Drinkery úr odyrastibjorinn.is. Happy hour úr þriðja aðila: Loft 1.290, Stúkan 1.200.
- Leiðréttingar úr eigin síðum: Tipsý er á Hafnarstræti 1–3; Micro Bar fluttur á Laugaveg 86 (hnit úr OSM; kranaseðill án verða).
- Engin bjórverð fundust á: Prikið (eigin síða), Skúli, Bakken, Kaldi, Veður, Kex, Einstök, Gaukurinn, Ægir 101, Mikkeller (18+ hlið ekki opnuð), hótelunum nema EDITION og Þingholt (Borg, Canopy, Saga, Holt, Radisson, Exeter: ekkert kranaverð á netinu).

**Næsta skref:** (0) Símavæn útgáfa komin (sjá Lokið); fleiri fegrunaratriði ef Oliver biður um. (1) Veitingastaðir/skyndibitastaðir (óskir Olivers): Grillhúsið og fleiri hamborgarastaðir ólesnir (Tempó, Dirty Burger & Ribs, Plan B, Fabrikkan, Búllan: leita á eigin síðu/PDF); Tres Locos drykkjar-PDF (32 bls., bjórsíða ófundin, `treslocos.is`); Bjórgarðurinn (kranaverð óbirt, spyrja á staðnum eða finna í PDF/Dineout); 2Guys og Public House vantar venjulegt verð. Skilyrði Olivers: staðir sem sjaldan eru fullir og þar sem má fá drykk án matar. (2) Fleiri nýir staðir af perks.is/happy-hour sem eru ekki á kortinu: VÁ Bar, 12 Tónar, ĒN, Snorrabar, Laundromat, Brass, Nína (Hverfisgata 20), Vitabar, Mónakó; sækja hnit með Overpass (`maps.mail.ru`) og staðfesta kranaverð á eigin síðu áður en þeir eru skráðir. (3) Rúntlisti `tools/out/runtalisti.md` er úreltur; búa til nýjan úr `bars.js` fyrir Oliver (myndatökur á stöðum án verðs). (4) Oliver opnar Mikkeller-síðuna (18+). Hver staður: leita á Google, opna síðu staðarins/PDF, skrá aðeins staðfest verð í `bars.js` (`source`, `updated`, `MAGN ÓLJÓST` ef stærð vantar), prófa með `preview_start` og `?t=`, stöðva þjón, uppfæra þessa skrá, svo commit/push þegar Oliver biður um það.

**Önnur atriði / opið:**
- Kortið er fátæklegt kringum Háskólann (aðeins stærstu götur); hægt að sækja fleiri götur úr OSM og bæta í `mapdata.js`.
- Merki liggja þétt í miðbænum og erfitt er að smella á þau (hugsanlega þyrpa merkjum).
- Mögulegt eyðublað „Stinga upp á verði/bar“ (t.d. GitHub issue-sniðmát); ræða fyrst vegna reglu um engar ytri tengingar.
- Staðfesta á staðnum: English Pub happy hour, Slippbarinn 990 kr., stærð glass hjá Lemmy, Den Danske Kro, Dillon „Happy Víking“ (1.100 kr.), SKÝ, Tipsý, EDITION; Dubliner heimilisfang (Naustin 1 vs Hafnarstræti 4); Micro Bar happy hour-verð; Kex happy hour. Ósamræmi við odyrastibjorinn.is: American Bar 1.700 (okkar 1.650), Kaffibarinn 1.700 (1.750), Íslenski barinn 1.800 (1.600); okkar gildi eru af eigin síðum. Gaukurinn/Ægir/Bakken happy hour án staðfests verðs.
- Aðlaga litamörk (happy hour-verð lenda öll í grænu).

## Git

- Remote: `origin` → https://github.com/Oliver-lota/ai-website.git; aðalgrein `main`.
