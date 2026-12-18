import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PostItem from '../components/posts/PostItem';
import { getPostMedia, isSafeMediaUrl, isVideoItem } from './postMedia';

test('isSafeMediaUrl allows http/https/blob and blocks javascript/data', () => {
  expect(isSafeMediaUrl('https://res.cloudinary.com/demo/image/upload/a.jpg')).toBe(true);
  expect(isSafeMediaUrl('http://localhost:8000/a.mp4')).toBe(true);
  expect(isSafeMediaUrl('blob:http://localhost:3000/123')).toBe(true);
  expect(isSafeMediaUrl('javascript:alert(1)')).toBe(false);
  expect(isSafeMediaUrl('data:text/html,<script>')).toBe(false);
  expect(isSafeMediaUrl('')).toBe(false);
});

test('getPostMedia handles multi-media array and legacy single image fallback', () => {
  const multi = getPostMedia({
    media: [
      { url: 'https://cdn.example.com/1.jpg', publicId: 'p1', resourceType: 'image' },
      { url: 'https://cdn.example.com/2.jpg', publicId: 'p2', resourceType: 'image' },
      { url: 'https://cdn.example.com/clip.mp4', publicId: 'v1', resourceType: 'video' },
      { url: 'javascript:alert(1)', publicId: 'bad', resourceType: 'image' },
    ],
  });
  expect(multi).toHaveLength(3);
  expect(isVideoItem(multi[2])).toBe(true);

  const legacy = getPostMedia({ image: { url: 'https://cdn.example.com/old.jpg', publicId: 'old' } });
  expect(legacy).toEqual([{ url: 'https://cdn.example.com/old.jpg', publicId: 'old', resourceType: 'image' }]);
  expect(getPostMedia({})).toEqual([]);
});

test('PostItem renders multi-media badge and video-only posts safely', () => {
  const { container } = render(
    <MemoryRouter>
      <PostItem post={{ _id: '1', title: 'Wycieczka', description: 'Opis', category: 'foto', createdAt: '2026-01-01T00:00:00Z', user: { _id: 'u1', username: 'Adam' }, media: [{ url: 'https://cdn.example.com/1.jpg', resourceType: 'image' }, { url: 'https://cdn.example.com/2.jpg', resourceType: 'image' }, { url: 'https://cdn.example.com/clip.mp4', resourceType: 'video' }] }} />
    </MemoryRouter>
  );
  expect(screen.getByText(/2 zdj.*1 wideo/)).toBeInTheDocument();
  expect(container.querySelector('img.post-item-image')).toHaveAttribute('src', 'https://cdn.example.com/1.jpg');

  const videoOnly = render(
    <MemoryRouter>
      <PostItem post={{ _id: '2', title: 'Film', description: 'Opis', category: 'wideo', createdAt: '2026-01-01T00:00:00Z', user: { _id: 'u1', username: 'Adam' }, media: [{ url: 'https://cdn.example.com/clip.mp4', resourceType: 'video' }] }} />
    </MemoryRouter>
  );
  expect(videoOnly.container.querySelector('video.post-item-image')).toBeTruthy();
});
