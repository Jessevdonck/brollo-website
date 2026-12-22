const samples = [
  { file: 'sunflower', ratio: 1.49, alt: 'A bee on a yellow sunflower', words: 'bee insect sunflower flower yellow garden plant nature' },
  { file: 'train', ratio: 1.5, alt: 'An old train carriage', words: 'old train carriage rust rusty rail railway station wagon' },
  { file: 'bird', ratio: 2, alt: 'A bird on a camera', words: 'bird camera animal branch tree garden nature', time: '0:20' },
  { file: 'cat', ratio: 1.61, alt: 'A cat looking into the camera', words: 'cat kitten pet animal green eyes face' },
  { file: 'beach', ratio: 1, alt: 'People swimming at a beach', words: 'beach sea swimming swim people summer ocean waves holiday water sand' },
  { file: 'city-night', ratio: 1.64, alt: 'A city at night by the water', words: 'city night skyline lights bridge water river buildings skyscraper dark' },
  { file: 'dog', ratio: 1.5, alt: 'A dog behind a wooden fence', words: 'dog puppy fence wood wooden pet animal' },
  { file: 'birthday', ratio: 1.78, alt: 'Candles on birthday cupcakes', words: 'happy birthday party candles cake cupcakes family singing dark', time: '0:00', quote: 'Happy birthday to you', said: 'happy birthday' },
  { file: 'boat', ratio: 0.8, alt: 'A blue boat tied with a rope', words: 'blue boat rope water lake ship' },
  { file: 'pizza', ratio: 1.78, alt: 'Someone cutting a pizza', words: 'pizza food dinner eating cheese tomato lunch' },
  { file: 'bicycle', ratio: 1.52, alt: 'A white bicycle against a wall', words: 'white bicycle bike cycling wheel wall' },
  { file: 'forest', ratio: 1.5, alt: 'Someone walking through a forest', words: 'walk walking hike hiking forest wood woods trees path road person nature' },
];
const suggestions = ['animals', 'hiking in the forest', 'happy birthday'];
const ignored = new Set(['a', 'an', 'the', 'in', 'on', 'at', 'of', 'by', 'with', 'my', 'and', 'behind', 'through', 'to']);
const still = matchMedia('(prefers-reduced-motion: reduce)');

const byId = (id) => document.getElementById(id);
const input = byId('query');
const grid = byId('grid');
let kind = '';

for (const sample of samples) {
  const item = document.createElement('li');
  item.style.setProperty('--ratio', sample.ratio);
  const image = new Image();
  image.src = `photos/${sample.file}.jpg`;
  image.alt = sample.alt;
  item.append(image);
  if (sample.time) {
    const time = document.createElement('span');
    time.textContent = sample.time;
    item.append(time);
  }
  if (sample.quote) {
    sample.quoteLabel = document.createElement('span');
    sample.quoteLabel.className = 'quote';
    sample.quoteLabel.textContent = `“${sample.quote}”`;
    item.append(sample.quoteLabel);
  }
  sample.item = item;
}

function score(sample, terms) {
  const words = sample.words.split(' ');
  return terms.filter((term) => words.some((word) => word === term || word + 's' === term || (term.length > 2 && word.startsWith(term)))).length;
}

// Moves every photo from its old place to its new one.
function layOut(items) {
  const before = new Map([...grid.children].map((item) => [item, item.getBoundingClientRect()]));
  grid.replaceChildren(...items);
  if (still.matches) return;
  for (const item of items) {
    const from = before.get(item);
    const to = item.getBoundingClientRect();
    if (from) {
      item.animate(
        [{ transformOrigin: '0 0', transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }],
        { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    } else {
      item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    }
  }
}

function search() {
  const text = input.value.trim();
  const terms = text.toLowerCase().split(/[^a-z]+/).filter((term) => term && !ignored.has(term));
  const scores = samples.map((sample) => score(sample, terms));
  const best = Math.max(...scores);
  const found = samples.filter((sample, i) => (!text || (best > 0 && scores[i] === best)) && (!kind || (kind === 'video') === Boolean(sample.time)));
  for (const sample of samples) if (sample.quoteLabel) sample.quoteLabel.hidden = !terms.some((term) => sample.said.split(' ').includes(term));

  layOut(found.map((sample) => sample.item));
  byId('clear').hidden = !input.value;
  byId('nothing').hidden = found.length > 0;
  byId('nothing').textContent = `Nothing found for “${text}” in these samples. Try “animals” or “water”.`;
  byId('status').textContent = text ? `${found.length} found` : '';
}

// Keeps the page from jumping when there are only a few results.
function keepHeight() {
  const shown = [...grid.children];
  grid.replaceChildren(...samples.map((sample) => sample.item));
  byId('results').style.minHeight = '';
  byId('results').style.minHeight = `${grid.offsetHeight}px`;
  grid.replaceChildren(...shown);
}

let typing;
function type(text) {
  clearInterval(typing);
  if (still.matches) {
    input.value = text;
    search();
    return;
  }
  let length = 0;
  typing = setInterval(() => {
    input.value = text.slice(0, ++length);
    if (length < text.length) return;
    clearInterval(typing);
    search();
  }, 60);
}

for (const suggestion of suggestions) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = suggestion;
  button.addEventListener('click', () => type(suggestion));
  byId('tries').append(button);
}
for (const button of byId('kinds').children) {
  button.addEventListener('click', () => {
    kind = button.dataset.kind;
    for (const other of byId('kinds').children) other.setAttribute('aria-pressed', String(other === button));
    search();
  });
}
input.addEventListener('pointerdown', () => clearInterval(typing));
input.addEventListener('input', () => {
  clearInterval(typing);
  search();
});
byId('search').addEventListener('submit', (event) => event.preventDefault());
byId('clear').addEventListener('click', () => {
  clearInterval(typing);
  input.value = '';
  search();
  input.focus();
});

search();
keepHeight();
let width = innerWidth;
addEventListener('resize', () => {
  if (width === innerWidth) return;
  width = innerWidth;
  keepHeight();
});
setTimeout(() => {
  if (!input.value && document.activeElement !== input) type('animals');
}, 1500);
