/* Writes docs/language.md from the guide, so the two never disagree. */
import { writeFileSync } from 'node:fs';
import { GUIDE } from '../src/language/guide.js';

const text = `# The language\n\nThis page is made from \`src/language/guide.js\` by \`npm run docs\`. The same text is what you give to an AI.\n\n\`\`\`text\n${GUIDE}\n\`\`\`\n`;
writeFileSync(new URL('../docs/language.md', import.meta.url), text);
