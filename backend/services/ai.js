const { config } = require('../config/env');

function generateText({ prompt, options = {} }) {
  const provider = config.AI_PROVIDER || 'openai';
  return callProvider(provider, 'generateText', { prompt, options });
}

function generateImage({ prompt, options = {} }) {
  const provider = config.AI_PROVIDER || 'openai';
  return callProvider(provider, 'generateImage', { prompt, options });
}

function summarize(text, maxLength = 200) {
  return generateText({
    prompt: `Summarize the following text in ${maxLength} words or less:\n\n${text}`,
    options: { maxLength },
  });
}

function classifyText(text, categories) {
  return generateText({
    prompt: `Classify this text into one of: ${categories.join(', ')}. Return only the category name.\n\nText: ${text}`,
    options: { maxTokens: 10 },
  }).then(r => r.text.trim());
}

function analyzeSentiment(text) {
  return classifyText(text, ['positive', 'negative', 'neutral']);
}

async function callProvider(provider, action, params) {
  if (provider === 'anthropic') {
    return callAnthropic(action, params);
  }
  return callOpenAI(action, params);
}

async function callOpenAI(action, params) {
  return { text: '', provider: 'openai', action };
}

async function callAnthropic(action, params) {
  return { text: '', provider: 'anthropic', action };
}

module.exports = {
  generateText, generateImage, summarize, classifyText, analyzeSentiment,
};
