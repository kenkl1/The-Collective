// 角色数据
let roles = [];
let apiKeys = {};

// 加载配置
async function loadConfig() {
    const config = await fetch('/api/config').then(r => r.json());
    roles = config.roles || [];
    apiKeys = config.apiKeys || {};
    globalPersonality = config.globalPersonality || 50;
    renderRoles();
}

// 保存配置
async function saveConfigToServer() {
    await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roles, apiKeys, globalPersonality })
    });
}

// 渲染角色列表
function renderRoles() {
    const container = document.getElementById('roles-container');
    container.innerHTML = roles.map((role, index) => `
        <div class="space-y-5 group relative" data-role-id="${role.id}">
            <div class="flex items-center justify-between">
                <span class="text-[9px] uppercase tracking-[0.2em] ${role.color === 'terracotta' ? 'text-[var(--terracotta)]' : role.color === 'gold' ? 'text-[var(--accent-gold)]' : 'text-stone-500'} font-bold italic">Persona ${['I', 'II', 'III'][index]}</span>
                <button onclick="deleteRole(${role.id})" class="opacity-0 group-hover:opacity-100 transition-opacity text-stone-400 hover:text-red-800 flex items-center">
                    <iconify-icon icon="lucide:trash-2" class="text-sm"></iconify-icon>
                </button>
            </div>
            <div class="space-y-1">
                <input type="text" value="${role.name}" onchange="updateRoleName(${role.id}, this.value)" class="w-full bg-transparent font-heading font-semibold text-xl border-none focus:ring-0 outline-none p-0 text-stone-800">
                <div class="w-8 h-0.5 ${role.color === 'terracotta' || role.color === 'gold' ? 'bg-[var(--accent-gold)]/30' : 'bg-stone-300'}"></div>
            </div>
            <div class="flex flex-col gap-4">
                <div class="flex items-center justify-between border-b border-stone-200/60 pb-1">
                    <label class="text-[8px] uppercase tracking-widest text-stone-400 font-bold">API Provider</label>
                    <select onchange="updateRoleApiProvider(${role.id}, this.value)" class="bg-transparent text-[10px] border-none p-0 outline-none font-bold text-stone-600 focus:ring-0 cursor-pointer">
                        ${(apiKeys.providers || []).map(p => `<option value="${p.id}" ${role.apiProviderId === p.id ? 'selected' : ''}>${p.name}</option>`).join('')}
                    </select>
                </div>
                <div class="flex items-center justify-between border-b border-stone-200/60 pb-1">
                    <label class="text-[8px] uppercase tracking-widest text-stone-400 font-bold">AI Engine</label>
                    <input type="text" value="${role.model}" onchange="updateRoleModel(${role.id}, this.value)" placeholder="gpt-4, deepseek-chat..." class="bg-transparent text-[10px] border-none p-0 outline-none font-bold text-stone-600 focus:ring-0 text-right w-40">
                </div>
                <div class="space-y-2">
                    <div class="flex justify-between items-center">
                        <label class="text-[8px] uppercase tracking-widest text-stone-400 font-bold">Intellect Balance</label>
                        <span class="text-[8px] text-stone-500 font-mono">${role.temp.toFixed(2)}</span>
                    </div>
                    <input type="range" min="0" max="1" step="0.01" value="${role.temp}" onchange="updateRoleTemp(${role.id}, this.value)" class="w-full cursor-pointer opacity-70 hover:opacity-100 transition-opacity">
                </div>
            </div>
        </div>
    `).join('');
}

// 更新角色
function updateRoleName(id, name) {
    const role = roles.find(r => r.id === id);
    if (role) {
        role.name = name;
        saveConfigToServer();
    }
}

function updateRoleApiProvider(id, providerId) {
    const role = roles.find(r => r.id === id);
    if (role) {
        role.apiProviderId = providerId;
        saveConfigToServer();
    }
}

function updateRoleModel(id, model) {
    const role = roles.find(r => r.id === id);
    if (role) {
        role.model = model;
        saveConfigToServer();
    }
}

function updateRoleTemp(id, temp) {
    const role = roles.find(r => r.id === id);
    if (role) {
        role.temp = parseFloat(temp);
        renderRoles();
        saveConfigToServer();
    }
}

function deleteRole(id) {
    const index = roles.findIndex(r => r.id === id);
    if (index > -1) {
        roles.splice(index, 1);
        renderRoles();
        saveConfigToServer();
    }
}

