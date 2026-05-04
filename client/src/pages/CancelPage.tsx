import { Link } from 'react-router-dom';

export function CancelPage() {
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">Checkout canceled</h2>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        No charge was made. The order record was created with status <code>pending</code> and
        will be transitioned to <code>failed</code> when Stripe sends the
        <code>checkout.session.expired</code> webhook.
      </p>
      <Link
        to="/"
        className="inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Back to plans
      </Link>
    </div>
  );
}
