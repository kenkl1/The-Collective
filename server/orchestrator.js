const AIClient = require('./ai-client');

async function startRoundtable(conversation, roles, callbacks) {
  const { onRoleStart, onChunk, onRoleEnd, onRoleSkip, onComplete } = callbacks;
  const results = [];

  for (const roleConfig of roles) {
    if (onRoleStart) onRoleStart(roleConfig);

    const aiClient = new AIClient(roleConfig.apiKey, roleConfig.baseURL);
    const messages = [
      { role: 'system', content: roleConfig.systemPrompt },
      ...conversation
    ];

    const response = await aiClient.chat(
      messages,
      roleConfig.model,
      roleConfig.temperature,
      (chunk) => {
        if (onChunk) onChunk(roleConfig, chunk);
      }
    );

    // 检测是否跳过
    if (response.trim() === '[SKIP]') {
      if (onRoleSkip) onRoleSkip(roleConfig);
      continue;
    }

    conversation.push({ role: 'assistant', content: response });
    results.push({ role: roleConfig, response });

    if (onRoleEnd) onRoleEnd(roleConfig, response);
  }

  if (onComplete) onComplete(results);
  return results;
}

module.exports = { startRoundtable };
