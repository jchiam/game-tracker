import { useCallback } from 'react';
import { useProducts, type DgmSortKey } from '@/hooks/digimon/useProducts';
import { useRosterView } from '@/hooks/useRosterView';
import { toggleProgressItem } from '@/pages/digimon/gameProgress';
import { ProductCard } from './components/ProductCard';
import { AddProductModal } from './components/AddProductModal';
import { CompletionView } from './components/CompletionView';
import { RosterPageLayout } from '@/components/RosterPageLayout';
import type { Session } from '@supabase/supabase-js';
import type { DgmTrackedProduct } from '@/types';
import './DigimonPage.css';

interface DigimonPageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export function DigimonPage({ session, isAuthLoading, onSignIn }: DigimonPageProps) {
  const {
    availableProducts,
    trackedProducts,
    removedProducts,
    isInitialLoad,
    isLoadError,
    retryLoad,
    freshness,
    pendingSaveCount,
    addProduct,
    removeProduct,
    updateNotes,
    toggleFavorite,
    updateProgress,
    setVariantCopies,
    setVariantWishlist,
    getFilteredRoster,
  } = useProducts(session, isAuthLoading);

  // No chips — the predicate slot is unused; the adapter keeps the arity the
  // view hook expects while staying referentially stable.
  const filterRoster = useCallback(
    (
      searchTerm: string,
      sortBy: DgmSortKey,
      _predicate: ((p: DgmTrackedProduct) => boolean) | undefined,
      entities?: DgmTrackedProduct[],
    ) => getFilteredRoster(searchTerm, sortBy, entities),
    [getFilteredRoster],
  );

  const {
    view,
    setView,
    filteredRoster,
    isAddModalOpen,
    closeAddModal,
    search,
    sort,
    add,
    noMatchMessage,
    projection,
    cardView,
  } = useRosterView({
    sortModes: [
      { key: 'ALPHA', label: 'AZ', described: 'alphabetically' },
      { key: 'YEAR', label: 'Yr', described: 'by release year' },
    ],
    searchPlaceholder: 'Search by name, line, series, or colour…',
    addTitle: 'Add Product',
    addDisabled: isLoadError,
    nounPlural: 'products',
    filterRoster,
    trackedEntities: trackedProducts,
  });

  // Progress toggles merge through the pure module from the latest tracked entry.
  const toggleItem = (productId: string, itemId: string) => {
    const current = trackedProducts.find((p) => p.id === productId);
    if (!current?.guide) return;
    updateProgress(productId, toggleProgressItem(current.guide, current.progress, itemId));
  };

  return (
    <RosterPageLayout
      title="Digimon Virtual Pets"
      subtitle="Track your digivice and virtual-pet collection."
      secondViewLabel="Completion"
      view={view}
      onViewChange={setView}
      session={session}
      isAuthLoading={isAuthLoading}
      isInitialLoad={isInitialLoad}
      isLoadError={isLoadError}
      onRetry={retryLoad}
      onSignIn={onSignIn}
      hasTracked={trackedProducts.length > 0}
      hasMatches={filteredRoster.length > 0}
      emptyMessage="No products in your collection yet. Use the + button to begin!"
      noMatchMessage={noMatchMessage}
      search={search}
      sort={sort}
      add={add}
      cardView={cardView}
      renderCard={(product, shell) => (
        <ProductCard
          key={product.id}
          product={product}
          onRemove={removeProduct}
          onUpdateNotes={updateNotes}
          onSetVariantCopies={setVariantCopies}
          onSetVariantWishlist={setVariantWishlist}
          onToggleItem={toggleItem}
          onToggleFavorite={(id, value) => {
            // Favorite is a completed intent — release in the same handler
            toggleFavorite(id, value);
            projection.refreshBasis(id);
          }}
          onEditCommit={shell.onEditCommit}
        />
      )}
      secondView={
        <CompletionView
          trackedProducts={trackedProducts}
          session={session}
          isAuthLoading={isAuthLoading}
          isInitialLoad={isInitialLoad}
          isLoadError={isLoadError}
          onRetry={retryLoad}
          onSignIn={onSignIn}
        />
      }
      pendingSaveCount={pendingSaveCount}
      freshness={freshness}
    >
      {isAddModalOpen && (
        <AddProductModal
          availableProducts={availableProducts}
          trackedProducts={trackedProducts}
          removedProducts={removedProducts}
          onAddProduct={addProduct}
          onClose={closeAddModal}
        />
      )}
    </RosterPageLayout>
  );
}
