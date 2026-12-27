# Sakura урилга

```
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/ руу production хувилбар
npm run test:e2e     # бүх урсгалыг зөвхөн мэдрэгчээр тоглож шалгана (Chrome хэрэгтэй)
npm run fonts:check  # фонтод Ө ө Ү ү зэрэг бүх үсэг байгаа эсэх
npm run og           # линкний preview зураг (public/og.png) дахин үүсгэх
```

## Өөрийн болгох

Бүх нэр, текст, шагнал, зураг, дуу: **`src/config/invite.ts`**

- **Зураг:** `public/photos/1.jpg` гэж хийгээд `image: '/photos/1.jpg'`
- **Дуу:** `public/song.mp3` гэж хийгээд `audioUrl: '/song.mp3'`. Хоосон бол кодоор үүсгэсэн аялгуу тоглоно.
- **Линкний preview:** `share` хэсгийг өөрчилсөн бол `npm run og` ажиллуулна.

## Өөрийн pixel art

`src/assets/manifest.ts` дотор sprite бүрийн хэмжээ, кадрын тоо бичигдсэн.
PNG-гээ `public/sprites/` дотор хийгээд тухайн мөрөнд `src: '/sprites/нэр.png'` нэмнэ.
`npm run dev` үед `/tools/sprites.html` дээр бүх sprite-ийг харж, загвар болгон татаж авч болно.

## Vercel

Framework: Vite, тохиргоо шаардлагагүй. Open Graph зургийн хаягийг Vercel-ийн
домэйноос автоматаар авна. Өөр газар байршуулбал `share.siteUrl`-ийг бөглөнө.