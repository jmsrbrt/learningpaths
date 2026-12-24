// Ways to break a good topic, and what the validator must say about each.
// The good topic is the demo, copied to a scratch folder as "sample".
//   change(topic)   edit topic.json before checking
//   files           { path: content } to write into the topic folder
//   error, warning  text that must appear in the results
const block = (topic, type) => topic.chapters.flatMap(({ blocks }) => blocks).find((b) => b.type === type);
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>';
const credit = (topic, changes) => Object.assign(topic.credits[0], changes);

export const cases = [
  // Structure
  { name: 'wrong schema version', change: (t) => { t.schemaVersion = 2; }, error: 'schemaVersion must be 1' },
  { name: 'id differs from folder', change: (t) => { t.id = 'other'; }, error: 'must match the folder name' },
  { name: 'missing title', change: (t) => { delete t.title; }, error: 'topic: missing "title"' },
  { name: 'no chapters', change: (t) => { t.chapters = []; }, error: 'at least one chapter' },
  { name: 'duplicate chapter id', change: (t) => { t.chapters[1].id = t.chapters[0].id; }, error: 'duplicate id' },
  { name: 'unknown block type', change: (t) => { block(t, 'text').type = 'video'; }, error: 'unknown block type' },
  { name: 'misspelled field', change: (t) => { block(t, 'image').captoin = 'Hi'; }, error: 'unknown field "captoin"' },
  { name: 'misspelled topic field', change: (t) => { t.subtitel = 'Hi'; }, error: 'unknown field "subtitel"' },
  { name: 'pale accent', change: (t) => { t.accent = '#ffee88'; }, error: 'too light to read' },
  { name: 'capital in tag', change: (t) => { t.tags = ['Nature']; }, error: 'lowercase' },
  { name: 'missing SOURCES.md', noSources: true, error: 'missing SOURCES.md' },
  // Blocks
  { name: 'missing alt text', change: (t) => { delete block(t, 'image').alt; }, error: 'missing "alt"' },
  { name: 'quiz answer out of range', change: (t) => { block(t, 'quiz').questions[0].answer = 3; }, error: '"answer" must be' },
  { name: 'timeline out of order', change: (t) => { block(t, 'timeline').events.reverse(); }, error: 'time order' },
  { name: 'BCE mismatch', change: (t) => { block(t, 'timeline').events[0].date = '1350 CE'; }, error: 'disagree about BCE' },
  { name: 'hotspot off the image', change: (t) => { block(t, 'hotspots').spots[0].x = 101; }, error: 'from 0 to 100' },
  { name: 'too few cards', change: (t) => { block(t, 'flipcards').cards.length = 2; }, error: 'needs 3-6 items' },
  // Text
  { name: 'undefined glossary term', change: (t) => { block(t, 'text').body = 'A [[newt]].'; }, error: '"newt" is used but not defined' },
  { name: 'broken glossary markup', change: (t) => { block(t, 'text').body = 'A [[tadpole swims.'; }, error: 'broken [[glossary]]' },
  { name: 'stray star', change: (t) => { block(t, 'text').body = 'A *big pond.'; }, error: 'without its partner' },
  { name: 'HTML in text', change: (t) => { block(t, 'text').body = 'A <b>big</b> pond.'; }, error: 'HTML is not allowed' },
  // Images and licenses
  { name: 'missing image file', change: (t) => { block(t, 'image').src = 'images/none.svg'; }, error: 'missing image' },
  { name: 'absolute image path', change: (t) => { block(t, 'image').src = '/images/a.svg'; }, error: 'inside the topic folder' },
  { name: 'image outside the topic', change: (t) => { block(t, 'image').src = '../x/a.svg'; }, error: 'inside the topic folder' },
  { name: 'image without a credit', change: (t) => { t.credits.shift(); }, error: 'images/cover.svg: no credits entry' },
  { name: 'credit without a file', change: (t) => credit(t, { file: 'images/gone.svg' }), error: 'no such file' },
  { name: 'non-commercial license', change: (t) => credit(t, { license: 'CC BY-NC 4.0' }), error: 'not one we can use' },
  { name: 'CC BY without a link', change: (t) => credit(t, { license: 'CC BY 4.0' }), error: 'needs a "licenseUrl"' },
  { name: 'vague source', change: (t) => credit(t, { source: 'the web' }), error: '"source" must be' },
  { name: 'image over budget', files: { 'images/cover.svg': SVG + ' '.repeat(600 * 1024) }, error: 'over the 500 KB limit' },
  { name: 'script in an SVG', files: { 'images/cover.svg': SVG.replace('/>', '><script/></svg>') }, error: 'must not contain scripts' },
  { name: 'SVG loads from the web', files: { 'images/cover.svg': SVG.replace('/>', '><image href="https://a.b/c.png"/></svg>') }, error: 'from the web' },
  { name: 'wrong image type', files: { 'images/a.gif': 'x' }, error: 'images must be' },
  // Warnings
  { name: 'placeholder image', change: (t) => credit(t, { license: 'placeholder', author: 'pending', source: undefined }), warning: 'waiting for a real image: images/cover.svg' },
  { name: 'heavy image', files: { 'images/cover.svg': SVG + ' '.repeat(300 * 1024) }, warning: '300 KB' },
  { name: 'unused image', files: { 'images/extra.svg': SVG }, change: (t) => { t.credits.push({ ...t.credits[0], file: 'images/extra.svg' }); }, warning: 'not used by the topic' },
  { name: 'unused glossary entry', change: (t) => { t.glossary.newt = { term: 'newt', definition: 'A small animal.' }; }, warning: '"newt" is never used' },
  { name: 'text too hard', change: (t) => { for (const b of t.chapters[0].blocks) if (b.type === 'text') b.body = 'Extraordinarily complicated ecological relationships characterize freshwater environments everywhere.'; }, warning: 'reading level is about grade' },
  { name: 'long sentence', change: (t) => { block(t, 'text').body = `The frog sat ${'and sat '.repeat(13)}there.`; }, warning: '-word sentence' },
  { name: 'too few words', change: (t) => { t.chapters[0].blocks.length = 4; }, warning: 'words of text' },
  { name: 'same block twice', change: (t) => { const list = t.chapters[1].blocks; list.push(list.at(-1)); }, warning: 'two quiz blocks in a row' },
];
