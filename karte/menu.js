// Struktur der Gästekarte (Stand: Speisekarte 02.08.2026).
// Texte stehen je Sprache in i18n/<code>.json (Schlüssel: sec, n, d).
// v: "v" = vegan, "va" = vegan erhältlich. p: Preis oder [[Größe, Preis], ...]
window.MENU = [
 {part:"drinks", sections:[
  {id:"fritz", size:"0,2l", items:[
   {id:"fritz", name:"Fritz", p:"3,50"}]},
  {id:"nectar", items:[
   {id:"nectar", nameKey:"nectar", p:[["0,2l","3,90"],["0,4l","6,20"]]}]},
  {id:"water", items:[
   {id:"water", name:"Purezza Premium", p:[["0,3l","3,90"],["0,75l","6,50"]]}]},
  {id:"fresh", size:"0,5l", items:[
   {id:"da_chanh", name:"Da Chanh", p:"6,20"},
   {id:"green_tea", name:"Green Ice Tea", p:"6,20"},
   {id:"cor_mule", name:"Coriander Mule (virgin)", p:"6,20"},
   {id:"red_sens", name:"Red Sensation", p:"6,90"}]},
  {id:"smoothies", size:"0,4l", items:[
   {id:"gold_buddha", name:"Gold Buddha", p:"6,20"},
   {id:"gmv", name:"Good Morning Vietnam", p:"5,90"}]},
  {id:"coffee", vn:"Ca Phe", items:[
   {id:"cp_den", name:"Ca Phe Den", p:"4,20"},
   {id:"cp_sua", name:"Ca Phe Sua", p:"4,90"},
   {id:"cp_sua_da", name:"Ca Phe Sua Da", p:"5,20"}]},
  {id:"tea", vn:"Tra", items:[
   {id:"tra_gung", name:"Tra Gung", p:"4,20"},
   {id:"tra_sen", name:"Tra Sen", p:"4,20"},
   {id:"tra_xa", name:"Tra Xa", p:"4,20"},
   {id:"tra_chanh_xa", name:"Tra Chanh Xa", p:"4,50"},
   {id:"tra_ky_tu", name:"Tra Ky Tu", p:"4,90"},
   {id:"tra_hue", name:"Tra Cung Dinh Hue", p:"4,90"},
   {id:"tra_hoa_hong", name:"Tra Hoa Hong", p:"4,90"}]},
  {id:"aperitif", items:[
   {id:"delight", name:"Cyclo's Delight", p:"9,90"}]},
  {id:"beer", vn:"Bia", items:[
   {id:"tiger", name:"Tiger Bier", p:[["0,3l","4,50"],["0,5l","5,90"]]},
   {id:"erdinger", name:"Erdinger Weizen", p:[["0,3l","4,50"]]},
   {id:"tannen", name:"Tannenzäpfle Pils", p:[["0,3l","4,50"]]}]},
  {id:"wine", vn:"Ruou Vang", size:"0,2l", items:[
   {id:"riesling", name:"Riesling Plaisir", p:"7,90"},
   {id:"sauvignon", name:"Sauvignon Damaszenerstahl", p:"8,90"},
   {id:"rose", name:"Rosé Federstahl", p:"7,90"},
   {id:"rouge", name:"Rouge Terres de Safres", p:"8,90"}]},
  {id:"longdrinks", items:[
   {id:"cyc_mule", name:"Cyclo's Mule", p:"11,90"},
   {id:"hanoi_mule", name:"Hanoi Mule", p:"11,50"},
   {id:"dragon", name:"Dragon's Gin & Tonic", p:"13,90"},
   {id:"rhabarber", name:"Rhabarber Fritz 43", p:"10,90"},
   {id:"nep_moi", name:"Nep Moi", p:"4,50"}]}
 ]},
 {part:"food", sections:[
  {id:"starters", vn:"Mon Khai Vi", items:[
   {id:"f1", no:1, name:"Goi Cuon", v:"va", p:"6,90"},
   {id:"f2", no:2, name:"Ha Gao Tom", p:"5,90"},
   {id:"f3", no:3, name:"Com Chien", v:"v", p:"6,90"},
   {id:"f4", no:4, name:"Com Chien Tom", p:"8,90"},
   {id:"f5", no:5, name:"Dim Sum", v:"va", p:"8,50"},
   {id:"f6", no:6, name:"Nom Xoai Thit Bo", v:"va", p:"9,90"}]},
  {id:"mains", vn:"Mon Chinh", items:[
   {id:"f7", no:7, name:"Pho Bo / Pho Ga / Pho Chay", v:"va", p:"14,90"},
   {id:"f8", no:8, name:"Pho Xao", v:"va", p:"14,90"},
   {id:"f9", no:9, name:"Bun Nem Ran Hanoi", v:"va", p:"14,90"},
   {id:"f10", no:10, name:"Banh Bao Burger", v:"va", p:"16,90"},
   {id:"f11", no:11, name:"Ga Cuon La Chanh", p:"14,90"},
   {id:"f12", no:12, name:"Com Cari Sua Dua", v:"va", p:"14,90"},
   {id:"f13", no:13, name:"Com Thit Lon Xa Xiu", p:"15,90"},
   {id:"f14", no:14, name:"Bun Cha Thap Cam", p:"16,90"},
   {id:"f15", no:15, name:"Ca Hoi Nuong", p:"20,90"},
   {id:"f16", no:16, name:"Vit Chay", v:"v", p:"17,90"},
   {id:"f17", no:17, nameKey:"f17", v:"va", p:"38,90"}]},
  {id:"vegan", vn:"Chay", items:[
   {id:"f18", no:18, name:"Buddha Bowl", p:"15,90"},
   {id:"f19", no:19, name:"Shrimp„less“ Bowl", p:"16,90"},
   {id:"f20", no:20, name:"Cyclo's Bowl", p:"15,90"},
   {id:"f21", no:21, name:"Monk Bowl", p:"16,90"}]},
  {id:"kids", items:[
   {id:"f22", no:22, nameKey:"f22", v:"va", p:"9,90"}]},
  {id:"desserts", vn:"Mon Trang Mieng", items:[
   {id:"f23", no:23, name:"Banh Ran", v:"v", p:"4,20"},
   {id:"f24", no:24, name:"Chuoi Nep", v:"v", p:"5,90"}]}
 ]}
];

