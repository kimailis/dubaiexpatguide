import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { EXPAT_GUIDES, type GuideArticle } from '../src/guideData';

function destinations(guides: GuideArticle[]) {
  return guides.flatMap(guide => guide.tabs.flatMap(tab => tab.sections.flatMap(section =>
    [section.link, ...(section.listItems ?? []).map(item => item.link)]
      .flatMap(link => link ? [link.url] : [])
  )));
}

test('guide translations keep the same HTTPS destinations as the original', async () => {
  const urls = destinations(EXPAT_GUIDES);
  assert.ok(urls.length > 0);
  for (const value of urls) {
    const url = new URL(value);
    assert.equal(url.protocol, 'https:');
    assert.equal(url.username + url.password, '');
  }
  for (const lang of ['en', 'de', 'es', 'fr', 'ru']) {
    const file = new URL('../src/locales/' + lang + '/guide.json', import.meta.url);
    assert.deepEqual(destinations(JSON.parse(await readFile(file, 'utf8'))), urls, lang);
  }
});
