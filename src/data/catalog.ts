export type ProductLayer = 'layer2' | 'layer3' | 'bundle';

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  layerLabel: string;
  layer: ProductLayer;
  priceUsd: number;
  compareAtUsd?: number;
  materialSpec: string;
  bundlePerk: string;
  shortDescription: string;
  image: string;
  sizes?: string[];
  tagStatus: string;
}

export interface HeadlineVariant {
  id: 'A' | 'B' | 'C';
  label: string;
  angle: string;
  kicker: string;
  headline: string;
  subhead: string;
  primaryCta: string;
  secondaryCta: string;
}

export interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export const HERO_IMAGE = '/src/assets/images/hero_dynasty_editorial_1794714300570.jpg';

export const HEADLINE_VARIANTS: HeadlineVariant[] = [
  {
    id: 'A',
    label: 'Variant A · Craftsmanship & Utility',
    angle: 'Anchored on heavyweight textile durability + practical education',
    kicker: 'CCR LLC · Red Feather Dynasty Edition 01',
    headline: 'Heavyweight Field Apparel Built to Outlast Fast Cycles.',
    subhead:
      'Every small-batch 480gsm organic garment carries a woven tag linked to tag.redfeatherdynasty.com—unlocking The First 144 practical sovereignty guide on arrival. Settle by card or Polygon USDC.',
    primaryCta: 'Shop the Phygital Collection',
    secondaryCta: 'Explore the Tag Loop',
  },
  {
    id: 'B',
    label: 'Variant B · Phygital Loop & Stewardship',
    angle: 'Leads with the book-to-garment bundle flywheel and ecological craft',
    kicker: 'Layer 2 Monograph · Layer 3 Small-Batch DTF',
    headline: 'Read the Field Guide. Wear the Craft.',
    subhead:
      'Start with The First 144 e-book and unlock private holder pricing on small-batch organic DTF apparel—or step straight into the garment and scan your sewn-in tag to claim the full digital edition instantly.',
    primaryCta: 'Claim The First 144 Bundle',
    secondaryCta: 'Inspect Dual-Rail Checkout',
  },
  {
    id: 'C',
    label: 'Variant C · Direct Conversion & Provenance',
    angle: 'High-clarity offer framing dual-rail settlement without Web3 friction',
    kicker: 'Limited Run of 144 Units · Dual-Rail Settlement',
    headline: 'Tactile Goods With Verifiable Provenance.',
    subhead:
      'Zero synthetic filler, water-based industrial DTF prints, and a permanent digital companion built into every hem. Pay with Apple Pay, card, or Polygon USDC via redfeatherdynasty.nft.',
    primaryCta: 'Build Your Field Kit',
    secondaryCta: 'View Copy & Specs',
  },
];

export const PRODUCTS: ProductItem[] = [
  {
    id: 'first-144-monograph',
    sku: 'RFD-L2-144',
    name: 'The First 144: Practical Sovereignty Field Guide',
    layerLabel: 'Layer 2 Digital + Print',
    layer: 'layer2',
    priceUsd: 44,
    compareAtUsd: 64,
    materialSpec: 'EPUB + PDF Instant Download · Hardcover Optional',
    bundlePerk: 'Includes 20% holder credit toward any Layer 3 DTF garment',
    shortDescription:
      'A 144-lesson manual on self-reliant craftsmanship, ecological land stewardship, tool care, and resilient daily operating habits.',
    image: '/src/assets/images/product_first_144_book_1794714301296.jpg',
    tagStatus: 'Instant Delivery',
  },
  {
    id: 'dynasty-crimson-hoodie',
    sku: 'RFD-L3-HD01',
    name: 'Dynasty Heavyweight DTF Hoodie — Obsidian Crest',
    layerLabel: 'Layer 3 Phygital Apparel',
    layer: 'layer3',
    priceUsd: 144,
    materialSpec: '480gsm Organic Fleece · Water-Based DTF',
    bundlePerk: 'Sewn-in tag unlocks The First 144 e-book at tag.redfeatherdynasty.com',
    shortDescription:
      'Double-lined hood, cross-grain side panels, and wash-tested crimson feather DTF crest cured for 50+ industrial wash cycles.',
    image: '/src/assets/images/product_crimson_hoodie_1794714303971.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tagStatus: 'Run of 144',
  },
  {
    id: 'steward-utility-overshirt',
    sku: 'RFD-L3-OS02',
    name: 'Steward Utility Twill Overshirt — Cedar Olive',
    layerLabel: 'Layer 3 Phygital Apparel',
    layer: 'layer3',
    priceUsd: 128,
    materialSpec: '360gsm Brushed Twill · Reinforced Cuff Stitch',
    bundlePerk: 'Sewn-in tag unlocks The First 144 + audio field notes',
    shortDescription:
      'Structured workshop overshirt with twin bellow chest pockets, corozo nut buttons, and low-impact DTF backplate insignia.',
    image: '/src/assets/images/product_steward_overshirt_1794714302112.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tagStatus: 'In Stock',
  },
  {
    id: 'sovereign-field-kit',
    sku: 'RFD-BND-01',
    name: 'The Complete Sovereign Field Kit (Bundle)',
    layerLabel: 'Full Layer 2 + 3 Bundle',
    layer: 'bundle',
    priceUsd: 268,
    compareAtUsd: 316,
    materialSpec: 'Hoodie + Overshirt + The First 144 Monograph',
    bundlePerk: 'Save $48 immediately + priority batch numbering on redfeatherdynasty.nft',
    shortDescription:
      'Our flagship conversion set uniting both heavyweight DTF garments with the complete digital and hardcover edition of The First 144.',
    image: '/src/assets/images/product_field_kit_bundle_1794714302465.jpg',
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tagStatus: 'Best Value · Save $48',
  },
];