// Reihenfolge der Sprachauswahl (15 meistgesprochene Sprachen; Deutsch bewusst nicht, 12/2026)
window.LANGS = [
 {code:"en", name:"English", sub:"Englisch"},
 {code:"zh", name:"中文 · 普通话", sub:"Mandarin (简体)"},
 {code:"yue", name:"中文 · 粵語", sub:"Cantonese (繁體)"},
 {code:"hi", name:"हिन्दी", sub:"Hindi"},
 {code:"es", name:"Español", sub:"Spanish"},
 {code:"fr", name:"Français", sub:"French"},
 {code:"ar", name:"العربية", sub:"Arabic", rtl:true},
 {code:"bn", name:"বাংলা", sub:"Bengali"},
 {code:"pt", name:"Português", sub:"Portuguese"},
 {code:"ru", name:"Русский", sub:"Russian"},
 {code:"ur", name:"اردو", sub:"Urdu", rtl:true},
 {code:"id", name:"Bahasa Indonesia", sub:"Indonesian"},
 {code:"ja", name:"日本語", sub:"Japanese"},
 {code:"tr", name:"Türkçe", sub:"Turkish"},
 {code:"vi", name:"Tiếng Việt", sub:"Vietnamese"}
];

// Potsdam Top 10 – Ziel für Google-Maps-Route ab Le's Cyclo (w = zu Fuß, t = ÖPNV)
window.ORIGIN = "Le's Cyclo, Lindenstraße 4, 14467 Potsdam";
window.REVIEW_URL = "https://search.google.com/local/writereview?placeid=ChIJ77GGrNH1qEcRztpHAnQtwj4";
window.SIGHTS = [
 {id:"s1", icon:"🏰", dest:"Schloss Sanssouci, Potsdam", mode:"walking"},
 {id:"s2", icon:"👑", dest:"Neues Palais, Potsdam", mode:"transit"},
 {id:"s3", icon:"🕊️", dest:"Schloss Cecilienhof, Potsdam", mode:"transit"},
 {id:"s4", icon:"🧱", dest:"Holländisches Viertel, Potsdam", mode:"walking"},
 {id:"s5", icon:"🖼️", dest:"Museum Barberini, Potsdam", mode:"walking"},
 {id:"s6", icon:"🚪", dest:"Brandenburger Tor, Potsdam", mode:"walking"},
 {id:"s7", icon:"🎬", dest:"Filmpark Babelsberg, Potsdam", mode:"transit"},
 {id:"s8", icon:"🪵", dest:"Russische Kolonie Alexandrowka, Potsdam", mode:"walking"},
 {id:"s9", icon:"🌉", dest:"Glienicker Brücke, Potsdam", mode:"transit"},
 {id:"s10", icon:"🌳", dest:"Schloss Babelsberg, Potsdam", mode:"transit"}
];

