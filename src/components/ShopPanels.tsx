import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  Search as SearchIcon,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartItem,
  JOURNAL_ENTRIES,
  JournalEntry,
  PACK_OPTIONS,
  PackOption,
  SLIDES,
  SlideSpec,
  VARIETY_BOX,
} from '../data/nocturneData';

export type ActivePanel =
  | null
  | { type: 'shop' }
  | { type: 'cart' }
  | { type: 'search' }
  | { type: 'detail'; slideIndex: number }
  | { type: 'story' }
  | { type: 'journal' }
  | { type: 'contact' };

interface ShopPanelsProps {
  panel: ActivePanel;
  onClose: () => void;
  onOpenPanel: (panel: ActivePanel) => void;
  onJumpToSlide: (index: number) => void;
  cart: CartItem[];
  onAddToCart: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const formatEGP = (val: number) => `EGP ${Math.round(val).toLocaleString('en-US')}`;

const GOVERNORATES = [
  'Cairo',
  'Giza',
  'Alexandria',
  'New Cairo / Fifth Settlement',
  '6th of October & Sheikh Zayed',
  'North Coast (Sahel)',
  'Delta & Canal Cities',
  'Upper Egypt & Red Sea',
];

function launchOrderCelebration() {
  if (
    typeof window === 'undefined' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '60';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const palette = ['#cf9e61', '#d0a473', '#f3e9de', '#ffffff', '#c3cdd7', '#ffd27a'];
  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    aspect: number;
    rot: number;
    vRot: number;
    color: string;
    life: number;
    maxLife: number;
  }

  const particles: Particle[] = [];
  const origins = [
    { x: w * 0.78, y: h * 0.45 },
    { x: w * 0.5, y: h * 0.35 },
  ];

  origins.forEach((origin) => {
    for (let i = 0; i < 65; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 260 + Math.random() * 540;
      particles.push({
        x: origin.x + (Math.random() - 0.5) * 40,
        y: origin.y + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        size: 6 + Math.random() * 6,
        aspect: 0.45 + Math.random() * 0.55,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 12,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0,
        maxLife: 1.9 + Math.random() * 0.9,
      });
    }
  });

  let last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.clearRect(0, 0, w, h);

    let alive = 0;
    for (const p of particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      alive++;

      p.vy += 680 * dt;
      p.vx *= 1 - 0.85 * dt;
      p.vy *= 1 - 0.35 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;

      const fadeStart = p.maxLife * 0.65;
      const alpha =
        p.life > fadeStart ? Math.max(0, 1 - (p.life - fadeStart) / (p.maxLife - fadeStart)) : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.life * 8));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, (-p.size * p.aspect) / 2, p.size, p.size * p.aspect);
      ctx.restore();
    }

    if (alive > 0) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  };

  requestAnimationFrame(tick);
}

