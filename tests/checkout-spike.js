import { checkoutFlow } from './checkout-flow.js';

const quick = __ENV.LAB_QUICK === '1';
export const options = {
  stages: quick
    ? [{ duration: '2s', target: 2 }, { duration: '2s', target: 20 }, { duration: '2s', target: 0 }]
    : [{ duration: '10s', target: 5 }, { duration: '5s', target: 100 },
      { duration: '15s', target: 100 }, { duration: '5s', target: 0 }],
  thresholds: { http_req_failed: ['rate<0.01'], checks: ['rate>0.99'], http_req_duration: ['p(95)<5000'] }
};

export default checkoutFlow;
