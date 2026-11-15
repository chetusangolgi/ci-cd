import { checkoutFlow } from './checkout-flow.js';

const quick = __ENV.LAB_QUICK === '1';
export const options = {
  stages: quick
    ? [{ duration: '2s', target: 5 }, { duration: '2s', target: 20 }, { duration: '2s', target: 0 }]
    : [{ duration: '20s', target: 20 }, { duration: '20s', target: 50 },
      { duration: '20s', target: 100 }, { duration: '20s', target: 150 }, { duration: '10s', target: 0 }],
  thresholds: { http_req_failed: ['rate<0.05'], checks: ['rate>0.95'], http_req_duration: ['p(95)<10000'] }
};

export default checkoutFlow;
