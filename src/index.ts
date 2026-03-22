import 'dotenv/config';
import { buildApp } from './app';

const PORT = Number(process.env.PORT) || 4000;

const start = async () => {
  const app = buildApp();
  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`Server listening on port ${PORT}`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
