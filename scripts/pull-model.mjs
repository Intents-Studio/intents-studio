import { downloadAsset } from '@qvac/sdk';

const modelId = process.argv[2];

if (!modelId) {
  console.error("Please provide a model ID to pull. Usage: node pull-models.mjs <model_id>");
  process.exit(1);
}

console.log(`Pulling model: ${modelId} ...`);

try {
  await downloadAsset({
    assetSrc: modelId,
    onProgress: (progress) => {
      process.stdout.write(`\rDownloading: ${progress.percentage.toFixed(2)}% | ${progress.downloaded} bytes`);
    }
  });
  console.log(`\n\nSuccessfully pulled ${modelId}!`);
} catch (error) {
  console.error('\n\nError pulling model:', error);
}
