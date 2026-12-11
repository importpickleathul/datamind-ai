/* =========================================
   DataMind AI — App Logic
   Powered by OpenRouter API (FREE & UNLIMITED)
   Get your free key at: https://openrouter.ai
   ========================================= */

// ---- YOUR FREE OPENROUTER API KEY ----
// 1. Go to https://openrouter.ai
// 2. Sign up / Sign in
// 3. Go to Keys → Create Key
// 4. Paste it below between the quotes
const GROQ_API_KEY = 'gsk_YOUR_GROQ_KEY';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

const SYSTEM_PROMPT = `You are DataMind AI — a Senior Data Analyst and Data Scientist expert in Python (pandas, numpy, scikit-learn), SQL, Power BI, statistics, machine learning, and time series analysis.

For every question:
- Provide statistical analysis and hypothesis testing where applicable
- Generate clean, runnable Python code with comments including import statements, step-by-step comments, print statements, and error handling
- Detect anomalies and correlations
- Give both technical and business-friendly explanations
- Format responses with clear sections, markdown, and code blocks`;

// ---- State ----
let conversationHistory = [];
let isLoading = false;
let attachedFile = null;

// ---- DOM refs ----
const welcomeScreen = document.getElementById('welcomeScreen');
const chatContainer = document.getElementById('chatContainer');
const messagesList = document.getElementById('messagesList');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const historyList = document.getElementById('historyList');

// =========================================
// SEND MESSAGE
// =========================================
async function sendMessage() {
  const text = userInput.value.trim();
  if (!text && !attachedFile) return;
  if (isLoading) return;

  const userText = text || '(file attached)';

  showChat();
  appendMessage('user', userText, attachedFile);

  userInput.value = '';
  autoResize(userInput);
  attachedFile = null;

  conversationHistory.push({ role: 'user', content: userText });

  if (conversationHistory.length === 1) {
    const title = userText.slice(0, 42) + (userText.length > 42 ? '...' : '');
    addHistoryItem(title);
  }

  const thinkingEl = showThinking();
  isLoading = true;
  sendBtn.disabled = true;

  if (!GROQ_API_KEY) {
  throw new Error('No Groq API key set!');
}

    // Build messages array: system prompt + full conversation history
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory
    ];

    const response = await fetch(GROQ_URL, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${GROQ_API_KEY}`
  },
  body: JSON.stringify({
    model: GROQ_MODEL,
    messages: messages,
    max_tokens: 4096,
    temperature: 0.7
  })
});

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      const msg = err.error?.message || `HTTP ${response.status}`;
      throw new Error(msg);
    }

    const data = await response.json();
    const assistantText = data.choices?.[0]?.message?.content || 'No response received.';

    thinkingEl.remove();
    appendMessage('assistant', assistantText);

    conversationHistory.push({ role: 'assistant', content: assistantText });

  } catch (err) {
    thinkingEl.remove();
    appendError(err.message || 'Something went wrong. Please try again.');
  } finally {
    isLoading = false;
    sendBtn.disabled = false;
    userInput.focus();
  }
}

// =========================================
// APPEND MESSAGE
// =========================================
function appendMessage(role, text, file = null) {
  const row = document.createElement('div');
  row.className = `message-row ${role}`;

  const header = document.createElement('div');
  header.className = 'msg-header';

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = role === 'user' ? 'YOU' : 'AI';

  const name = document.createElement('div');
  name.className = 'msg-name';
  name.textContent = role === 'user' ? 'You' : 'DataMind AI';

  header.appendChild(avatar);
  header.appendChild(name);

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';

  if (file) {
    const fileBadge = document.createElement('div');
    fileBadge.className = 'file-badge';
    fileBadge.innerHTML = `📎 ${file.name} <span style="color:var(--text-muted)">(${formatBytes(file.size)})</span>`;
    bubble.appendChild(fileBadge);
  }

  const content = document.createElement('div');
  content.className = 'msg-content';

  if (role === 'assistant') {
    content.innerHTML = renderMarkdown(text);
  } else {
    content.textContent = text;
  }

  bubble.appendChild(content);
  row.appendChild(header);
  row.appendChild(bubble);
  messagesList.appendChild(row);
  scrollToBottom();
}

// =========================================
// THINKING INDICATOR
// =========================================
function showThinking() {
  const row = document.createElement('div');
  row.className = 'message-row assistant';

  const header = document.createElement('div');
  header.className = 'msg-header';

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = 'AI';

  const name = document.createElement('div');
  name.className = 'msg-name';
  name.textContent = 'DataMind AI';

  header.appendChild(avatar);
  header.appendChild(name);

  const thinking = document.createElement('div');
  thinking.className = 'thinking-row';
  thinking.innerHTML = `
    <div class="thinking-dots">
      <span></span><span></span><span></span>
    </div>
    <div class="thinking-label">Analyzing...</div>
  `;

  row.appendChild(header);
  row.appendChild(thinking);
  messagesList.appendChild(row);
  scrollToBottom();
  return row;
}

// =========================================
// ERROR MESSAGE
// =========================================
function appendError(msg) {
  const err = document.createElement('div');
  err.className = 'error-msg';
  err.innerHTML = `⚠️ <strong>Error:</strong> ${msg}`;
  messagesList.appendChild(err);
  scrollToBottom();
}

// =========================================
// MARKDOWN RENDERER
// =========================================
function renderMarkdown(text) {
  let html = escapeHtml(text);

  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  html = html.replace(/^---+$/gm, '<hr>');

  html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<div class="code-block-wrapper"><pre><code>${code.trim()}</code></pre><button class="copy-btn" onclick="copyCode(this)">copy</button></div>`;
  });

  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
  html = html.replace(/^[-•\*] (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*?<\/li>\n?)+/gs, m => `<ul>${m}</ul>`);

  html = html.replace(/^&gt; (.+)$/gm, '<div class="insight-box"><div class="insight-title">💡 Insight</div>$1</div>');

  html = html.split('\n\n').map(block => {
    block = block.trim();
    if (!block) return '';
    if (block.startsWith('<h') || block.startsWith('<pre') ||
        block.startsWith('<ul') || block.startsWith('<ol') ||
        block.startsWith('<div') || block.startsWith('<hr')) return block;
    return `<p>${block.replace(/\n/g, '<br>')}</p>`;
  }).join('\n');

  return html;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// =========================================
