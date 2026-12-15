
const AI_ENDPOINT = 'https://jarvis-ai.nhazarika350.workers.dev';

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

  utterance.lang = /[\u0900-\u097F]/.test(text)
    ? 'hi-IN'
    : 'en-IN';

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

  const url = apps[name.toLowerCase()];

  if (!url) return false;

  window.location.href = url;
  return true;
}

function localCommand(text) {
  const t = text.toLowerCase().trim();

  // Open apps
  const match = t.match(
    /(?:open|launch|kholo|खोलो)\s+(whatsapp|youtube|instagram|chrome|maps|telegram)/i
  );

  if (match) {
    const app = match[1];

    addMessage(
      'assistant',
      `${app} open karne ki koshish kar raha hoon.`
    );

    appShortcut(app);
    return true;
  }

  // Call with a phone number
  const phone = t.match(/(?:call|dial)\s+(\+?\d[\d\s-]{7,})/);

  if (phone) {
    const number = phone[1].replace(/[^\d+]/g, '');

    const answer =
      `Dialer khol raha hoon. Number check kar lena: ${number}`;

    addMessage('assistant', answer);
    speak(answer);

    window.location.href = `tel:${number}`;
    return true;
  }

  // Time
  if (/\b(time|समय|kitne baje)\b/.test(t)) {
    const answer =
      `Abhi ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })} baj rahe hain.`;

    addMessage('assistant', answer);
    speak(answer);
    return true;
  }

  // Date
  if (/\b(date|tareekh|आज की तारीख)\b/.test(t)) {
    const answer =
      `Aaj ${new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })} hai.`;

    addMessage('assistant', answer);
    speak(answer);
    return true;
  }

  // Generic call help
  if (/\b(call|phone|dial)\b/.test(t)) {
    const answer =
      'Call karne ke liye number ke saath bolo, jaise call 9876543210. Main dialer khol sakta hoon.';

    addMessage('assistant', answer);
    speak(answer);
    return true;
  }

  return false;
}

async function askJarvis(text) {
  if (!text || !text.trim()) return;

  addMessage('user', text);
  input.value = '';

  if (localCommand(text)) return;

  stateLabel.textContent = 'THINKING';
  subLabel.textContent = 'Jarvis is preparing a response...';

  try {
    history.push({
      role: 'user',
      content: text
    });

    const response = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: history.slice(-12)
      })
    });

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        `Worker returned invalid response: ${raw.slice(0, 250)}`
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        `Server error ${response.status}`
      );
    }

    const answer = data.reply || data.text;

    if (!answer) {
      throw new Error('Worker se empty response mila.');
    }

    history.push({
      role: 'assistant',
      content: answer
    });

    addMessage('assistant', answer);
    speak(answer);

  } catch (error) {
    console.error('Jarvis AI Error:', error);

    const answer =
      `Connection problem: ${error.message}`;

    addMessage('assistant', answer);

  } finally {
    stateLabel.textContent = 'SYSTEM STANDBY';
    subLabel.textContent =
      'Tap the microphone and speak naturally.';
  }
}

// Send button
$('sendBtn').addEventListener('click', () => {
  askJarvis(input.value);
});

// Enter key
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    askJarvis(input.value);
  }
});

// Quick commands
document.querySelectorAll('[data-command]').forEach(btn => {
  btn.addEventListener('click', () => {
    askJarvis(btn.dataset.command);
  });
});

// Clear conversation
$('clearBtn').addEventListener('click', () => {
  messages.replaceChildren();
  history.length = 0;

  addMessage(
    'assistant',
    'Conversation cleared. Ready for your next command.'
  );
});

// Voice recognition
const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();

  recognition.lang = 'hi-IN';
  recognition.continuous = false;
  recognition.interimResults = false;

  micBtn.addEventListener('click', () => {
    try {
      recognition.start();
    } catch (error) {
      console.log(error);
    }
  });

  recognition.onstart = () => {
    micBtn.classList.add('listening');
    stateLabel.textContent = 'LISTENING';
    subLabel.textContent = 'I am listening...';
  };

  recognition.onresult = (event) => {
    const transcript =
      event.results[0][0].transcript;

    askJarvis(transcript);
  };

  recognition.onerror = () => {
    addMessage(
      'assistant',
      'Voice input nahi chal paya. Microphone permission aur Chrome browser check karo.'
    );
  };

  recognition.onend = () => {
    micBtn.classList.remove('listening');
    stateLabel.textContent = 'SYSTEM STANDBY';
    subLabel.textContent =
      'Tap the microphone and speak naturally.';
  };

} else {
  micBtn.disabled = true;
  micBtn.title =
    'Speech recognition is not supported in this browser.';

  micBtn.style.opacity = '.45';
}

// Service Worker
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .catch(error => console.error('Service Worker:', error));
  });
}
