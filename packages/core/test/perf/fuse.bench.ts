import Fuse from 'fuse.js';
import { describe, test } from 'vite-plus/test';
import { CONSECUTIVE_COUNT, data } from './common';

const { Books, ManyContacts } = data;

describe('fuse - single search', () => {
  test('23-books', async ({ bench }) => {
    await bench('23-books', () => {
      const fuse = new Fuse(Books, {
        keys: ['title', 'author.firstName'],
      });
      fuse.search('hi');
    }).run();
  });

  test('10,000-contacts', async ({ bench }) => {
    await bench('10,000-contacts', () => {
      const fuse = new Fuse(ManyContacts, {
        keys: ['givenName', 'familyName'],
      });
      fuse.search('nath fe');
    }).run();
  });
});

describe(`fuse - ${CONSECUTIVE_COUNT} consecutive searches`, () => {
  test('23-books', async ({ bench }) => {
    await bench('23-books', () => {
      const fuse = new Fuse(Books, {
        keys: ['title', 'author.firstName'],
      });
      for (let index = 0; index < CONSECUTIVE_COUNT; index++) {
        fuse.search('hi');
      }
    }).run();
  });

  test('10,000-contacts', async ({ bench }) => {
    await bench('10,000-contacts', () => {
      const fuse = new Fuse(ManyContacts, {
        keys: ['givenName', 'familyName'],
      });
      for (let index = 0; index < CONSECUTIVE_COUNT; index++) {
        fuse.search('nath fe');
      }
    }).run();
  });
});
