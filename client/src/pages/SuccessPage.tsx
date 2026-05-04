import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Order } from '../types';
import { getOrderBySession } from '../lib/api';

export function SuccessPage() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retries, setRetries] = useState(0);

  useEffect(() => {
    if (!sessionId) {
      setError('Missing session_id in URL.');
      return;
    }

    let cancelled = false;
    let attempt = 0;

    const poll = async () => {
      try {
        const { order: fetched } = await getOrderBySession(sessionId);
        if (cancelled) return;
        setOrder(fetched);
        if (fetched.status === 'pending' && attempt < 6) {
          attempt++;
          setRetries(attempt);
          setTimeout(poll, 1500);
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load order');
      }
    };

    poll();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">Thanks for your order</h2>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {!error && !order && <p className="text-sm text-gray-600 dark:text-gray-400">Loading…</p>}
      {order && (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500 dark:text-gray-400">{order.productName}</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900 dark:text-white">
            ${(order.amountCents / 100).toFixed(2)}
          </p>
          <p className="mt-2 text-sm">
            Status:{' '}
            <span
              className={
                order.status === 'paid'
                  ? 'font-medium text-green-700 dark:text-green-400'
                  : 'font-medium text-amber-700 dark:text-amber-400'
              }
            >
              {order.status}
            </span>
          </p>
          {order.status === 'pending' && retries > 0 && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Waiting for webhook to confirm payment… (attempt {retries}/6)
            </p>
          )}
          {order.customerEmail && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              Receipt sent to {order.customerEmail}
            </p>
          )}
        </div>
      )}
      <div className="flex gap-3">
        <Link
          to="/orders"
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          View all orders
        </Link>
        <Link
          to="/"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Back to plans
        </Link>
      </div>
    </div>
  );
}
