import { useEffect, useState } from 'react';
import type { Order } from '../types';
import { listOrders } from '../lib/api';

const statusColor: Record<Order['status'], string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  paid: 'text-green-700 dark:text-green-400',
  failed: 'text-red-700 dark:text-red-400',
  refunded: 'text-gray-600 dark:text-gray-400',
};

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listOrders()
      .then((res) => setOrders(res.orders))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">Orders</h2>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Status is set by Stripe webhooks — never trusted from the client redirect.
      </p>
      {loading && <p className="text-sm text-gray-600 dark:text-gray-400">Loading…</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {!loading && !orders.length && (
        <p className="text-sm text-gray-600 dark:text-gray-400">No orders yet.</p>
      )}
      <div className="space-y-2">
        {orders.map((o) => (
          <div
            key={o._id}
            className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900"
          >
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{o.productName}</p>
              <p className="font-mono text-xs text-gray-500 dark:text-gray-400">
                {o.stripeSessionId}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {new Date(o.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold text-gray-900 dark:text-white">
                ${(o.amountCents / 100).toFixed(2)}
              </p>
              <p className={`text-sm font-medium ${statusColor[o.status]}`}>{o.status}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
