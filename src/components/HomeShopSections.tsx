import React, { useRef, useState } from 'react';
import { ArrowUpRight, Check, RefreshCw } from 'lucide-react';
import {
  CartItem,
  PACK_OPTIONS,
  PackOption,
  SLIDES,
  SlideSpec,
  TRIO_OFFER,
} from '../data/nocturneData';
import { ActivePanel } from './ShopPanels';

interface HomeShopSectionsProps {
  onFlyAddToCart: (
    sourceImg: HTMLImageElement | null | (HTMLImageElement | null)[],
    item: Omit<CartItem, 'quantity'>,
    quantity?: number
  ) => void;
  onOpenPanel: (panel: ActivePanel) => void;
  onJumpToHeroSlide: (index: number) => void;
}

const formatEGP = (val: number) => `EGP ${Math.round(val).toLocaleString('en-US')}`;

export const HomeShopSections: React.FC<HomeShopSectionsProps> = ({
  onFlyAddToCart,
  onOpenPanel,
  onJumpToHeroSlide,
}) => {
  const [filter, setFilter] = useState<'all' | 'black' | 'cream'>('all');
  const [selectedPacks, setSelectedPacks] = useState<Record<string, PackOption['id']>>({
    'night-brew': 'single',
    'cold-cream': 'single',
    'caramel-dusk': 'single',
  });
  const [addedKey, setAddedKey] = useState<string | null>(null);
  const cardImgRefs = useRef<Record<string, HTMLImageElement | null>>({});

  // Section 3: 3-Can Trio Offer state (slots hold slide indices 0, 1, 2)
  const [trioSlots, setTrioSlots] = useState<[number, number, number]>([0, 1, 2]);
  const [trioAdded, setTrioAdded] = useState(false);
  const trioImgRefs = useRef<(HTMLImageElement | null)[]>([]);

  const visibleSlides = SLIDES.filter((s) =>
    filter === 'all' ? true : s.product.category === filter
  );

  const handleCardAdd = (slide: SlideSpec) => {
    const packId = selectedPacks[slide.id] ?? 'single';
    const pack = PACK_OPTIONS.find((p) => p.id === packId) ?? PACK_OPTIONS[0];
    const key = `${slide.id}:${pack.id}`;

    onFlyAddToCart(cardImgRefs.current[slide.id] ?? null, {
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

  const handleCycleSlot = (slotIdx: number, nextFlavorIdx?: number) => {
    setTrioSlots((prev) => {
      const copy: [number, number, number] = [...prev] as [number, number, number];
      copy[slotIdx] =
        typeof nextFlavorIdx === 'number'
          ? nextFlavorIdx
          : (copy[slotIdx] + 1) % SLIDES.length;
      return copy;
    });
  };

  const handleAddTrio = () => {
    const counts: Record<string, number> = {};
    trioSlots.forEach((idx) => {
      const label = `${SLIDES[idx].headline[0]} ${SLIDES[idx].headline[1]}`;
      counts[label] = (counts[label] ?? 0) + 1;
    });
    const mixSummary = Object.entries(counts)
      .map(([name, qty]) => `${qty}× ${name}`)
      .join(' · ');

    const leadSlide = SLIDES[trioSlots[0]];
    const key = `trio:${trioSlots.join('-')}`;

    onFlyAddToCart(
      [trioImgRefs.current[0] ?? null, trioImgRefs.current[1] ?? null, trioImgRefs.current[2] ?? null],
      {
        key,
        productId: 'midnight-trio',
        name: 'Midnight 3-Can Trio',
        packId: 'trio',
        packLabel: mixSummary,
        unitPrice: TRIO_OFFER.price,
        imageUrl: leadSlide.plateUrl,
        accent: '#cf9e61',
      }
    );

    setTrioAdded(true);
    window.setTimeout(() => setTrioAdded(false), 1400);
  };

  return (
    <div className="relative z-10 bg-[#04070e] text-[#e2e8ef]">
      {/* SECTION 2: IN-HOME SHOP */}
      <section
        id="shop"
        aria-labelledby="shop-heading"
        className="relative mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
      >
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between border-b border-white/10 pb-8">
          <div>
            <p
              className="text-xs font-bold uppercase tracking-[0.16em] text-[#cf9e61]"
              style={{ fontFamily: '"Archivo", sans-serif', fontVariationSettings: '"wdth" 115, "wght" 760' }}
            >
              Cellar Collection
            </p>
            <h2
              id="shop-heading"
              className="mt-2 text-3xl sm:text-5xl font-black uppercase tracking-tight text-white"
              style={{ fontFamily: '"Archivo", sans-serif', fontVariationSettings: '"wdth" 112, "wght" 900' }}
            >
              Shop the Three Brews
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#c4ccd7]">
              Order directly from our cold-steeped lineup. Dispatched chilled across Cairo, Giza, and Alexandria with Cash on Delivery or Card.
            </p>
          </div>

          {/* Filter Bar */}
          <div
            className="inline-flex items-center gap-1 self-start rounded-lg border border-white/10 bg-white/[0.03] p-1"
            role="tablist"
            aria-label="Filter cold brew flavors"
          >
            {[
              { id: 'all', label: 'All Brews' },
              { id: 'black', label: 'Black & Bold' },
              { id: 'cream', label: 'Cream & Caramel' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id as 'all' | 'black' | 'cream')}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#d0a473] text-[#15100a]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3-Column Product Cards */}
        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
          {visibleSlides.map((slide) => {
            const chosenPackId = selectedPacks[slide.id] ?? 'single';
            const pack = PACK_OPTIONS.find((p) => p.id === chosenPackId) ?? PACK_OPTIONS[0];
            const addKey = `${slide.id}:${pack.id}`;
            const isAdded = addedKey === addKey;

            return (
              <article
                key={slide.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#080d18] transition-colors hover:border-white/20"
              >
                {/* Exact 2048/1280 plate crop so the flying can extracts cleanly from the card */}
                <div
                  className="relative w-full overflow-hidden"
                  style={{
                    background: slide.colors.stage,
                    aspectRatio: '2048 / 1280',
                  }}
                >
                  <img
                    ref={(el) => {
                      cardImgRefs.current[slide.id] = el;
                    }}
                    src={slide.plateUrl}
                    alt={slide.alt}
                    referrerPolicy="no-referrer"
                    className="block h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <button
                    type="button"
                    onClick={() => onJumpToHeroSlide(slide.index)}
                    aria-label={`View ${slide.headline[0]} ${slide.headline[1]} on hero stage`}
                    className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md border border-white/15 hover:bg-black/80 transition-colors cursor-pointer"
                  >
                    <span>Stage</span>
                    <ArrowUpRight className="h-3 w-3 text-[#cf9e61]" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#cf9e61]">
                      {slide.tag}
                    </span>
                    <span className="text-base font-semibold tabular-nums text-white">
                      {formatEGP(pack.price)}
                    </span>
                  </div>

                  <h3
                    className="mt-1.5 text-2xl font-black uppercase tracking-tight text-white"
                    style={{ fontFamily: '"Archivo", sans-serif', fontVariationSettings: '"wdth" 110, "wght" 900' }}
                  >
                    {slide.headline[0]} {slide.headline[1]}
                  </h3>

                  <p className="mt-1.5 text-xs text-white/60">
                    {slide.product.steepTime} · {slide.product.caffeineMg}mg caffeine ·{' '}
                    {slide.product.calories} cal
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-[#c4ccd7]">
                    {slide.body[0]} {slide.body[1]}
                  </p>

                  {/* Pack Selector */}
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    {PACK_OPTIONS.map((opt) => {
                      const active = opt.id === chosenPackId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSelectedPacks((prev) => ({ ...prev, [slide.id]: opt.id }))
                          }
                          className={`rounded-xl border px-2 py-2.5 text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-[#cf9e61] bg-[#cf9e61]/15 text-white'
                              : 'border-white/10 bg-white/[0.02] text-white/65 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-medium whitespace-nowrap">
                            {opt.label.replace(' Case', '')}
                          </div>
                          <div className="mt-0.5 text-[11px] tabular-nums text-white/55">
                            {formatEGP(opt.price)}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCardAdd(slide)}
                      className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#d0a473] px-5 text-xs font-semibold text-[#15100a] hover:bg-[#dcb487] transition-all cursor-pointer whitespace-nowrap"
                    >
                      {isAdded ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Added to Cart</span>
                        </>
                      ) : (
                        <span>Add to Cart — {formatEGP(pack.price)}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPanel({ type: 'detail', slideIndex: slide.index })}
                      className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 px-4 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Notes
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 flex justify-end border-t border-white/10 pt-6">
          <div className="fx-lightleak fx-lightleak-sm" data-text="Build By MuuSaYed">
            Build By MuuSaYed
          </div>
        </div>
      </section>

      {/* SECTION 3: LIGHT SPECIAL OFFER — MIX ANY 3 BREWS */}
      <section
        id="offer"
        aria-labelledby="offer-heading"
        className="border-t border-white/10 bg-[#060a12]"
      >
        <div className="mx-auto max-w-[1320px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-10 rounded-2xl border border-[#cf9e61]/25 bg-[#090f1c] p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Offer Copy */}
            <div className="lg:col-span-5 space-y-5">
              <p
                className="text-xs font-bold uppercase tracking-[0.16em] text-[#cf9e61]"
                style={{ fontFamily: '"Archivo", sans-serif', fontVariationSettings: '"wdth" 115, "wght" 760' }}
              >
                Trio Offer · Save 20%
              </p>
              <h2
                id="offer-heading"
                className="text-3xl sm:text-4xl font-black uppercase leading-[0.95] tracking-tight text-white"
                style={{ fontFamily: '"Archivo", sans-serif', fontVariationSettings: '"wdth" 112, "wght" 900' }}
              >
                Buy Any 3 Brews
                <span className="block text-[#d0a473]">For {formatEGP(TRIO_OFFER.price)}</span>
              </h2>
              <p className="text-sm leading-relaxed text-[#c4ccd7]">
                Mix any three 330 ml cans across Night Brew, Cold Cream, and Caramel Dusk. Your 20% trio savings apply automatically—ideal for late Cairo nights over clear ice.
              </p>

              <div className="flex items-baseline gap-4 border-y border-white/10 py-4">
                <div>
                  <div className="text-xs text-white/50">Trio Price</div>
                  <div className="mt-0.5 text-2xl font-bold tabular-nums text-white">
                    {formatEGP(TRIO_OFFER.price)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-white/50">Regularly</div>
                  <div className="mt-0.5 text-base tabular-nums text-white/45 line-through">
                    {formatEGP(TRIO_OFFER.regularPrice)}
                  </div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-xs text-white/50">You Save</div>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums text-[#cf9e61]">
                    {formatEGP(TRIO_OFFER.savings)} · 20% Off
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddTrio}
                className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#d0a473] px-8 text-sm font-semibold text-[#15100a] hover:bg-[#dcb487] transition-colors cursor-pointer whitespace-nowrap"
              >
                {trioAdded ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>3-Brew Offer Added</span>
                  </>
                ) : (
                  <span>Add 3-Brew Offer — {formatEGP(TRIO_OFFER.price)}</span>
                )}
              </button>
            </div>

            {/* Right Interactive 3-Can Selector */}
            <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {trioSlots.map((slideIdx, slotPos) => {
                const slide = SLIDES[slideIdx];
                return (
                  <div
                    key={slotPos}
                    className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#050811]"
                  >
                    <div
                      className="relative w-full overflow-hidden"
                      style={{
                        background: slide.colors.stage,
                        aspectRatio: '2048 / 1280',
                      }}
                    >
                      <img
                        ref={(el) => {
                          trioImgRefs.current[slotPos] = el;
                        }}
                        src={slide.plateUrl}
                        alt={slide.alt}
                        referrerPolicy="no-referrer"
                        className="block h-full w-full object-cover object-top"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-white/50">
                          <span>Can 0{slotPos + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleCycleSlot(slotPos)}
                            className="inline-flex items-center gap-1 text-[#cf9e61] hover:underline cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Swap</span>
                          </button>
                        </div>
                        <div
                          className="mt-1 text-base font-extrabold uppercase text-white"
                          style={{ fontFamily: '"Archivo", sans-serif' }}
                        >
                          {slide.headline[0]} {slide.headline[1]}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-1">
                        {SLIDES.map((opt, idx) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleCycleSlot(slotPos, idx)}
                            title={`${opt.headline[0]} ${opt.headline[1]}`}
                            className={`rounded-md border py-1 text-[10px] font-medium transition-colors cursor-pointer truncate px-1 ${
                              idx === slideIdx
                                ? 'border-[#cf9e61] bg-[#cf9e61]/20 text-white'
                                : 'border-white/10 text-white/55 hover:border-white/25'
                            }`}
                          >
                            {opt.headline[0]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-10 flex justify-end">
            <div className="fx-lightleak fx-lightleak-sm" data-text="Build By MuuSaYed">
              Build By MuuSaYed
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER & SIGNATURE */}
      <footer className="border-t border-white/10 bg-[#04070e]">
        <div className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 lg:px-12">
          <div className="flex flex-col items-center justify-between gap-6 border-b border-white/10 pb-8 md:flex-row">
            <div className="flex items-center gap-4">
              <span
                className="text-2xl font-semibold text-white"
                style={{ fontFamily: '"Newsreader", Georgia, serif' }}
              >
                Nocturne
              </span>
              <span className="text-xs text-white/45">·</span>
              <span className="text-xs text-white/55">Slow-Steeped Cold Brew · Cairo, Egypt</span>
            </div>

            <nav className="flex flex-wrap items-center justify-center gap-6 text-xs text-white/65">
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Home
              </button>
              <a href="#shop" className="hover:text-white transition-colors">
                Shop
              </a>
              <a href="#offer" className="hover:text-white transition-colors">
                Trio Offer
              </a>
              <button
                type="button"
                onClick={() => onOpenPanel({ type: 'story' })}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Our Story
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel({ type: 'journal' })}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Journal
              </button>
              <button
                type="button"
                onClick={() => onOpenPanel({ type: 'contact' })}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Contact Us
              </button>
            </nav>
          </div>

          <div className="pt-8 flex flex-col items-center justify-center gap-3 text-center">
            <div className="fx-lightleak" data-text="Build By MuuSaYed">
              Build By MuuSaYed
            </div>
            <p className="text-xs text-white/40">
              © {new Date().getFullYear()} Nocturne Cold Brew Egypt. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
