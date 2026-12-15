import { resolveTenantScope } from '../src/middleware/auth.js';
import { ROLES } from '@restaurant-ms/shared';

// Simple standalone assertion script for tenant isolation
const req = {
  headers: { 'x-restaurant-id': 'rest-B' },
  query: {},
  memberships: [{ restaurantId: 'rest-A', role: ROLES.OWNER }],
};
let status = 200;
const res = { status(c) { status = c; return this; }, json() { return this; } };
let calledNext = false;
resolveTenantScope(req, res, () => { calledNext = true; });
if (status !== 403 || calledNext) {
  throw new Error('Tenant isolation failed!');
}
console.log('Tenant isolation test passed: Restaurant A blocked from Restaurant B (403).');
