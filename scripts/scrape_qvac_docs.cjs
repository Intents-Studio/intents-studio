const fs = require('fs');
const path = require('path');
const https = require('https');

// A simple script to crawl docs.qvac.tether.io and save to markdown
const BASE_URL = 'https://docs.qvac.tether.io';
const OUTPUT_DIR = path.join(__dirname, '../docs/qvac_docs');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const urlsToFetch = [
  '/',
  '/introduction/',
  '/quickstart/',
  '/system-requirements/',
  '/installation/',
  '/configuration/',
  '/cli/',
  '/models/download-lifecycle/',
  '/models/sharded-models/',
  '/ai-capabilities/text-generation/',
  '/ai-capabilities/text-embeddings/',
  '/ai-capabilities/rag/',
  '/ai-capabilities/fine-tuning/',
  '/ai-capabilities/multimodal/',
  '/ai-capabilities/image-generation/',
  '/ai-capabilities/video-generation/',
  '/ai-capabilities/transcription/',
  '/ai-capabilities/text-to-speech/',
  '/ai-capabilities/voice-assistant/',
  '/ai-capabilities/translation/',
  '/ai-capabilities/bci/',
  '/ai-capabilities/vla/',
  '/ai-capabilities/ocr/',
  '/ai-capabilities/image-classification/',
  '/p2p-capabilities/delegated-inference/',
  '/p2p-capabilities/blind-relays/',
  '/runtime/cancellation/',
  '/runtime/lifecycle/',
  '/runtime/logging/',
  '/runtime/profiler/',
  '/tutorials/electron/',
  '/tutorials/expo/',
  '/reference/api/',
  '/reference/release-notes/'
];

function fetchHtml(urlPath) {
  return new Promise((resolve, reject) => {
    https.get(BASE_URL + urlPath, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function cleanHtmlToMd(html) {
  // Very crude extraction of the main content using regex
  // Find <main> or the core article content
  let mainMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  if (!mainMatch) {
    mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  }
  let content = mainMatch ? mainMatch[1] : html;
  
  // Remove scripts/styles
  content = content.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  content = content.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  
  // Basic replacements
  content = content.replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n');
  content = content.replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n');
  content = content.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n');
  content = content.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');
  content = content.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, '\n```\n$1\n```\n');
  content = content.replace(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
  content = content.replace(/<[^>]+>/g, ' '); // Strip all other tags
  content = content.replace(/\s+/g, ' ').trim(); // Clean whitespace
  
  // Try to restore newlines for headings
  content = content.replace(/# /g, '\n# ');
  content = content.replace(/## /g, '\n## ');
  content = content.replace(/### /g, '\n### ');
  content = content.replace(/``` /g, '\n```\n');
  
  return content;
}

async function run() {
  console.log('Starting scrape of QVAC docs...');
  for (const urlPath of urlsToFetch) {
    try {
      console.log(`Fetching ${urlPath}...`);
      const html = await fetchHtml(urlPath);
      const markdown = cleanHtmlToMd(html);
      
      let filename = urlPath.replace(/\//g, '_').replace(/^_|_$/g, '') || 'index';
      filename += '.md';
      
      const filepath = path.join(OUTPUT_DIR, filename);
      fs.writeFileSync(filepath, markdown);
      console.log(`Saved ${filepath}`);
    } catch (e) {
      console.error(`Failed to fetch ${urlPath}: ${e.message}`);
    }
  }
  console.log('Done!');
}

run();