// 添加角色
document.getElementById('add-role-btn').addEventListener('click', () => {
    roles.push({
        id: Date.now(),
        name: 'New Contributor',
        model: 'GPT-4 Omni',
        temp: 0.7,
        color: 'stone',
        active: false
    });
    renderRoles();
    saveConfigToServer();
});

// 发送消息
document.getElementById('submit-btn').addEventListener('click', sendMessage);
document.getElementById('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// 当前对话历史
let currentConversation = [];

async function sendMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;

    input.value = '';
    const container = document.getElementById('responses-container');

    // 如果是第一条消息，设置问题标题
    if (currentConversation.length === 0) {
        document.getElementById('main-question').textContent = `"${message}"`;
        container.innerHTML = '';
    } else {
        // 用户插入回复
        const userDiv = document.createElement('div');
        userDiv.className = 'space-y-6 my-8 border-l-4 border-blue-500 pl-6';
        userDiv.innerHTML = `<h3 class="text-sm uppercase tracking-widest text-blue-600 font-bold">行深</h3><div class="prose prose-stone">${message}</div>`;
        container.appendChild(userDiv);
    }

    // 添加用户消息到对话历史
    currentConversation.push({ role: 'user', content: message });

    const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation: currentConversation })
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let roleDiv = null;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const lines = decoder.decode(value).split('\n');
        for (const line of lines) {
            if (line.startsWith('data: ')) {
                const data = JSON.parse(line.slice(6));

                if (data.type === 'role') {
                    roleDiv = document.createElement('div');
                    roleDiv.className = 'space-y-6';
                    roleDiv.innerHTML = `<h3 class="text-sm uppercase tracking-widest text-stone-500 font-bold">${data.role}</h3><div class="prose prose-stone content"></div>`;
                    container.appendChild(roleDiv);
                    document.getElementById('chat-scroll-container').scrollTop = document.getElementById('chat-scroll-container').scrollHeight;
                } else if (data.type === 'content') {
                    roleDiv.querySelector('.content').textContent += data.content;
                    document.getElementById('chat-scroll-container').scrollTop = document.getElementById('chat-scroll-container').scrollHeight;
                } else if (data.type === 'skip') {
                    if (roleDiv && roleDiv.parentNode) {
                        roleDiv.parentNode.removeChild(roleDiv);
                    }
                    roleDiv = null;
                } else if (data.type === 'error') {
                    container.innerHTML += `<div class="text-red-600">${data.message}</div>`;
                }
            }
        }
    }

    // 只在第一条消息时保存历史记录
    if (currentConversation.length === 1) {
        saveConversation(message, container.innerHTML);
    } else {
        // 后续消息更新历史记录
        await updateConversation();
    }
}

// 全局人格强度
let globalPersonality = 20;

// 设置面板
let currentTab = 'roles';

function openSettings() {
    document.getElementById('settings-modal').classList.remove('hidden');
    switchTab('roles');
}

function closeSettings() {
    document.getElementById('settings-modal').classList.add('hidden');
}

function switchTab(tab) {
    currentTab = tab;
    ['api', 'roles', 'personal'].forEach(t => {
        document.getElementById(`tab-${t}`).className = `px-6 py-3 text-sm font-medium border-b-2 ${t === tab ? 'border-blue-600 text-blue-600' : 'border-transparent hover:text-blue-600'}`;
    });
    renderTabContent();
}

