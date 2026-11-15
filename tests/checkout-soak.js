import { checkoutFlow } from './checkout-flow.js';

const quick = __ENV.LAB_QUICK === '1';
export const options = {
  scenarios: {
    steady: { executor: 'constant-vus', vus: quick ? 3 : 20, duration: quick ? '6s' : '5m' }
  },
  thresholds: { http_req_failed: ['rate<0.01'], checks: ['rate>0.99'], http_req_duration: ['p(95)<5000'] }
};

export default checkoutFlow;
