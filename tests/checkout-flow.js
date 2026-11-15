import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = __ENV.STAGING_URL?.replace(/\/$/, '');
if (!baseUrl) throw new Error('STAGING_URL is required');

export function checkoutFlow() {
  const headers = {
    'Content-Type': 'application/json',
    'X-Cart-Id': `perf_${__VU}_${__ITER}_${Date.now()}`
  };
  const added = http.post(`${baseUrl}/cart/add`,
    JSON.stringify({ name: 'Load item', priceCents: 100, quantity: 1 }), { headers });
  check(added, { 'add returns 201': response => response.status === 201 });
  const checkedOut = http.post(`${baseUrl}/checkout`, '{}', { headers });
  check(checkedOut, {
    'checkout returns 200': response => response.status === 200,
    'checkout total is correct': response => response.status === 200 && response.json('totalCents') === 118
  });
  sleep(1);
}
