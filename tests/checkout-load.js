import { checkoutFlow } from './checkout-flow.js';

export const options = {
  scenarios: {
    checkout: { executor: 'per-vu-iterations', vus: 100, iterations: 1, maxDuration: '2m' }
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
    http_req_duration: ['p(95)<5000']
  }
};

export default checkoutFlow;
