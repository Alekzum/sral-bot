/**
 * @typedef {Object} LeaderItem
 * @property {number} userId
 * @property {string | null} name
 * @property {number} count
 */

/**
 * @typedef {Object} LeaderboardData
 * @property {number} currentUserId
 * @property {boolean} hasChat
 * @property {LeaderItem[]} chatLeaders
 * @property {LeaderItem[]} globalLeaders
 */

/** @type {LeaderboardData} */
let state = {
  currentUserId: 0,
  hasChat: false,
  chatLeaders: [],
  globalLeaders: [],
};
let currentTab = "chat";

const appEl = document.getElementById("app");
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

function render() {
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

  const startParam = tg.initDataUnsafe?.start_param;
  tg.Serverless.call(
    "getLeaderboard",
    { chatId: Number(startParam) || 0 },
    (err, data) => {
      if (err) {
        if (appEl) {
          appEl.innerHTML = `<div class="error">Ошибка: ${escapeHtml(err.message)}</div>`;
        }
        return;
      }

      state = data;
      if (!data.hasChat) {
        if (tabChatEl) tabChatEl.style.display = "none";
        switchTab("global");
      } else {
        render();
      }
    },
  );
}
