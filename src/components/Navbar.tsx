import { ShoppingBag } from 'lucide-react';

export type ActiveView = 'storefront' | 'vault' | 'console';

interface NavbarProps {
  activeView: ActiveView;
  onNavigateView: (view: ActiveView, sectionId?: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function Navbar({
  activeView,
  onNavigateView,
  cartCount,
  onOpenCart,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#F7F5F2]/95 backdrop-blur-sm border-b border-[#E5E1DA]">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateView('storefront', 'top');
          }}
          className="font-serif text-2xl font-semibold tracking-tight text-[#161514] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] rounded-sm"
        >
          Red Feather Dynasty
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
        >
          <button
            type="button"
            onClick={() => onNavigateView('storefront', 'collection')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] ${
              activeView === 'storefront'
                ? 'text-[#161514] border-[#9E1B24]'
                : 'border-transparent hover:text-[#161514] hover:border-[#D6D3CD]'
            }`}
          >
            Collection
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('storefront', 'phygital-loop')}
            className="py-1 border-b-2 border-transparent hover:text-[#161514] hover:border-[#D6D3CD] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24]"
          >
            Phygital Loop
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('vault')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] ${
              activeView === 'vault'
                ? 'text-[#161514] border-[#9E1B24]'
                : 'border-transparent hover:text-[#161514] hover:border-[#D6D3CD]'
            }`}
          >
            Copy Vault
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('console')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] ${
              activeView === 'console'
                ? 'text-[#161514] border-[#9E1B24]'
                : 'border-transparent hover:text-[#161514] hover:border-[#D6D3CD]'
            }`}
          >
            Command Console
          </button>
          <button
            type="button"
            onClick={() => onNavigateView('storefront', 'faq')}
            className="py-1 border-b-2 border-transparent hover:text-[#161514] hover:border-[#D6D3CD] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24]"
          >
            FAQ
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#9E1B24] hover:bg-[#84151D] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E1B24] focus-visible:ring-offset-2"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Bag</span>
            <span className="font-mono text-xs tabular-nums">({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile quick navigation strip (only shown below md, strictly compact) */}
      <div className="md:hidden border-t border-[#E5E1DA] px-6 py-2 flex items-center justify-between gap-4 text-xs font-medium text-[#57534E] overflow-x-auto">
        <button
          type="button"
          onClick={() => onNavigateView('storefront', 'collection')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'storefront' ? 'text-[#9E1B24] font-semibold' : ''}`}
        >
          Collection
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('storefront', 'phygital-loop')}
          className="whitespace-nowrap shrink-0"
        >
          Phygital Loop
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('vault')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'vault' ? 'text-[#9E1B24] font-semibold' : ''}`}
        >
          Copy Vault
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('console')}
          className={`whitespace-nowrap shrink-0 ${activeView === 'console' ? 'text-[#9E1B24] font-semibold' : ''}`}
        >
          Command Console
        </button>
        <button
          type="button"
          onClick={() => onNavigateView('storefront', 'faq')}
          className="whitespace-nowrap shrink-0"
        >
          FAQ
        </button>
      </div>
    </header>
  );
}
