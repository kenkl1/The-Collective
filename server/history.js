const fs = require('fs');
const path = require('path');

const historyFile = path.join(__dirname, 'history.json');

function getHistory() {
    try {
        if (fs.existsSync(historyFile)) {
            return JSON.parse(fs.readFileSync(historyFile, 'utf8'));
        }
    } catch (err) {
        console.error('读取历史记录失败:', err);
    }
    return [];
}

function saveHistory(history) {
    try {
        fs.writeFileSync(historyFile, JSON.stringify(history, null, 2), 'utf8');
    } catch (err) {
        console.error('保存历史记录失败:', err);
    }
}

module.exports = { getHistory, saveHistory };
