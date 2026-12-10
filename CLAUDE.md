# ai-website

Lærdómsverkefni til að æfa Claude Code og GitHub. Vefsíða sem sýnir hvað klukkan er á Íslandi; fleiri features bætast við jafnóðum.

## Uppbygging

- `index.html` – uppbygging síðunnar
- `style.css` – útlit
- `script.js` – klukkulógík (`Intl.DateTimeFormat` með tímabeltið `Atlantic/Reykjavik`)

Hrein HTML/CSS/JS án byggingarskrefa eða pakka. Opna `index.html` beint í vafra til að prófa.

## Reglur

- Viðmótstexti er á íslensku (`lang="is"`).
- Tími er alltaf sóttur með `timeZone: "Atlantic/Reykjavik"`, aldrei staðartíma notandans.
- Haltu þessu einföldu: engin framework nema um það sé beðið.
- Skrifaðu commit-skilaboð á ensku, stutt og lýsandi.
- Commit-aðu og pushaðu bara þegar notandinn biður um það.

## Git

- Remote: `origin` → https://github.com/Oliver-lota/ai-website.git
- Aðalgrein: `main`
