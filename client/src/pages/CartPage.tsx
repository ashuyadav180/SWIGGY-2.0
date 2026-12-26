import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, ShoppingBag, Trash2 } from 'lucide-react';
import { CartItemRow } from '../components/cart/CartItemRow';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/StateViews';
import { useApp } from '../context/AppContext';
import { formatINR, roundDisplay } from '../utils/format';

export function CartPage() {
  const {
    cart,
    mode,
    updateCartQuantity,
    updateCartBoosts,
    removeCartLine,
    clearCart,
    setActivityPanelOpen,
  } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-[#1C1C28] mb-6">Your Cart</h1>
        <EmptyState
          title="Your cart is empty"
          message="Explore affordable campus meals, compare protein per ₹100, and add meals with optional Boost add-ons."
          action={
            <Link
              to="/meals"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F26B1D] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#D9580E]"
            >
              Explore Meals
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1C1C28] sm:text-3xl">Your Cart</h1>
          <p className="text-sm text-[#64748B]">
            Ordering from <strong className="text-[#1C1C28]">{cart.restaurantName}</strong>{' '}
            (one restaurant per cart)
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          {cart.items.map((line) => (
            <CartItemRow
              key={line.lineId}
              line={line}
              onUpdateQty={(qty) => void updateCartQuantity(line.lineId, qty)}
              onRemoveBoost={(boostId) => {
                const remaining = line.selectedBoostItems
                  .filter((b) => b.boostId !== boostId)
                  .map((b) => ({ boostId: b.boostId, quantity: b.quantity }));
                void updateCartBoosts(line.lineId, remaining);
              }}
              onRemoveLine={() => void removeCartLine(line.lineId)}
            />
          ))}
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-sm space-y-5 sticky top-24">
            <h2 className="text-lg font-extrabold text-[#1C1C28]">Order &amp; Nutrition Summary</h2>

            <div className="space-y-2.5 text-sm border-b border-[#E5E0D8] pb-4">
              <div className="flex justify-between">
                <span className="text-[#475569]">Meals Subtotal</span>
                <span className="font-semibold text-[#1C1C28]">{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#475569]">Boost Add-ons</span>
                <span className="font-semibold text-[#F26B1D]">
                  {formatINR(cart.boostSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#1C1C28] pt-2 border-t border-[#E5E0D8]">
                <span>Total (before delivery fees)</span>
                <span>{formatINR(cart.total)}</span>
              </div>
            </div>

            {cart.nutritionSummary && (
              <div className="rounded-2xl bg-[#FAF8F5] border border-[#E5E0D8] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#15803D]">
                    Estimated Cart Nutrition
                  </span>
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    {cart.nutritionSummary.isComplete ? 'Complete' : 'Partial'}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 text-center pt-1">
                  <div>
                    <div className="text-[10px] text-[#64748B]">Cal</div>
                    <div className="text-xs font-bold">
                      {roundDisplay(cart.nutritionSummary.totalNutrition.calories, 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#15803D] font-bold">Prot</div>
                    <div className="text-xs font-extrabold text-[#15803D]">
                      {roundDisplay(cart.nutritionSummary.totalNutrition.protein, 1)}g
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748B]">Carb</div>
                    <div className="text-xs font-bold">
                      {roundDisplay(cart.nutritionSummary.totalNutrition.carbs, 1)}g
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748B]">Fat</div>
                    <div className="text-xs font-bold">
                      {roundDisplay(cart.nutritionSummary.totalNutrition.fat, 1)}g
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748B]">Fibre</div>
                    <div className="text-xs font-bold">
                      {roundDisplay(cart.nutritionSummary.totalNutrition.fibre, 1)}g
                    </div>
                  </div>
                </div>
                {!cart.nutritionSummary.isComplete && (
                  <p className="text-[11px] text-amber-800 pt-1">
                    Incomplete nutrition for: {cart.nutritionSummary.incompleteItemNames.join(', ')}.
                  </p>
                )}
              </div>
            )}

            <div className="rounded-xl bg-stone-50 border border-[#E5E0D8] p-3.5 text-xs text-[#475569] flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 text-[#F26B1D] mt-0.5" />
              <div>
                <strong>Data Source:</strong>{' '}
                {cart.dataSource === 'sample'
                  ? 'Sample Data (MockFoodService)'
                  : 'Live Swiggy MCP'}
                . Real order placement (`place_food_order`) and payment processing are
                intentionally disabled in this local prototype.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActivityPanelOpen(true)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C28] px-5 py-3 text-sm font-bold text-white hover:bg-[#313144] transition-colors"
            >
              <ShoppingBag className="h-4 w-4" />
              {mode === 'mock'
                ? 'Inspect Food Service & Swiggy MCP Status'
                : 'Continue via Configured Food Service'}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        description="Are you sure you want to remove all meals and Boost add-ons from your cart?"
        confirmLabel="Clear Cart"
        destructive
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          void clearCart();
        }}
      />
    </div>
  );
}
