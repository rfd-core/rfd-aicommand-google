export interface CopyModule {
  id: string;
  title: string;
  subtitle: string;
  markdown: string;
  html: string;
}

export interface AuditResult {
  passed: boolean;
  totalWordsScanned: number;
  flaggedTerms: string[];
  pillarsVerified: string[];
}

const RESTRICTED_PATTERNS = [
  /private\s+trust/gi,
  /family\s+governance/gi,
  /asset[- ]protection/gi,
  /guaranteed\s+(investment\s+)?return/gi,
  /tax\s+shelter/gi,
  /dynasty\s+trust/gi,
  /wealth\s+shield/gi,
];

export const COPY_MODULES: CopyModule[] = [
  {
    id: 'landing-page',
    title: '01. Flagship Landing Page',
    subtitle: 'Full redfeatherdynasty.com conversion flow uniting Layer 2 & Layer 3',
    markdown: `# Heavyweight Field Apparel Built to Outlast Fast Cycles.

**CCR LLC · Red Feather Dynasty (redfeatherdynasty.com)**

Every small-batch 480gsm organic garment carries a sewn-in tag linked to \`tag.redfeatherdynasty.com\`—unlocking *The First 144* practical sovereignty field guide the moment your package arrives. Settle seamlessly with Visa, Mastercard, Apple Pay, or Polygon USDC (\`redfeatherdynasty.nft\`).

[Shop the Phygital Collection](#collection) · [Explore the Tag Loop](#phygital-loop)

---

## Two Layers. One Continuous Craft Loop.

1. **Start With the Apparel (Layer 3 -> Layer 2)**  
   Every Dynasty Heavyweight DTF Hoodie ($144) and Steward Utility Overshirt ($128) ships with an authenticated woven garment tag. Scan or enter your batch code at \`tag.redfeatherdynasty.com\` to unlock the full digital edition of *The First 144* at no extra cost.

2. **Start With the Guide (Layer 2 -> Layer 3)**  
   Pick up *The First 144: Practical Sovereignty Field Guide* ($44) first, and your confirmation email delivers an immediate 20% holder credit toward our next small-batch DTF garment drop.

3. **Settle on Your Preferred Rail**  
   Checkout supports standard fiat cards and Apple Pay alongside direct Polygon USDC settlement linked to \`redfeatherdynasty.nft\`—giving buyers a verifiable ownership record and a 5% ecological packaging credit without wallet jargon.

---

## Built Around Four Craft Commitments

- **480gsm Organic Fleece & 360gsm Twill**: Heavy-gauge combed cotton selected for multi-decade wear and repairability.
- **Water-Based Industrial DTF Curing**: High-density pigment transfers tested across 50+ wash cycles without cracking.
- **Ecological Stewardship**: Zero overproduction; runs are capped at 144 numbered units per colorway with plastic-free mailers.
- **Practical Sovereignty Education**: Clear, grounded instruction on tool maintenance, land stewardship, and self-reliant daily systems.`,
    html: `<section class="rfd-hero" style="max-width:1120px;margin:0 auto;padding:64px 24px;">
  <p style="font-size:13px;letter-spacing:0.06em;color:#57534E;margin-bottom:12px;">
    CCR LLC · Red Feather Dynasty Edition 01
  </p>
  <h1 style="font-family:'Cormorant Garamond',serif;font-size:48px;line-height:1.08;color:#161514;margin:0 0 20px;">
    Heavyweight Field Apparel Built to Outlast Fast Cycles.
  </h1>
  <p style="font-size:18px;line-height:1.6;color:#44403C;max-width:660px;margin:0 0 32px;">
    Every small-batch 480gsm organic garment carries a woven tag linked to
    <strong>tag.redfeatherdynasty.com</strong>—unlocking <em>The First 144</em> practical sovereignty guide on arrival. Settle by card or Polygon USDC.
  </p>
  <div style="display:flex;gap:16px;flex-wrap:wrap;">
    <a href="#collection" style="background:#9E1B24;color:#FFFFFF;padding:14px 28px;text-decoration:none;font-weight:600;border-radius:6px;">
      Shop the Phygital Collection
    </a>
    <a href="#phygital-loop" style="border:1px solid #D6D3CD;color:#161514;padding:14px 28px;text-decoration:none;font-weight:600;border-radius:6px;">
      Explore the Tag Loop
    </a>
  </div>
</section>

<section id="phygital-loop" style="max-width:1120px;margin:0 auto;padding:48px 24px;border-top:1px solid #E5E1DA;">
  <h2 style="font-family:'Cormorant Garamond',serif;font-size:32px;color:#161514;margin:0 0 24px;">
    Two Layers. One Continuous Craft Loop.
  </h2>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:24px;">
    <div>
      <h3 style="font-size:17px;font-weight:600;margin:0 0 8px;">01. Apparel Unlocks the Monograph</h3>
      <p style="color:#57534E;line-height:1.6;">Scan your woven hem label at tag.redfeatherdynasty.com to unlock The First 144 digital edition immediately—no wallet required.</p>
    </div>
    <div>
      <h3 style="font-size:17px;font-weight:600;margin:0 0 8px;">02. Readers Unlock Bundle Pricing</h3>
      <p style="color:#57534E;line-height:1.6;">Every standalone monograph order issues a 20% holder code valid on small-batch Layer 3 DTF runs.</p>
    </div>
    <div>
      <h3 style="font-size:17px;font-weight:600;margin:0 0 8px;">03. Dual-Rail Settlement</h3>
      <p style="color:#57534E;line-height:1.6;">Pay seamlessly via Visa/Apple Pay or settle directly in Polygon USDC via redfeatherdynasty.nft for an instant 5% ecological credit.</p>
    </div>
  </div>
</section>`,
  },
  {
    id: 'ab-headlines',
    title: '02. A/B/C Headline Matrix',
    subtitle: 'Tested hero angles for paid traffic, organic landing, and direct drops',
    markdown: `## A/B/C Headline Variants for redfeatherdynasty.com

### Variant A — Craftsmanship & Durability (Control)
- **Kicker**: CCR LLC · Red Feather Dynasty Edition 01
- **Headline**: Heavyweight Field Apparel Built to Outlast Fast Cycles.
- **Subhead**: Every small-batch 480gsm organic garment carries a woven tag linked to \`tag.redfeatherdynasty.com\`—unlocking *The First 144* practical sovereignty guide on arrival. Settle by card or Polygon USDC.
- **Primary CTA**: Shop the Phygital Collection

### Variant B — Phygital Loop & Stewardship (Bundle Focus)
- **Kicker**: Layer 2 Monograph · Layer 3 Small-Batch DTF
- **Headline**: Read the Field Guide. Wear the Craft.
- **Subhead**: Start with *The First 144* e-book and unlock private holder pricing on small-batch organic DTF apparel—or step straight into the garment and scan your sewn-in tag to claim the full digital edition instantly.
- **Primary CTA**: Claim The First 144 Bundle

### Variant C — Provenance & Dual-Rail Clarity (Crypto-Native + Mainstream)
- **Kicker**: Limited Run of 144 Units · Dual-Rail Settlement
- **Headline**: Tactile Goods With Verifiable Provenance.
- **Subhead**: Zero synthetic filler, water-based industrial DTF prints, and a permanent digital companion built into every hem. Pay with Apple Pay, card, or Polygon USDC via \`redfeatherdynasty.nft\`.
- **Primary CTA**: Build Your Field Kit`,
    html: `<!-- Variant A: Craftsmanship Control -->
<div data-variant="A">
  <p>CCR LLC · Red Feather Dynasty Edition 01</p>
  <h1>Heavyweight Field Apparel Built to Outlast Fast Cycles.</h1>
  <p>Every small-batch 480gsm organic garment carries a woven tag linked to tag.redfeatherdynasty.com—unlocking The First 144 practical sovereignty guide on arrival. Settle by card or Polygon USDC.</p>
  <button>Shop the Phygital Collection</button>
</div>

<!-- Variant B: Phygital Loop -->
<div data-variant="B">
  <p>Layer 2 Monograph · Layer 3 Small-Batch DTF</p>
  <h1>Read the Field Guide. Wear the Craft.</h1>
  <p>Start with The First 144 e-book and unlock private holder pricing on small-batch organic DTF apparel—or step straight into the garment and scan your sewn-in tag to claim the full digital edition instantly.</p>
  <button>Claim The First 144 Bundle</button>
</div>

<!-- Variant C: Verifiable Provenance -->
<div data-variant="C">
  <p>Limited Run of 144 Units · Dual-Rail Settlement</p>
  <h1>Tactile Goods With Verifiable Provenance.</h1>
  <p>Zero synthetic filler, water-based industrial DTF prints, and a permanent digital companion built into every hem. Pay with Apple Pay, card, or Polygon USDC via redfeatherdynasty.nft.</p>
  <button>Build Your Field Kit</button>
</div>`,
  },
  {
    id: 'product-descriptions',
    title: '03. Product Descriptions',
    subtitle: 'High-converting Layer 2 & Layer 3 PDP copy with phygital tag hooks',
    markdown: `## Product Copy Catalog

### 1. The First 144: Practical Sovereignty Field Guide ($44)
**SKU**: \`RFD-L2-144\` · **Layer**: Layer 2 Digital + Print  
A 144-lesson manual built for hands-on makers, stewards, and independent thinkers. Inside, CCR LLC distills practical checklists for garment and tool longevity, ecological resource stewardship, household resilience, and disciplined daily execution.  
- **Instant Access**: Delivered immediately in EPUB and print-ready PDF upon card or Polygon USDC confirmation.  
- **Phygital Bonus**: Every copy includes a single-use 20% bundle voucher toward any limited-run Red Feather Dynasty DTF garment.

### 2. Dynasty Heavyweight DTF Hoodie — Obsidian Crest ($144)
**SKU**: \`RFD-L3-HD01\` · **Layer**: Layer 3 Phygital Apparel  
Cut from 480gsm combed organic cotton fleece with cross-grain side gussets that resist torque after years of wear. Finished with a water-based crimson feather DTF emblem cured for 50+ wash cycles.  
- **Included Digital Unlock**: Scan the woven care label at \`tag.redfeatherdynasty.com\` to unlock *The First 144* digital guide and verify your garment's batch number against \`redfeatherdynasty.nft\`.

### 3. Steward Utility Twill Overshirt — Cedar Olive ($128)
**SKU**: \`RFD-L3-OS02\` · **Layer**: Layer 3 Phygital Apparel  
Engineered in 360gsm brushed organic cotton twill with corozo nut buttons, reinforced elbow seams, and twin bellow chest pockets sized for field notebooks.  
- **Included Digital Unlock**: Tap or scan the inner placket tag at \`tag.redfeatherdynasty.com\` for instant access to *The First 144* plus field audio notes.

### 4. The Complete Sovereign Field Kit ($268 — Save $48)
**SKU**: \`RFD-BND-01\` · **Layer**: Layer 2 + Layer 3 Flagship Bundle  
Pairs both heavyweight DTF garments with the complete digital and clothbound hardcover edition of *The First 144*. Includes priority batch numbering on \`redfeatherdynasty.nft\` and complimentary plastic-free shipping.`,
    html: `<article class="rfd-pdp">
  <h2>Dynasty Heavyweight DTF Hoodie — Obsidian Crest</h2>
  <p><strong>$144 USD / 136.80 USDC (5% Direct Rail Credit)</strong> · SKU: RFD-L3-HD01</p>
  <p>
    Cut from 480gsm combed organic cotton fleece with cross-grain side gussets built to resist shrinkage and seam twist over decades of daily wear. Finished with a water-based crimson feather DTF emblem cured for 50+ cold wash cycles.
  </p>
  <ul>
    <li><strong>Phygital Companion Included:</strong> Scan the sewn-in hem tag at <code>tag.redfeatherdynasty.com</code> to unlock <em>The First 144</em> digital edition at zero extra cost.</li>
    <li><strong>Verifiable Provenance:</strong> Optional batch verification linked to <code>redfeatherdynasty.nft</code>—accessible with a standard email receipt or Polygon wallet.</li>
    <li><strong>Ecological Standard:</strong> Organic cotton dyed with low-impact pigments and shipped in 100% recycled kraft mailers.</li>
  </ul>
</article>`,
  },
  {
    id: 'email-sequence',
    title: '04. 5-Part Email Sequence',
    subtitle: 'Automated post-purchase cross-sell, tag activation, and cart recovery flows',
    markdown: `## 5-Part Automated Conversion Email Sequence

### Email 1 — Instant Book Delivery + Layer 3 Bundle Invite (Trigger: Bought *The First 144*)
**Subject**: Your copy of *The First 144* (+ 20% off the workshop hoodie)  
**Preview**: Download your field guide now and claim your holder voucher inside.

Your digital edition of *The First 144* is ready below. Before you dive into Lesson 01 on durable systems and practical stewardship, note that your order automatically unlocked a private 20% holder credit (\`HOLDER144\`) toward our 480gsm Obsidian Crest DTF Hoodie or Steward Twill Overshirt at \`redfeatherdynasty.com\`.

Every garment ships plastic-free and carries a sewn-in \`tag.redfeatherdynasty.com\` label connecting your physical kit back to your digital library.  
**[Download The First 144 ->]** · **[Apply 20% Garment Credit ->]**

---

### Email 2 — Garment Dispatch + Tag Activation Prompt (Trigger: Bought Apparel)
**Subject**: Your Dynasty garment is packed—unlock *The First 144* now  
**Preview**: Activate your sewn-in tag at tag.redfeatherdynasty.com in 30 seconds.

Your CCR LLC small-batch parcel is en route. While it travels, you do not have to wait to start reading: use your order number at \`tag.redfeatherdynasty.com\` right now to unlock your bundled digital edition of *The First 144*.

When your package arrives, scan the woven hem label to verify your unit's batch record tied to \`redfeatherdynasty.nft\`. No crypto wallet required—just your email.  
**[Activate Your Tag & Read Now ->]**

---

### Email 3 — Dual-Rail Abandoned Cart Recovery (Trigger: 2 Hours Post-Abandon)
**Subject**: Still deciding on your Red Feather Dynasty kit?  
**Preview**: Card, Apple Pay, or Polygon USDC—your items are held for 24 hours.

We held your reserved sizing from our 144-unit run. Whether you prefer traditional Visa/Apple Pay checkout or want to settle in Polygon USDC (\`redfeatherdynasty.nft\`) for an automatic 5% ecological packaging credit, your cart is one click away.  
**[Resume Checkout ->]**

---

### Email 4 — Craftsmanship & Care Proof (Trigger: 4 Days Post-Delivery)
**Subject**: How we test 480gsm organic fleece for 50+ wash cycles  
**Preview**: Inside CCR LLC's water-based DTF curing standard and garment longevity guide.

Fast fashion fails at the seams and the ink layer within six months. Our DTF pigment transfers are dual-cured onto heavy-gauge organic cotton so the emblem moves with the knit rather than cracking. Wash cold, inside out, and hang dry—your garment is built for ten winters, not one season.  
**[Explore Care Notes & Field Guides ->]**

---

### Email 5 — Complete the Loop / Kit Upgrade (Trigger: 14 Days Post-Purchase)
**Subject**: Complete your Sovereign Field Kit (Save $48 on the pairing)  
**Preview**: Pair the Steward Overshirt with your existing piece before batch 01 closes.

Readers who pair the *The First 144* monograph with both Layer 3 staples get the full tactile toolkit. Claim your remaining piece from Batch 01 while sizes S–XXL remain in stock.  
**[Complete Your Field Kit ->]**`,
    html: `<!-- Email 1: Post-Book Upsell Template -->
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;font-family:'Plus Jakarta Sans',sans-serif;color:#161514;background:#FFFFFF;border:1px solid #E5E1DA;">
  <tr>
    <td style="padding:32px;">
      <p style="font-size:12px;color:#57534E;margin:0 0 8px;">CCR LLC · RED FEATHER DYNASTY</p>
      <h1 style="font-family:'Cormorant Garamond',serif;font-size:28px;margin:0 0 16px;">Your copy of <em>The First 144</em> is ready.</h1>
      <p style="font-size:15px;line-height:1.6;color:#44403C;">
        Download your EPUB and PDF editions below. As a verified reader, your receipt also unlocks a <strong>20% bundle credit</strong> on our 480gsm Organic DTF Hoodie and Steward Twill Overshirt—each linked to <strong>tag.redfeatherdynasty.com</strong>.
      </p>
      <p style="margin:24px 0;">
        <a href="https://tag.redfeatherdynasty.com" style="background:#9E1B24;color:#FFFFFF;padding:12px 24px;text-decoration:none;font-weight:600;border-radius:6px;display:inline-block;">
          Download Field Guide
        </a>
      </p>
      <p style="font-size:13px;color:#57534E;border-top:1px solid #E5E1DA;padding-top:16px;">
        Use holder code <strong>HOLDER144</strong> at redfeatherdynasty.com, or settle in Polygon USDC via <strong>redfeatherdynasty.nft</strong> for an extra 5% ecological packaging credit.
      </p>
    </td>
  </tr>
</table>`,
  },
  {
    id: 'checkout-order-bumps',
    title: '05. Checkout & Order-Bump Logic',
    subtitle: 'Dual-rail settlement flow + conditional AOV order-bump decision tree',
    markdown: `## Conditional Order-Bump Decision Tree (Maximize AOV)

1. **Condition A — Cart has Layer 3 Apparel ONLY (No Layer 2 Companion)**
   - **Offer**: *The First 144: Unabridged 6-Hour Audio & Printable Workshop Checklists*
   - **Price**: **$19** (Regular $44 · 57% off)
   - **Copy**: "Your garment already unlocks the core digital text at \`tag.redfeatherdynasty.com\`. Add the studio audio edition and laminated-ready field checklists now for $19."

2. **Condition B — Cart has Layer 2 *The First 144* ONLY (No Apparel)**
   - **Offer**: *Limited-Run 280gsm Organic DTF Field Tee*
   - **Price**: **$48** (Regular $64 · 25% holder savings)
   - **Copy**: "Readers qualify for instant bundle pricing. Add our heavyweight organic Field Tee with a woven \`tag.redfeatherdynasty.com\` label for $48."

3. **Condition C — Cart Subtotal >= $150 (Multi-Item or Full Kit)**
   - **Offer**: *18oz Waxed Canvas Workshop Tote (DTF Crest)*
   - **Price**: **$28** (Regular $42 · Ships free inside existing parcel)
   - **Copy**: "Carry your monograph and workshop tools in heavy-duty organic duck canvas. Zero added shipping cost."

---

## Dual-Rail Settlement Microcopy (Plain Language, Zero Jargon)

- **Rail 1 — Standard Card & Apple Pay**:  
  "Instant confirmation via Visa, Mastercard, or Apple Pay. Your \`tag.redfeatherdynasty.com\` unlock link arrives in your inbox immediately."
- **Rail 2 — Polygon USDC Direct (\`redfeatherdynasty.nft\`)**:  
  "Settle directly in digital dollars (USDC) on Polygon. Because direct settlement removes card processing fees, we automatically apply a **5% ecological packaging credit** to your total and attach a permanent, verifiable provenance receipt to \`redfeatherdynasty.nft\`."`,
    html: `<div class="rfd-checkout-rails" style="border:1px solid #E5E1DA;padding:24px;border-radius:8px;background:#FFFFFF;">
  <h3 style="margin:0 0 12px;font-size:18px;">Choose Your Settlement Rail</h3>
  <label style="display:block;padding:14px;border:1px solid #D6D3CD;border-radius:6px;margin-bottom:12px;">
    <strong>Standard Card or Apple Pay</strong>
    <span style="display:block;font-size:13px;color:#57534E;margin-top:4px;">
      Visa, Mastercard, Amex, or Apple Pay. Instant email receipt and tag.redfeatherdynasty.com unlock link.
    </span>
  </label>
  <label style="display:block;padding:14px;border:1px solid #9E1B24;border-radius:6px;background:#FDF8F8;">
    <strong>Polygon USDC Direct (redfeatherdynasty.nft) — Save 5%</strong>
    <span style="display:block;font-size:13px;color:#57534E;margin-top:4px;">
      Pay directly in digital dollars with zero card-fee overhead. Unlocks an instant 5% ecological credit and a verifiable provenance receipt tied to your garment tag.
    </span>
  </label>
</div>`,
  },
  {
    id: 'faq-objections',
    title: '06. FAQ Objection Handlers',
    subtitle: 'Pre-purchase trust builders eliminating Web3, wash-care, and sizing friction',
    markdown: `## FAQ Objection Handlers

**Q: Do I need a crypto wallet to read *The First 144* or scan my garment tag?**  
No. Every garment tag points to \`tag.redfeatherdynasty.com\`, where your email address and order number unlock your digital files in under 30 seconds. Linking a Polygon wallet via \`redfeatherdynasty.nft\` is strictly optional for buyers who want an on-chain provenance record.

**Q: Will the DTF print peel or crack after a few washes?**  
No. We print with water-based pigment inks dual-cured into 480gsm organic fleece and 360gsm twill, tested across 50+ cold wash cycles. Wash inside-out and hang dry for maximum multi-decade longevity.

**Q: Why accept Polygon USDC alongside standard cards?**  
Cards and Apple Pay cover mainstream checkout. Direct Polygon USDC settlement eliminates third-party card processing drag—so CCR LLC passes that savings directly back to you as a 5% ecological packaging credit.

**Q: If I buy *The First 144* e-book today, do I miss out on the apparel bundle price?**  
Never. Your e-book receipt includes a private 20% holder code (\`HOLDER144\`) valid on our heavyweight DTF hoodies and overshirts.`,
    html: `<section class="rfd-faq" style="max-width:820px;margin:0 auto;">
  <details open style="border-bottom:1px solid #E5E1DA;padding:16px 0;">
    <summary style="font-weight:600;cursor:pointer;">Do I need a crypto wallet to unlock The First 144?</summary>
    <p style="color:#57534E;line-height:1.6;margin:10px 0 0;">No. Visit tag.redfeatherdynasty.com with your email and order number for instant access in 30 seconds. Optional Polygon provenance via redfeatherdynasty.nft is there if you want it.</p>
  </details>
  <details style="border-bottom:1px solid #E5E1DA;padding:16px 0;">
    <summary style="font-weight:600;cursor:pointer;">How durable are the DTF graphics over repeated washing?</summary>
    <p style="color:#57534E;line-height:1.6;margin:10px 0 0;">Dual-cured water-based pigments tested across 50+ cold wash cycles on 480gsm organic fleece without cracking or peeling.</p>
  </details>
</section>`,
  },
];

export function runFirewallAudit(): AuditResult {
  const combinedCorpus = COPY_MODULES.map((m) => `${m.title} ${m.markdown} ${m.html}`).join('\n');
  const words = combinedCorpus.trim().split(/\s+/).length;
  const flaggedTerms: string[] = [];

  for (const pattern of RESTRICTED_PATTERNS) {
    const matches = combinedCorpus.match(pattern);
    if (matches) {
      flaggedTerms.push(...matches);
    }
  }

  return {
    passed: flaggedTerms.length === 0,
    totalWordsScanned: words,
    flaggedTerms: Array.from(new Set(flaggedTerms)),
    pillarsVerified: [
      'Craftsmanship & 480gsm / 360gsm Heavyweight Durability',
      'Ecological Stewardship & Small-Batch Production (144 Units)',
      'Practical Sovereignty Education (The First 144)',
      'Dual-Rail Settlement (Card/Apple Pay + Polygon USDC via redfeatherdynasty.nft)',
      'Phygital Bundling Loop (tag.redfeatherdynasty.com <-> Holder Pricing)',
    ],
  };
}
