// Gögn um bari í miðbæ Reykjavíkur.
//
// VERÐ: Síðan sýnir venjulegt verð (regular), nema á meðan happy hour stendur
// yfir (happy), miðað við íslenskan tíma. Engin verð eru ágiskuð:
//  - regular: null = venjulegt verð þessa bars er óþekkt. Þá er sýnt dæmigert
//    verð í Reykjavík (1.700–1.900 kr., sjá TYPICAL_REGULAR í script.js).
//  - happy-verðin eru úr heimildinni hér að neðan (staðfest 4. des. 2026).
//
// STAÐSETNING: Hnit eru sótt úr OpenStreetMap út frá heimilisfangi og gætu
// verið nokkra metra frá réttum stað (merkt í note þar sem það á við).
//
// Reitir:
//   name       – nafn staðarins
//   address    – heimilisfang
//   lat, lng   – staðsetning á korti
//   regular    – venjulegt verð á bjór á krana (kr.), null = óþekkt
//   happy      – listi af happy hour-gluggum:
//                  { days: [0–6] (0 = sunnudagur; sleppa = alla daga),
//                    from: "16:00", to: "19:00", price: 900 }
//   hh         – happy hour sem texti til sýnis
//   ml         – stærð glass í ml
//   mlAssumed  – true ef stærðin er ágiskun (heimild nefnir hana ekki)
//   beer       – hvaða bjór verðið á við ("" = ótilgreint)
//   note       – aukaathugasemd
//   updated    – hvenær verðið var síðast staðfest ("" = óstaðfest)
//   source     – heimild

const SRC_GTI = "Guide to Iceland, happy hour-listi";

