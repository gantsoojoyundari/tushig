/**
 * БҮХ нэр, текст, зураг, дуу, шагналыг ЭНД засна. Өөр файл засах шаардлагагүй.
 *
 * Зураг (ImageRef) хоёр янз байж болно:
 *   - 'photo1' гэх мэт src/assets/manifest.ts доторх sprite-ийн нэр
 *   - '/photos/me.jpg' гэх мэт public/ хавтас доторх файлын зам
 */
import type { SpriteName } from '../assets/manifest';

export type ImageRef = SpriteName | (string & {});

export interface Round {
  itemName: string;
  itemImage: ImageRef;
  rewardText: string;
  /** Дүгнэлтийн жагсаалтад харагдах богино нэр ба дүрс */
  rewardShort: string;
  rewardIcon: ImageRef;
}

export interface Photo {
  image: ImageRef;
  caption: string;
}

export interface Invite {
  senderName: string;
  /** Тоглоом дахь охины дээр харагдах нэр */
  recipientName: string;
  senderAvatar: ImageRef;
  introText: string;
  rounds: [Round, Round, Round];
  finalMessage: string;
  question: string;
  yesReply: string;
  photos: Photo[];
  song: { title: string; note: string; cover: ImageRef; audioUrl: string };
  letter: string;
  share: { title: string; description: string; image: string; siteUrl: string };
  ui: typeof ui;
}

/** Товч, гарчиг зэрэг жижиг текстүүд */
const ui = {
  loading: 'Сакура дэлгэрч байна...',
  start: 'Start ♥',
  gameTitle: 'SAKURA',
  controlsHint: '◀ ▶ алхах · JUMP үсрэх',
  round: 'ROUND',
  jump: 'JUMP',
  left: 'Зүүн тийш',
  right: 'Баруун тийш',
  crownHint: 'Титмээ аваарай ♥',
  continue: 'Үргэлжлүүлэх',
  yes: 'Тийм ♥',
  no: 'Үгүй',
  confirmed: 'Шагнал баталгаажлаа! ♥',
  bonusTitle: 'BONUS GIFTS',
  opening: 'Opening...',
  opened: 'Нээсэн',
  giftNames: ['Зураг', 'Дуу', 'Захидал'] as [string, string, string],
  photosTitle: 'Дурсамжууд',
  songTitle: 'Чамд зориулсан дуу',
  letterTitle: 'Захидал',
  songError: 'Дууг ачаалж чадсангүй',
  back: 'Буцах',
  close: 'Хаах',
  play: 'Тоглуулах',
  pause: 'Түр зогсоох',
  back10: '10 секунд ухраах',
  forward10: '10 секунд урагшлуулах',
  seek: 'Дууны байрлал',
  mute: 'Дууг хаах',
  unmute: 'Дууг нээх',
  playAgain: 'Дахин тоглох',
  rotate: 'Утсаа босоо барина уу ♥',
};

export const invite: Invite = {
  senderName: 'Түшиг',
  recipientName: 'Мишээл',
  senderAvatar: 'portraitSender',

  introText: 'Hello Мишээл♥ энэ тоглоомыг тоглож 3 үе даваад шагналаа аваарай',

  rounds: [
    {
      itemName: 'Ягаан даашинз',
      itemImage: 'itemDress',
      rewardText: 'Эхний бэлэг. Надтай photo booth-д орох эрхтэй боллоо...',
      rewardShort: 'Хамт photo booth-д орох',
      rewardIcon: 'rewardPhotobooth',
    },
    {
      itemName: 'Урт ягаан үс',
      itemImage: 'itemHair',
      rewardText: 'Дараагийн бэлэг. Надтай хамт кино үзэх эрхтэй боллоо...',
      rewardShort: 'Хамт кино үзэх',
      rewardIcon: 'rewardMovie',
    },
    {
      itemName: 'Гүнжийн титэм',
      itemImage: 'itemCrown',
      rewardText: 'Сүүлийн бэлэг. Амттанаар дайлуулах эрхтэй боллоо...',
      rewardShort: 'Амттанаар дайлуулах',
      rewardIcon: 'rewardDessert',
    },
  ],

  finalMessage:
    'Сайн уу... Чи эцэст нь над дээр хүрээд ирлээ. Энд хүрэх замдаа чи 3 эрх олж авсан байна. Одоо тэдгээр эрхээ хэрхэн ашиглах нь зөвхөн чиний мэдэлд...',

  question: 'Шагналаа авах уу? 🎁',
  yesReply: 'Тийм ээ... Чамайг зөвшөөрнө гэдгийг би мэдэж байсан юм аа ♥',

  // Өөрийн зургаа public/photos/ дотор хийгээд image: '/photos/1.jpg' гэж бичнэ
  photos: [
    { image: '/photos/1.jpg', caption: 'Чиний үнсэлт ♥' },
    { image: '/photos/2.jpg', caption: 'Бид хоёр' },
    { image: '/photos/3.jpg', caption: 'Миний үнсэлт ♥' },
  ],

  song: {
    title: 'sai - lumora',
    note: 'Энийг сонсох бүртээ чамайг боддог ♥',
    cover: 'songCover',
    // Жишээ: '/song.mp3' (public/song.mp3). Хоосон бол кодоор үүсгэсэн аялгуу тоглоно.
    audioUrl: '/song.mp3',
  },

  letter: `Хайрт Мишээл минь,

Энэ жижигхэн тоглоомыг чамайг инээлгэх гэж хийсэн юм. Гурван үеийг давсан чинь надтай өнгөрүүлэх гурван өдрийг авчирлаа.

Чамтай хамт байхад энгийн өдөр ч хавар шиг санагддаг. Хамт photo booth-д зургаа авахуулж, кино үзэж, амттан хувааж идээд, замдаа удаан алхмаар байна.

Чи зөвхөн өдрөө сонгоорой. Үлдсэнийг нь би бодоод тавьчихсан.

Чамдаа хайртай ♥
Түшиг`,

  // Messenger / Instagram дээр линк хэрхэн харагдах
  share: {
    title: 'Чамд нэг урилга ирлээ ♥',
    description: '3 үе даваад шагналаа аваарай',
    image: '/og.png',
    // Vercel дээр автоматаар олно. Өөр газар байршуулбал 'https://...' гэж бичнэ.
    siteUrl: '',
  },

  ui,
};
