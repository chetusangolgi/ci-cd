const request = require('supertest');
const { MongoClient } = require('mongodb');
const { createApp } = require('../src/app');

let client;
let database;
let app;

beforeAll(async () => {
  client = new MongoClient(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017', {
    serverSelectionTimeoutMS: 1000
  });
  await client.connect();
  database = client.db(`behavior_test_${Date.now()}_${process.pid}`);
  app = createApp(database);
});

afterAll(async () => {
  if (database) await database.dropDatabase();
  if (client) await client.close();
});

const item = { name: 'Book', priceCents: 100, quantity: 1 };

describe('boundaries and negative inputs', () => {
  test.each([
    ['missing name', { priceCents: 100, quantity: 1 }],
    ['blank name', { ...item, name: '   ' }],
    ['name over 100 chars', { ...item, name: 'x'.repeat(101) }],
    ['zero price', { ...item, priceCents: 0 }],
    ['negative price', { ...item, priceCents: -1 }],
    ['fractional price', { ...item, priceCents: 1.5 }],
    ['price above limit', { ...item, priceCents: 1000000001 }],
    ['zero quantity', { ...item, quantity: 0 }],
    ['fractional quantity', { ...item, quantity: 1.5 }],
    ['quantity above limit', { ...item, quantity: 101 }],
    ['string quantity', { ...item, quantity: '1' }]
  ])('rejects %s without creating a cart', async (_, body) => {
    const cartId = `invalid_${Math.random().toString(36).slice(2)}`;
    const response = await request(app).post('/cart/add').set('X-Cart-Id', cartId).send(body);
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Provide name, positive priceCents, and positive quantity' });
    expect(await database.collection('carts').findOne({ _id: cartId })).toBeNull();
  });

  test.each(['bad id', '../other', 'x'.repeat(101)])('rejects cart ID %s', async cartId => {
    const response = await request(app).get('/cart').set('X-Cart-Id', cartId);
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid X-Cart-Id' });
  });

  test('accepts maximum documented item values', async () => {
    const response = await request(app).post('/cart/add').set('X-Cart-Id', 'max-values')
      .send({ name: 'x'.repeat(100), priceCents: 1000000000, quantity: 100 });
    expect(response.status).toBe(201);
    expect(response.body.subtotalCents).toBe(100000000000);
  });
});

test('only one concurrent checkout consumes a cart', async () => {
  const cartId = 'racing-checkout';
  await request(app).post('/cart/add').set('X-Cart-Id', cartId).send(item).expect(201);
  const results = await Promise.all(Array.from({ length: 2 }, () =>
    request(app).post('/checkout').set('X-Cart-Id', cartId)));
  expect(results.map(result => result.status).sort()).toEqual([200, 400]);
  expect(results.find(result => result.status === 200).body.totalCents).toBe(118);
  expect((await request(app).get('/cart').set('X-Cart-Id', cartId)).body.items).toEqual([]);
});

test('API response contract has stable fields and types', async () => {
  const cartId = 'contract-cart';
  const added = await request(app).post('/cart/add').set('X-Cart-Id', cartId).send(item);
  expect(Object.keys(added.body).sort()).toEqual(['cartId', 'items', 'subtotalCents']);
  expect(added.body).toEqual({ cartId, items: [item], subtotalCents: 100 });
  const viewed = await request(app).get('/cart').set('X-Cart-Id', cartId);
  expect(Object.keys(viewed.body).sort()).toEqual(['cartId', 'items', 'subtotalCents']);
  const checkedOut = await request(app).post('/checkout').set('X-Cart-Id', cartId);
  expect(Object.keys(checkedOut.body).sort()).toEqual([
    'cartId', 'gstCents', 'items', 'subtotalCents', 'totalCents'
  ]);
  expect(checkedOut.body).toEqual({ cartId, items: [item], subtotalCents: 100, gstCents: 18, totalCents: 118 });
});

test('stores script-like names as data and does not echo extra input fields', async () => {
  const cartId = 'hostile-input';
  const name = '<script>alert(1)</script>';
  const response = await request(app).post('/cart/add').set('X-Cart-Id', cartId)
    .send({ ...item, name, role: 'admin', subtotalCents: 0 });
  expect(response.status).toBe(201);
  expect(response.headers['content-type']).toMatch(/application\/json/);
  expect(response.body.items).toEqual([{ name, priceCents: 100, quantity: 1 }]);
});

test('rejects malformed JSON without exposing a parser stack trace', async () => {
  const response = await request(app).post('/cart/add').set('Content-Type', 'application/json')
    .send('{"name":');
  expect(response.status).toBe(400);
  expect(response.body).toEqual({ error: 'Invalid request' });
});

test('health reports ready while MongoDB responds', async () => {
  const response = await request(app).get('/health');
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok' });
});

test('version identifies the running build', async () => {
  const response = await request(app).get('/version');
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ version: process.env.APP_VERSION || 'dev' });
});

test('reports database outage without exposing connection details', async () => {
  const unreachable = new MongoClient('mongodb://127.0.0.1:1', { serverSelectionTimeoutMS: 100 });
  const outageApp = createApp(unreachable.db('outage'));
  const health = await request(outageApp).get('/health');
  expect(health.status).toBe(503);
  expect(health.body).toEqual({ status: 'unavailable' });
  const cart = await request(outageApp).get('/cart');
  expect(cart.status).toBe(503);
  expect(cart.body).toEqual({ error: 'Database unavailable' });
  await unreachable.close();
});
