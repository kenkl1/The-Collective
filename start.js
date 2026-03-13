const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const nodeModulesPath = path.join(__dirname, 'node_modules');

if (!fs.existsSync(nodeModulesPath)) {
  console.log('依赖未安装，请运行: npm install');
  process.exit(1);
}

console.log('启动服务器...');
const server = spawn('node', ['server/server.js'], { stdio: 'inherit' });

server.on('error', (err) => {
  console.error('启动失败:', err.message);
  process.exit(1);
});
