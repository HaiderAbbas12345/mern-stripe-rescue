import { useEffect, useState } from 'react';
import type { Product } from '../types';
import { listProducts } from '../lib/api';
import { ProductCard } from '../components/ProductCard';

export function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listProducts()
      .then((res) => setProducts(res.products))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">Plans</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
          Test mode — use card 4242 4242 4242 4242, any future date, any CVC.
        </p>
      </header>
      {loading && <p className="text-sm text-gray-600 dark:text-gray-400">Loading…</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
