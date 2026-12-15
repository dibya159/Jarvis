const GEMINI_API_KEY = 'AQ.Ab8RN6LckSHp0_PbkOJFX4wL9DFkWLsAu0pFSNbVOBxRvRFwlw';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

const $ = (id) => document.getElementById(id);
const messages = $('messages');
const input = $('promptInput');
const micBtn = $('micBtn');
const stateLabel = $('stateLabel');
const subLabel = $('subLabel');
const history = [];

function addMessage(role, text) {
  const row = document.createElement('div');
  row.className = `message ${role}`;
  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'Y' : 'J';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  row.append(avatar, bubble);
  messages.append(row);
  messages.scrollTop = messages.scrollHeight;
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN';
  utterance.rate = 1;
  window.speechSynthesis.speak(utterance);
}

function appShortcut(name) {
  const apps = {
    whatsapp: 'https://wa.me/',
    youtube: 'https://www.youtube.com/',
    instagram: 'https://www.instagram.com/',
    chrome: 'https://www.google.com/',
    maps: 'https://maps.google.com/',
    telegram: 'https://t.me/'
  };
  const key = name.toLowerCase();
  const url = apps[key];
  if (!url) return false;
  window.location.href = url;
  return true;
}

function localCommand(text) {
  const t = text.toLowerCase().trim();
  const match = t.match(/(?:open|launch| kholo|खोलो)\s+(whatsapp|youtube|instagram|chrome|maps|telegram)/i);
  if (match) {
    const app = match[1];
    addMessage('assistant', `${app} open karne ki koshish kar raha hoon. Browser ya Android app-link support ke hisaab se app khul sakta hai.`);
    appShortcut(app);
    return true;
  }
  if (/\b(time|समय|kitne baje)\b/.test(t)) {
    const answer = `Abhi ${new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} baj rahe hain.`;
    addMessage('assistant', answer); speak(answer); return true;
  }
  if (/\b(date|tareekh|आज की तारीख)\b/.test(t)) {
    const answer = `Aaj ${new Date().toLocaleDateString('en-IN', {day:'numeric', month:'long', year:'numeric'})} hai.`;
    addMessage('assistant', answer); speak(answer); return true;
  }
  if (/\b(call|phone|dial)\b/.test(t)) {
    const answer = 'Call karne ke liye number ke saath bolo, jaise: call 9876543210. Main phone dialer khol sakta hoon, call tum confirm karoge.';
    addMessage('assistant', answer); speak(answer); return true;
  }
  const phone = t.match(/(?:call|dial)\s+(\+?\d[\d\s-]{7,})/);
  if (phone) {
    const number = phone[1].replace(/[^\d+]/g, '');
    const answer = `Dialer khol raha hoon. Call karne se pehle number check kar lena: ${number}`;
    addMessage('assistant', answer); speak(answer);
    window.location.href = `tel:${number}`; return true;
  }
  return false;
}

async function askJarvis(text) {
  if (!text.trim()) return;
  addMessage('user', text);
  input.value = '';
  if (localCommand(text)) return;

  stateLabel.textContent = 'THINKING';
  subLabel.textContent = 'Jarvis is preparing a response...';

  try {
    history.push({ role: 'user', content: text });
    const contents = history.slice(-12).map(item => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(item.content || '').slice(0, 4000) }]
    }));

    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': GEMINI_API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: 'You are Jarvis, a helpful Android voice assistant. Reply naturally and concisely. Understand Hindi, English and Hinglish. Never claim to have performed an Android action unless the browser actually did it. Explain that a web app cannot freely control other apps or read the screen. Ask for confirmation before consequential actions. Keep responses suitable for a teen user.'
          }]
        },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || `API error ${response.status}`);
    }

    const answer = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || 'Mujhe response nahi mila. Dobara try karo.';
    history.push({ role: 'assistant', content: answer });
    addMessage('assistant', answer);
    speak(answer);
  } catch (error) {
    const answer = `Connection problem: ${error.message}. Internet aur API key check karo.`;
    addMessage('assistant', answer);
  } finally {
    stateLabel.textContent = 'SYSTEM STANDBY';
    subLabel.textContent = 'Tap the microphone and speak naturally.';
  }
}

$('sendBtn').addEventListener('click', () => askJarvis(input.value));
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') askJarvis(input.value); });
document.querySelectorAll('[data-command]').forEach(btn => btn.addEventListener('click', () => askJarvis(btn.dataset.command)));
$('clearBtn').addEventListener('click', () => {
  messages.replaceChildren();
  history.length = 0;
  addMessage('assistant', 'Conversation cleared. Ready for your next command.');
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = 'hi-IN';
  recognition.continuous = false;
  recognition.interimResults = false;
  micBtn.addEventListener('click', () => {
    try { recognition.start(); } catch (_) {}
  });
  recognition.onstart = () => {
    micBtn.classList.add('listening');
    stateLabel.textContent = 'LISTENING';
    subLabel.textContent = 'I am listening...';
  };
  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    askJarvis(transcript);
  };
  recognition.onerror = () => {
    addMessage('assistant', 'Voice input nahi chal paya. Microphone permission aur Chrome browser check karo.');
  };
  recognition.onend = () => {
    micBtn.classList.remove('listening');
    stateLabel.textContent = 'SYSTEM STANDBY';
    subLabel.textContent = 'Tap the microphone and speak naturally.';
  };
} else {
  micBtn.disabled = true;
  micBtn.title = 'Speech recognition is not supported in this browser. Use Chrome on Android or type your message.';
  micBtn.style.opacity = '.45';
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
