import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from '../src/app/llms.txt/route';
import { siteTools } from '../src/lib/site-content';
import { absoluteUrl } from '../src/lib/site-url';

test('llms.txt maps every canonical tool to one task and description', async () => {
  const response = GET();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') ?? '', /^text\/plain/);

  const text = await response.text();
  assert.ok(text.includes(`Tool count: ${siteTools.length}.`));
  const directory = text.split('## PDF and document tools\n')[1]?.split('## Comparisons and educational content')[0];
  assert.ok(directory);
  const entries = directory.split('\n').filter(line => line.startsWith('- ['));
  assert.equal(entries.length, siteTools.length);

  const questions = new Set<string>();
  for (const tool of siteTools) {
    const prefix = `- [${tool.name}](${absoluteUrl(`/${tool.slug}/`)}): `;
    const matches = entries.filter(entry => entry.startsWith(prefix));
    assert.equal(matches.length, 1, tool.slug);
    const question = matches[0].slice(prefix.length).match(/^How (?:can|do) I [^?]+\?(?= )/)?.[0];
    assert.ok(question, tool.slug);
    assert.ok(!questions.has(question), `Duplicate question: ${question}`);
    questions.add(question);
    assert.ok(matches[0].includes(tool.description), tool.slug);
  }
});
