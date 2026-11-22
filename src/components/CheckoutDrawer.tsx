import { useState, FormEvent } from 'react';
import { X, Plus, Minus, Trash2, CheckCircle2, CreditCard, Coins, ShieldCheck } from 'lucide-react';
import { ORDER_BUMPS, OrderBumpOffer, ProductLayer } from '../data/catalog';

export interface CartItem {
  id: string;
  sku: string;
  name: string;
  layer: ProductLayer;
  priceUsd: number;
  size?: string;
  quantity: number;
  image?: string;
  isBump?: boolean;
}

export type SettlementRail = 'fiat' | 'usdc';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, size: string | undefined, delta: number) => void;
  onRemoveItem: (id: string, size: string | undefined) => void;
  onAddBump: (bump: OrderBumpOffer) => void;
  onClearCart: () => void;
}

export function CheckoutDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onAddBump,
  onClearCart,
}: CheckoutDrawerProps) {
  const [rail, setRail] = useState<SettlementRail>('fiat');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [walletOrCity, setWalletOrCity] = useState('');
  const [formError, setFormError] = useState('');
  const [orderConfirmation, setOrderConfirmation] = useState<{
    orderNumber: string;
    rail: SettlementRail;
    finalTotal: number;
    tagCode: string;
    email: string;
  } | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.priceUsd * item.quantity, 0);
  const usdcDiscount = rail === 'usdc' ? Number((subtotal * 0.05).toFixed(2)) : 0;
  const finalTotal = Number((subtotal - usdcDiscount).toFixed(2));

  // Evaluate conditional Order-Bump Logic
  const hasApparel = items.some((i) => i.layer === 'layer3' || i.layer === 'bundle');
  const hasBook = items.some((i) => i.layer === 'layer2' || i.layer === 'bundle');
  const hasBumpAlready = items.some((i) => i.isBump);

  let activeBump: OrderBumpOffer | null = null;
  if (items.length > 0 && !hasBumpAlready) {
    if (hasApparel && !hasBook) {
      activeBump = ORDER_BUMPS.needs_book;
    } else if (hasBook && !hasApparel) {
      activeBump = ORDER_BUMPS.needs_apparel;
    } else if (subtotal >= 150) {
      activeBump = ORDER_BUMPS.high_aov;
    }
  }

  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address for your tag.redfeatherdynasty.com unlock link.');
      return;
    }
    if (!fullName.trim()) {
      setFormError('Please enter your recipient name for dispatch and provenance records.');
      return;
    }
    if (!walletOrCity.trim()) {
      setFormError(
        rail === 'usdc'
          ? 'Please enter your Polygon wallet address or ENS (optional fallback: shipping city).'
          : 'Please enter your shipping city and postal code.'
      );
      return;
    }

    setFormError('');
    const orderNum = `RFD-${Math.floor(1440 + Math.random() * 850)}`;
    const tagCode = `TAG-144-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    setOrderConfirmation({
      orderNumber: orderNum,
      rail,
      finalTotal,
      tagCode,
      email: trimmedEmail,
    });
    onClearCart();
  };

  const resetDrawer = () => {
    setOrderConfirmation(null);
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Phygital Bag and Dual-Rail Checkout"
    >
      <div className="w-full max-w-lg bg-[#FFFFFF] h-full flex flex-col border-l border-[#E5E1DA] shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-[#E5E1DA] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#161514]">
              {orderConfirmation ? 'Order Confirmed' : 'Your Field Bag'}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              CCR LLC · Dual-Rail Fiat &amp; Polygon USDC Checkout
            </p>
          </div>
          <button
            type="button"
            onClick={resetDrawer}
            aria-label="Close bag drawer"
            className="p-2 text-[#57534E] hover:text-[#161514] rounded-md border border-transparent hover:border-[#E5E1DA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {orderConfirmation ? (
            <div className="space-y-6">
              <div className="p-5 bg-[#F7F5F2] border border-[#E5E1DA] rounded-lg space-y-3">
                <div className="flex items-center gap-2.5 text-[#166534] font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Order #{orderConfirmation.orderNumber} Confirmed — Preparing Dispatch</span>
                </div>
                <p className="text-sm text-[#44403C] leading-relaxed">
                  Your receipt and instant access credentials have been dispatched to{' '}
                  <span className="font-semibold text-[#161514]">{orderConfirmation.email}</span>.
                </p>
                <div className="pt-3 border-t border-[#E5E1DA] grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[#57534E] block">Settlement Rail</span>
                    <span className="font-semibold text-[#161514]">
                      {orderConfirmation.rail === 'usdc'
                        ? 'Polygon USDC (redfeatherdynasty.nft)'
                        : 'Standard Card / Apple Pay'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#57534E] block">Total Settled</span>
                    <span className="font-mono font-semibold text-[#161514] tabular-nums">
                      {orderConfirmation.rail === 'usdc'
                        ? `${orderConfirmation.finalTotal.toFixed(2)} USDC`
                        : `$${orderConfirmation.finalTotal.toFixed(2)} USD`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-5 border border-[#E5E1DA] rounded-lg space-y-2.5">
                <p className="text-xs font-medium text-[#9E1B24]">
                  Instant Phygital Loop Activation
                </p>
                <h3 className="text-base font-semibold text-[#161514]">
                  tag.redfeatherdynasty.com Unlock Ready
                </h3>
                <p className="text-sm text-[#57534E] leading-relaxed">
                  Use your batch activation code below to download <em>The First 144</em> immediately
                  while your physical parcel ships plastic-free from CCR LLC.
                </p>
                <div className="p-3 bg-[#F7F5F2] border border-[#E5E1DA] rounded font-mono text-sm font-medium text-[#161514] flex items-center justify-between">
                  <span>{orderConfirmation.tagCode}</span>
                  <span className="text-xs text-[#57534E]">Active</span>
                </div>
              </div>

              <button
                type="button"
                onClick={resetDrawer}
                className="w-full py-3 px-4 bg-[#161514] hover:bg-[#292524] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-serif text-2xl text-[#161514]">Your field bag is empty.</p>
              <p className="text-sm text-[#57534E] max-w-xs mx-auto leading-relaxed">
                Add <em>The First 144</em> guide or any heavyweight DTF garment to test the order-bump
                logic and dual-rail checkout.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors cursor-pointer"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            <>
              {/* Itemized List */}
              <div className="divide-y divide-[#E5E1DA]">
                {items.map((item) => (
                  <div key={`${item.id}-${item.size || 'std'}`} className="py-4 flex gap-4">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 object-cover rounded border border-[#E5E1DA] shrink-0 bg-[#F7F5F2]"
                      />
                    ) : (
                      <div className="w-20 h-16 rounded border border-[#E5E1DA] shrink-0 bg-[#F7F5F2] flex items-center justify-center text-[11px] font-mono text-[#57534E]">
                        {item.sku}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#161514] leading-snug">
                          {item.name}
                        </h3>
                        <span className="font-mono text-sm font-medium text-[#161514] tabular-nums shrink-0">
                          ${(item.priceUsd * item.quantity).toFixed(0)}
                        </span>
                      </div>
                      <p className="text-xs text-[#57534E] mt-0.5">
                        {item.sku}
                        {item.size ? ` · Size ${item.size}` : ''}
                        {item.isBump ? ' · Order Bump Applied' : ''}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#D6D3CD] rounded-md">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, item.size, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="p-1.5 text-[#57534E] hover:text-[#161514] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono tabular-nums text-[#161514]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, item.size, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="p-1.5 text-[#57534E] hover:text-[#161514] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id, item.size)}
                          className="inline-flex items-center gap-1 text-xs text-[#57534E] hover:text-[#9E1B24] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Conditional Order-Bump Logic Module */}
              {activeBump && (
                <div className="p-4 bg-[#F7F5F2] border border-[#D6D3CD] rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#9E1B24] font-semibold">
                    <span>Recommended Phygital Add-On</span>
                    <span className="font-mono tabular-nums">
                      ${activeBump.priceUsd}{' '}
                      <span className="line-through text-[#78716C]">${activeBump.regularPriceUsd}</span>
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-[#161514]">{activeBump.title}</h4>
                  <p className="text-xs text-[#57534E] leading-relaxed">{activeBump.pitch}</p>
                  <div className="pt-1 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[#78716C] truncate">
                      Rule: {activeBump.triggerRule}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddBump(activeBump)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#161514] hover:bg-[#292524] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Add for ${activeBump.priceUsd}
                    </button>
                  </div>
                </div>
              )}

              {/* Dual-Rail Settlement Selector */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
                  Select Settlement Rail
                </h3>
                <div className="grid grid-cols-1 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRail('fiat')}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      rail === 'fiat'
                        ? 'border-[#161514] bg-[#F7F5F2]'
                        : 'border-[#E5E1DA] bg-white hover:border-[#D6D3CD]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#161514]">
                        <CreditCard className="w-4 h-4 text-[#57534E]" />
                        Standard Card or Apple Pay
                      </span>
                      <span className="font-mono text-xs text-[#57534E] tabular-nums">
                        ${subtotal.toFixed(2)} USD
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                      Instant checkout with Visa, Mastercard, or Apple Pay. Unlock link arrives by
                      email immediately.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRail('usdc')}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      rail === 'usdc'
                        ? 'border-[#9E1B24] bg-[#FDF8F8]'
                        : 'border-[#E5E1DA] bg-white hover:border-[#D6D3CD]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#161514]">
                        <Coins className="w-4 h-4 text-[#9E1B24]" />
                        Polygon USDC Direct (redfeatherdynasty.nft)
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#9E1B24] tabular-nums">
                        Save 5% (-${usdcDiscount.toFixed(2)})
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                      Zero card-processing drag: settle in digital dollars (USDC) on Polygon for an
                      automatic 5% ecological credit and verifiable provenance linked to your tag.
                    </p>
                  </button>
                </div>
              </div>

              {/* Validated Checkout Form */}
              <form onSubmit={handlePlaceOrder} className="space-y-4 pt-2 border-t border-[#E5E1DA]">
                <div className="space-y-3">
                  <div>
                    <label htmlFor="checkout-email" className="block text-xs font-medium text-[#44403C] mb-1">
                      Email (For Instant tag.redfeatherdynasty.com Access)
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-name" className="block text-xs font-medium text-[#44403C] mb-1">
                      Full Name
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Jordan Mercer"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-destination" className="block text-xs font-medium text-[#44403C] mb-1">
                      {rail === 'usdc'
                        ? 'Polygon Address / ENS (for redfeatherdynasty.nft provenance) & City'
                        : 'Shipping City & Postal Code'}
                    </label>
                    <input
                      id="checkout-destination"
                      type="text"
                      value={walletOrCity}
                      onChange={(e) => setWalletOrCity(e.target.value)}
                      placeholder={
                        rail === 'usdc' ? '0x71C...9A4 · Austin, TX 78701' : 'Austin, TX 78701'
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D6D3CD] rounded-md focus:outline-none focus:ring-2 focus:ring-[#9E1B24]"
                    />
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#9E1B24]">
                    {formError}
                  </p>
                )}

                <div className="pt-2 space-y-2 border-t border-[#E5E1DA]">
                  <div className="flex items-center justify-between text-xs text-[#57534E]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">${subtotal.toFixed(2)}</span>
                  </div>
                  {rail === 'usdc' && (
                    <div className="flex items-center justify-between text-xs text-[#166534] font-medium">
                      <span>Polygon USDC Direct Credit (5%)</span>
                      <span className="font-mono tabular-nums">-${usdcDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-[#57534E]">
                    <span>Plastic-Free Dispatch (CCR LLC)</span>
                    <span className="font-mono">Complimentary</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-semibold text-[#161514] pt-2 border-t border-[#E5E1DA]">
                    <span>Total Due</span>
                    <span className="font-mono tabular-nums">
                      {rail === 'usdc'
                        ? `${finalTotal.toFixed(2)} USDC`
                        : `$${finalTotal.toFixed(2)} USD`}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-[#9E1B24] hover:bg-[#84151D] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {rail === 'usdc'
                    ? `Settle ${finalTotal.toFixed(2)} USDC via redfeatherdynasty.nft`
                    : `Complete Card Checkout · $${finalTotal.toFixed(2)}`}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#78716C] text-center">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Instant tag.redfeatherdynasty.com unlock included on every order.</span>
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
