/**
 * Real-world benchmark: Does seaq's "no index" approach hold up?
 *
 * Tests the scenario: you have a dataset, user types a search query.
 * For indexed libraries, index is pre-built (realistic for apps).
 * seaq builds its own index on the second search of an array by default, so
 * repeated searches reuse it; "seaq (no index)" scans every time.
 */

import uFuzzy from '@leeoniya/ufuzzy';
import Fuse from 'fuse.js';
import fuzzysort from 'fuzzysort';
import lunr from 'lunr';
import MiniSearch from 'minisearch';
import { describe, test } from 'vite-plus/test';
import { seaq } from '../../src/index';
import { data } from './common';

const { ManyContacts } = data;

// Pre-build indexes (this is how real apps work - build once on load)
const fuseIndex = new Fuse(ManyContacts, {
  keys: ['givenName', 'familyName'],
});

const miniSearchIndex = new MiniSearch({
  fields: ['givenName', 'familyName'],
  storeFields: ['givenName', 'familyName'],
});
miniSearchIndex.addAll(
  ManyContacts.map((c, i) => ({ id: i, givenName: c.givenName, familyName: c.familyName })),
);

const lunrIndex = lunr(function () {
  this.field('givenName');
  this.field('familyName');
  ManyContacts.forEach((contact, i) => {
    this.add({ id: i, givenName: contact.givenName, familyName: contact.familyName });
  });
});

// fuzzysort's "index" is an immutable snapshot of prepared targets. Like seaq
// here, it runs with default options (limit: 10, threshold: 0.5). Note that a
// snapshot narrows candidates when a query extends the previous one, so
// repeating the same query benefits from that typing optimization.
const fuzzysortSnapshot = fuzzysort.snapshot(ManyContacts, { keys: ['givenName', 'familyName'] });

const ufuzzyInstance = new uFuzzy();
const ufuzzyHaystack = ManyContacts.map((c) => `${c.givenName} ${c.familyName}`);

// Test queries of different types
const queries = {
  short: 'na',
  medium: 'nath fe',
  long: 'natasha okeefe',
};

describe('10K contacts - search only (index pre-built)', () => {
  describe('short query "na"', () => {
    test('seaq', async ({ bench }) => {
      await bench('seaq', () => {
        seaq(ManyContacts, queries.short, { keys: ['givenName', 'familyName'] });
      }).run();
    });

    test('seaq (no index)', async ({ bench }) => {
      await bench('seaq (no index)', () => {
        seaq(ManyContacts, queries.short, { keys: ['givenName', 'familyName'], cache: false });
      }).run();
    });

    test('fuse.js', async ({ bench }) => {
      await bench('fuse.js', () => {
        fuseIndex.search(queries.short);
      }).run();
    });

    test('fuzzysort', async ({ bench }) => {
      await bench('fuzzysort', () => {
        fuzzysort.go(queries.short, fuzzysortSnapshot);
      }).run();
    });

    test('minisearch', async ({ bench }) => {
      await bench('minisearch', () => {
        miniSearchIndex.search(queries.short);
      }).run();
    });

    test('lunr', async ({ bench }) => {
      await bench('lunr', () => {
        lunrIndex.search(queries.short);
      }).run();
    });

    test('ufuzzy', async ({ bench }) => {
      await bench('ufuzzy', () => {
        ufuzzyInstance.search(ufuzzyHaystack, queries.short);
      }).run();
    });
  });

  describe('medium query "nath fe"', () => {
    test('seaq', async ({ bench }) => {
      await bench('seaq', () => {
        seaq(ManyContacts, queries.medium, { keys: ['givenName', 'familyName'] });
      }).run();
    });

    test('seaq (no index)', async ({ bench }) => {
      await bench('seaq (no index)', () => {
        seaq(ManyContacts, queries.medium, { keys: ['givenName', 'familyName'], cache: false });
      }).run();
    });

    test('fuse.js', async ({ bench }) => {
      await bench('fuse.js', () => {
        fuseIndex.search(queries.medium);
      }).run();
    });

    test('fuzzysort', async ({ bench }) => {
      await bench('fuzzysort', () => {
        fuzzysort.go(queries.medium, fuzzysortSnapshot);
      }).run();
    });

    test('minisearch', async ({ bench }) => {
      await bench('minisearch', () => {
        miniSearchIndex.search(queries.medium);
      }).run();
    });

    test('lunr', async ({ bench }) => {
      await bench('lunr', () => {
        lunrIndex.search(queries.medium);
      }).run();
    });

    test('ufuzzy', async ({ bench }) => {
      await bench('ufuzzy', () => {
        ufuzzyInstance.search(ufuzzyHaystack, queries.medium);
      }).run();
    });
  });

  describe('long query "natasha okeefe"', () => {
    test('seaq', async ({ bench }) => {
      await bench('seaq', () => {
        seaq(ManyContacts, queries.long, { keys: ['givenName', 'familyName'] });
      }).run();
    });

    test('seaq (no index)', async ({ bench }) => {
      await bench('seaq (no index)', () => {
        seaq(ManyContacts, queries.long, { keys: ['givenName', 'familyName'], cache: false });
      }).run();
    });

    test('fuse.js', async ({ bench }) => {
      await bench('fuse.js', () => {
        fuseIndex.search(queries.long);
      }).run();
    });

    test('fuzzysort', async ({ bench }) => {
      await bench('fuzzysort', () => {
        fuzzysort.go(queries.long, fuzzysortSnapshot);
      }).run();
    });

    test('minisearch', async ({ bench }) => {
      await bench('minisearch', () => {
        miniSearchIndex.search(queries.long);
      }).run();
    });

    test('lunr', async ({ bench }) => {
      await bench('lunr', () => {
        lunrIndex.search(queries.long);
      }).run();
    });

    test('ufuzzy', async ({ bench }) => {
      await bench('ufuzzy', () => {
        ufuzzyInstance.search(ufuzzyHaystack, queries.long);
      }).run();
    });
  });
});

