import React from 'react';
import { useApp } from '../../context/AppContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { DataSourceBanner } from '../common/DataSourceBanner';
import { ToastContainer } from '../common/ToastContainer';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { pendingConflict, confirmReplaceCart, cancelReplaceCart } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1C1C28]">
      <DataSourceBanner />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <ToastContainer />

      <ConfirmDialog
        open={Boolean(pendingConflict)}
        title="Replace existing cart?"
        description={
          pendingConflict
            ? `Your cart currently has items from "${pendingConflict.currentRestaurantName}". A single cart can only hold items from one restaurant. Clear your current cart and add from "${pendingConflict.newRestaurantName}"?`
            : ''
        }
        confirmLabel="Clear & Add New Meal"
        cancelLabel="Keep Current Cart"
        onConfirm={() => void confirmReplaceCart()}
        onCancel={cancelReplaceCart}
      />
    </div>
  );
}
