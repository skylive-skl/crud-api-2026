import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import { buildApp } from '../src/app';
import { FastifyInstance } from 'fastify';

describe('CRUD API testing scenarios', () => {
  let app: FastifyInstance;
  let request: supertest.SuperTest<supertest.Test>;
  let createdProductId: string;

  beforeAll(async () => {
    app = buildApp();
    await app.ready();
    request = supertest(app.server);
  });

  afterAll(async () => {
    await app.close();
  });

  it('Get all records with a GET api/products request (an empty array is expected)', async () => {
    const response = await request.get('/api/products');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('A new object is created by a POST api/products request', async () => {
    const newProduct = {
      name: 'Test Product',
      description: 'A product for testing',
      price: 199.99,
      category: 'electronics',
      inStock: true,
    };

    const response = await request.post('/api/products').send(newProduct);
    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe(newProduct.name);
    
    createdProductId = response.body.id;
  });

  it('With a GET api/products/{productId} request, try to get the created record by its id', async () => {
    const response = await request.get(`/api/products/${createdProductId}`);
    expect(response.status).toBe(200);
    expect(response.body.id).toBe(createdProductId);
    expect(response.body.name).toBe('Test Product');
  });

  it('Try to update the created record with a PUT api/products/{productId} request', async () => {
    const updateData = {
      name: 'Updated Product',
      description: 'Updated Description',
      price: 250,
      category: 'electronics',
      inStock: false,
    };

    const response = await request.put(`/api/products/${createdProductId}`).send(updateData);
    expect(response.status).toBe(200);
    expect(response.body.id).toBe(createdProductId);
    expect(response.body.name).toBe('Updated Product');
    expect(response.body.price).toBe(250);
  });

  it('With a DELETE api/products/{productId} request, delete the created object by id', async () => {
    const response = await request.delete(`/api/products/${createdProductId}`);
    expect(response.status).toBe(204);
  });

  it('With a GET api/products/{productId} request, try to get the deleted object by id (expected 404)', async () => {
    const response = await request.get(`/api/products/${createdProductId}`);
    expect(response.status).toBe(404);
  });
});
