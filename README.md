# PayPilot

[English](README_EN.md) · [Quraşdırma](docs/OPERATIONS.md) · [Təhlükəsizlik](SECURITY.md)

Bir neçə kartı olan istifadəçilər üçün Azərbaycan və ingilis dillərində oflayn pilot. Alışdan əvvəl keşbeki qalan limit və komissiya ilə müqayisə et. Xərcləri, gəlirləri və geri ödənişləri özün qeyd et. Bank hesabına giriş və pul köçürməsi yoxdur.

## Açarsız işə sal

Node.js 24.12+ ilə PowerShell və ya POSIX terminalında repo qovluğundan işlə.

```sh
npm ci
npm start
```

Brauzerdə [PayPilot-u aç](http://127.0.0.1:4173). İlk paket quraşdırmasından sonra oflayn işləyir. Lokal serveri bağlamaq üçün Ctrl+C bas. Mobil sınaq üçün [Expo qeydlərinə](frontend/README.md) bax.

## İlk müqayisə

1. **Nümunəyə bax** seç. 80 ₼ alışda A kartının 5% gəliri 0,50 ₼ limitlə məhdudlaşır. B kartında 2% ilə 1,60 ₼ alınır. A ilə fərq 1,10 ₼-dir.
2. A kartının kateqoriya qalığını 4 ₼ et. A önə keçir. Xananı boş saxladıqda qalib göstərilmir.
3. Nümunədən çıx. Mağazanı, məbləği, kanalı, kartları və adi kartını seç. Şəxsi tarif, komissiya və qalan limitləri bank tətbiqindən yoxlayaraq yaz. Yalnız aktiv və uyğun kateqoriyanı təsdiqlə. Hər alışdan sonra qalıqları özün yenilə.
4. **Büdcə** bölməsində aylıq xərc büdcəsini, ödənilməmiş öhdəlikləri və maaş gününü göstər. Gəlir qeydi büdcəni avtomatik artırmır. **Ayarlar** bölməsində JSON ixracı, cari ayın nüsxəsinin idxalı və cihazdan silmə var.
5. Sabit xərc üçün tarixçədə **Hər ay ayır** seç. Gələn aydan məbləğ büdcədə ayrılır. Həmin xərci qeyd etdikdən sonra **Xərci əlaqələndir** ilə onu aylıq ehtiyata bağla. Eyni məbləği digər öhdəliklərə əlavə etmə. Ehtiyatı dayandırmaq əvvəlki qeydləri silmir.

**Əhatə.** 3 bank, 6 məhsul adı, 30 mağaza və xidmət adı. Yayımlanmış kommersiya tarifi yoxdur. Fərdi hesablamalar istifadəçinin daxil etdiyi şərtlərə söykənir. Balı pul kimi sayma. Brauzer yaddaşı və ixrac şifrələnmir. Ortaq cihazda real məlumat saxlama. [Mənbələr](docs/RULES.md).

## Komanda və tarixçə

2025-ci il hakaton prototipi. Rauf Jafarov — mobil tətbiq və AI, Sanan Hajiyev — backend və verilənlər bazası, Omar Musazada — iOS və test, Farrukh Mammadli — dizayn və analitika, Ibrahim Mammadov — ideya və layihənin təşkili. Köhnə təqdimat və ekran şəkilləri arxivdir. [MIT](LICENSE).
