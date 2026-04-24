const history = [];
let stepMode = false;
let isLoading = false;

// Settings
document.getElementById('creativity').addEventListener('input', function() {
  document.getElementById('creativity-val').textContent = this.value + '%';
});

const stepToggle = document.getElementById('step-toggle');
stepToggle.addEventListener('click', () => {
  stepMode = !stepMode;
  stepToggle.classList.toggle('on', stepMode);
});

// Keyboard
document.getElementById('user-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
  setTimeout(() => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  }, 0);
});

// Send
async function sendMessage() {
  const input = document.getElementById('user-input');
  const text = input.value.trim();
  if (!text || isLoading) return;

  hideWelcome();
  addMessage('user', text);
  input.value = '';
  input.style.height = 'auto';
  showTyping();
  isLoading = true;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,                 
        creativity: parseInt(document.getElementById('creativity').value) / 100,
        session_id: 'default',
      })
    });

    const data = await res.json();
    hideTyping();
    const reply = data.reply || "Sorry, something went wrong.";
    addMessage('chef', reply);
  } catch {
    hideTyping();
    addMessage('chef', '⚠️ Oops! Something went wrong. Please try again.');
  } finally {
    isLoading = false;
  }
}

function sendQuick(text) {
  document.getElementById('user-input').value = text;
  sendMessage();
}

// DOM helpers
function hideWelcome() {
  const w = document.getElementById('welcome');
  if (w) w.remove();
}

function addMessage(role, text) {
  const msgs = document.getElementById('messages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = `
    <div class="msg-avatar">${role === 'chef' ? '👨‍🍳' : '🧑'}</div>
    <div class="msg-bubble">${formatText(text)}</div>
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

let typingEl = null;
function showTyping() {
  const msgs = document.getElementById('messages');
  typingEl = document.createElement('div');
  typingEl.className = 'msg chef';
  typingEl.id = 'typing';
  typingEl.innerHTML = `
    <div class="msg-avatar">👨‍🍳</div>
    <div class="msg-bubble">
      <div class="typing-dots"><span></span><span></span><span></span></div>
    </div>`;
  msgs.appendChild(typingEl);
  msgs.scrollTop = msgs.scrollHeight;
}

function hideTyping() {
  document.getElementById('typing')?.remove();
}

function clearChat() {
  fetch('/api/reset', { method: 'POST' }); 
  const msgs = document.getElementById('messages');
  msgs.innerHTML = `
    <div id="welcome">
      <div class="welcome-icon">🍽️</div>
      <div class="welcome-title">Welcome to the<br><em>Kitchen</em></div>
      <div class="welcome-sub">Tell me what ingredients you have and I'll guide you to something delicious — step by step.</div>
      <div class="quick-chips">
        <div class="chip" onclick="sendQuick('I have chicken, garlic, and lemon.')">🍋 Chicken & Lemon</div>
        <div class="chip" onclick="sendQuick('I have eggs, cheese, and some vegetables.')">🥚 Eggs & Cheese</div>
        <div class="chip" onclick="sendQuick('I have pasta, tomatoes, and basil.')">🍅 Pasta & Tomatoes</div>
        <div class="chip" onclick="sendQuick('What can I make with rice and shrimp?')">🍤 Rice & Shrimp</div>
      </div>
    </div>`;
}

function formatText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g,     '<em>$1</em>')
    .replace(/\n/g,             '<br>');
}