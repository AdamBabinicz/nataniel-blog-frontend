const { test, expect } = require('@playwright/test');

const TINY_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const MOCK_POST_1 = {
  _id: 'post1',
  title: 'Pierwszy wpis z galerią',
  description: 'Opis wpisu zawierającego kilka zdjęć i film.',
  category: 'foto',
  createdAt: '2026-01-01T12:00:00Z',
  user: { _id: 'u1', username: 'Adam', profilePhoto: { url: 'https://cdn.test/avatar.png' } },
  image: { url: 'https://cdn.test/photo1.png', publicId: 'p1' },
  media: [
    { url: 'https://cdn.test/photo1.png', publicId: 'p1', resourceType: 'image' },
    { url: 'https://cdn.test/photo2.png', publicId: 'p2', resourceType: 'image' },
    { url: 'https://cdn.test/clip.mp4', publicId: 'v1', resourceType: 'video' },
  ],
  likes: [],
  comments: [],
};
const MOCK_POST_LEGACY = {
  _id: 'post2',
  title: 'Stary wpis z 1 zdjęciem',
  description: 'Starszy format posta bez tablicy media.',
  category: 'foto',
  createdAt: '2025-12-01T12:00:00Z',
  user: { _id: 'u1', username: 'Adam', profilePhoto: { url: 'https://cdn.test/avatar.png' } },
  image: { url: 'https://cdn.test/legacy.png', publicId: 'old1' },
  likes: [],
  comments: [],
};

async function setupMocks(page) {
  await page.route('https://cdn.test/**', async (route) => {
    const url = route.request().url();
    if (url.endsWith('.mp4')) return route.fulfill({ status: 200, contentType: 'video/mp4', body: Buffer.from('ftypmp42') });
    return route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG });
  });
  await page.route('https://natanek.onrender.com/api/categories*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ _id: 'c1', title: 'foto' }, { _id: 'c2', title: 'wideo' }]) })
  );
  await page.route('https://natanek.onrender.com/api/posts/post1', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_POST_1) })
  );
  await page.route('https://natanek.onrender.com/api/posts/count', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '2' })
  );
  await page.route('https://natanek.onrender.com/api/posts?*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([MOCK_POST_1, MOCK_POST_LEGACY]) })
  );
  await page.route('https://natanek.onrender.com/api/posts', (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([MOCK_POST_1, MOCK_POST_LEGACY]) });
    }
    return route.continue();
  });
}

test('Home shows multi-media badge and PostDetails switches photos and video', async ({ page }) => {
  await setupMocks(page);
  await page.goto('/');
  await expect(page.getByText('Pierwszy wpis z galerią')).toBeVisible();
  await expect(page.getByText(/2 zdj\. • 1 wideo/)).toBeVisible();
  await page.locator('.post-item').first().getByRole('button', { name: 'Następne medium' }).click();
  await expect(page.locator('.post-item img.post-item-image').first()).toHaveAttribute('src', 'https://cdn.test/photo2.png');
  await page.locator('.post-item').first().getByRole('button', { name: 'Następne medium' }).click();
  await expect(page.locator('.post-item video.post-item-image').first()).toHaveAttribute('src', 'https://cdn.test/clip.mp4');
  await expect(page.getByText('Stary wpis z 1 zdjęciem')).toBeVisible();

  await page.locator('.post-item').first().getByRole('link', { name: /Czytaj więcej/ }).click();
  await expect(page).toHaveURL(/\/posts\/details\/post1/);
  await expect(page.locator('img.post-details-image')).toHaveAttribute('src', 'https://cdn.test/photo1.png');

  await page.getByRole('button', { name: 'Następny' }).click();
  await expect(page.locator('img.post-details-image')).toHaveAttribute('src', 'https://cdn.test/photo2.png');

  await page.getByRole('button', { name: /Wideo/ }).click();
  await expect(page.locator('video.post-details-image')).toHaveAttribute('src', 'https://cdn.test/clip.mp4');
});

test('CreatePost allows selecting multiple photos + video, removing one, and submitting', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('userInfo', JSON.stringify({ _id: 'u1', username: 'Adam', token: 'mock-token', isAdmin: false, profilePhoto: { url: 'https://cdn.test/avatar.png' } }));
  });
  await setupMocks(page);
  let capturedBody = '';
  await page.route('https://natanek.onrender.com/api/posts', async (route) => {
    if (route.request().method() === 'POST') {
      capturedBody = route.request().postDataBuffer().toString('latin1');
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ _id: 'post3', title: 'Nowy' }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([MOCK_POST_1]) });
  });

  await page.goto('/posts/create-post');
  await page.getByPlaceholder('Tytuł posta').fill('Test galerii i filmu');
  await page.locator('select.create-post-input').selectOption('foto');
  await page.getByPlaceholder('Treść postu').fill('Opis posta z kilkoma plikami wideo i foto.');

  await page.locator('input#file').setInputFiles([
    { name: 'photo1.png', mimeType: 'image/png', buffer: TINY_PNG },
    { name: 'photo2.png', mimeType: 'image/png', buffer: TINY_PNG },
    { name: 'clip.mp4', mimeType: 'video/mp4', buffer: Buffer.from('ftypmp42') },
  ]);
  await expect(page.locator('.create-post-preview-item')).toHaveCount(3);
  await page.locator('.create-post-preview-remove').first().click();
  await expect(page.locator('.create-post-preview-item')).toHaveCount(2);

  await page.locator('#rcc-confirm-button').click();
  await page.getByRole('button', { name: 'Wyślij' }).click();
  await expect(page).toHaveURL('/');
  expect(capturedBody).toContain('photo2.png');
  expect(capturedBody).toContain('clip.mp4');
  expect(capturedBody).not.toContain('photo1.png');
});

test('Author can replace post media with multiple files and see updated gallery', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('userInfo', JSON.stringify({ _id: 'u1', username: 'Adam', token: 'mock-token', isAdmin: false, profilePhoto: { url: 'https://cdn.test/avatar.png' } }));
  });
  await setupMocks(page);
  let updatedBody = '';
  await page.route('https://natanek.onrender.com/api/posts/update-image/post1', async (route) => {
    updatedBody = route.request().postDataBuffer().toString('latin1');
    const nextPost = {
      ...MOCK_POST_1,
      media: [
        { url: 'https://cdn.test/new1.png', publicId: 'n1', resourceType: 'image' },
        { url: 'https://cdn.test/new2.mp4', publicId: 'nv1', resourceType: 'video' },
      ],
    };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(nextPost) });
  });

  await page.goto('/posts/details/post1');
  await page.locator('input#file').setInputFiles([
    { name: 'new1.png', mimeType: 'image/png', buffer: TINY_PNG },
    { name: 'new2.mp4', mimeType: 'video/mp4', buffer: Buffer.from('ftypmp42') },
  ]);
  await expect(page.getByText('Wybrano plików: 2')).toBeVisible();
  await page.getByRole('button', { name: 'Wyślij' }).click();
  await expect(page.getByText(/Pomyślnie zaktualizowano/)).toBeVisible();
  await expect(page.locator('img.post-details-image')).toHaveAttribute('src', 'https://cdn.test/new1.png');
  expect(updatedBody).toContain('new1.png');
  expect(updatedBody).toContain('new2.mp4');
});
