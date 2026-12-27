import { config } from '../config.js';

/**
 * Unified LLM adapter with automatic multi-provider fallback:
 * 1. Tries Gemini first (if GEMINI_API_KEY is set).
 * 2. Falls back to Groq (if GROQ_API_KEY is set).
 * 3. Also supports generic LLM_PROVIDER / LLM_API_KEY (groq | gemini | openrouter).
 * Always enforces a strict per-provider timeout and returns null if all fail
 * so callers fall back cleanly to deterministic grounded templates.
 */

function getProviderChain() {
  const chain = [];

  if (config.llm.provider && config.llm.apiKey) {
    chain.push({
      provider: config.llm.provider,
      apiKey: config.llm.apiKey,
      model: config.llm.model,
    });
  }

  if (
    config.llm.geminiApiKey &&
    !chain.some((p) => p.provider === 'gemini' && p.apiKey === config.llm.geminiApiKey)
  ) {
    chain.push({
      provider: 'gemini',
      apiKey: config.llm.geminiApiKey,
      model: config.llm.geminiModel || 'gemini-3.5-flash-lite',
    });
  }

  if (
    config.llm.groqApiKey &&
    !chain.some((p) => p.provider === 'groq' && p.apiKey === config.llm.groqApiKey)
  ) {
    chain.push({
      provider: 'groq',
      apiKey: config.llm.groqApiKey,
      model: config.llm.groqModel || 'openai/gpt-oss-20b',
    });
  }

  return chain;
}

export function isLlmConfigured() {
  return getProviderChain().length > 0;
}

export async function callLlm({ system, prompt, maxTokens = 120, temperature = 0.2, jsonMode = false }) {
  const chain = getProviderChain();
  if (chain.length === 0) return null;

  for (const entry of chain) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.llm.timeoutMs);

    try {
      let result = null;
      if (entry.provider === 'gemini') {
        result = await callGemini({
          apiKey: entry.apiKey,
          model: entry.model || 'gemini-2.0-flash-lite',
          system,
          prompt,
          maxTokens,
          temperature,
          jsonMode,
          signal: controller.signal,
        });
      } else if (entry.provider === 'groq') {
        result = await callOpenAICompatible({
          url: 'https://api.groq.com/openai/v1/chat/completions',
          apiKey: entry.apiKey,
          model: entry.model || 'llama-3.1-8b-instant',
          system,
          prompt,
          maxTokens,
          temperature,
          jsonMode,
          signal: controller.signal,
        });
      } else if (entry.provider === 'openrouter') {
        result = await callOpenAICompatible({
          url: 'https://openrouter.ai/api/v1/chat/completions',
          apiKey: entry.apiKey,
          model: entry.model || 'meta-llama/llama-3.1-8b-instruct:free',
          system,
          prompt,
          maxTokens,
          temperature,
          jsonMode,
          signal: controller.signal,
        });
      }

      if (result) return result;
    } catch (err) {
      console.warn(`[llm] ${entry.provider} failed (${err.message}), trying next fallback...`);
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function callOpenAICompatible({
  url,
  apiKey,
  model,
  system,
  prompt,
  maxTokens,
  temperature,
  jsonMode,
  signal,
}) {
  const body = {
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: prompt },
    ],
    max_tokens: maxTokens,
    temperature,
  };
  if (jsonMode) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

async function callGemini({
  apiKey,
  model,
  system,
  prompt,
  maxTokens,
  temperature,
  jsonMode,
  signal,
}) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: maxTokens,
      temperature,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}
