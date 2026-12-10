// Gögn um bari í miðbæ Reykjavíkur.
//
// ATH: VERÐIN ERU DÆMI (óstaðfest) þar til þau hafa verið athuguð á hverjum
// stað. Uppfærðu þau hér. Staðsetningar eru sóttar úr OpenStreetMap út frá
// heimilisfangi (gætu verið nokkra metra frá réttum stað).
//
// Reitir:
//   name     – nafn staðarins
//   address  – heimilisfang
//   lat, lng – staðsetning á korti
//   price    – verð á bjór á krana (kr.)
//   ml       – stærð glass í ml (oftast 500 eða 400)
//   beer     – hvaða bjór verðið á við
//   updated  – hvenær verðið var síðast staðfest ("" = óstaðfest)
const BARS = [
  { name: "Lebowski Bar",     address: "Laugavegur 20a",       lat: 64.14569, lng: -21.92966, price: 1290, ml: 500, beer: "Gull",           updated: "" },
  { name: "Kaffibarinn",      address: "Bergstaðastræti 1",    lat: 64.14595, lng: -21.93133, price: 1390, ml: 500, beer: "Viking",         updated: "" },
  { name: "Ölstofan",         address: "Vegamótastígur 4",     lat: 64.14560, lng: -21.93105, price: 1450, ml: 500, beer: "Gull",           updated: "" },
  { name: "Dillon",           address: "Laugavegur 30",        lat: 64.14527, lng: -21.92747, price: 1350, ml: 500, beer: "Gull",           updated: "" },
  { name: "Prikið",           address: "Bankastræti 12",       lat: 64.14653, lng: -21.93358, price: 1300, ml: 500, beer: "Viking",         updated: "" },
  { name: "English Pub",      address: "Austurstræti 12",      lat: 64.14756, lng: -21.93929, price: 1500, ml: 500, beer: "Gull",           updated: "" },
  { name: "Ölsmiðjan",        address: "Lækjargata 10",        lat: 64.14629, lng: -21.93831, price: 1590, ml: 500, beer: "Tuborg",         updated: "" },
  { name: "Íslenski barinn",  address: "Ingólfsstræti 1a",     lat: 64.14692, lng: -21.93314, price: 1690, ml: 500, beer: "Gull",           updated: "" },
  { name: "Session Craft Bar",address: "Bankastræti 14",       lat: 64.14641, lng: -21.93332, price: 1790, ml: 400, beer: "Craft á krana",  updated: "" },
  { name: "Skúli Craft Bar",  address: "Aðalstræti 9",         lat: 64.14753, lng: -21.94163, price: 1890, ml: 400, beer: "Craft á krana",  updated: "" },
  { name: "Micro Bar",        address: "Austurstræti 6",       lat: 64.14775, lng: -21.94048, price: 1990, ml: 400, beer: "Craft á krana",  updated: "" },
  { name: "Mikkeller & Friends", address: "Hverfisgata 12",    lat: 64.14706, lng: -21.93291, price: 2200, ml: 400, beer: "Mikkeller",      updated: "" },
  { name: "Bryggjan Brugghús",address: "Grandagarður 8",       lat: 64.15331, lng: -21.94858, price: 1700, ml: 400, beer: "Bryggjan IPA",   updated: "" },
  { name: "Kex Hostel Bar",   address: "Skúlagata 28",         lat: 64.14541, lng: -21.91952, price: 1600, ml: 500, beer: "Gull",           updated: "" },
];
