# ai-website

Lærdómsverkefni til að æfa Claude Code og GitHub. Vefsíða sem sýnir kort af miðbæ Reykjavíkur með börum og verði á bjór á krana (fyrirmynd: billigöl.se/stockholm). Klukka á Íslandi er í haus síðunnar. Fleiri features bætast við jafnóðum.

## Uppbygging

- `index.html` – uppbygging síðunnar (haus, listi, kort)
- `style.css` – útlit
- `script.js` – klukka (`Atlantic/Reykjavik`) og kortið (teiknað sem SVG, með eigin þysjun og drætti)
- `bars.js` – gögn um bari (`BARS`): nafn, heimilisfang, hnit, verð, ml
- `mapdata.js` – götur, strönd, vötn og garðar í miðbænum úr OpenStreetMap (búið til, ekki handskrifað)

Hrein HTML/CSS/JS án byggingarskrefa. **Engar utanaðkomandi tengingar**: notandinn er á neti sem lokar á utanaðkomandi tengla (unpkg, kortaflísar o.fl.), svo kortið er teiknað úr staðbundnum gögnum í `mapdata.js`. Ekki bæta við CDN-söfnum eða ytri flísum. Opna `index.html` beint í vafra til að prófa.

## Gögn

- Síðan sýnir **venjulegt verð** (`regular`), nema á meðan happy hour stendur yfir (`happy`: gluggar með `from`/`to`/`days`/`price`), miðað við íslenskan tíma. Verðið uppfærist á mínútu fresti.
- Venjulegt verð einstakra bara er óþekkt (`regular: null`); þá er sýnt dæmigert verð 1.700–1.900 kr. (`TYPICAL_REGULAR` í `script.js`) merkt sem áætlað og grátt. Ekki giska á eða búa til verð einstakra bara.
- Prófun: `?t=17:00` og `?d=0-6` (0 = sunnudagur) í slóðinni herma eftir tíma og vikudegi.
- Stærð glass er oftast óstaðfest (`mlAssumed: true`, gert ráð fyrir 500 ml).
- Litur merkis ræðst af verði á lítra: grænt < 3.500, gult < 4.500, rautt þar fyrir ofan (`GREEN_BELOW`/`RED_FROM` í `script.js`).

## Reglur

- Viðmótstexti er á íslensku (`lang="is"`).
- Tími er alltaf sóttur með `timeZone: "Atlantic/Reykjavik"`, aldrei staðartíma notandans.
- Haltu þessu einföldu: engin framework nema um það sé beðið.
- Skrifaðu commit-skilaboð á ensku, stutt og lýsandi.
- Commit-aðu og pushaðu bara þegar notandinn biður um það.

## Git

- Remote: `origin` → https://github.com/Oliver-lota/ai-website.git
- Aðalgrein: `main`
