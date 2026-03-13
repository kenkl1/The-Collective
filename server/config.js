const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, 'config.json');

function getConfig() {
  return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
}

function saveConfig(config) {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}

module.exports = { getConfig, saveConfig };
