import * as readline from 'readline';
import { loadModel, unloadModel, completion } from '@qvac/sdk';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const colors = {
  reset: '\x1b[0m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  gray: '\x1b[90m',
  bold: '\x1b[1m'
};

let activeModelId: string | null = null;

async function init() {
  console.log(`${colors.cyan}${colors.bold}=== QVAC CLI Agent ===${colors.reset}`);
  console.log(`${colors.gray}Loading local QVAC Inference Engine...${colors.reset}`);

  try {
    // Pick a default small model for CLI demonstration to ensure it loads fast
    const defaultModel = 'QWEN_1_5B_Q4_K_M';
    console.log(`${colors.yellow}Downloading/Loading model: ${defaultModel}${colors.reset}`);
    
    const loadedModel = await loadModel({ modelId: defaultModel });
    activeModelId = loadedModel.modelId;
    
    console.log(`${colors.green}Model Loaded successfully! ID: ${activeModelId}${colors.reset}`);
    console.log(`Type 'exit' or 'quit' to close.\n`);
    
    promptLoop();
  } catch (error: any) {
    console.error(`\n${colors.yellow}Failed to initialize model. Error: ${error.message}${colors.reset}`);
    console.error(`Please ensure your system meets the requirements and try again.`);
    process.exit(1);
  }
}

function promptLoop() {
  rl.question(`\n${colors.cyan}You: ${colors.reset}`, async (input) => {
    const text = input.trim();
    if (!text) return promptLoop();
    
    if (text.toLowerCase() === 'exit' || text.toLowerCase() === 'quit') {
      console.log(`${colors.gray}Unloading models and exiting...${colors.reset}`);
      if (activeModelId) {
        await unloadModel(activeModelId);
      }
      process.exit(0);
    }

    if (!activeModelId) {
      console.log(`Error: No model loaded.`);
      return promptLoop();
    }

    try {
      console.log(`${colors.gray}🧠 Agent is thinking...${colors.reset}`);
      
      const response = await completion({
        modelId: activeModelId,
        messages: [{ role: 'user', content: text }],
        temperature: 0.7,
        maxTokens: 512
      });

      const reply = response.choices[0].message.content;
      console.log(`\n${colors.green}Agent: ${colors.reset}${reply}`);
      
    } catch (error: any) {
      console.log(`\n${colors.yellow}Error during inference: ${error.message}${colors.reset}`);
    }

    promptLoop();
  });
}

// Catch interrupts
rl.on('SIGINT', async () => {
  console.log(`\n${colors.gray}Received SIGINT. Unloading models...${colors.reset}`);
  if (activeModelId) {
    await unloadModel(activeModelId);
  }
  process.exit(0);
});

init();
