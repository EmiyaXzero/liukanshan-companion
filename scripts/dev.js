import { createServer } from 'vite';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function start() {
  const server = await createServer({
    configFile: path.join(__dirname, '..', 'vite.config.js'),
  });

  await server.listen();
  server.printUrls();

  const isWindows = process.platform === 'win32';
  const electronBin = isWindows ? 'npx.cmd' : 'npx';
  const electronArgs = isWindows ? ['electron', 'electron/main.cjs'] : ['electron', 'electron/main.cjs'];

  const electronProcess = spawn(electronBin, electronArgs, {
    shell: isWindows,
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: server.resolvedUrls.local[0],
    },
  });

  electronProcess.on('close', () => {
    server.close();
    process.exit();
  });

  process.on('SIGINT', () => {
    electronProcess.kill();
    server.close();
    process.exit();
  });
}

start();
