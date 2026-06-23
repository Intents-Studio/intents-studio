import express from 'express';
import cors from 'cors';
import { loadModel, unloadModel, completion } from '@qvac/sdk';
import { fsToolSchemas, executeFsTool } from './lib/tools/fsTools.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

app.post('/api/load-model', async (req, res) => {
  try {
    const { modelId, modelType, modelConfig } = req.body;
    const loaded = await loadModel({ modelId, modelType, modelConfig });
    res.json({ success: true, modelId: loaded.modelId });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/completion', async (req, res) => {
  try {
    const { modelId, messages } = req.body;
    
    // Inject tools prompt if system prompt not already containing it
    let msgs = [...messages];
    if (msgs.length > 0 && msgs[0].role !== 'system') {
      const toolsPrompt = `
You have access to the following tools:
${JSON.stringify(fsToolSchemas, null, 2)}

If you need to use a tool, respond with a JSON block in this exact format, and nothing else:
\`\`\`json
{
  "thought": "I need to read the file to see its contents",
  "toolCall": {
    "name": "readFile",
    "arguments": { "absolutePath": "/path/to/file.txt" }
  }
}
\`\`\`
Otherwise, respond normally with your thought and text.
`;
      msgs.unshift({ role: 'system', content: toolsPrompt });
    }

    const response = await completion({
      modelId,
      messages: msgs,
      temperature: 0.7,
      maxTokens: 512
    });

    const rawContent = response.choices[0].message.content;
    
    // Basic JSON parsing logic for tool calls
    let resultText = rawContent;
    let thoughtText = 'Executing inference...';
    
    try {
      const jsonMatch = rawContent.match(/```json\n([\s\S]*?)\n```/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed.toolCall) {
          const result = await executeFsTool(parsed.toolCall.name, parsed.toolCall.arguments);
          thoughtText = parsed.thought || `Executing tool ${parsed.toolCall.name}...`;
          resultText = `Result of ${parsed.toolCall.name}:\n${result}`;
        }
      }
    } catch(e) {
      // Ignore parsing errors
    }

    res.json({ success: true, content: resultText, thought: thoughtText });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`QVAC Browser API Proxy Server running on http://localhost:${PORT}`);
});
