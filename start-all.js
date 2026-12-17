import { spawn } from 'child_process';

const services = [
  { name: 'SERVER', cmd: 'node', args: ['--watch', 'server/server.js'] },
  { name: 'STUDENT', cmd: 'npm', args: ['run', 'dev', '--prefix', 'student-portal'] },
  { name: 'ADMIN', cmd: 'npm', args: ['run', 'dev', '--prefix', 'super-admin-portal'] }
];

console.log('🚀 Starting Code:HiveS Ecosystem (Server 5000, Student 9998, Admin 9999)...');

services.forEach(s => {
  const child = spawn(s.cmd, s.args, { shell: true, stdio: 'inherit' });
  console.log(`  -> [${s.name}] Process started (PID: ${child.pid})`);
  
  child.on('error', err => {
    console.error(`  [${s.name}] Error:`, err);
  });
  
  child.on('exit', code => {
    if (code !== 0 && code !== null) {
      console.warn(`  [${s.name}] exited with code ${code}`);
    }
  });
});

process.on('SIGINT', () => {
  console.log('\nShutting down all portal servers...');
  process.exit(0);
});
process.on('SIGTERM', () => {
  console.log('\nTerminating all portal servers...');
  process.exit(0);
});