export interface OrderBumpOffer {
  id: string;
  sku: string;
  title: string;
  pitch: string;
  priceUsd: number;
  regularPriceUsd: number;
  triggerRule: string;
}

export const ORDER_BUMPS: Record<'needs_book' | 'needs_apparel' | 'high_aov', OrderBumpOffer> = {
  needs_book: {
    id: 'bump-first-144-digital',
    sku: 'RFD-BUMP-L2',
    title: 'Add "The First 144" Annotated Audio & Field Companion',
    pitch:
      'Your garment already includes the core guide via tag.redfeatherdynasty.com—add the unabridged 6-hour studio audio edition and printable workshop checklists right now for $19 (normally $44).',
    priceUsd: 19,
    regularPriceUsd: 44,
    triggerRule: 'Cart contains Layer 3 Apparel without standalone Layer 2 Companion',
  },
  needs_apparel: {
    id: 'bump-dtf-field-tee',
    sku: 'RFD-BUMP-TEE',
    title: 'Add Limited-Run 280gsm DTF Field Tee (25% Holder Discount)',
    pitch:
      'Because The First 144 is in your bag, unlock our organic combed cotton Field Tee with embedded tag.redfeatherdynasty.com provenance for $48 instead of $64.',
    priceUsd: 48,
    regularPriceUsd: 64,
    triggerRule: 'Cart contains The First 144 Monograph without Layer 3 Apparel',
  },
  high_aov: {
    id: 'bump-canvas-tote',
    sku: 'RFD-BUMP-TOTE',
    title: 'Add 18oz Waxed Canvas Workshop Tote (DTF Crest)',
    pitch:
      'Protect your monograph and field tools in heavy-duty organic duck canvas. Ships free inside your existing package for $28 (normally $42).',
    priceUsd: 28,
    regularPriceUsd: 42,
    triggerRule: 'Cart subtotal >= $150 with bundle or multi-item order',
  },
};

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-dtf-durability',
    category: 'Craftsmanship',
    question: 'How durable are the Direct-to-Film (DTF) graphics after repeated washing?',
    answer:
      'We cure water-based pigment inks onto 480gsm organic fleece and 360gsm twill using high-pressure dual-stage heat bonding. Every production batch is tested across 50+ cold wash cycles without cracking, peeling, or stiffening. Wash inside-out on gentle and hang dry to preserve the cotton fibers for decades.',
  },
  {
    id: 'faq-no-wallet',
    category: 'Phygital Access',
    question: 'Do I need a crypto wallet to read The First 144 or use tag.redfeatherdynasty.com?',
    answer:
      'No. Every garment tag links directly to tag.redfeatherdynasty.com where you can unlock your digital field guide and download files using your email and order number in under 30 seconds. Connecting a Polygon wallet linked to redfeatherdynasty.nft is completely optional for buyers who want an on-chain provenance receipt.',
  },
  {
    id: 'faq-usdc-settlement',
    category: 'Dual-Rail Checkout',
    question: 'Why offer Polygon USDC checkout alongside Visa, Mastercard, and Apple Pay?',
    answer:
      'Standard cards and Apple Pay remain our primary checkout for speed and familiarity. For digital-first buyers, settling directly in USDC on Polygon eliminates card processing friction—allowing CCR LLC to pass back a 5% ecological packaging & instant-unlock credit plus a permanent digital provenance receipt tied to redfeatherdynasty.nft.',
  },
  {
    id: 'faq-book-loop',
    category: 'Phygital Bundling',
    question: 'If I buy The First 144 e-book first, do I still get bundle pricing on apparel?',
    answer:
      'Yes. Your e-book receipt includes a private single-use holder code that takes 20% off any limited-run DTF hoodie or overshirt at redfeatherdynasty.com, ensuring you never pay double when stepping from the reading desk into the workshop.',
  },
  {
    id: 'faq-stewardship',
    category: 'Materials & Scope',
    question: 'What does CCR LLC mean by practical sovereignty education and ecological stewardship?',
    answer:
      'Our publications and physical goods focus on tangible, everyday independence: repairing rather than discarding garments, sourcing heavyweight organic fibers dyed without harsh solvents, and practicing durable craft, land care, and resilient household planning.',
  },
];