export const ShopPanels: React.FC<ShopPanelsProps> = ({
  panel,
  onClose,
  onOpenPanel,
  onJumpToSlide,
  cart,
  onAddToCart,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [shopFilter, setShopFilter] = useState<'all' | 'black' | 'cream'>('all');
  const [selectedPacks, setSelectedPacks] = useState<Record<string, PackOption['id']>>({
    'night-brew': '4pack',
    'cold-cream': '4pack',
    'caramel-dusk': '4pack',
  });
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeJournal, setActiveJournal] = useState<JournalEntry | null>(null);
  const [checkoutStep, setCheckoutStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [orderNumber, setOrderNumber] = useState('NOC-EG-4821');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [checkoutForm, setCheckoutForm] = useState({
    name: '',
    phone: '',
    governorate: 'Cairo',
    district: '',
    address: '',
    paymentMethod: 'Cash on Delivery (COD)' as 'Cash on Delivery (COD)' | 'InstaPay' | 'Bank Card',
  });
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    topic: 'Customer Care',
    message: '',
  });
  const [contactSent, setContactSent] = useState(false);

  useEffect(() => {
    if (!panel) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [panel, onClose]);

  useEffect(() => {
    if (panel?.type === 'cart') {
      setCheckoutStep('bag');
    }
    if (panel?.type !== 'journal') {
      setActiveJournal(null);
    }
    if (panel?.type !== 'contact') {
      setContactSent(false);
    }
  }, [panel]);

  if (!panel) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const freeShippingThreshold = 1000;
  const shippingFee = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 65;
  const orderTotal = subtotal + shippingFee;
  const shippingProgress = Math.min(100, (subtotal / freeShippingThreshold) * 100);

  const handleQuickAdd = (slide: SlideSpec, packId?: PackOption['id']) => {
    const chosenId = packId ?? selectedPacks[slide.id] ?? '4pack';
    const pack = PACK_OPTIONS.find((p) => p.id === chosenId) ?? PACK_OPTIONS[1];
    const key = `${slide.id}:${pack.id}`;
    onAddToCart({
      key,
      productId: slide.id,
      name: `${slide.headline[0]} ${slide.headline[1]}`,
      packId: pack.id,
      packLabel: `${pack.label} · ${pack.sizeNote}`,
      unitPrice: pack.price,
      imageUrl: slide.plateUrl,
      accent: slide.product.accent,
    });
    setAddedKey(key);
    window.setTimeout(() => {
      setAddedKey((curr) => (curr === key ? null : curr));
    }, 1200);
  };

  const handleAddVariety = () => {
    const key = `${VARIETY_BOX.id}:12pack`;
    onAddToCart({
      key,
      productId: VARIETY_BOX.id,
      name: VARIETY_BOX.name,
      packId: '12pack',
      packLabel: VARIETY_BOX.packLabel,
      unitPrice: VARIETY_BOX.price,
      imageUrl: VARIETY_BOX.imageUrl,
      accent: VARIETY_BOX.accent,
    });
    setAddedKey(key);
    window.setTimeout(() => {
      setAddedKey((curr) => (curr === key ? null : curr));
    }, 1200);
  };

  const filteredSlides = SLIDES.filter((s) =>
    shopFilter === 'all' ? true : s.product.category === shopFilter
  );

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const randomCode = `NOC-${Math.floor(1000 + Math.random() * 9000)}`;
    setOrderNumber(randomCode);
    setConfirmedTotal(orderTotal);
    onClearCart();
    setCheckoutStep('confirmed');
    launchOrderCelebration();
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSent(true);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Nocturne panel"
    >
      <div
        className="absolute inset-0 bg-[#03050c]/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* SHOP FULL-HEIGHT DRAWER */}
      {panel.type === 'shop' && (
        <aside className="relative z-10 flex h-full w-full max-w-4xl flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5 sm:px-8">
            <div>
              <p className="text-xs font-medium tracking-widest text-[#cf9e61] uppercase">
                Nocturne Storefront
              </p>
              <h2
                className="mt-1 text-2xl font-black uppercase tracking-tight text-white"
                style={{ fontFamily: '"Archivo", sans-serif', fontVariationSettings: '"wdth" 110, "wght" 900' }}
              >
                Chilled Cold Brew Collection
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenPanel({ type: 'cart' })}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#cf9e61]" />
                <span>Bag</span>
                <span className="tabular-nums text-[#cf9e61]">({totalCount})</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Shop"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-3.5 sm:px-8 bg-[#0b101b]">
            <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
              {[
                { id: 'all', label: 'All Brews' },
                { id: 'black', label: 'Black & Bold' },
                { id: 'cream', label: 'Cream & Caramel' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShopFilter(tab.id as 'all' | 'black' | 'cream')}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    shopFilter === tab.id
                      ? 'bg-[#d0a473] text-[#15100a]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-white/60">
              Free chilled delivery on orders over{' '}
              <span className="tabular-nums text-[#cf9e61]">{formatEGP(freeShippingThreshold)}</span>
            </p>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredSlides.map((slide) => {
                const chosenPackId = selectedPacks[slide.id] ?? '4pack';
                const pack = PACK_OPTIONS.find((p) => p.id === chosenPackId) ?? PACK_OPTIONS[1];
                const addKey = `${slide.id}:${pack.id}`;
                const justAdded = addedKey === addKey;

                return (
                  <article
                    key={slide.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0d1320]"
                  >
                    <div
                      className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer group"
                      style={{ background: slide.colors.stage }}
                      onClick={() => {
                        onJumpToSlide(slide.index);
                        onClose();
                      }}
                    >
                      <img
                        src={slide.plateUrl}
                        alt={slide.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0d1320] via-transparent to-transparent opacity-60" />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11px] font-medium tracking-wider uppercase text-[#cf9e61]">
                          {slide.tag}
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-white">
                          {formatEGP(pack.price)}
                        </span>
                      </div>

                      <h3
                        className="mt-1 text-lg font-extrabold uppercase tracking-tight text-white"
                        style={{ fontFamily: '"Archivo", sans-serif' }}
                      >
                        {slide.headline[0]} {slide.headline[1]}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/65">
                        {slide.product.subtitle} · {slide.product.caffeineMg} mg caffeine ·{' '}
                        {slide.product.calories} cal
                      </p>

                      <div className="mt-4 grid grid-cols-3 gap-1.5">
                        {PACK_OPTIONS.map((opt) => {
                          const active = opt.id === chosenPackId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setSelectedPacks((prev) => ({ ...prev, [slide.id]: opt.id }))
                              }
                              className={`rounded-lg border px-2 py-2 text-center transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#cf9e61] bg-[#cf9e61]/15 text-white'
                                  : 'border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25'
                              }`}
                            >
                              <div className="text-[11px] font-medium whitespace-nowrap">
                                {opt.label.replace(' Case', '')}
                              </div>
                              <div className="mt-0.5 text-[10px] tabular-nums text-white/55">
                                {formatEGP(opt.price)}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-5 flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => handleQuickAdd(slide)}
                          className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#d0a473] px-4 text-xs font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {justAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Added</span>
                            </>
                          ) : (
                            <span>Add to Bag</span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPanel({ type: 'detail', slideIndex: slide.index })}
                          className="inline-flex h-10 items-center justify-center rounded-full border border-white/15 px-3.5 text-xs font-medium text-white/85 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Notes
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="flex flex-col md:flex-row items-stretch overflow-hidden rounded-xl border border-[#cf9e61]/30 bg-[#0d1320]">
              <div className="md:w-2/5 aspect-[16/10] md:aspect-auto bg-[#04070e] overflow-hidden">
                <img
                  src={VARIETY_BOX.imageUrl}
                  alt="Nocturne 12-Can Tasting Box"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-medium uppercase tracking-widest text-[#cf9e61]">
                      Cellar Selection · {VARIETY_BOX.savings}
                    </span>
                    <span className="text-base font-semibold tabular-nums text-white">
                      {formatEGP(VARIETY_BOX.price)}
                    </span>
                  </div>
                  <h3
                    className="mt-1.5 text-xl font-black uppercase tracking-tight text-white"
                    style={{ fontFamily: '"Archivo", sans-serif' }}
                  >
                    {VARIETY_BOX.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-[#d2c4b4]">{VARIETY_BOX.subtitle}</p>
                  <p className="mt-3 text-sm leading-relaxed text-white/70">
                    {VARIETY_BOX.description}
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleAddVariety}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#d0a473] px-6 text-xs font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {addedKey === `${VARIETY_BOX.id}:12pack` ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Added Variety Case</span>
                      </>
                    ) : (
                      <span>Add 12-Can Variety Case — {formatEGP(VARIETY_BOX.price)}</span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* LEARN MORE / BREW DETAIL SHEET */}
      {panel.type === 'detail' && (() => {
        const slide = SLIDES[panel.slideIndex] ?? SLIDES[0];
        const chosenPackId = selectedPacks[slide.id] ?? '4pack';
        const pack = PACK_OPTIONS.find((p) => p.id === chosenPackId) ?? PACK_OPTIONS[1];
        const addKey = `${slide.id}:${pack.id}`;

        return (
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <p className="text-xs font-medium tracking-widest text-[#cf9e61] uppercase">
                  {slide.tag}
                </p>
                <h2
                  className="mt-0.5 text-2xl font-black uppercase tracking-tight text-white"
                  style={{ fontFamily: '"Archivo", sans-serif' }}
                >
                  {slide.headline[0]} {slide.headline[1]}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              <div
                className="overflow-hidden rounded-xl border border-white/10 aspect-[16/10]"
                style={{ background: slide.colors.stage }}
              >
                <img
                  src={slide.plateUrl}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-white/55">
                  {slide.product.subtitle}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-white/80">
                  {slide.product.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-5 text-sm">
                <div>
                  <div className="text-xs text-white/50">Craft & Source</div>
                  <div className="mt-1 font-medium text-white">{slide.product.origin}</div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Steep Profile</div>
                  <div className="mt-1 font-medium text-white">{slide.product.steepTime}</div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Roast</div>
                  <div className="mt-1 font-medium text-white">{slide.product.roast}</div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Nutrition per 330ml</div>
                  <div className="mt-1 font-medium tabular-nums text-white">
                    {slide.product.caffeineMg}mg caffeine · {slide.product.calories} cal ·{' '}
                    {slide.product.sugarG}g sugar
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wider text-white/50">Tasting Notes</div>
                <p className="mt-1.5 text-sm font-medium text-[#d9a86c]">
                  {slide.product.notes.join('  ·  ')}
                </p>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wider text-white/50 mb-2.5">
                  Select Pack Size
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {PACK_OPTIONS.map((opt) => {
                    const active = opt.id === chosenPackId;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setSelectedPacks((prev) => ({ ...prev, [slide.id]: opt.id }))
                        }
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#cf9e61] bg-[#cf9e61]/15 text-white'
                            : 'border-white/10 bg-white/[0.02] text-white/70 hover:border-white/25'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.label}</div>
                        <div className="mt-0.5 text-[11px] text-white/55">{opt.sizeNote}</div>
                        <div className="mt-2 text-sm font-semibold tabular-nums text-[#cf9e61]">
                          {formatEGP(opt.price)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-white/10 px-6 py-5 bg-[#0b101b] flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleQuickAdd(slide)}
                className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#d0a473] px-6 text-sm font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer whitespace-nowrap"
              >
                {addedKey === addKey ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added to Bag</span>
                  </>
                ) : (
                  <span>
                    Add {pack.label} — {formatEGP(pack.price)}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel({ type: 'shop' })}
                className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 px-5 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Full Shop
              </button>
            </div>
          </aside>
        );
      })()}

      {/* CART & EGYPT CHECKOUT DRAWER */}
      {panel.type === 'cart' && (
        <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
            <div>
              <h2
                className="text-xl font-black uppercase tracking-tight text-white"
                style={{ fontFamily: '"Archivo", sans-serif' }}
              >
                {checkoutStep === 'confirmed'
                  ? 'Order Confirmed'
                  : checkoutStep === 'checkout'
                  ? 'Chilled Checkout'
                  : 'Your Bag'}
              </h2>
              <p className="mt-0.5 text-xs text-white/60 tabular-nums">
                {checkoutStep === 'confirmed'
                  ? `Reference ${orderNumber}`
                  : `${totalCount} ${totalCount === 1 ? 'item' : 'items'}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bag"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {checkoutStep === 'confirmed' ? (
            <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col justify-between">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="relative inline-flex items-center justify-center">
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0.7 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    transition={{ duration: 1.2, repeat: 2, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-[#cf9e61]/35"
                  />
                  <motion.div
                    initial={{ scale: 0, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#cf9e61] text-[#15100a] shadow-lg shadow-[#cf9e61]/25"
                  >
                    <Check className="h-7 w-7 stroke-[2.6]" />
                  </motion.div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#cf9e61]">
                    Celebration Dispatch
                  </p>
                  <h3 className="mt-1.5 text-xl font-bold text-white">
                    Your Nocturne order is on the way!
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">
                    Thank you{checkoutForm.name ? `, ${checkoutForm.name}` : ''}! Your order{' '}
                    <span className="text-white font-semibold">{orderNumber}</span> is confirmed
                    and being packed with chilled ice packs.
                  </p>
                </div>
                <div className="rounded-xl border border-[#cf9e61]/25 bg-[#0d1320] p-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4 text-white/70">
                    <span>Governorate</span>
                    <span className="text-white text-right">{checkoutForm.governorate}</span>
                  </div>
                  <div className="flex justify-between gap-4 text-white/70">
                    <span>Address</span>
                    <span className="text-white text-right">
                      {checkoutForm.district ? `${checkoutForm.district}, ` : ''}
                      {checkoutForm.address || 'Standard Chilled Courier'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 text-white/70">
                    <span>Payment</span>
                    <span className="text-white text-right">{checkoutForm.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10 text-white/70">
                    <span>Total Amount</span>
                    <span className="font-semibold tabular-nums text-[#cf9e61]">
                      {formatEGP(confirmedTotal)}
                    </span>
                  </div>
                </div>
              </motion.div>
              <button
                type="button"
                onClick={onClose}
                className="mt-8 w-full h-11 rounded-full bg-[#d0a473] text-sm font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer"
              >
                Return to Nocturne
              </button>
            </div>
          ) : checkoutStep === 'checkout' ? (
            <form onSubmit={handleCheckoutSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">
                    Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={checkoutForm.name}
                    onChange={(e) => setCheckoutForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Muu Sayed"
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">
                    Mobile Number
                  </label>
                  <input
                    required
                    type="tel"
                    value={checkoutForm.phone}
                    onChange={(e) => setCheckoutForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="01023307403"
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1.5">
                      Governorate
                    </label>
                    <select
                      value={checkoutForm.governorate}
                      onChange={(e) =>
                        setCheckoutForm((f) => ({ ...f, governorate: e.target.value }))
                      }
                      className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3 py-2.5 text-sm text-white focus:border-[#cf9e61] focus:outline-none"
                    >
                      {GOVERNORATES.map((gov) => (
                        <option key={gov} value={gov}>
                          {gov}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-white/70 mb-1.5">
                      District / Area
                    </label>
                    <input
                      required
                      type="text"
                      value={checkoutForm.district}
                      onChange={(e) => setCheckoutForm((f) => ({ ...f, district: e.target.value }))}
                      placeholder="Zamalek / Maadi / Smouha"
                      className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">
                    Street, Building, Floor & Apt
                  </label>
                  <input
                    required
                    type="text"
                    value={checkoutForm.address}
                    onChange={(e) => setCheckoutForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder="14 Brazil St., Bldg 4, Floor 3, Apt 6"
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-2">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      ['Cash on Delivery (COD)', 'InstaPay', 'Bank Card'] as const
                    ).map((method) => {
                      const active = checkoutForm.paymentMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() =>
                            setCheckoutForm((f) => ({ ...f, paymentMethod: method }))
                          }
                          className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-[#cf9e61] bg-[#cf9e61]/15 text-white'
                              : 'border-white/10 bg-[#0d1320] text-white/70 hover:border-white/25'
                          }`}
                        >
                          <span>{method}</span>
                          {active && <Check className="h-3.5 w-3.5 text-[#cf9e61]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="border-t border-white/10 px-6 py-5 bg-[#0b101b] space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-white/70">Total Due ({checkoutForm.paymentMethod})</span>
                  <span className="font-semibold tabular-nums text-[#cf9e61]">
                    {formatEGP(orderTotal)}
                  </span>
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('bag')}
                    className="h-11 rounded-full border border-white/15 px-5 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-11 rounded-full bg-[#d0a473] text-sm font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer"
                  >
                    Confirm Order
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <>
              <div className="border-b border-white/10 px-6 py-3.5 bg-[#0b101b]">
                <div className="flex items-center justify-between text-xs text-white/75 mb-2">
                  <span>
                    {subtotal >= freeShippingThreshold
                      ? 'Unlocked free chilled delivery'
                      : `Add ${formatEGP(freeShippingThreshold - subtotal)} for free chilled delivery`}
                  </span>
                  <span className="tabular-nums text-[#cf9e61]">{Math.round(shippingProgress)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#cf9e61] transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                {cart.length === 0 ? (
                  <div className="py-12 text-center space-y-4">
                    <p className="text-sm text-white/65">Your bag is currently empty.</p>
                    <button
                      type="button"
                      onClick={() => onOpenPanel({ type: 'shop' })}
                      className="inline-flex h-10 items-center justify-center rounded-full bg-[#d0a473] px-6 text-xs font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer"
                    >
                      Browse All Brews
                    </button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#0d1320] p-3.5"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 shrink-0 rounded-lg object-cover object-top bg-[#04070e]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-white">{item.name}</div>
                        <div className="text-xs text-white/55">{item.packLabel}</div>
                        <div className="mt-2 flex items-center gap-2">
                          <div className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.03]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() => onUpdateQty(item.key, -1)}
                              className="inline-flex h-7 w-7 items-center justify-center text-white/75 hover:text-white cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-medium tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => onUpdateQty(item.key, 1)}
                              className="inline-flex h-7 w-7 items-center justify-center text-white/75 hover:text-white cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => onRemoveItem(item.key)}
                            className="inline-flex h-7 w-7 items-center justify-center text-white/40 hover:text-white/80 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="text-sm font-semibold tabular-nums text-white whitespace-nowrap">
                        {formatEGP(item.unitPrice * item.quantity)}
                      </div>
                    </div>
                  ))
                )}

                {cart.length > 0 && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onOpenPanel({ type: 'shop' })}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#cf9e61] hover:underline cursor-pointer"
                    >
                      <span>Add another flavor or 12-pack</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {cart.length > 0 && (
                <div className="border-t border-white/10 px-6 py-5 bg-[#0b101b] space-y-3">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-white/65">
                      <span>Subtotal</span>
                      <span className="tabular-nums text-white">{formatEGP(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-white/65">
                      <span>Chilled Delivery</span>
                      <span className="tabular-nums text-white">
                        {shippingFee === 0 ? 'Free' : formatEGP(shippingFee)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-white/10 font-semibold text-white">
                      <span>Total</span>
                      <span className="tabular-nums text-[#cf9e61]">{formatEGP(orderTotal)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCheckoutStep('checkout')}
                    className="w-full h-11 rounded-full bg-[#d0a473] text-sm font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              )}
            </>
          )}
        </aside>
      )}

      {/* SEARCH OVERLAY */}
      {panel.type === 'search' && (() => {
        const q = searchQuery.trim().toLowerCase();
        const matchingBrews = SLIDES.filter((s) =>
          !q
            ? true
            : `${s.headline.join(' ')} ${s.tag} ${s.product.subtitle} ${s.product.notes.join(' ')}`
                .toLowerCase()
                .includes(q)
        );
        const matchingJournal = JOURNAL_ENTRIES.filter((j) =>
          !q ? true : `${j.title} ${j.category} ${j.excerpt}`.toLowerCase().includes(q)
        );

        return (
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
            <div className="flex items-center gap-3 border-b border-white/10 px-6 py-4">
              <SearchIcon className="h-4 w-4 text-[#cf9e61] shrink-0" />
              <input
                autoFocus
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search brews, tasting notes, or journal..."
                className="flex-1 bg-transparent py-1 text-sm text-white placeholder-white/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              <div>
                <h3 className="text-xs font-medium uppercase tracking-widest text-white/45 mb-3">
                  Cold Brews
                </h3>
                <div className="space-y-2.5">
                  {matchingBrews.map((slide) => (
                    <div
                      key={slide.id}
                      className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#0d1320] p-3 hover:border-[#cf9e61]/50 transition-colors"
                    >
                      <img
                        src={slide.plateUrl}
                        alt={slide.alt}
                        referrerPolicy="no-referrer"
                        className="h-14 w-16 rounded-lg object-cover object-top shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white">
                          {slide.headline[0]} {slide.headline[1]}
                        </div>
                        <div className="truncate text-xs text-white/60">
                          {slide.product.notes.join(' · ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToSlide(slide.index);
                          onClose();
                        }}
                        className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 cursor-pointer whitespace-nowrap"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(slide, 'single')}
                        className="rounded-full bg-[#d0a473] px-3 py-1.5 text-xs font-semibold text-[#15100a] hover:bg-[#dcb487] cursor-pointer whitespace-nowrap"
                      >
                        {addedKey === `${slide.id}:single` ? 'Added' : `+ ${formatEGP(145)}`}
                      </button>
                    </div>
                  ))}
                  {matchingBrews.length === 0 && (
                    <p className="text-sm text-white/50">No brews match "{searchQuery}".</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-medium uppercase tracking-widest text-white/45 mb-3">
                  Journal Dispatches
                </h3>
                <div className="space-y-2.5">
                  {matchingJournal.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        onOpenPanel({ type: 'journal' });
                        setActiveJournal(entry);
                      }}
                      className="w-full text-left rounded-xl border border-white/10 bg-[#0d1320] p-4 hover:border-[#cf9e61]/50 transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] text-[#cf9e61]">
                        {entry.category} · {entry.readTime}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-white">{entry.title}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        );
      })()}

      {/* OUR STORY PANEL */}
      {panel.type === 'story' && (
        <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5 sm:px-8">
            <div>
              <p className="text-xs font-medium tracking-widest text-[#cf9e61] uppercase">
                Our Story
              </p>
              <h2
                className="mt-0.5 text-2xl font-black uppercase tracking-tight text-white"
                style={{ fontFamily: '"Archivo", sans-serif' }}
              >
                Built for Cairo Nights
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Our Story"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-8 space-y-6">
            <p
              className="text-2xl leading-snug text-white"
              style={{ fontFamily: '"Newsreader", Georgia, serif' }}
            >
              Nocturne began in a midnight roastery in Cairo with one rule: cold brew should taste like velvet, never like watered-down espresso.
            </p>
            <p className="text-sm leading-relaxed text-white/75">
              Crafted and canned right here in Egypt, we slow-roast select lots in Cairo to caramelize intrinsic sugars, then steep coarse grounds in chilled 3°C spring water alongside Nile Valley dairy cream, Egyptian cane caramel, and pure Siwa crystal salt.
            </p>
            <p className="text-sm leading-relaxed text-white/75">
              For eighteen to twenty hours, cold extraction draws out deep cacao and roasted hazelnut aromatics while leaving sharp bitterness behind. Every 330ml aluminum can is nitrogen-flushed in our Cairo facility so every pour tastes freshly drawn.
            </p>
            <div className="grid grid-cols-3 gap-4 border-y border-white/10 py-6">
              <div>
                <div className="text-2xl font-bold tabular-nums text-[#cf9e61]">18 hrs</div>
                <div className="mt-1 text-xs text-white/60">Cold-steep extraction at 3°C</div>
              </div>
              <div>
                <div className="text-2xl font-bold tabular-nums text-[#cf9e61]">-65%</div>
                <div className="mt-1 text-xs text-white/60">Lower titratable acidity vs hot brew</div>
              </div>
              <div>
                <div className="text-2xl font-bold tabular-nums text-[#cf9e61]">100%</div>
                <div className="mt-1 text-xs text-white/60">Roasted & canned in Egypt</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenPanel({ type: 'shop' })}
              className="inline-flex h-11 items-center justify-center rounded-full bg-[#d0a473] px-7 text-xs font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer"
            >
              Shop the Three Brews
            </button>
          </div>
        </aside>
      )}

      {/* JOURNAL PANEL */}
      {panel.type === 'journal' && (
        <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5 sm:px-8">
            <div>
              <p className="text-xs font-medium tracking-widest text-[#cf9e61] uppercase">
                Nocturne Journal
              </p>
              <h2
                className="mt-0.5 text-2xl font-black uppercase tracking-tight text-white"
                style={{ fontFamily: '"Archivo", sans-serif' }}
              >
                Roastery Dispatches
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Journal"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 space-y-5">
            {activeJournal ? (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => setActiveJournal(null)}
                  className="text-xs font-medium text-[#cf9e61] hover:underline cursor-pointer"
                >
                  ← All Dispatches
                </button>
                <div className="text-xs text-white/55">
                  {activeJournal.category} · {activeJournal.date} · {activeJournal.readTime}
                </div>
                <h3
                  className="text-2xl font-semibold text-white leading-snug"
                  style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                >
                  {activeJournal.title}
                </h3>
                <div className="space-y-4 text-sm leading-relaxed text-white/75">
                  {activeJournal.body.map((p, idx) => (
                    <p key={idx}>{p}</p>
                  ))}
                </div>
              </div>
            ) : (
              JOURNAL_ENTRIES.map((entry) => (
                <article
                  key={entry.id}
                  onClick={() => setActiveJournal(entry)}
                  className="rounded-xl border border-white/10 bg-[#0d1320] p-6 hover:border-[#cf9e61]/50 transition-colors cursor-pointer"
                >
                  <div className="text-xs text-[#cf9e61]">
                    {entry.category} · {entry.date} · {entry.readTime}
                  </div>
                  <h3
                    className="mt-2 text-xl font-semibold text-white"
                    style={{ fontFamily: '"Newsreader", Georgia, serif' }}
                  >
                    {entry.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">{entry.excerpt}</p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-white">
                    <span>Read Dispatch</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#cf9e61]" />
                  </div>
                </article>
              ))
            )}
          </div>
        </aside>
      )}

      {/* CONTACT PANEL */}
      {panel.type === 'contact' && (
        <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-[#080c15] text-[#e7ecf2] shadow-2xl border-l border-white/10">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
            <div>
              <p className="text-xs font-medium tracking-widest text-[#cf9e61] uppercase">
                Contact Us
              </p>
              <h2
                className="mt-0.5 text-2xl font-black uppercase tracking-tight text-white"
                style={{ fontFamily: '"Archivo", sans-serif' }}
              >
                Cairo Roastery & Wholesale
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Contact"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/80 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {contactSent ? (
              <div className="space-y-4 py-8">
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#cf9e61]/20 text-[#cf9e61]">
                  <Check className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">Message received</h3>
                <p className="text-sm leading-relaxed text-white/70">
                  Our Cairo roastery desk will reply to{' '}
                  <span className="text-white">{contactForm.email}</span> within one business day.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-[#d0a473] px-6 text-xs font-semibold text-[#15100a] cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <p className="text-sm text-white/70">
                  Stock Nocturne in your café, studio, or hospitality space, or reach our Cairo support team.
                </p>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Name</label>
                  <input
                    required
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Muu Sayed"
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Email</label>
                  <input
                    required
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="muusayed@studio-cairo.com"
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Topic</label>
                  <select
                    value={contactForm.topic}
                    onChange={(e) => setContactForm((f) => ({ ...f, topic: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white focus:border-[#cf9e61] focus:outline-none"
                  >
                    <option>Customer Care</option>
                    <option>Wholesale & Cafés</option>
                    <option>Events & Hospitality</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-white/70 mb-1.5">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={contactForm.message}
                    onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                    placeholder="Tell us how we can help..."
                    className="w-full rounded-lg border border-white/15 bg-[#0d1320] px-3.5 py-2.5 text-sm text-white placeholder-white/35 focus:border-[#cf9e61] focus:outline-none resize-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-11 rounded-full bg-[#d0a473] text-sm font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