// Allergene laut Allergenliste Le's Cyclo (wie im Bestellbon, 12/2026)
// v: Variante (meat/vegan/chicken oder fester Text), fix: enthalten, top: nur Topping (weglassbar), ask: keine Angaben
// gl Gluten, cr Krebstiere, eg Ei, fi Fisch, pe Erdnüsse, so Soja, mi Milch, nu Schalenfrüchte, ce Sellerie, mu Senf, se Sesam, lu Lupinen, su Sulfite, mo Weichtiere
(function(){
 const P=["pe","nu"];
 window.ALG={
  f1:[{v:"meat",fix:["cr","fi"]},{v:"vegan",fix:["so"]}],
  f2:[{fix:["cr","so","gl"]}],
  f3:[{fix:["gl","so"]}],
  f4:[{fix:["gl","cr"]}],
  f5:[{v:"meat",fix:["gl"]},{v:"vegan",fix:["gl","so"]}],
  f6:[{v:"meat",fix:["fi"],top:P},{v:"vegan",fix:["gl"],top:P}],
  f7:[{v:"=Pho Bo / Pho Ga",fix:["fi"]},{v:"=Pho Chay",fix:["so"]}],
  f8:[{v:"meat",fix:["fi"],top:["gl"]},{v:"vegan",fix:["gl"]}],
  f9:[{v:"meat",fix:["gl","fi"],top:P},{v:"vegan",fix:["gl","so"],top:P}],
  f10:[{v:"meat",fix:["gl"]},{v:"vegan",fix:["gl","so"]}],
  f11:[{fix:["gl","fi"]}],
  f12:[{v:"meat",fix:["ce","mu","fi"]},{v:"vegan",fix:["ce","mu","so"]}],
  f13:[{fix:["fi","gl"]}],
  f14:[{fix:["gl","so","fi"],top:["se"]}],
  f15:[{fix:["fi","gl","so"],top:["se"]}],
  f16:[{fix:["gl","so"],top:["se"]}],
  f17:"ask",
  f18:[{fix:["gl","so"]}],
  f19:[{fix:["gl","so"],top:["se"]}],
  f20:[{fix:["gl","so"]}],
  f21:[{fix:["gl","so"]}],
  f22:[{v:"chicken",fix:["eg","fi"],top:["gl"]},{v:"vegan",fix:["so"],top:["gl"]}],
  f23:[{fix:["gl","nu","se"]}],
  f24:[{fix:[],top:P}]
 };
})();
