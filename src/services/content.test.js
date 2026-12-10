const test = require('node:test');
const assert = require('node:assert/strict');

const contentModulePath = require.resolve('./content');

test('refreshes expired content before returning it', async () => {
  const originalFetch = global.fetch;
  const originalDateNow = Date.now;
  const originalDjangoApiUrl = process.env.DJANGO_API_URL;
  const originalSiteApiKey = process.env.SITE_API_KEY;
  let now = 1000;
  let fetchCount = 0;

  process.env.DJANGO_API_URL = 'https://django.example';
  process.env.SITE_API_KEY = 'test-key';
  Date.now = () => now;
  global.fetch = async () => ({
    ok: true,
    status: 200,
    statusText: 'OK',
    json: async () => ({
      upcomingEvents: [{
        name: 'Live event',
        tagline: '',
        badge: '',
        endsAt: '2999-01-01T00:00:00+00:00',
        flyer: fetchCount++ === 0 ? 'https://images.example/old-flyer.jpg' : '',
        flyerAlt: '',
        specs: [],
      }],
      pastEvent: null,
      heroSlides: [],
    }),
  });
  delete require.cache[contentModulePath];

  try {
    const getContent = require(contentModulePath);
    const initialContent = await getContent();
    now += 6000;
    const refreshedContent = await getContent();

    assert.equal(initialContent.upcoming.events[0].flyer, 'https://images.example/old-flyer.jpg');
    assert.equal(refreshedContent.upcoming.events[0].flyer, '');
    assert.equal(fetchCount, 2);
  } finally {
    global.fetch = originalFetch;
    Date.now = originalDateNow;
    if (originalDjangoApiUrl === undefined) {
      delete process.env.DJANGO_API_URL;
    } else {
      process.env.DJANGO_API_URL = originalDjangoApiUrl;
    }
    if (originalSiteApiKey === undefined) {
      delete process.env.SITE_API_KEY;
    } else {
      process.env.SITE_API_KEY = originalSiteApiKey;
    }
    delete require.cache[contentModulePath];
  }
});