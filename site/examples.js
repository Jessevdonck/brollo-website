const stage = byId('stage');
const strip = byId('strip');
const scenes = {
  photo: { query: 'bee on a sunflower', caption: 'Found by what is in the photo. No tags needed.', run: runPhoto },
  video: { query: 'bird on a camera', caption: 'The video opens at 0:20, when it happens.', run: runVideo },
  speech: { query: 'happy birthday', caption: 'The video opens where these words are sung.', run: runSpeech },
};
const passing = [['pizza', 1.78], ['bicycle', 1.52], ['forest', 1.5], ['cat', 1.61], ['city-night', 1.64], ['train', 1.5], ['sunflower', 1.49], ['dog', 1.5], ['beach', 1], ['boat', 0.8]];
// Loudness of the recording, and the second each word is sung.
const levels = [8, 8, 8, 8, 13, 21, 34, 92, 80, 63, 72, 60, 53, 20, 33, 48, 25, 78, 84, 85, 95, 100, 89, 51, 20, 25, 51, 58, 52, 52, 51, 37, 37, 24, 16, 32, 42, 48, 61, 68, 69, 59, 51, 54, 57, 78, 78, 72, 56, 58, 62, 62, 42, 20, 12, 11, 20, 29, 11, 8, 25, 24, 28, 10];
const lyrics = [['“Happy', 0.45, true], [' birthday', 1.45, true], [' to', 3.2], [' you!”', 3.95]];
const songLength = 5.8;

for (const [file, ratio] of passing) {
  const image = new Image();
  image.src = `photos/${file}.jpg`;
  image.alt = '';
  image.style.setProperty('--ratio', ratio);
  image.classList.toggle('found', file === 'sunflower');
  strip.append(image);
}
for (const level of levels) {
  const bar = document.createElement('i');
  bar.style.setProperty('--level', level);
  byId('wave').append(bar);
}
for (const [text, , match] of lyrics) {
  const word = document.createElement('span');
  word.textContent = text;
  word.classList.toggle('match', Boolean(match));
  byId('words').append(word);
}

let run = 0;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, still.matches ? 0 : ms));
const sceneVideo = (name) => stage.querySelector(`.scene[data-scene=${name}] video`);

let centered = strip.children[1];
function center(image) {
  centered = image;
  strip.style.transform = `translateX(${-(image.offsetLeft + image.offsetWidth / 2)}px)`;
  return strip.style.transform;
}
addEventListener('resize', () => {
  if (!strip.parentElement.hidden) center(centered);
});

async function runPhoto(current) {
  const start = center(strip.children[1]);
  const end = center(strip.querySelector('.found'));
  if (!still.matches) {
    await strip.animate([{ transform: start }, { transform: end }], { duration: 2200, easing: 'cubic-bezier(0.5, 0, 0.15, 1)' }).finished;
  }
  return current === run;
}

async function runVideo() {
  const video = sceneVideo('video');
  video.currentTime = still.matches ? 2 : 0;
  if (!still.matches) video.play().catch(() => {});
  return true;
}

async function runSpeech(current) {
  const video = sceneVideo('speech');
  const bars = [...byId('wave').children];
  const words = [...byId('words').children];
  const show = (time) => {
    bars.forEach((bar, i) => bar.classList.toggle('on', i / bars.length < time / songLength));
    words.forEach((word, i) => word.classList.toggle('on', lyrics[i][1] <= time));
  };
  show(0);
  if (still.matches) {
    show(songLength);
    return true;
  }
  video.currentTime = 0;
  video.play().catch(() => {});
  const started = performance.now();
  const tick = () => {
    if (current !== run) return;
    const time = (performance.now() - started) / 1000;
    show(time);
    if (time < songLength) requestAnimationFrame(tick);
  };
  tick();
  return true;
}

async function playScene(name) {
  const current = ++run;
  const scene = scenes[name];
  for (const button of document.querySelectorAll('.choices button')) button.setAttribute('aria-pressed', String(button.dataset.scene === name));
  for (const element of stage.querySelectorAll('.scene')) element.hidden = element.dataset.scene !== name;
  for (const video of stage.querySelectorAll('video')) video.pause();
  stage.classList.remove('found');
  byId('caption').textContent = '';
  if (name === 'photo') center(strip.children[1]);

  for (let length = still.matches ? scene.query.length : 0; length <= scene.query.length; length++) {
    byId('typed').textContent = scene.query.slice(0, length);
    await wait(45);
    if (current !== run) return;
  }
  await wait(250);
  if (current !== run) return;
  if (name !== 'photo') stage.classList.add('found');
  if (!(await scene.run(current))) return;
  stage.classList.add('found');
  byId('caption').textContent = scene.caption;
}

for (const button of document.querySelectorAll('.choices button')) {
  button.addEventListener('click', () => {
    seen.disconnect();
    playScene(button.dataset.scene);
  });
}
const seen = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting) return;
    seen.disconnect();
    playScene('photo');
  },
  { threshold: 0.5 },
);
seen.observe(stage);
