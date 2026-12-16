export const products = [
  {
    id: "abb-digi",
    bank: "ABB",
    name: "Tam DigiCard",
    source: "https://abb-bank.az/ferdi/kartlar/debet-kartlari",
  },
  {
    id: "abb-visa",
    bank: "ABB",
    name: "Tam Visa",
    source: "https://abb-bank.az/ferdi/kartlar/debet-kartlari",
  },
  {
    id: "uni-ucard",
    bank: "Unibank",
    name: "UCard",
    source: "https://unibank.az/az/cards/view/1998/ucard",
  },
  {
    id: "uni-miles",
    bank: "Unibank",
    name: "UniMiles",
    source: "https://unibank.az/az/menus/780/karlar_faq",
  },
  {
    id: "bir-cash",
    bank: "Birbank",
    name: "Birbank Cashback",
    source: "https://birbank.az/news/birkart-rebrendinq",
  },
  {
    id: "bir-miles",
    bank: "Birbank",
    name: "Birbank Miles",
    source: "https://birbank.az/news/birkart-rebrendinq",
  },
];
export const merchants = [
  "Bravo",
  "Araz",
  "Wolt",
  "Bolt Food",
  "Bolt",
  "SOCAR",
  "Azpetrol",
  "Bazarstore",
  "Park Cinema",
  "KFC",
  "Neptun",
  "Kontakt Home",
  "Bakcell",
  "Azercell",
  "Tommy Hilfiger",
  "Calvin Klein",
  "Adidas",
  "Benetton",
  "Coccinelle",
  "LiuJo",
  "Sisley",
  "Pablosky",
  "OVS",
  "MyBrands",
  "City Park Mall",
  "McDonald’s",
  "Starbucks",
  "Trendyol",
  "Baku Electronics",
  "İrşad",
] as const;
export function fold(s: string) {
  return s
    .replaceAll("İ", "i")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll("ı", "i")
    .replaceAll("ə", "e")
    .replace(/[’']/g, "")
    .trim();
}
export const aliases: Record<string, string> = {
  "bazar store": "Bazarstore",
  boltfood: "Bolt Food",
  kontakt: "Kontakt Home",
  "v olt": "Wolt",
  volt: "Wolt",
  "park sinema": "Park Cinema",
  браво: "Bravo",
  араз: "Araz",
  болт: "Bolt",
  волт: "Wolt",
};
export function identify(text: string) {
  let s = fold(text)
    .replace(/[^a-zа-я0-9 ]/g, " ")
    .replace(/\s+/g, " ");
  const found = new Set<string>();
  for (const name of [...merchants.map(fold), ...Object.keys(aliases)].sort(
    (a, b) => b.length - a.length,
  )) {
    const re = new RegExp(
      "(^| )" + name + "(?:da|de|dan|den|a|e|ta|te|un|in)?(?= |$)",
      "g",
    );
    if (re.test(s)) {
      found.add(aliases[name] ?? merchants.find((m) => fold(m) === name)!);
      s = s.replace(re, " ");
    }
  }
  return found.size === 1 ? [...found][0] : null;
}
