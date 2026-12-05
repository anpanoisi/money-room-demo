const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat('ja-JP', {
  style: 'currency',
  currency: 'JPY',
  maximumFractionDigits: 0
}).format(Number(n) || 0);

const KEY = 'money-room-demo-v1';
const defaults = {
  cash: 4000000,
  invest: 4000000,
  other: 700000,
  entries: [],
  theme: 'feminine',
  mode: 'light',
  home: 'assets'
};

const categories = {
  food: { label: '食費', icon: '🍚' },
  daily: { label: '日用品', icon: '🧺' },
  transport: { label: '交通費', icon: '🚗' },
  home: { label: '住居費', icon: '🏠' },
  beauty: { label: '美容', icon: '💄' },
  medical: { label: '医療', icon: '🏥' },
  leisure: { label: '娯楽', icon: '🎀' },
  other: { label: 'その他', icon: '🌷' }
};

let state;
try {
  state = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  if (!Array.isArray(state.entries)) state.entries = [];
} catch {
  state = { ...defaults };
}

let selectedCategory = 'food';

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  render();
}

function applyDesign() {
  document.body.className =
    (state.theme === 'feminine' ? '' : `theme-${state.theme}`) +
    (state.mode === 'dark' ? ' dark' : '');

  $('themeSelect').value = state.theme;
  $('modeSelect').value = state.mode;
  $('homeSelect').value = state.home;
}

function render() {
  const total = state.cash + state.invest + state.other;

  $('totalAssets').textContent = money(total);
  $('cashTotal').textContent = money(state.cash);
  $('investTotal').textContent = money(state.invest);
  $('otherTotal').textContent = money(state.other);

  const now = new Date();
  $('monthLabel').textContent =
    `${now.getFullYear()}年${now.getMonth() + 1}月`;

  const month = now.toISOString().slice(0, 7);
  const entries = state.entries.filter(e => e.date?.startsWith(month));

  const income = entries
    .filter(e => e.type === 'income')
    .reduce((a, e) => a + e.amount, 0);

  const expense = entries
    .filter(e => e.type === 'expense')
    .reduce((a, e) => a + e.amount, 0);

  $('incomeDisplay').textContent = money(income);
  $('expenseDisplay').textContent = money(expense);
  $('balanceDisplay').textContent = money(income - expense);

  const row = e => {
    const category = categories[e.category] || categories.other;
    const categoryText = e.type === 'income'
      ? '💰 収入'
      : `${category.icon} ${category.label}`;

    return `
      <div class="entry-row">
        <span>
          <span class="entry-category">${categoryText}</span><br>
          ${escapeHtml(e.name)}
          <span class="muted">(${e.date})</span>
        </span>
        <b class="${e.type === 'income' ? 'positive' : 'negative'}">
          ${e.type === 'income' ? '+' : '−'}${money(e.amount)}
        </b>
      </div>`;
  };

  $('recentList').innerHTML = state.entries.length
    ? state.entries.slice(-4).reverse().map(row).join('')
    : '<p class="muted">まだ記録はありません。</p>';

  $('entryList').innerHTML = state.entries.length
    ? [...state.entries].reverse().map(row).join('')
    : '<p class="muted">まだ記録はありません。</p>';

  $('cashInput').value = state.cash;
  $('investInput').value = state.invest;
  $('otherInput').value = state.other;

  applyDesign();
  updateCategoryButtons();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function updateCategoryButtons() {
  document.querySelectorAll('[data-category]').forEach(button => {
    button.classList.toggle(
      'selected',
      button.dataset.category === selectedCategory
    );
  });
}

function showTab(id) {
  document.querySelectorAll('.view').forEach(v =>
    v.classList.toggle('active', v.id === id)
  );
  document.querySelectorAll('.tab').forEach(t =>
    t.classList.toggle('active', t.dataset.tab === id)
  );
}

document.querySelectorAll('.tab').forEach(b =>
  b.addEventListener('click', () => showTab(b.dataset.tab))
);

document.querySelectorAll('[data-go]').forEach(b =>
  b.addEventListener('click', () => showTab(b.dataset.go))
);

$('settingsShortcut').onclick = () => showTab('settings');

$('entryDate').value = new Date().toISOString().slice(0, 10);

document.querySelectorAll('[data-category]').forEach(button => {
  button.addEventListener('click', () => {
    selectedCategory = button.dataset.category;
    updateCategoryButtons();
  });
});

$('entryType').addEventListener('change', () => {
  const categoryArea = $('categoryArea');
  if (categoryArea) {
    categoryArea.hidden = $('entryType').value === 'income';
  }
});

$('entryForm').addEventListener('submit', e => {
  e.preventDefault();

  const type = $('entryType').value;

  state.entries.push({
    name: $('entryName').value.trim(),
    amount: Number($('entryAmount').value),
    type,
    date: $('entryDate').value,
    category: type === 'expense' ? selectedCategory : null
  });

  e.target.reset();
  selectedCategory = 'food';
  $('entryDate').value = new Date().toISOString().slice(0, 10);

  const categoryArea = $('categoryArea');
  if (categoryArea) categoryArea.hidden = false;

  save();
});

$('clearEntries').onclick = () => {
  if (confirm('家計簿の記録をすべて消去する？')) {
    state.entries = [];
    save();
  }
};

$('saveAssets').onclick = () => {
  state.cash = Number($('cashInput').value) || 0;
  state.invest = Number($('investInput').value) || 0;
  state.other = Number($('otherInput').value) || 0;
  save();
  alert('資産額を保存したよ');
};

$('saveDesign').onclick = () => {
  state.theme = $('themeSelect').value;
  state.mode = $('modeSelect').value;
  state.home = $('homeSelect').value;
  save();
  alert('デザインを保存したよ');
};

$('exportData').onclick = () => {
  const blob = new Blob(
    [JSON.stringify(state, null, 2)],
    { type: 'application/json' }
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'money-room-backup-demo.json';
  a.click();
  URL.revokeObjectURL(a.href);
};

$('importData').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;

  try {
    const imported = JSON.parse(await f.text());
    state = { ...defaults, ...imported };
    if (!Array.isArray(state.entries)) state.entries = [];
    save();
    alert('デモデータを読み込んだよ');
  } catch {
    alert('ファイルを読み込めなかったよ');
  }

  e.target.value = '';
};

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

document.querySelector('.balance').after($('entryForm'));
$('entryForm').after(document.querySelector('.hero'));
render();
