const get = (id) => document.getElementById(id);
const config = window.site;
for (const link of document.querySelectorAll('[data-github]')) link.href = config.github;

// Umami may be missing or blocked.
const track = (name) => window.umami?.track(name);

let download = config.download;

async function findLatest() {
  const response = await fetch(config.release);
  if (!response.ok) return;
  const release = await response.json();
  const version = release.tag_name.replace(/^v/, '');
  for (const link of document.querySelectorAll('[data-version]')) {
    link.textContent = `Version ${version}`;
    link.hidden = false;
  }
  const setup = release.assets.find((asset) => asset.name === `Brollo-Setup-${version}.exe`);
  if (setup) download = setup.browser_download_url;
}
// Without an answer, the page keeps the fixed download address.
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
  track('download-start');
  location.href = download;
  get('done-text').textContent = 'If nothing happens, start it again.';
  show('done', 'Your download has started');
}

function openDialog() {
  const ready = Boolean(config.download);
  get('again').hidden = get('back').hidden = get('warning').hidden = !ready;
  if (ready) {
    updateChoice();
    show('choose', 'Pay what you want');
  } else {
    get('done-text').textContent = 'The first version of Brollo is not out yet. Come back soon.';
    show('done', 'Almost ready');
  }
  dialog.showModal();
  track('download-click');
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
  get('again').textContent = 'Download Brollo';
  show('done', config.kofi ? 'Thank you' : 'Not open yet');
});

for (const button of document.querySelectorAll('[data-download]')) {
  button.addEventListener('click', openDialog);
}
get('close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
