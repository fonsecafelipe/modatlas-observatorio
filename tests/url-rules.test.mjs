// SPDX-FileCopyrightText: 2026 Felipe Fonseca
// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl } from '../src/html.mjs';
import { httpUrl } from '../src/package-identity.mjs';

test('interface e validador aceitam os mesmos endereços', () => {
  const urls = ['http://a.invalid', 'https://a.invalid/x?y=1#t', 'HTTPS://a.invalid', 'https:a.invalid', 'javascript:x', 'data:text/html,x',
    '//a.invalid', '/a', 'https://a b', 'https://a|b', 'https://', 'https://u:p@a.invalid/', 'https://a.invalid/"x', '', null, 3];
  for (const url of urls) assert.equal(safeUrl(url) !== null, httpUrl(url), String(url));
});