function renderTabContent() {
    const content = document.getElementById('settings-content');
    if (currentTab === 'api') {
        const providers = apiKeys.providers || [
            { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', apiKey: '' },
            { id: 'claude', name: 'Claude', baseUrl: 'https://api.anthropic.com/v1', apiKey: '' }
        ];
        content.innerHTML = `
            <div class="space-y-4">
                ${providers.map((p, i) => `
                    <div class="border rounded p-4 space-y-3">
                        <div class="flex items-center justify-between">
                            <input type="text" value="${p.name}" onchange="updateProvider(${i}, 'name', this.value)" class="font-medium bg-transparent border-none focus:ring-0 outline-none p-0" placeholder="提供商名称">
                            <button onclick="deleteProvider(${i})" class="text-sm text-red-600 hover:underline">删除</button>
                        </div>
                        <div>
                            <label class="block text-xs text-gray-600 mb-1">Base URL</label>
                            <input type="text" value="${p.baseUrl}" onchange="updateProvider(${i}, 'baseUrl', this.value)" class="w-full px-3 py-2 text-sm border rounded">
                        </div>
                        <div>
                            <label class="block text-xs text-gray-600 mb-1">API Key</label>
                            <input type="password" value="${p.apiKey}" onchange="updateProvider(${i}, 'apiKey', this.value)" class="w-full px-3 py-2 text-sm border rounded">
                        </div>
                    </div>
                `).join('')}
                <button onclick="addProvider()" class="w-full py-2 border-2 border-dashed rounded text-sm text-gray-600 hover:border-gray-400">+ 添加自定义 API</button>
            </div>
        `;
    } else if (currentTab === 'roles') {
        content.innerHTML = `
            <div class="space-y-6">
                <div>
                    <label class="block text-sm font-medium mb-2">人格强度</label>
                    <div class="flex items-center gap-4">
                        <input type="range" min="0" max="100" value="${globalPersonality}" oninput="globalPersonality = this.value; this.nextElementSibling.textContent = this.value; saveConfigToServer()" class="flex-1">
                        <span class="text-sm font-mono w-8">${globalPersonality}</span>
                    </div>
                    <p class="text-xs text-gray-500 mt-1">控制所有角色个性和语气的强度，数值越高对话，设定越能展现各自的鲜明风格</p>
                </div>
                <div class="space-y-3">
                    ${roles.map(role => `
                        <div class="flex items-center gap-3 p-3 border rounded hover:bg-gray-50">
                            <input type="checkbox" ${role.active ? 'checked' : ''} onchange="toggleRole(${role.id}, this.checked)" class="w-4 h-4">
                            <div class="flex-1">
                                <div class="font-medium">${role.name}</div>
                                <div class="text-xs text-gray-500">${role.model}</div>
                            </div>
                            <button onclick="editRole(${role.id})" class="px-3 py-1 text-sm border rounded hover:bg-gray-100">编辑</button>
                            <button onclick="deleteRole(${role.id})" class="px-3 py-1 text-sm text-red-600 border border-red-600 rounded hover:bg-red-50">删除</button>
                        </div>
                    `).join('')}
                </div>
                <button onclick="addNewRole()" class="w-full py-2 border-2 border-dashed rounded text-sm text-gray-600 hover:border-gray-400">+ 添加新角色</button>
            </div>
        `;
    } else {
        content.innerHTML = `<div class="text-gray-500">个人设定功能开发中...</div>`;
    }
}

function updateProvider(index, field, value) {
    if (!apiKeys.providers) apiKeys.providers = [];
    apiKeys.providers[index][field] = value;
    saveConfigToServer();
}

function addProvider() {
    if (!apiKeys.providers) apiKeys.providers = [];
    apiKeys.providers.push({
        id: 'custom_' + Date.now(),
        name: '自定义 API',
        baseUrl: '',
        apiKey: ''
    });
    renderTabContent();
}

function deleteProvider(index) {
    if (confirm('确定删除此 API 配置？')) {
        if (!apiKeys.providers) apiKeys.providers = [];
        apiKeys.providers.splice(index, 1);
        saveConfigToServer();
        renderTabContent();
    }
}

function toggleRole(id, active) {
    const role = roles.find(r => r.id === id);
    if (role) {
        role.active = active;
        saveConfigToServer();
    }
}

let editingRoleId = null;

function editRole(id) {
    editingRoleId = id;
    const role = roles.find(r => r.id === id);
    if (!role) return;

    document.getElementById('edit-role-name').value = role.name;
    document.getElementById('edit-role-model').value = role.model || '';
    document.getElementById('edit-role-temp').value = role.temp || 0.7;
    document.getElementById('edit-role-temp-value').textContent = role.temp || 0.7;
    document.getElementById('edit-role-prompt').value = role.systemPrompt || '';
    document.getElementById('role-edit-modal').classList.remove('hidden');
}

function closeRoleEdit() {
    document.getElementById('role-edit-modal').classList.add('hidden');
    editingRoleId = null;
}

function saveRoleEdit() {
    const role = roles.find(r => r.id === editingRoleId);
    if (role) {
        role.name = document.getElementById('edit-role-name').value;
        role.model = document.getElementById('edit-role-model').value;
        role.temp = parseFloat(document.getElementById('edit-role-temp').value);
        role.systemPrompt = document.getElementById('edit-role-prompt').value;
        saveConfigToServer();
        renderTabContent();
        renderRoles();
    }
    closeRoleEdit();
}

function addNewRole() {
    const name = prompt('新角色名称:');
    if (name) {
        roles.push({
            id: Date.now(),
            name,
            model: 'GPT-4 Omni',
            temp: 0.7,
            color: 'stone',
            active: true,
            systemPrompt: ''
        });
        saveConfigToServer();
        renderTabContent();
        renderRoles();
    }
}

// 历史对话
let conversationHistory = [];

async function loadHistory() {
    conversationHistory = await fetch('/api/history').then(r => r.json());
}

let currentConversationId = null;

async function saveConversation(question, responses) {
    const newConv = {
        id: Date.now(),
        question,
        responses,
        conversation: [...currentConversation],
        timestamp: new Date().toLocaleString('zh-CN')
    };
    currentConversationId = newConv.id;
    conversationHistory.unshift(newConv);
    await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(conversationHistory)
    });
}

