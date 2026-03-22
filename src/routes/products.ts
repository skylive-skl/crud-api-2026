import { FastifyInstance } from 'fastify';
import * as productController from '../controllers/product.controller';

export default async function (fastify: FastifyInstance) {
  fastify.get('/api/products', productController.getProducts);
  fastify.get('/api/products/:id', productController.getProduct);
  fastify.post('/api/products', productController.createProduct);
  fastify.put('/api/products/:id', productController.updateProduct);
  fastify.delete('/api/products/:id', productController.deleteProduct);
}
