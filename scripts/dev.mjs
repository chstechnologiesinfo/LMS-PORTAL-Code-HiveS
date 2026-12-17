import { spawn } from 'node:child_process';

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  throw new Error('npm_execpath is missing. Start development with `npm run dev`.');
}

const children = [
  spawn(process.execPath, [npmCli, 'run', 'dev:web'], { stdio: 'inherit' }),
  spawn(process.execPath, [npmCli, 'run', 'server'], { stdio: 'inherit' }),
];

let stopping = false;

function stopChildren(signal = 'SIGTERM') {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill(signal);
  }
}

for (const child of children) {
  child.on('error', (error) => {
    console.error('Failed to start a development process:', error);
    stopChildren();
    process.exitCode = 1;
  });
  child.on('exit', (code) => {
    if (!stopping) {
      process.exitCode = code ?? 1;
      stopChildren();
    }
  });
}

process.on('SIGINT', () => stopChildren('SIGINT'));
process.on('SIGTERM', () => stopChildren('SIGTERM'));
