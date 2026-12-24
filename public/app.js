/**
 * @typedef {Object} LeaderItem
 * @property {number} userId
 * @property {string | null} name
 * @property {number} count
 */

/**
 * @typedef {Object} PersonalRank
 * @property {number | null} rank
 * @property {number} count
 * @property {number} totalUsers
 * @property {string} name
 */

/**
 * @typedef {Object} LeaderboardData
 * @property {number} currentUserId
 * @property {boolean} hasChat
 * @property {LeaderItem[]} chatLeaders
 * @property {LeaderItem[]} globalLeaders
 * @property {PersonalRank | null} myChatRank
 * @property {PersonalRank | null} myGlobalRank
 */

/** @type {LeaderboardData} */
let state = {
  currentUserId: 0,
  hasChat: false,
  chatLeaders: [],
  globalLeaders: [],
  myChatRank: null,
  myGlobalRank: null,
};
/** @type {'chat' | 'global'} */
let currentTab = "chat";
let currentChatId = 0;
let dataLoaded = false;
let isSharing = false;

const appEl = document.getElementById("app");
const myRankEl = document.getElementById("my-rank");
const tabChatEl = document.getElementById("tab-chat");
const tabGlobalEl = document.getElementById("tab-global");
const tg = window.Telegram?.WebApp;

/**
 * Экранирование HTML-символов в именах пользователей
 * @param {string} str
 */
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Склонение слова "участник" в родительном падеже ("из N ...")
 * @param {number} n
 */
function pluralizeParticipants(n) {
  return n % 10 === 1 && n % 100 !== 11 ? "участника" : "участников";
}

/**
 * Форматирует бейдж места
 * @param {number | null} rank
 */
function formatPlace(rank) {
  if (rank === null) return "—";
  if (rank === 1) return "🥇 #1";
  if (rank === 2) return "🥈 #2";
  if (rank === 3) return "🥉 #3";
  return `#${rank}`;
}

function updateMainButton() {
  if (!tg?.MainButton || !dataLoaded) return;

  const text =
    currentTab === "chat"
      ? "📤 Отправить стату чата"
      : "📤 Отправить общую стату";
  tg.MainButton.setText(text);
  tg.MainButton.show();

  if (!isSharing) {
    tg.MainButton.enable();
  }
}

function renderMyRank() {
  if (!myRankEl) return;

  const myRank = currentTab === "chat" ? state.myChatRank : state.myGlobalRank;
  if (!myRank || !dataLoaded) {
    myRankEl.classList.add("hidden");
    myRankEl.innerHTML = "";
    return;
  }

  const scopeLabel =
    currentTab === "chat" ? "Ваш ранг • Этот чат" : "Ваш ранг • Глобально";
  const safeName = escapeHtml(myRank.name || String(state.currentUserId));
  const place = formatPlace(myRank.rank);
  const metaText =
    myRank.rank !== null
      ? `из ${myRank.totalUsers} ${pluralizeParticipants(myRank.totalUsers)}`
      : myRank.totalUsers > 0
        ? "Вы ещё не отмечались"
        : "Пока никто не отмечался";

  myRankEl.classList.remove("hidden");
  myRankEl.innerHTML = `
    <div class="my-rank-info">
      <div class="my-rank-label">${scopeLabel}</div>
      <div class="my-rank-name">${safeName}</div>
      <div class="my-rank-meta">${metaText}</div>
    </div>
    <div class="my-rank-stats">
      <div class="my-rank-place">${place}</div>
      <div class="my-rank-count">${myRank.count} 💩</div>
    </div>
  `;
}

function render() {
  renderMyRank();
  updateMainButton();

  if (!appEl) return;

  const list = currentTab === "chat" ? state.chatLeaders : state.globalLeaders;
  if (!list || list.length === 0) {
    appEl.innerHTML = `<div class="empty">Пока пусто 🤷‍♂️</div>`;
    return;
  }

  appEl.innerHTML = list
    .map((item, idx) => {
      const medal =
        idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`;
      const isMe = item.userId === state.currentUserId ? "me" : "";
      const safeName = escapeHtml(item.name || String(item.userId));

      return `
      <div class="row ${isMe}">
        <span class="rank">${medal}</span>
        <span class="name">${safeName}</span>
        <span class="count">${item.count}</span>
      </div>
    `;
    })
    .join("");
}

/**
 * @param {'chat' | 'global'} tab
 */
function switchTab(tab) {
  currentTab = tab;
  tabChatEl?.classList.toggle("active", tab === "chat");
  tabGlobalEl?.classList.toggle("active", tab === "global");
  render();
}

function fallbackSwitchInline() {
  if (typeof tg?.switchInlineQuery === "function") {
    tg.switchInlineQuery("", ["users", "groups"]);
  }
}

function handleShareStats() {
  if (!tg || !dataLoaded || isSharing) return;

  tg.HapticFeedback?.impactOccurred?.("light");

  if (typeof tg.shareMessage !== "function") {
    fallbackSwitchInline();
    return;
  }

  isSharing = true;
  tg.MainButton.showProgress(false);
  tg.MainButton.disable();

  tg.Serverless.call(
    "shareStats",
    { chatId: currentChatId, tab: currentTab },
    (err, res) => {
      isSharing = false;
      tg.MainButton.hideProgress();
      tg.MainButton.enable();

      if (err || !res?.preparedMessageId) {
        fallbackSwitchInline();
        return;
      }

      tg.shareMessage(res.preparedMessageId, (sent) => {
        if (sent) {
          tg.HapticFeedback?.notificationOccurred?.("success");
        }
      });
    },
  );
}

// Вешаем обработчики клика на вкладки
tabChatEl?.addEventListener("click", () => switchTab("chat"));
tabGlobalEl?.addEventListener("click", () => switchTab("global"));

// Инициализация Mini App
if (!tg) {
  if (appEl) {
    appEl.innerHTML = `<div class="error">Не удалось загрузить Telegram WebApp SDK</div>`;
  }
} else {
  tg.ready();
  tg.expand();
  tg.MainButton?.onClick(handleShareStats);

  const startParam = tg.initDataUnsafe?.start_param;
  currentChatId = Number(startParam) || 0;

  tg.Serverless.call(
    "getLeaderboard",
    { chatId: currentChatId },
    (err, data) => {
      if (err) {
        if (appEl) {
          appEl.innerHTML = `<div class="error">Ошибка: ${escapeHtml(err.message)}</div>`;
        }
        return;
      }

      state = data;
      dataLoaded = true;
      if (!data.hasChat) {
        if (tabChatEl) tabChatEl.style.display = "none";
        switchTab("global");
      } else {
        render();
      }
    },
  );
}
