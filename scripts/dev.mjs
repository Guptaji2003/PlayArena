import { spawn } from 'node:child_process';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const backend = spawn(npmCmd, ['--prefix', 'backend', 'run', 'dev'], {
  stdio: 'inherit',
});

const frontend = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev'], {
  stdio: 'inherit',
});

let exiting = false;

function shutdown(code = 0) {
  if (exiting) return;
  exiting = true;
  backend.kill('SIGTERM');
  frontend.kill('SIGTERM');
  process.exit(code);
}

backend.on('exit', (code) => {
  if (!exiting) shutdown(code ?? 1);
});

frontend.on('exit', (code) => {
  if (!exiting) shutdown(code ?? 1);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

