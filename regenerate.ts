// Export the source data for editorial translation. Never overwrite translated locales.
import { writeFileSync } from 'node:fs';
import { DUBAI_DISTRICTS } from './src/data';
import { EXTENDED_DISTRICTS } from './src/extendedData';
import { EXPAT_GUIDES } from './src/guideData';

writeFileSync('src/locales/en/data.json', JSON.stringify([...DUBAI_DISTRICTS, ...EXTENDED_DISTRICTS], null, 2));
writeFileSync('src/locales/en/guide.json', JSON.stringify(EXPAT_GUIDES, null, 2));