async function updateConversation() {
    if (currentConversationId) {
        const conv = conversationHistory.find(c => c.id === currentConversationId);
        if (conv) {
            conv.conversation = [...currentConversation];
            conv.responses = document.getElementById('responses-container').innerHTML;
            await fetch('/api/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(conversationHistory)
            });
        }
    }
}

function showHistory() {
    document.getElementById('history-modal').classList.remove('hidden');
    const list = document.getElementById('history-list');
    list.innerHTML = conversationHistory.length ? conversationHistory.map(conv => `
        <div class="border-b pb-4 mb-4 hover:bg-gray-50 p-3 rounded flex items-start justify-between gap-3">
            <div class="flex-1 cursor-pointer" onclick="loadConversation(${conv.id})">
                <div class="font-medium mb-1">${conv.question.substring(0, 50)}...</div>
                <div class="text-xs text-gray-500">${conv.timestamp}</div>
            </div>
            <button onclick="event.stopPropagation(); deleteConversation(${conv.id})" class="text-gray-400 hover:text-red-600 p-1">
                <iconify-icon icon="lucide:trash-2" class="text-sm"></iconify-icon>
            </button>
        </div>
    `).join('') : '<div class="text-gray-500 text-center">暂无历史记录</div>';
}

function deleteConversation(id) {
    if (confirm('确定删除此对话？')) {
        const index = conversationHistory.findIndex(c => c.id === id);
        if (index > -1) {
            conversationHistory.splice(index, 1);
            fetch('/api/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(conversationHistory)
            });
            showHistory();
        }
    }
}

function closeHistory() {
    document.getElementById('history-modal').classList.add('hidden');
}

function loadConversation(id) {
    const conv = conversationHistory.find(c => c.id === id);
    if (conv) {
        document.getElementById('main-question').textContent = `"${conv.question}"`;
        document.getElementById('responses-container').innerHTML = conv.responses;
        currentConversation = conv.conversation || [];
        currentConversationId = conv.id;
        closeHistory();
    }
}

// 新对话
function newConversation() {
    currentConversation = [];
    currentConversationId = null;
    document.getElementById('main-question').textContent = '"在语言的尽头，我们能否触及真实？"';
    document.getElementById('responses-container').innerHTML = '';
    document.getElementById('chat-input').value = '';
}

// 分享对话
function shareConversation() {
    const container = document.getElementById('responses-container');
    if (!container.children.length) {
        alert('当前没有对话内容可以分享');
        return;
    }
    document.getElementById('share-modal').classList.remove('hidden');
}

function closeShare() {
    document.getElementById('share-modal').classList.add('hidden');
}

function copyConversationText() {
    const question = document.getElementById('main-question').textContent.replace(/"/g, '');
    const container = document.getElementById('responses-container');
    let text = `问题：${question}\n\n`;

    const responses = container.querySelectorAll('.space-y-6:not(.my-8)');
    responses.forEach(response => {
        const name = response.querySelector('h3')?.textContent || '';
        const content = response.querySelector('.content')?.textContent || '';
        if (name && content) {
            text += `${name}：\n${content}\n\n`;
        }
    });

    navigator.clipboard.writeText(text).then(() => {
        alert('对话内容已复制到剪贴板！');
        closeShare();
    }).catch(() => {
        alert('复制失败，请手动复制');
    });
}

async function downloadConversationImage() {
    const chatContainer = document.getElementById('chat-container');
    try {
        const canvas = await html2canvas(chatContainer, {
            backgroundColor: '#faf8f3',
            scale: 2
        });
        const link = document.createElement('a');
        link.download = `对话_${new Date().getTime()}.png`;
        link.href = canvas.toDataURL();
        link.click();
        closeShare();
    } catch (err) {
        alert('生成图片失败：' + err.message);
    }
}

// Settings 按钮
document.querySelector('.bg-stone-900 button').addEventListener('click', openSettings);

// 初始化
loadConfig();
loadHistory();
