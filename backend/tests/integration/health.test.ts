import request from 'supertest';
import app from '../../src/app';

describe('GET /api/health', () => {
  it('returns HTTP 200 with healthy status payload', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: 'API is running',
      data: {
        status: 'healthy',
      },
    });
  });
});
