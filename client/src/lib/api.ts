import type { Order, Product } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE ?? 'http://localhost:4242';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export function listProducts(): Promise<{ products: Product[] }> {
  return request('/api/products');
}

export function createCheckout(productId: string): Promise<{ url: string; sessionId: string }> {
  return request('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({ productId }),
  });
}

export function listOrders(): Promise<{ orders: Order[] }> {
  return request('/api/orders');
}

export function getOrderBySession(sessionId: string): Promise<{ order: Order }> {
  return request(`/api/orders/${encodeURIComponent(sessionId)}`);
}