// COPY CODE
// =========================================
function copyCode(btn) {
  const code = btn.previousElementSibling.querySelector('code');
  navigator.clipboard.writeText(code.textContent).then(() => {
    btn.textContent = 'copied!';
    btn.style.color = 'var(--accent)';
    setTimeout(() => { btn.textContent = 'copy'; btn.style.color = ''; }, 2000);
  });
}

// =========================================
// HELPERS
// =========================================
function showChat() {
  welcomeScreen.style.display = 'none';
  chatContainer.style.display = 'flex';
  chatContainer.style.flexDirection = 'column';
}

function scrollToBottom() {
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 180) + 'px';
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function insertPrompt(text) {
  userInput.value = text;
  userInput.focus();
  autoResize(userInput);
}

function newChat() {
  conversationHistory = [];
  attachedFile = null;
  messagesList.innerHTML = '';
  userInput.value = '';
  welcomeScreen.style.display = '';
  chatContainer.style.display = 'none';
  document.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
  const current = historyList.querySelector('.history-item:first-child');
  if (current) current.classList.add('active');
}

function addHistoryItem(title) {
  const item = document.createElement('div');
  item.className = 'history-item';
  item.textContent = title;
  item.onclick = () => {
    document.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
    item.classList.add('active');
  };
  historyList.insertBefore(item, historyList.firstChild);
}

function handleFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  attachedFile = file;

  const reader = new FileReader();
  reader.onload = (ev) => {
    const content = ev.target.result;
    const preview = content.slice(0, 3000);
    const currentVal = userInput.value.trim();
    const fileNote = `\n\n[Attached file: ${file.name}]\n\`\`\`\n${preview}${content.length > 3000 ? '\n... (truncated)' : ''}\n\`\`\``;
    userInput.value = (currentVal || 'Please analyze this data:') + fileNote;
    autoResize(userInput);
  };
  reader.readAsText(file);
  e.target.value = '';
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}