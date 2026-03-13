# 多角色 AI 聊天室

本地运行的多角色 AI 圆桌讨论系统。输入一个问题，多个 AI 角色依次回复，每个角色能看到前面的讨论内容。

## 快速开始

```bash
npm install
npm start
```

访问 http://localhost:3000

## 配置

首次使用需要配置 API Key：

1. 点击左下角 "Settings & Keys"
2. 输入你的 OpenAI API Key
3. 保存配置

## 功能

- ✅ 多角色顺序回复（圆桌讨论模式）
- ✅ 流式输出，实时显示
- ✅ 界面配置角色（名称、模型、温度、人格）
- ✅ 添加/删除角色
- ✅ 精致的复古编辑风格界面

## 技术栈

- 后端：Node.js + Express
- 前端：原生 HTML/CSS/JS + Tailwind
- AI：OpenAI API（支持 GPT-4、Claude 等）

## 配置文件

`server/config.json` 包含所有配置：

```json
{
  "roles": [...],
  "apiKeys": {
    "openai": "your-key-here"
  }
}
```

也可以在界面中直接修改。
