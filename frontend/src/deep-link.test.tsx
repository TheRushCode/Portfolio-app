import { expect, test } from 'vitest';
import { publicDeepLink } from './deep-link';

test('routes public project and article links with their query and fragment', () => {
  expect(publicDeepLink('therushcode://portfolio/projects/dairysync?ref=app#details')).toBe(
    '/projects/dairysync?ref=app#details',
  );
  expect(publicDeepLink('therushcode://portfolio/blog/release-notes')).toBe('/blog/release-notes');
});

test.each([
  'therushcode://portfolio/admin/login',
  'therushcode://portfolio/projects/%2fadmin',
  'therushcode://another-host/projects',
  'https://portfolio/projects',
  'not a link',
])('ignores untrusted link %s', (link) => {
  expect(publicDeepLink(link)).toBeUndefined();
});
