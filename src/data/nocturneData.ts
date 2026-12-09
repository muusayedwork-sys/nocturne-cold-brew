export interface SlideSpec {
  id: 'night-brew' | 'cold-cream' | 'caramel-dusk';
  index: number;
  tag: string;
  headline: [string, string];
  body: [string, string];
  alt: string;
  plateUrl: string;
  beforeUrl: string;
  videoUrl: string;
  vy: string;
  vs: string;
  colors: {
    stage: string;
    ink: string;
    muted: string;
    pill: string;
    fill: string;
    fillInk: string;
    line: string;
    lineInk: string;
    navInk: string;
  };
  product: {
    subtitle: string;
    origin: string;
    roast: string;
    steepTime: string;
    caffeineMg: number;
    calories: number;
    sugarG: number;
    notes: string[];
    description: string;
    category: 'black' | 'cream';
    accent: string;
    canTint: string;
  };
}

export interface PackOption {
  id: 'single' | '4pack' | '12pack';
  label: string;
  sizeNote: string;
  price: number;
  savings?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  name: string;
  packId: string;
  packLabel: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
  accent: string;
}

export interface JournalEntry {
  id: string;
  category: string;
  date: string;
  readTime: string;
  title: string;
  excerpt: string;
  body: string[];
}

const HIGGS_BASE = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/';

