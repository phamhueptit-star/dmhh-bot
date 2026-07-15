// In-memory conversation history per user (resets on server restart)
// For production, replace with Redis or a DB.
const store = new Map();

const MAX_HISTORY = 20;

function getHistory(userId) {
  return store.get(userId) || [];
}

function addMessage(userId, role, content) {
  const history = getHistory(userId);
  history.push({ role, content });
  if (history.length > MAX_HISTORY) history.splice(0, history.length - MAX_HISTORY);
  store.set(userId, history);
}

function clearHistory(userId) {
  store.delete(userId);
}

module.exports = { getHistory, addMessage, clearHistory };
