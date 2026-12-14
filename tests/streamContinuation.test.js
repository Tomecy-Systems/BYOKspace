import test from 'node:test';
import assert from 'node:assert/strict';
import { streamChatCompletion, hasIncompleteCodeOutput } from '../src/utils/api.js';

test('hasIncompleteCodeOutput distinguishes closed and truncated blocks', () => {
  assert.equal(hasIncompleteCodeOutput('```js\nconst a = 1;'), true);
  assert.equal(hasIncompleteCodeOutput('```js\nconst a = 1;\n```'), false);
  assert.equal(hasIncompleteCodeOutput('<<<FILE: a.php>>>\n<?php'), true);
  assert.equal(hasIncompleteCodeOutput('<<<FILE: a.php>>>\n<?php\n<<<END_FILE>>>'), false);
  assert.equal(hasIncompleteCodeOutput('Plain text answer'), false);
});

function sseResponse(text) {
  const encoder = new TextEncoder();
  const payload = `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\ndata: [DONE]\n\n`;
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(payload));
      controller.close();
    }
  });
  return new Response(body, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' }
  });
}

test('streamChatCompletion auto-continues when a file block is left unclosed', async () => {
  const originalFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => {
    calls += 1;
    return calls === 1
      ? sseResponse('<<<FILE: plugin.php>>>\n<?php\n// partial')
      : sseResponse('\n// rest of file\n<<<END_FILE>>>');
  };

  try {
    const res = await streamChatCompletion({
      messages: [{ role: 'user', content: 'write the plugin' }],
      endpoint: 'https://example.invalid/v1/chat/completions',
      apiKey: 'test-key',
      model: 'test-model'
    });

    assert.equal(calls, 2);
    assert.match(res.content, /partial/);
    assert.match(res.content, /rest of file/);
    assert.match(res.content, /<<<END_FILE>>>/);
  } finally {
    global.fetch = originalFetch;
  }
});
