import test from 'node:test';
import assert from 'node:assert/strict';
import { streamChatCompletion } from '../src/utils/api.js';

function sseResponse(lines) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    start(controller) {
      for (const line of lines) controller.enqueue(encoder.encode(line));
      controller.close();
    }
  });
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' }
  });
}

function withMockFetch(lines, fn) {
  const originalFetch = global.fetch;
  global.fetch = async () => sseResponse(lines);
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      global.fetch = originalFetch;
    });
}

test('streamChatCompletion separates OpenAI reasoning_content from visible content', async () => {
  await withMockFetch([
    'data: {"choices":[{"delta":{"reasoning_content":"step one "}}]}\n\n',
    'data: {"choices":[{"delta":{"reasoning_content":"step two"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"Final answer"}}]}\n\n',
    'data: [DONE]\n\n'
  ], async () => {
    const contentDeltas = [];
    const reasoningDeltas = [];
    const res = await streamChatCompletion({
      messages: [{ role: 'user', content: 'hi' }],
      endpoint: 'https://example.invalid/v1/chat/completions',
      apiKey: 'test-key',
      model: 'test-model',
      onDelta: (accumulated) => contentDeltas.push(accumulated),
      onReasoning: (accumulated) => reasoningDeltas.push(accumulated)
    });

    assert.equal(res.content, 'Final answer');
    assert.equal(res.reasoning, 'step one step two');
    assert.ok(contentDeltas.length > 0);
    assert.ok(contentDeltas.every(chunk => !chunk.includes('step one')));
    assert.equal(reasoningDeltas.at(-1), 'step one step two');
  });
});

test('streamChatCompletion separates Anthropic thinking_delta from visible content', async () => {
  await withMockFetch([
    'data: {"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"internal plan"}}\n\n',
    'data: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Visible answer"}}\n\n'
  ], async () => {
    const contentDeltas = [];
    const reasoningDeltas = [];
    const res = await streamChatCompletion({
      messages: [{ role: 'user', content: 'hi' }],
      endpoint: 'https://example.invalid/v1/messages',
      apiKey: 'test-key',
      model: 'claude-test',
      onDelta: (accumulated) => contentDeltas.push(accumulated),
      onReasoning: (accumulated) => reasoningDeltas.push(accumulated)
    });

    assert.equal(res.content, 'Visible answer');
    assert.equal(res.reasoning, 'internal plan');
    assert.ok(contentDeltas.every(chunk => !chunk.includes('internal plan')));
    assert.equal(reasoningDeltas.at(-1), 'internal plan');
  });
});
