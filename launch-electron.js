const { exec } = require('child_process');
const fs = require('fs');
const log = fs.createWriteStream('electron-out.log', { flags: 'a' });
const child = exec('node_modules\\electron\\dist\\electron.exe .');
child.stdout.on('data', (d) => { process.stdout.write(d); log.write(d); });
child.stderr.on('data', (d) => { process.stderr.write(d); log.write(d); });
child.on('exit', (code) => {
  console.log('electron exited', code);
  log.write(`electron exited ${code}\n`);
  log.end();
});
