import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  BookOpen,
  Layers,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import {
  FAQ_ITEMS,
  HEADLINE_VARIANTS,
  HERO_IMAGE,
  PRODUCTS,
  ProductItem,
} from '../data/catalog';

interface StorefrontViewProps {
  onAddToCart: (product: ProductItem, size?: string) => void;
  onOpenVault: () => void;
}

export function StorefrontView({ onAddToCart, onOpenVault }: StorefrontViewProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<'A' | 'B' | 'C'>('A');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({
    'dynasty-crimson-hoodie': 'L',
    'steward-utility-overshirt': 'L',
    'sovereign-field-kit': 'L',
  });
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [loopDirection, setLoopDirection] = useState<'apparel-to-book' | 'book-to-apparel'>(
    'apparel-to-book'
  );
  const [tagSimulated, setTagSimulated] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeVariant =
    HEADLINE_VARIANTS.find((v) => v.id === selectedVariantId) || HEADLINE_VARIANTS[0];

  const handleAdd = (product: ProductItem) => {
    const chosenSize = product.sizes ? selectedSizes[product.id] || 'L' : undefined;
    onAddToCart(product, chosenSize);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 1600);
  };

  const handleImageError = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <main id="top">
      {/* 1. Editorial Hero Split */}
      <section className="max-w-7xl mx-auto px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              {/* Live A/B/C Headline Variant Switcher */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#57534E] mr-1">
                  Hero Copy Variant:
                </span>
                <div
                  role="tablist"
                  aria-label="A/B/C Headline Variant Switcher"
                  className="inline-flex items-center p-1 bg-[#EAE6DF] rounded-md"
                >
                  {HEADLINE_VARIANTS.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedVariantId === variant.id}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedVariantId === variant.id
                          ? 'bg-white text-[#161514] shadow-xs'
                          : 'text-[#57534E] hover:text-[#161514]'
                      }`}
                    >
                      Variant {variant.id}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs font-medium text-[#9E1B24] tracking-wide">
                {activeVariant.kicker}
              </p>

              <h1 className="font-serif text-[clamp(2.5rem,4.2vw,3.75rem)] font-semibold leading-[1.06] tracking-tight text-[#161514]">
                {activeVariant.headline}
              </h1>

              <p className="text-base sm:text-lg text-[#44403C] leading-relaxed max-w-xl">
                {activeVariant.subhead}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="#collection"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{activeVariant.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#161514] bg-white border border-[#D6D3CD] hover:border-[#161514] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Ready-to-Paste Copy Vault</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E1DA] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#57534E]">
              <span>Angle: {activeVariant.angle}</span>
              <span aria-hidden="true">·</span>
              <span>redfeatherdynasty.com</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-lg overflow-hidden border border-[#E5E1DA] bg-[#EAE6DF]">
              {!failedImages['hero'] ? (
                <img
                  src={HERO_IMAGE}
                  alt="Obsidian 480gsm organic cotton hoodie with crimson feather emblem beside The First 144 clothbound monograph on dark slate"
                  referrerPolicy="no-referrer"
                  onError={() => handleImageError('hero')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#292524] to-[#161514] text-[#F7F5F2]">
                  <Layers className="w-10 h-10 mb-3 text-[#9E1B24]" />
                  <p className="font-serif text-2xl">Red Feather Dynasty · Edition 01</p>
                  <p className="text-xs text-[#D6D3CD] mt-1">
                    480gsm Organic Fleece &amp; The First 144 Monograph
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width Proof & Spec Strip Below Hero Split */}
        <div className="mt-10 pt-8 border-t border-[#E5E1DA] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono text-sm font-semibold text-[#161514] tabular-nums">480gsm</p>
            <p className="text-xs text-[#57534E] mt-1">
              Combed organic cotton fleece built for multi-decade wear
            </p>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-[#161514] tabular-nums">50+ Cycles</p>
            <p className="text-xs text-[#57534E] mt-1">
              Water-based DTF pigment transfers tested for zero cracking
            </p>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-[#161514] tabular-nums">
              tag.redfeatherdynasty.com
            </p>
            <p className="text-xs text-[#57534E] mt-1">
              Every hem tag unlocks The First 144 digital edition instantly
            </p>
          </div>
          <div>
            <p className="font-mono text-sm font-semibold text-[#161514] tabular-nums">
              Card + Polygon USDC
            </p>
            <p className="text-xs text-[#57534E] mt-1">
              Dual-rail settlement with 5% direct ecological credit via redfeatherdynasty.nft
            </p>
          </div>
        </div>
      </section>

      {/* 2. Featured Phygital Collection */}
      <section
        id="collection"
        className="max-w-7xl mx-auto px-6 py-14 border-t border-[#E5E1DA] space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#57534E]">
              Layer 2 Monograph · Layer 3 Small-Batch DTF Apparel
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161514]">
              The Edition 01 Phygital Collection
            </h2>
          </div>
          <p className="text-sm text-[#57534E] max-w-md">
            Every physical garment ships plastic-free from CCR LLC and includes instant digital
            access to <em>The First 144</em>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PRODUCTS.map((product) => {
            const isAdded = recentlyAddedId === product.id;
            return (
              <article
                key={product.id}
                className="bg-white border border-[#E5E1DA] rounded-lg overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#EAE6DF] overflow-hidden relative border-b border-[#E5E1DA]">
                    {!failedImages[product.id] ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        onError={() => handleImageError(product.id)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#EAE6DF] text-[#44403C]">
                        <BookOpen className="w-8 h-8 mb-2 text-[#9E1B24]" />
                        <span className="text-xs font-medium">{product.name}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#57534E]">
                      <span className="truncate">{product.layerLabel}</span>
                      <span className="font-mono text-[11px] text-[#9E1B24] shrink-0">
                        {product.tagStatus}
                      </span>
                    </div>

                    <h3 className="text-base font-semibold text-[#161514] leading-snug">
                      {product.name}
                    </h3>

                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {product.shortDescription}
                    </p>

                    <div className="pt-1 text-[11px] text-[#44403C] space-y-1">
                      <p>{product.materialSpec}</p>
                      <p className="text-[#9E1B24] font-medium">{product.bundlePerk}</p>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#F0ECE4] space-y-3">
                  {product.sizes && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-[#57534E]">Size</span>
                      <div className="flex items-center gap-1">
                        {product.sizes.map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() =>
                              setSelectedSizes((prev) => ({ ...prev, [product.id]: size }))
                            }
                            className={`px-2 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                              selectedSizes[product.id] === size
                                ? 'bg-[#161514] text-white'
                                : 'bg-[#F7F5F2] text-[#57534E] hover:text-[#161514]'
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-base font-semibold text-[#161514] tabular-nums">
                        ${product.priceUsd}
                      </span>
                      {product.compareAtUsd && (
                        <span className="font-mono text-xs text-[#78716C] line-through tabular-nums">
                          ${product.compareAtUsd}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleAdd(product)}
                      className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isAdded
                          ? 'bg-[#166534] text-white'
                          : 'bg-[#9E1B24] hover:bg-[#84151D] text-white'
                      }`}
                    >
                      {isAdded ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" />
                          Added
                        </span>
                      ) : (
                        'Add to Bag'
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Interactive Phygital Bundling Loop Simulator */}
      <section
        id="phygital-loop"
        className="max-w-7xl mx-auto px-6 py-14 border-t border-[#E5E1DA]"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-medium text-[#57534E]">
              Two-Way Phygital Loop · tag.redfeatherdynasty.com
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#161514]">
              Every Physical Piece Unlocks Digital Craft—and Vice Versa.
            </h2>
            <p className="text-sm sm:text-base text-[#44403C] leading-relaxed">
              Our commercial loop removes friction between reading and wearing. Whether a customer
              enters through a 480gsm DTF hoodie or starts with <em>The First 144</em> digital
              monograph, the opposite layer unlocks automatically with zero crypto jargon.
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setLoopDirection('apparel-to-book');
                  setTagSimulated(false);
                }}
                className={`px-4 py-2.5 text-xs font-semibold rounded-md border text-left transition-colors cursor-pointer ${
                  loopDirection === 'apparel-to-book'
                    ? 'bg-[#161514] text-white border-[#161514]'
                    : 'bg-white text-[#44403C] border-[#D6D3CD] hover:border-[#161514]'
                }`}
              >
                01. Apparel Buyer -&gt; Digital Guide
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoopDirection('book-to-apparel');
                  setTagSimulated(false);
                }}
                className={`px-4 py-2.5 text-xs font-semibold rounded-md border text-left transition-colors cursor-pointer ${
                  loopDirection === 'book-to-apparel'
                    ? 'bg-[#161514] text-white border-[#161514]'
                    : 'bg-white text-[#44403C] border-[#D6D3CD] hover:border-[#161514]'
                }`}
              >
                02. E-Book Buyer -&gt; Apparel Bundle
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5E1DA] rounded-lg p-6 sm:p-8 space-y-6">
            {loopDirection === 'apparel-to-book' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
                  <div>
                    <p className="text-xs text-[#57534E]">Garment Hem Tag Experience</p>
                    <h3 className="text-lg font-semibold text-[#161514]">
                      Scan Woven Label at tag.redfeatherdynasty.com
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[#9E1B24]">Batch #042 / 144</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-[#F7F5F2] rounded-md space-y-1.5">
                    <span className="font-mono text-[#9E1B24] font-semibold">Step 1</span>
                    <p className="font-semibold text-[#161514]">Scan Garment Tag</p>
                    <p className="text-[#57534E] leading-relaxed">
                      Point any phone camera at the woven care label inside the hoodie or overshirt.
                    </p>
                  </div>
                  <div className="p-4 bg-[#F7F5F2] rounded-md space-y-1.5">
                    <span className="font-mono text-[#9E1B24] font-semibold">Step 2</span>
                    <p className="font-semibold text-[#161514]">Enter Order Email</p>
                    <p className="text-[#57534E] leading-relaxed">
                      No wallet required. Confirm your email to unlock EPUB, PDF, and field sheets.
                    </p>
                  </div>
                  <div className="p-4 bg-[#F7F5F2] rounded-md space-y-1.5">
                    <span className="font-mono text-[#9E1B24] font-semibold">Step 3</span>
                    <p className="font-semibold text-[#161514]">Optional Provenance</p>
                    <p className="text-[#57534E] leading-relaxed">
                      Optionally bind batch #042 to your Polygon wallet via redfeatherdynasty.nft.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setTagSimulated((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>
                      {tagSimulated ? 'Hide Tag Unlock Preview' : 'Simulate tag.redfeatherdynasty.com Scan'}
                    </span>
                  </button>
                  <span className="text-xs text-[#57534E]">
                    Works on iOS &amp; Android browsers in &lt;30 seconds
                  </span>
                </div>

                {tagSimulated && (
                  <div className="p-4 bg-[#F7F5F2] border border-[#D6D3CD] rounded-md space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#166534]">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        Verified Genuine · Dynasty Obsidian Hoodie #042/144
                      </span>
                      <span className="font-mono">redfeatherdynasty.nft</span>
                    </div>
                    <p className="text-xs text-[#44403C] leading-relaxed">
                      Your bundled copy of <em>The First 144 (EPUB + Printable Field PDF)</em> is
                      unlocked. Crafted by CCR LLC with 480gsm organic fleece and water-based DTF.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E5E1DA]">
                  <div>
                    <p className="text-xs text-[#57534E]">Reader-to-Wearer Upgrade Path</p>
                    <h3 className="text-lg font-semibold text-[#161514]">
                      20% Holder Credit on Small-Batch DTF Apparel
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[#9E1B24]">Code: HOLDER144</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-[#F7F5F2] rounded-md space-y-1.5">
                    <span className="font-mono text-[#9E1B24] font-semibold">Step 1</span>
                    <p className="font-semibold text-[#161514]">Download The First 144</p>
                    <p className="text-[#57534E] leading-relaxed">
                      Buy the $44 monograph via card or Polygon USDC for immediate EPUB/PDF delivery.
                    </p>
                  </div>
                  <div className="p-4 bg-[#F7F5F2] rounded-md space-y-1.5">
                    <span className="font-mono text-[#9E1B24] font-semibold">Step 2</span>
                    <p className="font-semibold text-[#161514]">Receive Holder Credit</p>
                    <p className="text-[#57534E] leading-relaxed">
                      Your receipt delivers a private single-use 20% credit toward Batch 01 garments.
                    </p>
                  </div>
                  <div className="p-4 bg-[#F7F5F2] rounded-md space-y-1.5">
                    <span className="font-mono text-[#9E1B24] font-semibold">Step 3</span>
                    <p className="font-semibold text-[#161514]">Step Into Layer 3</p>
                    <p className="text-[#57534E] leading-relaxed">
                      Save $28.80 on the Obsidian Crest Hoodie or stack 5% extra by settling in USDC.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => handleAdd(PRODUCTS[0])}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Add The First 144 ($44) to Test Book Bump</span>
                  </button>
                  <span className="text-xs text-[#57534E]">
                    Triggers 25% Field Tee bump inside Bag drawer
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 4. FAQ Objection Handlers */}
      <section id="faq" className="max-w-7xl mx-auto px-6 py-14 border-t border-[#E5E1DA]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-medium text-[#57534E]">Pre-Purchase Clarity</p>
            <h2 className="font-serif text-3xl font-semibold text-[#161514]">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Plain-language answers on wash longevity, non-custodial tag access, dual-rail USDC
              settlement, and CCR LLC craftsmanship standards.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#E5E1DA] border-t border-b border-[#E5E1DA]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer py-1"
                  >
                    <div className="space-y-1">
                      <span className="text-[11px] font-medium text-[#9E1B24]">
                        {item.category}
                      </span>
                      <h3 className="text-base font-semibold text-[#161514]">{item.question}</h3>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#57534E] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-[#44403C] leading-relaxed max-w-2xl">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
