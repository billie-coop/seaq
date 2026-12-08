import lunr from 'lunr';
import { describe, test } from 'vite-plus/test';
import { CONSECUTIVE_COUNT, data } from './common';

const { Books, ManyContacts } = data;

describe('lunr - single search', () => {
  test('23-books', async ({ bench }) => {
    await bench('23-books', () => {
      const search = lunr(function () {
        this.field('title');
        this.field('author');

        for (const book of Books) {
          this.add({
            title: book.title,
            author: book.author,
          });
        }
      });

      search.search('hi');
    }).run();
  });

  test('10,000-contacts', async ({ bench }) => {
    await bench('10,000-contacts', () => {
      const search = lunr(function () {
        this.field('givenName');
        this.field('familyName');

        for (const contact of ManyContacts) {
          this.add({
            givenName: contact.givenName,
            familyName: contact.familyName,
          });
        }
      });

      search.search('nath fe');
    }).run();
  });
});

describe(`lunr - ${CONSECUTIVE_COUNT} consecutive searches`, () => {
  test('23-books', async ({ bench }) => {
    await bench('23-books', () => {
      const search = lunr(function () {
        this.field('title');
        this.field('author');

        for (const book of Books) {
          this.add({
            title: book.title,
            author: book.author,
          });
        }
      });

      for (let index = 0; index < CONSECUTIVE_COUNT; index++) {
        search.search('hi');
      }
    }).run();
  });

  test('10,000-contacts', async ({ bench }) => {
    await bench('10,000-contacts', () => {
      const search = lunr(function () {
        this.field('givenName');
        this.field('familyName');

        for (const contact of ManyContacts) {
          this.add({
            givenName: contact.givenName,
            familyName: contact.familyName,
          });
        }
      });

      for (let index = 0; index < CONSECUTIVE_COUNT; index++) {
        search.search('nath fe');
      }
    }).run();
  });
});
