import test from 'node:test';
import assert from 'node:assert/strict';
import {browserChannels} from '../tools/browser-channels.mjs';

test('Windows automation tries the Playwright shell before installed browsers',()=>{
  assert.equal(browserChannels('win32')[0],undefined);
  assert.equal(browserChannels('linux')[0],'chrome');
});
