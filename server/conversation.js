const messages = [];

function addMessage(role, content) {
  messages.push({ role, content });
}

function getContext() {
  return messages;
}

function clear() {
  messages.length = 0;
}

module.exports = { addMessage, getContext, clear };
