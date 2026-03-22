import cluster from 'cluster';
import os from 'os';
import http from 'http';
import 'dotenv/config';
import { buildApp } from './app';
import { db } from './db';

const PORT = Number(process.env.PORT) || 4000;

if (cluster.isPrimary) {
  const cpus = os.availableParallelism ? os.availableParallelism() : os.cpus().length;
  const numWorkers = cpus - 1 > 0 ? cpus - 1 : 1;

  const workerPorts: number[] = [];

  console.log(`Master process ${process.pid} is running. Starting load balancer on port ${PORT}...`);

  for (let i = 1; i <= numWorkers; i++) {
    const workerPort = PORT + i;
    workerPorts.push(workerPort);
    const worker = cluster.fork({ WORKER_PORT: workerPort.toString() });

    worker.on('message', async (msg: any) => {
      if (msg && msg.id && msg.action) {
        try {
          const result = await db.executeAction(msg.action, msg.payload);
          worker.send({ id: msg.id, result });
        } catch (error: any) {
          worker.send({ id: msg.id, error: error.message });
        }
      }
    });
  }

  let currentWorkerIdx = 0;

  const server = http.createServer((req, res) => {
    const targetPort = workerPorts[currentWorkerIdx];
    currentWorkerIdx = (currentWorkerIdx + 1) % workerPorts.length;

    const proxyReq = http.request(
      {
        hostname: '127.0.0.1',
        port: targetPort,
        path: req.url,
        method: req.method,
        headers: req.headers,
      },
      (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
        proxyRes.pipe(res);
      }
    );

    proxyReq.on('error', (err) => {
      console.error(`Load balancer error:`, err);
      if (!res.headersSent) {
        res.writeHead(500);
        res.end(JSON.stringify({ message: 'Load balancer error processing request' }));
      }
    });

    req.pipe(proxyReq);
  });

  server.listen(PORT, () => {
    console.log(`Load balancer listening on port ${PORT}, routing to ${numWorkers} workers (${workerPorts.join(', ')})`);
  });

} else {
  const workerPort = Number(process.env.WORKER_PORT);
  if (!workerPort) {
    console.error('Worker port not provided');
    process.exit(1);
  }

  const startWorker = async () => {
    const app = buildApp();
    try {
      await app.listen({ port: workerPort, host: '0.0.0.0' });
      console.log(`Worker ${process.pid} listening on port ${workerPort}`);
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  };

  startWorker();
}
