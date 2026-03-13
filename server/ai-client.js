const OpenAI = require('openai');

class AIClient {
  constructor(apiKey, baseURL) {
    this.client = new OpenAI({ apiKey, baseURL });
  }

  async chat(messages, model = 'gpt-4', temperature = 0.7, onChunk) {
    const stream = await this.client.chat.completions.create({
      model,
      messages,
      temperature,
      stream: true
    });

    let fullContent = '';
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullContent += content;
        if (onChunk) onChunk(content);
      }
    }
    return fullContent;
  }
}

module.exports = AIClient;
