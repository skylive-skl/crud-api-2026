import { FastifyRequest, FastifyReply } from 'fastify';
import { validate as isUuid } from 'uuid';
import { db } from '../db';
import { ProductSchema } from '../models/product';
import { ZodError } from 'zod';

export const getProducts = async (req: FastifyRequest, reply: FastifyReply) => {
  const products = await db.getAll();
  return reply.code(200).send(products);
};

export const getProduct = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
  const { id } = req.params;
  if (!isUuid(id)) {
    return reply.code(400).send({ message: 'Invalid product ID format (must be UUID)' });
  }

  const product = await db.getById(id);
  if (!product) {
    return reply.code(404).send({ message: 'Product not found' });
  }

  return reply.code(200).send(product);
};

export const createProduct = async (req: FastifyRequest, reply: FastifyReply) => {
  try {
    const data = ProductSchema.parse(req.body);
    const product = await db.create(data);
    return reply.code(201).send(product);
  } catch (error) {
    if (error instanceof ZodError) {
      return reply.code(400).send({ message: 'Validation error', errors: error.issues });
    }
    throw error;
  }
};

export const updateProduct = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
  const { id } = req.params;
  if (!isUuid(id)) {
    return reply.code(400).send({ message: 'Invalid product ID format (must be UUID)' });
  }

  try {
    const data = ProductSchema.parse(req.body);
    const updated = await db.update(id, data);
    if (!updated) {
      return reply.code(404).send({ message: 'Product not found' });
    }
    return reply.code(200).send(updated);
  } catch (error) {
    if (error instanceof ZodError) {
      return reply.code(400).send({ message: 'Validation error', errors: error.issues });
    }
    throw error;
  }
};

export const deleteProduct = async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
  const { id } = req.params;
  if (!isUuid(id)) {
    return reply.code(400).send({ message: 'Invalid product ID format (must be UUID)' });
  }

  const deleted = await db.delete(id);
  if (!deleted) {
    return reply.code(404).send({ message: 'Product not found' });
  }

  return reply.code(204).send();
};
