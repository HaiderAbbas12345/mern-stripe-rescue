import { useState } from 'react';
import type { Product } from '../types';
import { createCheckout } from '../lib/api';

export function ProductCard({ product }: { product: Product }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleBuy() {
    setLoading(true);
    setError(null);
    try {
      const { url } = await createCheckout(product.id);
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed');
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{product.name}</h3>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{product.description}</p>
      <p className="mt-4 text-2xl font-semibold text-gray-900 dark:text-white">
        ${(product.amountCents / 100).toFixed(2)}
      </p>
      {error && (
        <p className="mt-2 text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>
      )}
      <button
        type="button"
        onClick={handleBuy}
        disabled={loading}
        className="mt-4 w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Redirecting…' : 'Buy'}
      </button>
    </div>
  );
}
