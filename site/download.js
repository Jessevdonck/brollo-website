const get = (id) => document.getElementById(id);
const config = window.site;
for (const link of document.querySelectorAll('[data-github]')) link.href = config.github;

// Umami may be missing or blocked.
const track = (name, data) => window.umami?.track(name, data);

const downloads = Object.fromEntries(Object.entries(config.systems).map(([id, system]) => [id, system.download]));

// For a button that does not name a system. An iPad says that it is a Mac, but a Mac has no touch screen.
const visitorSystem = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2 ? 'mac' : 'windows';
let system = visitorSystem;

async function findLatest() {
  const response = await fetch(config.release);
  if (!response.ok) return;
  const release = await response.json();
  const version = release.tag_name.replace(/^v/, '');
  for (const link of document.querySelectorAll('[data-version]')) {
    link.textContent = `Version ${version}`;
    link.hidden = false;
  }
  for (const [id, { file }] of Object.entries(config.systems)) {
    const asset = release.assets.find(({ name }) => name === file.replace('{version}', version));
    if (asset) downloads[id] = asset.browser_download_url;
  }
}
// Without an answer, the page keeps the fixed download addresses.
findLatest().catch(() => {});

const dialog = get('dialog');
const pay = get('pay');
const money = (amount) => config.currency + amount;

function addAmount(value, label) {
  const option = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'amount';
  radio.value = value;
  radio.checked = radio.defaultChecked = value === config.suggested;
  const text = document.createElement('span');
  text.textContent = label;
  option.append(radio, text);
  get('amounts').append(option);
}
config.amounts.forEach((amount) => addAmount(amount, money(amount)));
addAmount('other', 'Other');
get('other').placeholder = money(20);

// null while the typed amount is not usable
function chosenAmount() {
  const value = document.querySelector('[name=amount]:checked').value;
  if (value !== 'other') return Number(value);
  const other = get('other');
  return other.value && other.checkValidity() ? Number(other.value) : null;
}

function updateChoice() {
  const amount = chosenAmount();
  get('other-field').hidden = document.querySelector('[name=amount]:checked').value !== 'other';
  get('free').hidden = amount !== 0;
  pay.hidden = amount === 0;
  pay.classList.toggle('off', amount === null);
  pay.setAttribute('aria-disabled', String(amount === null));
  pay.textContent = amount ? `Give ${money(amount)} on Ko-fi` : 'Give on Ko-fi';
  if (amount && config.kofi) pay.href = `${config.kofi}/${amount}`;
  else pay.removeAttribute('href');
  get('hint').textContent = amount === 0 ? 'The download starts right away.' : 'Ko-fi opens in a new tab. Your download waits here.';
}

function show(step, title) {
  get('choose').hidden = step !== 'choose';
  get('done').hidden = step !== 'done';
  get('dialog-title').textContent = title;
  get('dialog-title').focus();
}

function startDownload() {
  get('again').textContent = 'Start it again';
  track('download-start', { system });
  location.href = downloads[system];
  get('done-text').textContent = 'If nothing happens, start it again.';
  show('done', 'Your download has started');
}

function openDialog(chosenSystem) {
  system = chosenSystem;
  get('free').textContent = `Download for ${config.systems[system].name}`;
  for (const text of document.querySelectorAll('[data-system]')) text.hidden = text.dataset.system !== system;
  updateChoice();
  show('choose', 'Pay what you want');
  dialog.showModal();
  track('download-click', { system });
}

get('choose').addEventListener('input', updateChoice);
get('choose').addEventListener('change', (event) => {
  if (event.target.value === 'other') get('other').focus();
});
get('choose').addEventListener('submit', (event) => {
  event.preventDefault();
  if (chosenAmount()) pay.click();
});
get('free').addEventListener('click', startDownload);
get('again').addEventListener('click', startDownload);
get('back').addEventListener('click', () => show('choose', 'Pay what you want'));
pay.addEventListener('click', () => {
  if (!chosenAmount()) return;
  track('ko-fi-click');
  get('done-text').textContent = config.kofi
    ? 'Finish on Ko-fi in the other tab. You can download Brollo now or afterwards.'
    : 'Giving through Ko-fi is not possible yet. You can already download Brollo.';
  get('again').textContent = `Download for ${config.systems[system].name}`;
  show('done', config.kofi ? 'Thank you' : 'Not open yet');
});

for (const button of document.querySelectorAll('[data-download]')) {
  button.addEventListener('click', () => openDialog(button.dataset.download || visitorSystem));
}
get('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
