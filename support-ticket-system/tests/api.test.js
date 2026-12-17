const request = require('supertest');
const app = require('../backend/src/app');

describe('Support Ticket API', () => {
  test('health endpoint works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('registration validates missing fields', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.statusCode).toBe(400);
  });

  test('login validates missing fields', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.statusCode).toBe(400);
  });

  test('seeded agent credentials succeed', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'agent@example.com', password: 'password' });

    expect(res.statusCode).toBe(200);
    expect(res.body.user).toMatchObject({
      email: 'agent@example.com',
      role: 'agent'
    });
    expect(res.body.token).toEqual(expect.any(String));
  });

  test('protected tickets endpoint rejects missing token', async () => {
    const res = await request(app).get('/api/tickets');
    expect(res.statusCode).toBe(401);
  });

  test('protected users endpoint rejects missing token', async () => {
    const res = await request(app).get('/api/users');
    expect(res.statusCode).toBe(401);
  });

  test('protected ticket details rejects missing token', async () => {
    const res = await request(app).get('/api/tickets/1');
    expect(res.statusCode).toBe(401);
  });
});
