# OpenFluently

Expo tabanlı, verileri cihazda tutan dil pratiği uygulaması.

## Kurulum

```bash
npm install
npm run android   # veya: npm run ios / npm run web
```

Kontroller:

```bash
npm run typecheck
npm run lint
npm test
```

## Ses kaydı

Kayıt `expo-audio` ile yapılır. İlk kayıtta mikrofon izni istenir.
Kayıt dosyası cihazda kalır; yolu oturum kaydıyla birlikte SQLite'a yazılır.

## Çeviri sağlayıcıları

Sağlayıcı `EXPO_PUBLIC_TRANSLATE_PROVIDER` ile seçilir. Değerler `.env` dosyasına
yazılır (örnek: `.env.example`).

### local (varsayılan)

Uyumlu bir LibreTranslate sunucusuna HTTP POST isteği yapar.
Adres `EXPO_PUBLIC_TRANSLATE_ENDPOINT` ile ayarlanır.

- Android emülatörü: `http://10.0.2.2:5000/translate`
- Fiziksel cihaz: bilgisayarın LAN IP'sini kullan
- Üretim: HTTPS kullan. Android 9+ açık HTTP trafiğini engeller.

Yerel çalıştırma örneği:

```bash
docker run -p 5000:5000 libretranslate/libretranslate
```

### deepl

`EXPO_PUBLIC_DEEPL_API_KEY` gerekir. Ücretsiz hesap için
`EXPO_PUBLIC_DEEPL_API_URL=https://api-free.deepl.com/v2/translate` kullanılır.

Not: `EXPO_PUBLIC_*` değerleri uygulama paketine gömülür. API anahtarını
paylaşılan bir istemci paketinde kullanma.

## Yapı

- `App.tsx` — ana ekran (kayıt, oturum listesi, çeviri)
- `src/db/sessionStore.ts` — SQLite oturum kayıtları
- `src/services/translator.ts` — çeviri sağlayıcı seçici
- `src/services/localTranslator.ts` — LibreTranslate istemcisi
- `src/services/deeplTranslator.ts` — DeepL istemcisi
- `src/config.ts` — çeviri ayarları