// Simulate user typing - each keystroke triggers a new search
describe('10K contacts - simulated typing (index pre-built)', () => {
  const keystrokes = ['n', 'na', 'nat', 'nata', 'natas', 'natash', 'natasha'];

  test('seaq', async ({ bench }) => {
    await bench('seaq', () => {
      for (const query of keystrokes) {
        seaq(ManyContacts, query, { keys: ['givenName', 'familyName'] });
      }
    }).run();
  });

  test('seaq (no index)', async ({ bench }) => {
    await bench('seaq (no index)', () => {
      for (const query of keystrokes) {
        seaq(ManyContacts, query, { keys: ['givenName', 'familyName'], cache: false });
      }
    }).run();
  });

  test('fuse.js', async ({ bench }) => {
    await bench('fuse.js', () => {
      for (const query of keystrokes) {
        fuseIndex.search(query);
      }
    }).run();
  });

  test('fuzzysort', async ({ bench }) => {
    await bench('fuzzysort', () => {
      for (const query of keystrokes) {
        fuzzysort.go(query, fuzzysortSnapshot);
      }
    }).run();
  });

  test('minisearch', async ({ bench }) => {
    await bench('minisearch', () => {
      for (const query of keystrokes) {
        miniSearchIndex.search(query);
      }
    }).run();
  });

  test('lunr', async ({ bench }) => {
    await bench('lunr', () => {
      for (const query of keystrokes) {
        lunrIndex.search(query);
      }
    }).run();
  });

  test('ufuzzy', async ({ bench }) => {
    await bench('ufuzzy', () => {
      for (const query of keystrokes) {
        ufuzzyInstance.search(ufuzzyHaystack, query);
      }
    }).run();
  });
});

// Cold start - no pre-built index, user searches immediately
describe('10K contacts - cold start (build + search)', () => {
  test('seaq', async ({ bench }) => {
    await bench('seaq', () => {
      // cache: false — a truly cold scan (by default, repeating the same array
      // would build and reuse an index)
      seaq(ManyContacts, queries.medium, { keys: ['givenName', 'familyName'], cache: false });
    }).run();
  });

  test('seaq (cache: true, fresh array)', async ({ bench }) => {
    await bench('seaq (cache: true, fresh array)', () => {
      // A new array each iteration, so the index is built every time
      seaq(ManyContacts.slice(), queries.medium, {
        keys: ['givenName', 'familyName'],
        cache: true,
      });
    }).run();
  });

  test('fuse.js', async ({ bench }) => {
    await bench('fuse.js', () => {
      const fuse = new Fuse(ManyContacts, { keys: ['givenName', 'familyName'] });
      fuse.search(queries.medium);
    }).run();
  });

  test('fuzzysort', async ({ bench }) => {
    await bench('fuzzysort', () => {
      // go() on raw objects prepares targets lazily and caches them; clear the
      // cache so every iteration pays the prep cost
      fuzzysort.cleanup();
      fuzzysort.go(queries.medium, ManyContacts, { keys: ['givenName', 'familyName'] });
    }).run();
  });

  test('minisearch', async ({ bench }) => {
    await bench('minisearch', () => {
      const ms = new MiniSearch({ fields: ['givenName', 'familyName'] });
      ms.addAll(
        ManyContacts.map((c, i) => ({ id: i, givenName: c.givenName, familyName: c.familyName })),
      );
      ms.search(queries.medium);
    }).run();
  });

  test('lunr', async ({ bench }) => {
    await bench('lunr', () => {
      const idx = lunr(function () {
        this.field('givenName');
        this.field('familyName');
        ManyContacts.forEach((contact, i) => {
          this.add({ id: i, givenName: contact.givenName, familyName: contact.familyName });
        });
      });
      idx.search(queries.medium);
    }).run();
  });

  test('ufuzzy', async ({ bench }) => {
    await bench('ufuzzy', () => {
      const uf = new uFuzzy();
      const haystack = ManyContacts.map((c) => `${c.givenName} ${c.familyName}`);
      uf.search(haystack, queries.medium);
    }).run();
  });
});
