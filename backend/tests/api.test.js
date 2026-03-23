const request = require('supertest');
const app = require('../server');

describe('API Tests', () => {
  test('GET /api/vehicles', async () => {
    const res = await request(app).get('/api/vehicles');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
