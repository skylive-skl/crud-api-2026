import { z } from 'zod';

export const ProductSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  price: z.number().positive('Price must be a positive number'),
  category: z.string().min(1, 'Category is required'),
  inStock: z.boolean(),
});

export type CreateProductDTO = z.infer<typeof ProductSchema>;

export interface Product extends CreateProductDTO {
  id: string; // uuid
}
