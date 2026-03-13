const express = require('express');
const path = require('path');
const { getConfig, saveConfig } = require('./config');
const { startRoundtable } = require('./orchestrator');
const { getHistory, saveHistory } = require('./history');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.post('/api/chat', async (req, res) => {
  const { conversation } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const config = getConfig();
  const personality = config.globalPersonality || 50;

  // 根据人格强度生成前缀指导
  let personalityPrefix = '';
  if (personality < 30) {
    personalityPrefix = '【重要】保持自然对话，不要过度展示理论特征或标志性术语。像普通人一样思考和表达。\n\n';
  } else if (personality > 70) {
    personalityPrefix = '【重要】充分展现你的思想特色和独特视角，让你的哲学立场清晰可见。\n\n';
  }

  // 为每个角色添加 API 配置
  const rolesWithApi = config.roles.filter(r => r.active).map(role => {
    // 根据角色的 apiProviderId 找到对应的 API 配置
    const apiProvider = config.apiKeys?.providers?.find(p => p.id === role.apiProviderId)
      || config.apiKeys?.providers?.find(p => p.apiKey)
      || {};

    return {
      ...role,
      apiKey: apiProvider.apiKey || '',
      baseURL: apiProvider.baseUrl || 'https://api.openai.com/v1',
      systemPrompt: personalityPrefix + (role.systemPrompt || `你是${role.name}，请以第一人称"我"来回答问题，展现你独特的思维方式和说话风格。不要说"${role.name}认为"，而要说"我认为"。`),
      temperature: role.temp
    };
  });

  // 检测用户是否指定了某个角色回答
  const lastUserMessage = conversation[conversation.length - 1]?.content || '';
  console.log('=== 自然语言指定检测 ===');
  console.log('用户消息:', lastUserMessage);
  console.log('可用角色:', rolesWithApi.map(r => r.name));

  const intentKeywords = ['希望', '想听', '来回答', '怎么看', '请', '能不能', '可以'];

  const mentionedRole = rolesWithApi.find(role => {
    const hasName = lastUserMessage.includes(role.name);
    const hasIntent = intentKeywords.some(keyword => lastUserMessage.includes(keyword));
    console.log(`检测 ${role.name}: hasName=${hasName}, hasIntent=${hasIntent}`);
    return hasName && hasIntent;
  });

  console.log('检测到的角色:', mentionedRole?.name || '无');
  console.log('========================');

  // 如果指定了角色，将其移到最前面
  let orderedRoles = rolesWithApi;
  if (mentionedRole) {
    orderedRoles = [
      mentionedRole,
      ...rolesWithApi.filter(r => r.id !== mentionedRole.id)
    ];
  }

  try {
    await startRoundtable(conversation, orderedRoles, {
      onRoleStart: (role) => res.write(`data: ${JSON.stringify({ type: 'role', role: role.name })}\n\n`),
      onChunk: (role, chunk) => res.write(`data: ${JSON.stringify({ type: 'content', role: role.name, content: chunk })}\n\n`),
      onRoleSkip: (role) => res.write(`data: ${JSON.stringify({ type: 'skip', role: role.name })}\n\n`),
      onRoleEnd: (role) => res.write(`data: ${JSON.stringify({ type: 'done', role: role.name })}\n\n`),
      onComplete: () => res.end()
    });
  } catch (err) {
    res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
    res.end();
  }
});

app.get('/api/config', (req, res) => res.json(getConfig()));
app.post('/api/config', (req, res) => {
  saveConfig(req.body);
  res.json({ success: true });
});

app.get('/api/history', (req, res) => res.json(getHistory()));
app.post('/api/history', (req, res) => {
  saveHistory(req.body);
  res.json({ success: true });
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
