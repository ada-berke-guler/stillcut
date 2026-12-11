[English](README.md) · **Türkçe**

# Stillcut

Videolarınızdan istediğiniz aralıklarla (saniyede bir, yarım saniyede bir, 5 saniyede bir…) **orijinal çözünürlükte ve kayıpsız kalitede** fotoğraf çıkaran web uygulaması.

**Her şey tarayıcınızda çalışır.** Video yükleme, sunucu, hesap ya da ücretli bir servis yoktur. Videolarınız ve fotoğraflarınız bilgisayarınızdan hiç çıkmaz.

## Özellikler

- **Kaç saniyede bir fotoğraf çekileceğini siz seçersiniz:** 0,25 sn, 0,5 sn, 1 sn, 5 sn ya da istediğiniz herhangi bir değer.
- **Videonun tamamı ya da belirli aralıklar:** Örneğin 0:30–1:00 arası saniyede bir, 2:10–2:20 arası çeyrek saniyede bir. Her aralığın kendi sıklığı olabilir. "şu an" düğmesi, videoda durdurduğunuz anı alır.
- **En yüksek kalite:** Kareler doğrudan video dosyasından, orijinal çözünürlükte çözülür (ekran görüntüsü değildir). PNG kayıpsızdır. JPEG %100 kalitede ve renk alt örneklemesi olmadan (4:4:4) kaydedilir.
- **Kesin kareler:** Her zaman damgası için tam olarak o anda ekranda görünen kare alınır.
- **Geçici galeri:** Çıkarılan fotoğraflar uygulamadaki `videoadi_fotograflar` klasöründe durur. Büyütüp inceleyebilir, beğendiklerinizi seçebilirsiniz (Shift ile aralık seçimi).
- **İndirme:** Chrome/Edge'de seçtiğiniz konuma doğrudan `videoadi_fotograflar` klasörü oluşturulur. Diğer tarayıcılarda ZIP olarak indirilir. Dosyalar `videoadi_fotograflar_1.png`, `videoadi_fotograflar_2.png`… diye adlandırılır.
- **Birden çok video:** Her video kendi klasörüne çıkarılır.
- **İki dil:** Türkçe ve İngilizce. Tarayıcı dilinize göre seçilir, uygulamadan değiştirilebilir.
- MP4, MOV, WebM, MKV ve daha fazlası. Tarayıcının açamadığı formatlar (AVI, MPEG-2, ProRes…) yedek motorla işlenir.

## Nasıl çalışır?

| Motor | Ne zaman | Açıklama |
|---|---|---|
| **WebCodecs + [Mediabunny](https://mediabunny.dev)** | Varsayılan | Tarayıcının donanım hızlandırmalı çözücüsü. Hızlıdır, kareler kesindir. |
| **[ffmpeg.wasm](https://ffmpegwasm.netlify.app)** | Tarayıcının çözemediği formatlar | FFmpeg'in WebAssembly sürümü. Daha yavaştır ama aynı kalitededir. ~30 MB'lık çekirdek yalnızca gerektiğinde, bir kez indirilir. |

Çıkarılan tam çözünürlüklü kareler tarayıcının özel dosya alanında ([OPFS](https://developer.mozilla.org/docs/Web/API/File_System_API/Origin_private_file_system)) tutulur. Böylece binlerce 4K kare RAM'i doldurmaz. Sayfa kapatıldığında bu geçici kareler silinir.

## Kendi kopyanızı yayınlayın (Vercel)

1. Bu depoyu GitHub'da **fork**'layın.
2. [vercel.com/new](https://vercel.com/new) adresinde depoyu içe aktarın. Ayar yapmanız gerekmez: Vite otomatik algılanır (`vercel.json` hazırdır).
3. **Deploy**'a basın. Ortam değişkeni, veritabanı ya da sunucu gerekmez.

Uygulama tamamen statik olduğu için Netlify, Cloudflare Pages ve GitHub Pages gibi statik dosya barındıran her yerde de çalışır.

İsterseniz `src/config.ts` içindeki `REPO_URL` alanına kendi depo adresinizi yazın. Sayfanın altında kaynak kod bağlantısı görünür.

## Bilgisayarınızda çalıştırma

[Node.js](https://nodejs.org) 22 veya üstü gerekir.

```bash
npm install
npm run dev       # geliştirme sunucusu: http://localhost:5173
npm run build     # yayın için derleme: dist/
npm run preview   # derlenmiş sürümü deneme
```

## Tarayıcı desteği

- **Chrome / Edge (önerilen):** Tüm özellikler, doğrudan klasöre kaydetme dahil.
- **Firefox, Safari:** Çalışır. İndirme ZIP olarak yapılır.

## Sınırlamalar

- HDR videolarda tarayıcı motoru renkleri SDR'a dönüştürür (tarayıcının kendi ton eşlemesiyle).
- ZIP biçimi 4 GB ile sınırlı olduğu için çok büyük seçimler parçalara bölünerek indirilir (`_parca1.zip`, `_parca2.zip`…). Chrome/Edge'de klasöre kaydetmenin böyle bir sınırı yoktur.
- Çok uzun videolarda çok sık aralık (ör. 2 saatlik videoda 0,25 sn) on binlerce kare demektir. Disk alanınızı göz önünde bulundurun. Uygulama 2000 karenin üzerindeki işlerde onay ister.

## Lisanslar

Uygulama kodu [MIT](LICENSE) lisanslıdır. Kullanılan kütüphaneler:

- [Mediabunny](https://github.com/Vanilagy/mediabunny): MPL-2.0
- [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm): `@ffmpeg/ffmpeg` MIT, `@ffmpeg/core` (FFmpeg'in WebAssembly derlemesi) **GPL-2.0-or-later**. Yayınlanan uygulama bu çekirdeği değiştirmeden içerir. Kaynak kodu yukarıdaki bağlantıdadır.
- [fflate](https://github.com/101arrowz/fflate), [React](https://react.dev): MIT
