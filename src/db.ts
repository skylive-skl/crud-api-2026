import { randomUUID } from 'crypto';
import { Product, CreateProductDTO } from './models/product';

export class Database {
  private products: Product[] = [];

  async getAll(): Promise<Product[]> {
    return this.products;
  }

  async getById(id: string): Promise<Product | undefined> {
    return this.products.find((p) => p.id === id);
  }

  async create(data: CreateProductDTO): Promise<Product> {
    const newProduct: Product = {
      id: randomUUID(),
      ...data,
    };
    this.products.push(newProduct);
    return newProduct;
  }

  async update(id: string, data: Partial<CreateProductDTO>): Promise<Product | undefined> {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) return undefined;
    
    this.products[index] = { ...this.products[index], ...data };
    return this.products[index];
  }

  async delete(id: string): Promise<boolean> {
    const index = this.products.findIndex((p) => p.id === id);
    if (index === -1) return false;

    this.products.splice(index, 1);
    return true;
  }
}

export const db = new Database();
