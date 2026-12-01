import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mimeFor } from '../../server/mime.js';

describe('mimeFor maps the two served extensions', () => {
  it('.html is text/html with charset=utf-8', () => {
    assert.equal(mimeFor('.html'), 'text/html; charset=utf-8');
  });

  it('.js is text/javascript with charset=utf-8', () => {
    assert.equal(mimeFor('.js'), 'text/javascript; charset=utf-8');
  });
});

describe('mimeFor returns nothing for any other extension', () => {
  for (const ext of ['.md', '.json', '.css', '']) {
    it(`"${ext}" has no content type`, () => {
      assert.equal(mimeFor(ext), undefined);
    });
  }
});
