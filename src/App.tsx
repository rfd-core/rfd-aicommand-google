/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Navbar, ActiveView } from './components/Navbar';
import { StorefrontView } from './components/StorefrontView';
import { CopyVaultView } from './components/CopyVaultView';
import { AgentCommandConsole } from './components/AgentCommandConsole';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CheckoutDrawer, CartItem } from './components/CheckoutDrawer';
import { OrderBumpOffer, ProductItem } from './data/catalog';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('storefront');
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([
    {
      id: 'dynasty-crimson-hoodie',
      sku: 'RFD-L3-HD01',
      name: 'Dynasty Heavyweight DTF Hoodie — Obsidian Crest',
      layer: 'layer3',
      priceUsd: 144,
      size: 'L',
      quantity: 1,
      image: '/src/assets/images/product_crimson_hoodie_1794714303971.jpg',
    },
  ]);

  const handleNavigateView = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'storefront' && sectionId) {
      window.requestAnimationFrame(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const el = document.getElementById(sectionId);
          el?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product: ProductItem, size?: string) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.id === product.id && item.size === size
      );
      if (existingIndex > -1) {
        return prev.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          sku: product.sku,
          name: product.name,
          layer: product.layer,
          priceUsd: product.priceUsd,
          size,
          quantity: 1,
          image: product.image,
        },
      ];
    });
  };

  const handleAddBump = (bump: OrderBumpOffer) => {
    setCartItems((prev) => {
      const alreadyExists = prev.some((item) => item.id === bump.id);
      if (alreadyExists) return prev;
      return [
        ...prev,
        {
          id: bump.id,
          sku: bump.sku,
          name: bump.title,
          layer: bump.id.includes('tee') || bump.id.includes('tote') ? 'layer3' : 'layer2',
          priceUsd: bump.priceUsd,
          quantity: 1,
          isBump: true,
        },
      ];
    });
  };

  const handleUpdateQuantity = (id: string, size: string | undefined, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id && item.size === size) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter((item): item is CartItem => item !== null)
    );
  };

  const handleRemoveItem = (id: string, size: string | undefined) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.id === id && item.size === size))
    );
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5F2] text-[#161514]">
      <Navbar
        activeView={activeView}
        onNavigateView={handleNavigateView}
        cartCount={totalCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <div className="flex-1">
        <ErrorBoundary>
          {activeView === 'storefront' && (
            <StorefrontView
              onAddToCart={handleAddToCart}
              onOpenVault={() => handleNavigateView('vault')}
            />
          )}
          {activeView === 'vault' && (
            <CopyVaultView onBackToStorefront={() => handleNavigateView('storefront', 'top')} />
          )}
          {activeView === 'console' && <AgentCommandConsole />}
        </ErrorBoundary>
      </div>

      <footer className="border-t border-[#E5E1DA] bg-[#F7F5F2]">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#57534E]">
          <div className="space-y-1">
            <p className="font-serif text-lg font-semibold text-[#161514]">Red Feather Dynasty</p>
            <p>
              CCR LLC Commercial Operations · Craftsmanship, Durability &amp; Practical Sovereignty
              Education
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigateView('storefront', 'collection')}
              className="hover:text-[#161514] cursor-pointer"
            >
              redfeatherdynasty.com
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('storefront', 'phygital-loop')}
              className="hover:text-[#161514] cursor-pointer"
            >
              tag.redfeatherdynasty.com
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('vault')}
              className="hover:text-[#161514] cursor-pointer"
            >
              Copy Vault
            </button>
            <button
              type="button"
              onClick={() => handleNavigateView('console')}
              className="hover:text-[#161514] cursor-pointer"
            >
              Command Console
            </button>
            <span className="font-mono">redfeatherdynasty.nft</span>
          </div>
        </div>
      </footer>

      <CheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onAddBump={handleAddBump}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
