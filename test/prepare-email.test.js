const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

function prepare(t, source, campaign = 'sync-vol-26') {
  const dir = mkdtempSync(join(tmpdir(), 'sync-email-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, 'archive.html');
  const output = join(dir, 'email.html');
  writeFileSync(input, source);
  execFileSync(process.execPath, [join(__dirname, '../prepare-email.js'), input, output, campaign],
    { stdio: 'pipe' });
  assert.equal(readFileSync(input, 'utf8'), source);
  return readFileSync(output, 'utf8');
}

test('Volume 26 (2026 Year in Review) email keeps fallbacks, verified footer, and preferences links', (t) => {
  const source = readFileSync(join(__dirname, '../sogni-sync/26.html'), 'utf8');
  const email = prepare(t, source, 'sync-vol-26');
  for (const copy of [source, email]) {
    assert.ok(copy.includes('60 Paya Lebar Road, #06-28, Paya Lebar Square<br>Singapore 409051'),
      'Volume 26 must carry the registered office in both versions');
    assert.ok(copy.includes('https://discord.sogni.ai'),
      'Volume 26 must use the controlled Discord redirect');
    assert.doesNotMatch(copy, /discord\.com\/invite|discord\.gg/i);
  }
  assert.doesNotMatch(email, /<(video|track|button|script|template|source|svg)\b|data-email-content|SYNC_WEB_ONLY|SYNC_EMAIL_ONLY|@font-face/);
  assert.equal(email.split('{{PREFERENCES_URL}}').length - 1, 1);
  assert.equal(email.split('{{UNSUBSCRIBE_URL}}').length - 1, 1);
  assert.ok(Buffer.byteLength(email) < 102 * 1024, `Email HTML too large: ${Buffer.byteLength(email)} bytes`);
  assert.match(email, /<!--\[if mso\]>/);
  assert.doesNotMatch(email, /(?:href|src)="assets\//);
  for (const image of ['sogni.png', 'watch.jpg', 'swiss-watch.jpg', 'month-01.jpg', 'month-12.jpg']) {
    assert.ok(email.includes('src="https://news.sogni.ai/sogni-sync/assets/26/' + image + '"'),
      `Missing expected Vol 26 image: ${image}`);
  }
  const links = Array.from(email.matchAll(/<a\b[^>]* href="(https:[^"]+)"/g), m => new URL(m[1]));
  const watchLinks = links.filter(url => url.hostname === 'blog.sogni.ai' && url.hash === '#watch');
  assert.deepEqual(watchLinks.map(url => url.searchParams.get('utm_content')),
    ['view_in_browser', 'watch_recap', 'watch_recap_link']);
  const recastCta = links.find(url => url.hostname === 'recast.sogni.ai');
  assert.equal(recastCta.searchParams.get('view'), 'create');
  assert.equal(recastCta.searchParams.get('move'), 'tt-7700194484528729345');
  assert.equal(recastCta.searchParams.get('utm_content'), 'recast_cta');
  assert.doesNotMatch(email, /amp%3B/i);
  for (const link of links) {
    if (link.hostname === 'sogni.ai' || (link.hostname.endsWith('.sogni.ai') && link.hostname !== 'news.sogni.ai')) {
      assert.equal(link.searchParams.get('utm_campaign'), 'sync-vol-26');
    } else {
      assert.equal(link.searchParams.has('utm_campaign'), false);
    }
  }
  const index = readFileSync(join(__dirname, '../sogni-sync/index.html'), 'utf8');
  assert.ok(index.includes('href="26.html"'));
  assert.ok(index.includes('assets/26/thumb.jpg'));
  assert.ok(!index.includes('href="27.html"'), 'Volume 27 must stay hidden from the main archive page');
});

test('Volume 27 (Seedance 2.6 Flash) email keeps linked fallbacks and one unsubscribe link', (t) => {
  const source = readFileSync(join(__dirname, '../sogni-sync/27.html'), 'utf8');
  const email = prepare(t, source, 'sync-vol-27');
  for (const copy of [source, email]) {
    assert.ok(copy.includes('60 Paya Lebar Road, #06-28, Paya Lebar Square<br>Singapore 409051'),
      'Volume 27 must carry the registered office in both versions');
    assert.doesNotMatch(copy, /discord\.com\/invite|discord\.gg/i);
  }
  assert.doesNotMatch(email, /<(video|track|button|script|template|source|svg)\b|data-email-content|SYNC_WEB_ONLY|longPrompt/);
  assert.equal(email.split('{{PREFERENCES_URL}}').length - 1, 1);
  assert.equal(email.split('{{UNSUBSCRIBE_URL}}').length - 1, 1);
  assert.ok(Buffer.byteLength(email) < 102 * 1024);
  assert.match(email, /<!--\[if mso\]>/);
  assert.doesNotMatch(email, /(?:href|src)="assets\//);
  for (const image of ['fresh-powder.gif', 'director.jpg']) {
    assert.ok(email.includes('src="https://news.sogni.ai/sogni-sync/assets/27/' + image + '"'));
  }
  assert.match(email, /Track a snowboarder in red/);
  const links = Array.from(email.matchAll(/<a\b[^>]* href="(https:[^"]+)"/g), m => new URL(m[1]));
  const film = links.find(url => url.pathname.endsWith('/fresh-powder.mp4'));
  assert.ok(film.searchParams.get('v'));
  assert.ok(source.includes('src="assets/27/fresh-powder.mp4' + film.search + '"'));
  const app = links.filter(url => url.searchParams.get('model_id') === 'seedance-2-6-flash');
  assert.deepEqual(app.map(url => url.searchParams.get('utm_content')), ['fresh-powder', 'hero_cta', 'footer_cta']);
  const promo = links.find(url => url.searchParams.get('utm_content') === 'flash-promotion');
  assert.equal(promo.hash, '#seedance-26-flash-1');
  for (const link of links) {
    if (['www.sogni.ai', 'app.sogni.ai', 'docs.sogni.ai', 'discord.sogni.ai'].includes(link.hostname)) {
      assert.equal(link.searchParams.get('utm_campaign'), 'sync-vol-27');
    } else {
      assert.equal(link.searchParams.has('utm_campaign'), false);
    }
  }
});

test('placement follows its link across formatting changes and stays out of other links', (t) => {
  const email = prepare(t, '<!-- SYNC_EMAIL_ONLY <a data-email-content="hero_cta"\n' +
    '  style="color:green" href="https://app.sogni.ai/video?view=create&amp;model_id=flash">Try</a> /SYNC_EMAIL_ONLY -->' +
    '<a href="https://app.sogni.ai/video">Video</a>');
  assert.doesNotMatch(email, /SYNC_EMAIL_ONLY|data-email-content|amp%3B/i);
  assert.match(email, /view=create&model_id=flash&[^"]*utm_content=hero_cta"/);
  assert.match(email, /utm_content=app-video"/);
});

test('a missing closing marker stops preparation before a web block can leak into an email', (t) => {
  assert.throws(() => prepare(t, '<!-- SYNC_WEB_ONLY --><video controls></video>'), /SYNC_WEB_ONLY/);
  assert.throws(() => prepare(t, '<!-- SYNC_EMAIL_ONLY Poster'), /SYNC_EMAIL_ONLY/);
  const nextBlock = '<!-- SYNC_WEB_ONLY -->player<!-- /SYNC_WEB_ONLY -->';
  assert.throws(() => prepare(t, '<!-- SYNC_WEB_ONLY -->intro' + nextBlock), /SYNC_WEB_ONLY/);
});