const higgsImage = (filename: string, width: number) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(
    `${HIGGS_BASE}${filename}`
  )}&w=${width}&q=85`;

export const SLIDES: SlideSpec[] = [
  {
    id: 'night-brew',
    index: 0,
    tag: 'SLOW STEEPED',
    headline: ['Night', 'Brew'],
    body: [
      'Bold, smooth cold brew coffee, crafted for late hours.',
      'Less acidity. More flavour.',
    ],
    alt: 'Nocturne Night Brew can beside an iced coffee glass with floating ice and coffee beans',
    plateUrl: higgsImage('hf_20261207_100911_51b2fc42-b0ba-407a-9eeb-28b15bf816d4.png', 2048),
    beforeUrl: higgsImage('hf_20261207_170409_496bb6ca-6c0d-4197-951a-e70c7912f5d8.png', 1920),
    videoUrl: `${HIGGS_BASE}hf_20261207_171126_15e61ce1-6cae-42cf-b9b6-e20890026358.mp4`,
    vy: '0.185%',
    vs: '0.9975',
    colors: {
      stage: '#04070e',
      ink: '#e2e8ef',
      muted: '#c4ccd7',
      pill: '#cf9e61',
      fill: '#d0a473',
      fillInk: '#15100a',
      line: '#cf9e61',
      lineInk: '#ffffff',
      navInk: '#ffffff',
    },
    product: {
      subtitle: 'Egyptian-Roasted Black Cold Brew',
      origin: 'Roasted in Cairo · Natural Spring Water',
      roast: 'Cairo Midnight Slow Roast',
      steepTime: '18 Hours at 3°C',
      caffeineMg: 210,
      calories: 5,
      sugarG: 0,
      notes: ['Dark Cacao', 'Roasted Hazelnut', 'Clean Mineral Finish'],
      description:
        'Small-batch roasted in Cairo and cold-steeped for eighteen hours in pure Egyptian spring water for deep cacao body with virtually zero bitterness.',
      category: 'black',
      accent: '#cf9e61',
      canTint: '#0d1930',
    },
  },
  {
    id: 'cold-cream',
    index: 1,
    tag: 'SWEET CREAM',
    headline: ['Cold', 'Cream'],
    body: [
      'Silky vanilla cream swirled into our slow cold brew.',
      'Soft, sweet and chilled.',
    ],
    alt: 'Nocturne Cold Cream can beside an iced coffee with a sweet cream swirl, ice and vanilla pods',
    plateUrl: higgsImage('hf_20261207_100950_60a756f6-7fc8-4ccd-9cbd-0de684c1e8c1.png', 2048),
    beforeUrl: higgsImage('hf_20261207_170412_91af67a7-5b84-4fc2-9424-430922c7bcd8.png', 1920),
    videoUrl: `${HIGGS_BASE}hf_20261207_171129_335a7aa6-dc67-4871-bf0c-3f650ed4e3ef.mp4`,
    vy: '0.185%',
    vs: '0.9975',
    colors: {
      stage: '#c3cdd7',
      ink: '#03050e',
      muted: '#3b4352',
      pill: '#8a5d28',
      fill: '#cf9e61',
      fillInk: '#15100a',
      line: '#03050e',
      lineInk: '#03050e',
      navInk: '#03050e',
    },
    product: {
      subtitle: 'Egyptian Sweet Cream & Vanilla Bean',
      origin: 'Cairo Roastery · Nile Valley Cream',
      roast: 'Velvet Medium Roast',
      steepTime: '18 Hours at 3°C',
      caffeineMg: 165,
      calories: 90,
      sugarG: 9,
      notes: ['Steeped Vanilla Pod', 'Nile Valley Cream', 'Milk Chocolate'],
      description:
        'Our Cairo slow-steeped coffee marbled with fresh Nile Valley pasture cream and whole steeped vanilla pods for a pillowy, chilled finish.',
      category: 'cream',
      accent: '#8a5d28',
      canTint: '#d9dfe5',
    },
  },
  {
    id: 'caramel-dusk',
    index: 2,
    tag: 'SALTED CARAMEL',
    headline: ['Caramel', 'Dusk'],
    body: [
      'Golden caramel folded into dark, velvety cold brew.',
      'Rich, smooth and mellow.',
    ],
    alt: 'Nocturne Caramel Dusk can beside an iced coffee with caramel drizzle, beans and caramel pieces',
    plateUrl: higgsImage('hf_20261207_100953_8fcb15c8-0bf8-42f4-9af1-5aa97c9dafa4.png', 2048),
    beforeUrl: higgsImage('hf_20261207_170414_3c6580f1-b6de-4bd3-8850-3a37d28d9068.png', 1920),
    videoUrl: `${HIGGS_BASE}hf_20261207_171132_e50ba198-be5e-4477-9661-dfc3e41d5d9d.mp4`,
    vy: '0.37%',
    vs: '0.9975',
    colors: {
      stage: '#0a0500',
      ink: '#f3e9de',
      muted: '#d2c4b4',
      pill: '#d9a86c',
      fill: '#d0a473',
      fillInk: '#15100a',
      line: '#cf9e61',
      lineInk: '#ffffff',
      navInk: '#ffffff',
    },
    product: {
      subtitle: 'Burnt Sugar & Siwa Salt Cold Brew',
      origin: 'Alexandria Roast · Siwa Oasis Salt',
      roast: 'Deep Caramelized Roast',
      steepTime: '20 Hours at 3°C',
      caffeineMg: 180,
      calories: 80,
      sugarG: 8,
      notes: ['Copper-Kettle Caramel', 'Siwa Crystal Salt', 'Dark Espresso'],
      description:
        'Small-batch Egyptian cane sugar cooked in copper kettles and balanced with pure Siwa crystal salt over dark cold brew for a velvety finish.',
      category: 'cream',
      accent: '#d9a86c',
      canTint: '#4f280e',
    },
  },
];

export const PACK_OPTIONS: PackOption[] = [
  { id: 'single', label: 'Single Can', sizeNote: '330 ml', price: 145 },
  { id: '4pack', label: '4-Pack', sizeNote: '4 × 330 ml', price: 520, savings: 'Save 10%' },
  { id: '12pack', label: '12-Pack Case', sizeNote: '12 × 330 ml', price: 1400, savings: 'Save 19%' },
];

export const TRIO_OFFER = {
  price: 345,
  regularPrice: 435,
  savings: 90,
};

export const VARIETY_BOX = {
  id: 'variety-box',
  name: 'Nocturne Tasting Box',
  subtitle: '4× Night Brew · 4× Cold Cream · 4× Caramel Dusk',
  packLabel: '12-Can Variety Case',
  sizeNote: '12 × 330 ml',
  price: 1450,
  savings: 'Most Popular',
  imageUrl: SLIDES[0].plateUrl,
  accent: '#cf9e61',
  description:
    'Experience the full Nocturne cellar in one chilled twelve-can case. Crafted for late-night studios, weekend drives, and tall pours over clear ice.',
};

export const JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'eighteen-hours',
    category: 'Extraction',
    date: 'November 2026',
    readTime: '4 min read',
    title: 'Why Eighteen Hours at 3°C Changes Everything',
    excerpt:
      'Heat accelerates extraction, pulling bitter acids alongside aromatics. Chilled Egyptian spring water takes patience—and leaves behind pure velvet.',
    body: [
      'Traditional iced coffee starts hot and gets shocked over ice. That thermal spike forces fragile volatile oils to oxidize within minutes, leaving the familiar astringent bite behind.',
      'At our Cairo micro-roastery, coarse-ground slow-roasted beans rest in chilled 3°C spring water for eighteen to twenty hours inside sealed stainless vessels. Without heat, the water selectively dissolves sweet caramelized sugars and deep cacao notes while leaving bitter acids behind.',
      'Before canning, every batch is triple-filtered and nitrogen-flushed in Egypt to preserve fresh-steeped clarity straight from our cellar to your glass.',
    ],
  },
  {
    id: 'vanilla-marbling',
    category: 'Ingredients',
    date: 'October 2026',
    readTime: '3 min read',
    title: 'Whole Vanilla Pods & Nile Valley Cream in Cold Cream',
    excerpt:
      'Skip synthetic syrups. How real split vanilla pods and fresh Nile Valley cream create that slow marble swirl.',
    body: [
      'Most canned cream coffees rely on gums, stabilizers, and artificial vanillin that coat the palate. We wanted Cold Cream to pour like a signature Cairo café drink.',
      'We infuse fresh Nile Valley dairy cream slowly with split vanilla pods for twelve hours before marrying it with our velvet medium-roast cold brew base.',
      'Pour Cold Cream over a tall glass of clear ice and watch the ribbons marble downward—balanced density, real cream, and zero artificial thickeners.',
    ],
  },
  {
    id: 'copper-kettle-caramel',
    category: 'Craft',
    date: 'September 2026',
    readTime: '3 min read',
    title: 'Notes from Alexandria: Building Caramel Dusk',
    excerpt:
      'Balancing Egyptian cane-sugar caramel with Siwa crystal salt so the coffee remains the unmistakable hero.',
    body: [
      'Sweetness should frame coffee, never bury it. For Caramel Dusk, we cook raw Upper Egyptian cane sugar in small copper kettles just past amber until it develops toasted, nutty depth.',
      'A whisper of mineral-rich Siwa crystal salt sharpens the deep roasted espresso notes, keeping every sip crisp, smooth, and unmistakably Egyptian.',
    ],
  },
];
