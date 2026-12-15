/**
 * Tests for session-title: title cleaning, first-prompt extraction, request
 * shaping, and the fresh-session wiring against a fake pi and ctx. No test
 * starts Pi or calls a real provider.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { cleanTitle, firstUserPrompt, titleRequest } from '../pi/extensions/session-title.ts';

describe('cleanTitle', () => {
  it('cleans model output', () => {
    assert.equal(cleanTitle('"Refactor auth module."'), 'Refactor auth module');
    assert.equal(cleanTitle('`Fix login bug`:'), 'Fix login bug');
    assert.equal(cleanTitle('  Update   flake lock  \n'), 'Update flake lock');
    assert.equal(cleanTitle("'Drop unused helpers'"), 'Drop unused helpers');

    assert.equal(cleanTitle('Auth'), undefined);
    assert.equal(cleanTitle(''), undefined);
    assert.equal(cleanTitle('   '), undefined);
    assert.equal(cleanTitle('one two three four five six seven'), undefined);
    assert.equal(cleanTitle('a'.repeat(61)), undefined);
    assert.equal(cleanTitle(`${'x'.repeat(31)} ${'y'.repeat(30)}`), undefined);
  });
});

describe('titleRequest', () => {
  it('caps the prompt and sends no context', () => {
    const prompt = `Explain the title flow. ${'x'.repeat(2500)}`;
    const request = titleRequest(prompt);
    assert.equal(request.messages.length, 1);
    assert.equal(request.messages[0].role, 'user');
    assert.equal(request.messages[0].content.length, 2000);
    assert.equal(request.tools, undefined);
    assert.match(request.systemPrompt ?? '', /2 to 6 words/);
    assert.match(request.systemPrompt ?? '', /same language/i);
    assert.match(request.systemPrompt ?? '', /no file paths, commands, URLs, quotes/i);

    const entries = [
      { type: 'system', message: { role: 'system', content: '' } },
      { type: 'message', message: { role: 'assistant', content: [{ type: 'text', text: 'hi' }] } },
      {
        type: 'message',
        message: {
          role: 'user',
          content: [
            { type: 'text', text: 'Add the pane title' },
            { type: 'image', data: 'x', mimeType: 'image/png' },
          ],
        },
      },
      { type: 'message', message: { role: 'user', content: 'second prompt' } },
    ];
    assert.equal(firstUserPrompt(entries), 'Add the pane title');
    assert.equal(firstUserPrompt([]), undefined);
  });
});
