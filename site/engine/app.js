import { closeCard } from './card.js';
import { el } from './dom.js';
import { libraryPage } from './library.js';
import { initOffline } from './offline.js';
import { chapterPage, topicPage } from './reader.js';
import { initSettings } from './settings.js';
import { stop } from './speech.js';
import { loadTopic } from './topic.js';

const main = document.getElementById('app');
const back = document.getElementById('back');
const bar = document.getElementById('progress');
const appTitle = document.title;

function setProgress(fraction) {
  const percent = Math.round(fraction * 100);
  bar.setAttribute('aria-valuenow', percent);
  bar.firstElementChild.style.width = `${percent}%`;
}

function errorPage() {
  const retry = el('button', { class: 'button', type: 'button', text: 'Try again' });
  retry.addEventListener('click', route);
  return {
    node: el('div', {},
      el('h1', { text: 'Hmm, we can’t find that page' }),
      el('p', { text: 'Let’s try again, or pick another story.' }),
      retry),
    back: { href: '#/', label: 'All stories' },
  };
}

// Routes: #/ (home), #/t/<slug> (topic), #/t/<slug>/<chapter>
async function buildPage(signal) {
  const [section, slug, chapterId, ...rest] = location.hash.replace(/^#?\/?/, '').split('/');
  if (!section) return libraryPage(appTitle);
  if (section !== 't' || !/^[a-z0-9_][a-z0-9-]*$/.test(slug ?? '') || rest.length) {
    throw new Error(`Unknown route ${location.hash}`);
  }
  const loaded = await loadTopic(slug);
  const page = chapterId
    ? chapterPage(loaded, chapterId, { signal, setProgress })
    : topicPage(loaded);
  return { ...page, accent: loaded.topic.accent };
}

let leavePage = new AbortController();
let firstPage = true;

async function route() {
  leavePage.abort();
  leavePage = new AbortController();
  const { signal } = leavePage;
  closeCard();
  stop();

  let page;
  try {
    page = await buildPage(signal);
  } catch (err) {
    console.warn(err);
    page = errorPage();
  }
  if (signal.aborted) return;

  main.replaceChildren(page.node);
  document.title = page.title ? `${page.title} - ${appTitle}` : appTitle;
  document.documentElement.style.removeProperty('--color-accent');
  if (/^#[0-9a-f]{6}$/i.test(page.accent ?? '')) {
    document.documentElement.style.setProperty('--color-accent', page.accent);
  }
  back.hidden = !page.back;
  if (page.back) {
    back.href = page.back.href;
    back.setAttribute('aria-label', `Back to ${page.back.label}`);
  }
  bar.hidden = !page.mounted;
  scrollTo(0, 0);
  page.mounted?.();

  // Move screen reader and keyboard users to the new page.
  if (!firstPage) {
    const heading = main.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
  firstPage = false;
}

history.scrollRestoration = 'manual';
initSettings(document.getElementById('settings'), document.getElementById('open-settings'));
addEventListener('hashchange', route);
route();
initOffline();
