import test from 'node:test';
import assert from 'node:assert/strict';
import { isImplementationRequest } from '../src/utils/chatIntent.js';

test('recognizes explicit implementation requests in English and German', () => {
  assert.equal(isImplementationRequest('Kannst du das bitte verbessern?'), true);
  assert.equal(isImplementationRequest('Please fix this bug and update the code.'), true);
  assert.equal(isImplementationRequest('Could you improve this?'), true);
  assert.equal(isImplementationRequest('Możesz poprawić ten kod?'), true);
});

test('keeps status checks and informational questions conversational', () => {
  assert.equal(isImplementationRequest('Alles gemacht?'), false);
  assert.equal(isImplementationRequest('Hast du alles gemacht?'), false);
  assert.equal(isImplementationRequest('Wie würde man das ändern?'), false);
  assert.equal(isImplementationRequest('What changed?'), false);
  assert.equal(isImplementationRequest('Should we build this?'), false);
  assert.equal(isImplementationRequest('What do you think about changing this?'), false);
});

test('treats a short confirmation as implementation only after an implementation offer', () => {
  const history = [
    { role: 'assistant', content: 'Soll ich mit der Umsetzung beginnen?' }
  ];

  assert.equal(isImplementationRequest('Ja, bitte', history), true);
  assert.equal(isImplementationRequest('Ja, bitte'), false);
});
