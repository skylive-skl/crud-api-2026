import Fastify from 'fastify';
import productRoutes from './routes/products';

export const buildApp = () => {
  const app = Fastify({ logger: false });

  app.register(productRoutes);

  app.setNotFoundHandler((request, reply) => {
    reply.code(404).send({ message: `Route ${request.method}:${request.url} not found` });
  });

  app.setErrorHandler((error, request, reply) => {
    console.error('Unhandled Server Error:', error);
    reply.code(500).send({ message: 'Internal Server Error' });
  });

  return app;
};
