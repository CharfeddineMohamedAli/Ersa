/* Saves files on the person's computer or phone. */
import { $ } from './page.js';

/* outside a Claude artifact, save with an ordinary download link */
const download = {
  save: async ({ filename, data }) => {
    const a = document.createElement('a'),
      url = URL.createObjectURL(data);
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },
};
let saver = null;
export const canSave = () => !!saver;
export const ready = (async () => {
  try {
    saver = window.claude ? await window.claude.use('downloads') : download;
  } catch {}
  $('out').hidden = !saver;
})();
export const save = (filename, data) => saver.save({ filename, data });
/* what to tell people when it didn't work */
export const whyNot = (e, what) =>
  ({
    declined: `Not saved. Tap the button to save the ${what} again.`,
    rate_limited: 'A save is already open. Wait a moment, then try again.',
    host_unavailable: `This app can't save files. Open this page in a browser to save the ${what}.`,
  })[e?.code] || `The ${what} couldn't be saved here. Try opening this page in a browser.`;
