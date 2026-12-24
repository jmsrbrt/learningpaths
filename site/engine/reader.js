import { el } from './dom.js';
import { renderBlock } from './registry.js';
import { save } from './storage.js';
import { loadProgress, nextChapter, saveProgress } from './topic.js';

const chapterHref = (topic, chapter) => `#/t/${topic.id}/${chapter.id}`;

// Who made each picture. Open licenses ask for this, so it is written for grown-ups.
function pictureCredits({ credits }) {
  if (!Array.isArray(credits) || !credits.length) return null;
  return el('details', { class: 'credits' },
    el('summary', { text: 'Picture credits' }),
    el('p', { text: 'Some pictures were resized or cropped.' }),
    el('ul', {}, ...credits.map(({ file, title, author, license, licenseUrl, source }) => el('li', {
      text: [`${title ?? file}, by ${author}`, license, licenseUrl, source !== 'original' && source]
        .filter(Boolean).join('. '),
    }))));
}

// Pages return { node, title, back, mounted?() }. `signal` aborts when the page is left.

export function topicPage({ topic, ctx }) {
  const { chapters } = topic;
  const { done, last } = loadProgress(topic);
  const finished = done.length === chapters.length;
  const next = nextChapter(topic);
  const label = finished ? 'Read it again' : last ? 'Keep reading' : 'Start reading';

  const node = el('div', { class: 'topic' },
    el('img', { class: 'topic-cover', src: ctx.asset(topic.cover), alt: topic.coverAlt }),
    el('h1', {}, ctx.inline(topic.title)),
    topic.subtitle && el('p', { class: 'subtitle' }, ctx.inline(topic.subtitle)),
    finished && el('p', { class: 'finished' }, ctx.inline('🎉 You read the whole story!')),
    el('a', { class: 'button', href: chapterHref(topic, next), text: label }),
    el('h2', { text: 'Chapters' }),
    el('ol', { class: 'chapter-list' }, ...chapters.map((chapter, i) => {
      const isDone = done.includes(chapter.id);
      return el('li', {}, el('a', { href: chapterHref(topic, chapter) },
        el('span', { class: 'chapter-number', 'aria-hidden': 'true', text: isDone ? '✓' : i + 1 }),
        el('span', { text: chapter.title }),
        isDone && el('span', { class: 'visually-hidden', text: '(finished)' })));
    })),
    pictureCredits(topic));
  ctx.enableWords(node);
  return { node, title: topic.title, back: { href: '#/', label: 'All stories' } };
}

export function chapterPage({ topic, ctx }, chapterId, { signal, setProgress }) {
  const { chapters } = topic;
  const index = chapters.findIndex((chapter) => chapter.id === chapterId);
  if (index < 0) throw new Error(`No chapter "${chapterId}" in ${topic.id}`);
  const chapter = chapters[index];
  const previous = chapters[index - 1];
  const next = chapters[index + 1];

  const blocks = (chapter.blocks ?? []).map((block) => renderBlock(block, ctx)).filter(Boolean);
  const forward = el('a', {
    class: 'button',
    href: next ? chapterHref(topic, next) : `#/t/${topic.id}`,
    text: next ? `Next: ${next.title}` : 'Finish',
  });
  const saved = loadProgress(topic);
  const finished = el('p', { class: 'finished', role: 'status' });
  const showFinished = () => finished.replaceChildren(ctx.inline('🎉 You finished this chapter!'));
  if (saved.done.includes(chapter.id)) showFinished();
  const markDone = () => {
    const { done } = loadProgress(topic);
    saveProgress(topic, { done: [...new Set([...done, chapter.id])] });
  };
  forward.addEventListener('click', markDone);

  const node = el('article', { class: 'chapter' },
    el('p', { class: 'chapter-count', text: `Chapter ${index + 1} of ${chapters.length}` }),
    el('h1', {}, ctx.inline(chapter.title)),
    chapter.hook && el('p', { class: 'hook' }, ctx.inline(chapter.hook)),
    ...blocks,
    chapter.takeaway && el('p', { class: 'takeaway' },
      el('strong', {}, ctx.inline('Remember: ')), ctx.inline(chapter.takeaway)),
    finished,
    el('nav', { class: 'chapter-nav', 'aria-label': 'Chapters' },
      forward,
      previous && el('a', {
        class: 'button button-quiet', href: chapterHref(topic, previous), text: 'Go back a chapter',
      })));

  ctx.enableWords(node);
  // A finished quiz also finishes the chapter.
  node.addEventListener('chapterdone', () => {
    markDone();
    showFinished();
  });

  const resumeAt = saved.last === chapter.id && !saved.done.includes(chapter.id) ? saved.block : 0;

  function mounted() {
    let block = resumeAt;
    saveProgress(topic, { last: chapter.id, block });
    save('recent', topic.id); // for "Keep reading" on the home page

    const update = () => {
      if (signal.aborted) return;
      const room = document.documentElement.scrollHeight - innerHeight;
      const read = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 1;
      setProgress((index + read) / chapters.length);
    };
    const remember = () => {
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const visible = blocks.findIndex((b) => b.getBoundingClientRect().bottom > top + 1);
      const current = scrollY <= 0 ? 0 : visible < 0 ? blocks.length - 1 : visible;
      if (current === block) return;
      block = current;
      saveProgress(topic, { block });
    };

    let queued = false;
    addEventListener('scroll', () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (signal.aborted) return;
        update();
        remember();
      });
    }, { passive: true, signal });
    addEventListener('resize', update, { signal });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    signal.addEventListener('abort', () => observer.disconnect());
    update();
    if (blocks[resumeAt] && resumeAt > 0) resume(blocks, resumeAt, signal);
  }

  return {
    node,
    mounted,
    title: `${chapter.title} - ${topic.title}`,
    back: { href: `#/t/${topic.id}`, label: topic.title },
  };
}

// Scroll to where the reader stopped, once images have loaded and the page has its full height.
async function resume(blocks, index, signal) {
  const images = blocks.flatMap((block) => [...block.querySelectorAll('img')]);
  const settled = Promise.allSettled(images.map((img) => img.decode()));
  await Promise.race([settled, new Promise((done) => setTimeout(done, 1500))]);
  if (!signal.aborted && scrollY === 0) blocks[index].scrollIntoView();
}
