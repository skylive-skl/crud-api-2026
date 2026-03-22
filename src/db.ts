import { randomUUID } from 'crypto';
import cluster from 'cluster';
import { Product, CreateProductDTO } from './models/product';

type DbAction = 'getAll' | 'getById' | 'create' | 'update' | 'delete';

interface IpcRequest {
  id: string;
  action: DbAction;
  payload?: any;
}

interface IpcResponse {
  id: string;
  result?: any;
  error?: string;
}

export class Database {
  private products: Product[] = [];
  private ipcResolvers = new Map<string, { resolve: (val: any) => void; reject: (err: any) => void }>();

  constructor() {
    if (cluster.isWorker && process.send) {
      process.on('message', (msg: IpcResponse) => {
        if (msg && msg.id && this.ipcResolvers.has(msg.id)) {
          const { resolve, reject } = this.ipcResolvers.get(msg.id)!;
          if (msg.error) reject(new Error(msg.error));
          else resolve(msg.result);
          this.ipcResolvers.delete(msg.id);
        }
      });
    }
  }

  private async sendIpcRequest<T>(action: DbAction, payload?: any): Promise<T> {
    if (cluster.isPrimary || !process.send) {
      return this.executeAction(action, payload) as Promise<T>;
    }

    return new Promise((resolve, reject) => {
      const id = randomUUID();
      this.ipcResolvers.set(id, { resolve, reject });
      process.send!({ id, action, payload } as IpcRequest);
    });
  }

  private actionHandlers: Record<DbAction, (payload?: any) => any> = {
    getAll: () => this.products,
    getById: (payload) => this.products.find((p) => p.id === payload.id),
    create: (payload) => {
      const newProduct = { id: randomUUID(), ...payload.data };
      this.products.push(newProduct);
      return newProduct;
    },
    update: (payload) => {
      const index = this.products.findIndex((p) => p.id === payload.id);
      if (index === -1) return undefined;
      this.products[index] = { ...this.products[index], ...payload.data };
      return this.products[index];
    },
    delete: (payload) => {
      const delIndex = this.products.findIndex((p) => p.id === payload.id);
      if (delIndex === -1) return false;
      this.products.splice(delIndex, 1);
      return true;
    }
  };

  public async executeAction(action: DbAction, payload?: any): Promise<any> {
    const handler = this.actionHandlers[action];
    if (!handler) {
      throw new Error(`Unknown db action: ${action}`);
    }
    return handler(payload);
  }

  async getAll(): Promise<Product[]> {
    return this.sendIpcRequest<Product[]>('getAll');
  }

  async getById(id: string): Promise<Product | undefined> {
    return this.sendIpcRequest<Product | undefined>('getById', { id });
  }

  async create(data: CreateProductDTO): Promise<Product> {
    return this.sendIpcRequest<Product>('create', { data });
  }

  async update(id: string, data: Partial<CreateProductDTO>): Promise<Product | undefined> {
    return this.sendIpcRequest<Product | undefined>('update', { id, data });
  }

  async delete(id: string): Promise<boolean> {
    return this.sendIpcRequest<boolean>('delete', { id });
  }
}

export const db = new Database();