const BARS = [
  // --- Með staðfest happy hour-verð ---
  { name: "The English Pub",   address: "Austurstræti 12",    lat: 64.14756, lng: -21.93929, regular: 1750, happy: [{ from: "16:00", to: "19:00", price: 770 }],  hh: "Daglega 16–19", ml: 500, mlAssumed: false, beer: "Gull, Tuborg, Carlsberg o.fl. (0,5 l)", note: "Venjulegt verð: enskibarinn.is/drykkir (10. des. 2026). Happy hour-verð 770 kr. er úr Guide to Iceland og stangast mögulega á við vefsíðuna; staðfestu á staðnum.", updated: "2026-12-10", source: "enskibarinn.is + Guide to Iceland" },
  { name: "American Bar",      address: "Austurstræti 8–10",  lat: 64.14775, lng: -21.94010, regular: 1650, happy: [{ from: "16:00", to: "19:00", price: 1100 }], hh: "Daglega 16–19", ml: 500, mlAssumed: true, beer: "Gull, Tuborg, Boli (Guinness 1.700)", note: "Happy hour: Gull, Gull Lite, Tuborg Classic, Boli, Carlsberg á 1.100 kr.", updated: "2026-12-10", source: "americanbar.is/menu/drinks" },
  { name: "Veður",             address: "Klapparstígur 33",   lat: 64.14551, lng: -21.92926, regular: null, happy: [{ from: "14:00", to: "19:35", price: 1050 }], hh: "Daglega 14:00–19:35", ml: 500, mlAssumed: true, beer: "", note: "Vefsíða: „Beer from 1.050 kr.“ í happy hour (frá-verð).", updated: "2026-12-10", source: "vedurbarinn.is" },
  { name: "Forréttabarinn (Frakkastígur)", address: "Frakkastígur 8a", lat: 64.14547, lng: -21.92463, regular: 1750, happy: [], hh: "Daglega (tími á vefsíðu staðarins)", ml: 500, mlAssumed: false, beer: "Kaldi, Stella o.fl. (50 cl)", note: "50 cl 1.750 kr., 33 cl 1.350 kr. Happy hour: kranabjór frá 1.100 kr. (tími óstaðfestur).", updated: "2026-12-10", source: "forrettabarinn.is/drykkir" },
  { name: "Lebowski Bar",      address: "Laugavegur 20a",     lat: 64.14569, lng: -21.92966, regular: null, happy: [{ from: "16:00", to: "19:00", price: 900 }],  hh: "Daglega 16–19", ml: 500, mlAssumed: true, beer: "", note: "Bjór og vín á 900 kr. í happy hour. Seint á kvöldin (sun–fim 22–01): Gull/Tuborg lille á krana 1.200 kr. (vefsíða staðarins).", updated: "2026-12-04", source: SRC_GTI },
  { name: "Kaldi Bar",         address: "Laugavegur 20b",     lat: 64.14557, lng: -21.92953, regular: null, happy: [{ from: "16:00", to: "19:00", price: 900 }],  hh: "Daglega 16–19", ml: 500, mlAssumed: true, beer: "", note: "Heimild nefnir Laugavegur 20a; staðsetning áætluð.", updated: "2026-12-04", source: SRC_GTI },
  { name: "SKÝ Bar",           address: "Ingólfsstræti 1",    lat: 64.14921, lng: -21.93072, regular: null, happy: [{ from: "18:00", to: "20:00", price: 900 }],  hh: "Daglega 18–20, seinni happy hour 20–23", ml: 500, mlAssumed: true, beer: "", note: "Verð í seinni happy hour (20–23) er ekki staðfest.", updated: "2026-12-04", source: SRC_GTI },
  { name: "Skúli Craft Bar",   address: "Aðalstræti 9",       lat: 64.14753, lng: -21.94163, regular: null, happy: [{ from: "14:00", to: "19:00", price: 900 }],  hh: "Daglega 14–19", ml: 500, mlAssumed: true, beer: "Valdir bjórar", note: "", updated: "2026-12-04", source: SRC_GTI },
  { name: "Litli Barinn",      address: "Ránargata 4a",       lat: 64.14940, lng: -21.94445, regular: null, happy: [{ from: "15:00", to: "18:00", price: 900 }],  hh: "Daglega 15–18", ml: 500, mlAssumed: true, beer: "", note: "", updated: "2026-12-04", source: SRC_GTI },
  { name: "The Irishman Pub",  address: "Klapparstígur 27",   lat: 64.14640, lng: -21.92840, regular: null, happy: [{ from: "12:00", to: "19:00", price: 900 }],  hh: "Daglega 12–19", ml: 500, mlAssumed: true, beer: "", note: "Staðsetning áætluð (götunúmer fannst ekki nákvæmlega).", updated: "2026-12-04", source: SRC_GTI },
  { name: "KíKí Queer Bar",    address: "Laugavegur 22",      lat: 64.14558, lng: -21.92923, regular: null, happy: [{ days: [4, 5, 6], from: "21:00", to: "24:00", price: 900 }], hh: "Fim–lau 21–24", ml: 500, mlAssumed: true, beer: "", note: "", updated: "2026-12-04", source: SRC_GTI },
  { name: "Sæta Svínið",       address: "Hafnarstræti 1–3",   lat: 64.14835, lng: -21.94075, regular: null, happy: [{ from: "15:00", to: "18:00", price: 1190 }], hh: "Daglega 15–18", ml: 500, mlAssumed: true, beer: "", note: "Vefsíða staðarins: „Bjór frá 1.190 kr.“ í happy hour (Guide to Iceland sagði 1.020). Kaldi 0,5 l: 1.290 kr.", updated: "2026-12-10", source: "saetasvinid.is" },
  { name: "Bastard Brew & Food", address: "Vegamótastígur 4", lat: 64.14570, lng: -21.93098, regular: null, happy: [{ from: "15:00", to: "18:00", price: 1150 }], hh: "Daglega 15–18", ml: 500, mlAssumed: true, beer: "", note: "Auk þess 510 kr. afsláttur af stórum krönum í happy hour.", updated: "2026-12-04", source: SRC_GTI },

  // --- Happy hour án staðfests verðs ---
  { name: "Den Danske Kro",    address: "Ingólfsstræti 3",    lat: 64.14637, lng: -21.93362, regular: 1800, happy: [], hh: "Daglega 16–19", ml: 500, mlAssumed: true, beer: "Allir kranar á sama verði (Gull o.fl.)", note: "MAGN ÓLJÓST: vefsíðan segir „Allt á 1.800 kr.“ án þess að nefna stærð. Tveir fyrir einn af víni og bjór á krana í happy hour (verð ekki gefið upp).", updated: "2026-12-10", source: "danski.is + Guide to Iceland" },
  { name: "Prikið",            address: "Bankastræti 12",     lat: 64.14653, lng: -21.93358, regular: null, happy: [], hh: "Daglega 16–19, stundum til 20", ml: 500, mlAssumed: true, beer: "", note: "Verð í happy hour ekki staðfest.", updated: "", source: "Guide to Iceland / Grapevine" },

  // --- Ekkert verð staðfest ---
  { name: "Dillon",            address: "Laugavegur 30",      lat: 64.14527, lng: -21.92747, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Kaffibarinn",       address: "Bergstaðastræti 1",  lat: 64.14595, lng: -21.93133, regular: 1750, happy: [{ from: "15:00", to: "20:00", price: 1100 }], hh: "Daglega 15–20", ml: 500, mlAssumed: false, beer: "Gull, Tuborg Classic, Gull Lite (0,5 l)", note: "Happy hour: Gull 0,5 l á 1.100 kr. (FAQ á vefsíðunni segir „frá 1.050“; misræmi óleyst). Brio Pilsner 0,4 l: 1.750 kr.", updated: "2026-12-10", source: "kaffibarinn.is" },
  { name: "Ölstofan",          address: "Vegamótastígur 4",   lat: 64.14552, lng: -21.93112, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Ölsmiðjan",         address: "Lækjargata 10",      lat: 64.14629, lng: -21.93831, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Íslenski barinn",   address: "Ingólfsstræti 1a",   lat: 64.14692, lng: -21.93314, regular: 1600, happy: [], hh: "", ml: 400, mlAssumed: false, beer: "Wheat Beer / Blood Orange Pale Ale (0,4 l)", note: "Ódýrasti bjór á krana; flestir 1.650–1.850 kr. Bjór dagsins 0,33 l: 1.300 kr.", updated: "2026-12-10", source: "islenskibarinn.is/drykkjarsedill" },
  { name: "Session Craft Bar", address: "Bankastræti 14",     lat: 64.14641, lng: -21.93332, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Micro Bar",         address: "Vesturgata 2",       lat: 64.14877, lng: -21.94215, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Mikkeller & Friends", address: "Hverfisgata 12",   lat: 64.14706, lng: -21.93291, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Bryggjan Brugghús", address: "Grandagarður 8",     lat: 64.15331, lng: -21.94858, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Kex Hostel Bar",    address: "Skúlagata 28",       lat: 64.14541, lng: -21.91952, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },

  // --- Fleiri barir (staðsetning úr OpenStreetMap, verð ekki fundin enn) ---
  { name: "Bakken Rvk",        address: "Frakkastígur 7",     lat: 64.14520, lng: -21.92455, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "Vefsíðan sýnir ekkert verð án JavaScript.", updated: "", source: "" },
  { name: "Litli Dubliner",    address: "Frakkastígur 9",     lat: 64.14511, lng: -21.92459, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Loft Bar",          address: "Bankastræti 7",      lat: 64.14678, lng: -21.93383, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Einstök Bar",       address: "Laugavegur 10",      lat: 64.14611, lng: -21.93143, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Tipsy",             address: "Laugavegur 1",       lat: 64.14837, lng: -21.94048, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Miami",             address: "Hverfisgata 33",     lat: 64.14658, lng: -21.92926, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Slippbarinn",       address: "Mýrargata 2",        lat: 64.15102, lng: -21.94612, regular: 990, happy: [], hh: "Daglega (tími óstaðfestur)", ml: 400, mlAssumed: false, beer: "Gull á krana (0,4 l)", note: "ÓSTAÐFEST VERÐ: forsíða segir Gull/Gull Lite 990 kr. „alla daga, alltaf“, en drykkjarsíðan sýnir verðið undir „Gleðistund“, svo þetta gæti verið happy hour-verð. Tími happy hour misræmist (15–18 vs 16–19).", updated: "2026-12-10", source: "slippbarinn.is/drykkirnir" },
  { name: "Þingholtsbar",      address: "Þingholtsstræti 3–5",lat: 64.14650, lng: -21.93437, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Daisy",             address: "Ingólfsstræti 8",    lat: 64.14630, lng: -21.93408, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Gaukurinn",         address: "Tryggvagata 22",     lat: 64.14871, lng: -21.94013, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Lemmy",             address: "Austurstræti 20",    lat: 64.14739, lng: -21.93785, regular: 1600, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "Allur bjór á sjálfsafgreiðslukrönum í bjórgarðinum", note: "MAGN ÓLJÓST og ÓSTAÐFEST: „Allur bjór 1.600 kr.“ á síðu bjórgarðsins án stærðar; óljóst hvort verðið gildir um barinn inni.", updated: "2026-12-10", source: "lemmy.is/beer-garden" },
  { name: "Port 9",            address: "Veghúsastígur 9",    lat: 64.14644, lng: -21.92700, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "", updated: "", source: "" },
  { name: "Kramber",           address: "Skólavörðustígur 12",lat: 64.14534, lng: -21.93228, regular: null, happy: [], hh: "", ml: 500, mlAssumed: true, beer: "", note: "Happy hour daglega 15–18 (kokteilar og vín; bjór ekki nefndur).", updated: "", source: "" },
];
