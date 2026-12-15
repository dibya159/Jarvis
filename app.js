// Optional: Yahan apni valid Google AI Studio key (AIza...) daal sakte ho.
// Agar key invalid ya empty hui, toh Jarvis automatically Offline Engine + Wikipedia + Web Search par chalega!
const GEMINI_API_KEY = 'AQ.Ab8RN6LckSHp0_PbkOJFX4wL9DFkWLsAu0pFSNbVOBxRvRFwlw';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

const $ = (id) => document.getElementById(id);
const messages = $('messages');
const input = $('promptInput');
const micBtn = $('micBtn');
const stateLabel = $('stateLabel');
const subLabel = $('subLabel');
const history = [];

// Saved Contacts (localStorage se bhi add/update ho sakte hain: "save contact ajay 919876543210")
const DEFAULT_CONTACTS = {
  ajay: '910000000000'
};

function getContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem('jarvis_contacts') || '{}');
    return { ...DEFAULT_CONTACTS, ...saved };
  } catch {
    return { ...DEFAULT_CONTACTS };
  }
}

function saveContact(name, number) {
  const cleanName = name.toLowerCase().trim();
  const cleanNum = number.replace(/[^\d]/g, '');
  if (!cleanName || cleanNum.length < 10) return false;
  const contacts = getContacts();
  contacts[cleanName] = cleanNum.length === 10 ? `91${cleanNum}` : cleanNum;
  localStorage.setItem('jarvis_contacts', JSON.stringify(contacts));
  return true;
}

// 30+ Apps & Deep Links Directory
const APP_DIRECTORY = {
  whatsapp: { url: 'https://wa.me/' },
  youtube: { url: 'https://www.youtube.com/' },
  yt: { url: 'https://www.youtube.com/' },
  instagram: { url: 'https://www.instagram.com/' },
  insta: { url: 'https://www.instagram.com/' },
  telegram: { url: 'https://t.me/' },
  chrome: { url: 'https://www.google.com/' },
  google: { url: 'https://www.google.com/' },
  maps: { url: 'https://maps.google.com/' },
  gmail: { url: 'mailto:' },
  email: { url: 'mailto:' },
  spotify: { url: 'https://open.spotify.com/' },
  facebook: { url: 'https://www.facebook.com/' },
  fb: { url: 'https://www.facebook.com/' },
  twitter: { url: 'https://x.com/' },
  x: { url: 'https://x.com/' },
  snapchat: { url: 'https://www.snapchat.com/' },
  amazon: { url: 'https://www.amazon.in/' },
  flipkart: { url: 'https://www.flipkart.com/' },
  playstore: { url: 'https://play.google.com/store' },
  'play store': { url: 'https://play.google.com/store' },
  github: { url: 'https://github.com/' },
  drive: { url: 'https://drive.google.com/' },
  photos: { url: 'https://photos.google.com/' },
  calendar: { url: 'https://calendar.google.com/' },
  calculator: { url: 'https://www.google.com/search?q=calculator' },
  weather: { url: 'https://www.google.com/search?q=weather' },
  news: { url: 'https://news.google.com/' },
  paytm: { url: 'https://paytm.com/' },
  phonepe: { url: 'https://www.phonepe.com/' },
  gpay: { url: 'https://pay.google.com/' },
  chatgpt: { url: 'https://chatgpt.com/' },
  gemini: { url: 'https://gemini.google.com/' }
};

function addMessage(role, text, linkUrl = '') {
  const row = document.createElement('div');
  row.className = `message ${role}`;
  const avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.textContent = role === 'user' ? 'Y' : 'J';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;

  if (linkUrl) {
    const br = document.createElement('br');
    const a = document.createElement('a');
    a.href = linkUrl;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = '🔗 Open Link / Results';
    a.style.color = '#56d8ec';
    a.style.display = 'inline-block';
    a.style.marginTop = '6px';
    bubble.append(br, a);
  }

  row.append(avatar, bubble);
  messages.append(row);
  messages.scrollTop = messages.scrollHeight;
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN';
  utterance.rate = 1.02;
  window.speechSynthesis.speak(utterance);
}

function launchUrl(url) {
  window.location.href = url;
}

function appShortcut(name) {
  const entry = APP_DIRECTORY[String(name || '').toLowerCase()];
  if (!entry) return false;
  launchUrl(entry.url);
  return true;
}

// Instant Free Web Knowledge (Wikipedia REST API - No API Key Needed)
async function quickWebLookup(query) {
  try {
    const clean = query
      .replace(/^(what is|who is|tell me about|search|google|kya hai|kaun hai|ke bare mein batao|batao)\s+/i, '')
      .replace(/\?+$/, '')
      .trim();
    if (!clean) return null;

    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=1&namespace=0&format=json&origin=*`
    );
    const searchData = await searchRes.json();
    const topTitle = searchData?.[1]?.[0];
    if (!topTitle) return null;

    const summaryRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`
    );
    if (!summaryRes.ok) return null;
    const summaryData = await summaryRes.json();
    if (summaryData?.extract) {
      return {
        text: summaryData.extract.slice(0, 420),
        url: summaryData.content_urls?.desktop?.page || `https://www.google.com/search?q=${encodeURIComponent(clean)}`
      };
    }
    return null;
  } catch {
    return null;
  }
}

// Combinatorial Offline Assistant Engine (1000+ Command Variations)
async function runOfflineAssistant(rawText) {
  const original = rawText.trim();
  const t = original.toLowerCase().replace(/[?!.,]+$/g, '').trim();

  // 1. Greetings & Small Talk
  if (/^(hi|hello|hey|namaste|namaskar|salam|yo|jarvis|sun|suno|hello jarvis|hi jarvis|kaise ho|kya haal hai|kya hal hai|how are you|good morning|good night|good evening|thanks|thank you|shukriya)\b/i.test(t)) {
    let reply = 'Ji boss! Bataiye kya command hai? Main apps khol sakta hoon, YouTube play, WhatsApp message, call, navigation aur web search kar sakta hoon.';
    if (/good morning/i.test(t)) reply = 'Good morning boss! Aaj kya plan hai?';
    else if (/good night/i.test(t)) reply = 'Good night boss! System standby par ja raha hai.';
    else if (/kaise ho|kya haal|kya hal|how are you/i.test(t)) reply = 'Main bilkul badhiya aur ready hoon boss! Aap bataiye kya help karoon?';
    else if (/thanks|thank you|shukriya/i.test(t)) reply = 'Welcome boss! Kabhi bhi command dijiye.';
    addMessage('assistant', reply);
    speak(reply);
    return true;
  }

  // 2. Help / Capabilities
  if (/\b(what can you do|help|commands|features|kya kar sakte ho|tum kya kar sakte ho)\b/i.test(t)) {
    const reply =
      'Boss, main ye sab commands offline aur web se chala sakta hoon:\n' +
      '• Apps kholna: "WhatsApp kholo", "Insta open karo", "Spotify chalao"\n' +
      '• YouTube: "YT pe Mr Indian Hacker ka video play karo"\n' +
      '• WhatsApp Message: "Ajay ko WhatsApp pe message karo: Hello"\n' +
      '• Contact Save: "Save contact Ajay 9876543210"\n' +
      '• Call / SMS: "Call 9876543210" ya "SMS 9876543210 Hello"\n' +
      '• Maps / Rasta: "Maps pe Guwahati ka rasta dikhao"\n' +
      '• Shopping: "Amazon pe shoes search karo"\n' +
      '• Web Search & Knowledge: "Google pe AI news search karo" ya "Elon Musk kaun hai"';
    addMessage('assistant', reply);
    speak('Main apps khol sakta hoon, YouTube video search kar sakta hoon, WhatsApp message, call, maps navigation aur web search kar sakta hoon boss.');
    return true;
  }

  // 3. Save Contact Command
  const saveMatch = t.match(/^(?:save|add)\s+contact\s+([a-z0-9_ ]+?)\s+(\+?\d[\d\s-]{8,})$/i);
  if (saveMatch) {
    const name = saveMatch[1].trim();
    const num = saveMatch[2].trim();
    if (saveContact(name, num)) {
      const reply = `Contact save ho gaya boss: ${name} (${num}). Ab aap "${name} ko WhatsApp pe message karo" bol sakte hain.`;
      addMessage('assistant', reply);
      speak(reply);
    } else {
      addMessage('assistant', 'Valid naam aur 10-digit number do boss, jaise: save contact Ajay 9876543210');
    }
    return true;
  }

  // 4. Math Calculator
  const mathMatch = original.match(/^(?:calculate|calc|solve|hisab)?\s*([\d\s+\-*/().%]+?)(?:\s*(?:kitna hota hai|kya hoga|=))?$/i);
  if (mathMatch && /[\d]\s*[+\-*/%]\s*[\d]/.test(mathMatch[1])) {
    try {
      const expr = mathMatch[1].trim();
      if (/^[0-9+\-*/().%\s]+$/.test(expr)) {
        const result = Function(`"use strict"; return (${expr})`)();
        if (Number.isFinite(result)) {
          const reply = `${expr} = ${result}`;
          addMessage('assistant', reply);
          speak(`Jawab hai ${result}`);
          return true;
        }
      }
    } catch {}
  }

  // 5. YouTube Search / Play / Operate
  if (/\b(yt|youtube)\b/i.test(t) && !/^(?:open|launch|kholo|खोलो)\s+(?:yt|youtube)$/i.test(t)) {
    let query = original
      .replace(/\b(yt|youtube|pe|par|mein|me|on|ka|ki|ke|video|videos|song|gaana|play|chalao|chala do|dikhao|search|karo|open|kholo)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const url = query
      ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
      : 'https://www.youtube.com/';
    const reply = query
      ? `YouTube par "${query}" open kar raha hoon boss.`
      : 'YouTube open kar raha hoon boss.';
    addMessage('assistant', reply, url);
    speak(reply);
    launchUrl(url);
    return true;
  }

  // 6. Spotify / Music Search
  if (/\b(spotify|song|gaana|music)\b/i.test(t) && !/^(?:open|launch|kholo)\s+spotify$/i.test(t)) {
    const query = original
      .replace(/\b(spotify|pe|par|mein|me|on|song|gaana|music|play|chalao|sunao|search|karo)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (query) {
      const url = `https://open.spotify.com/search/${encodeURIComponent(query)}`;
      const reply = `Spotify par "${query}" search karke open kar raha hoon boss.`;
      addMessage('assistant', reply, url);
      speak(reply);
      launchUrl(url);
      return true;
    }
  }

  // 7. WhatsApp Message Command
  if (/\b(whatsapp|wa|message|massage|msg)\b/i.test(t) && !/^(?:open|launch|kholo|खोलो)\s+(?:whatsapp|wa)$/i.test(t)) {
    let target = '';
    let msgText = '';

    const pattern1 = original.match(/^(.+?)\s+ko\s+(?:whatsapp|wa)?\s*(?:pe|par|mai|mein|me)?\s*(?:message|massage|msg)?\s*(?:karo|bhejo|likho|send karo)?(?:\s+(?:whatsapp|wa)\s*(?:mai|mein|me|pe|par)?)?(?:\s*[:\-]\s*(.+))?$/i);
    const pattern2 = original.match(/^(?:send\s+)?(?:whatsapp|wa)\s+(?:message|massage|msg)?\s*(?:to\s+)?([^\s:]+)(?:\s*(?:saying|:|-)\s*(.+))?$/i);

    if (pattern1) {
      target = pattern1[1].trim();
      msgText = (pattern1[2] || '').trim();
    } else if (pattern2) {
      target = pattern2[1].trim();
      msgText = (pattern2[2] || '').trim();
    }

    if (target) {
      const contacts = getContacts();
      const key = target.toLowerCase();
      const digits = contacts[key] || target.replace(/[^\d]/g, '');
      if (digits && digits.length >= 10) {
        const waUrl = msgText
          ? `https://wa.me/${digits}?text=${encodeURIComponent(msgText)}`
          : `https://wa.me/${digits}`;
        const reply = `WhatsApp par ${target} ki chat khol raha hoon boss. Bhejne se pehle message confirm kar lena.`;
        addMessage('assistant', reply, waUrl);
        speak(reply);
        launchUrl(waUrl);
      } else {
        const waUrl = msgText
          ? `https://api.whatsapp.com/send?text=${encodeURIComponent(msgText)}`
          : 'https://wa.me/';
        const reply = `WhatsApp khol raha hoon boss. "${target}" ka number saved nahi hai (save karne ke liye likho: save contact ${target} 9876543210), isliye chat khud select kar lena.`;
        addMessage('assistant', reply, waUrl);
        speak(reply);
        launchUrl(waUrl);
      }
      return true;
    }
  }

  // 8. Maps Navigation / Location Search
  if (/\b(maps|map|rasta|direction|directions|navigate|location|kahan hai)\b/i.test(t) && !/^(?:open|kholo)\s+maps$/i.test(t)) {
    const place = original
      .replace(/\b(google|maps|map|pe|par|mein|me|ka|ki|rasta|direction|directions|navigate|to|location|dikhao|batao|search|karo|open|kholo)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (place) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
      const reply = `Google Maps par "${place}" ka rasta/location open kar raha hoon boss.`;
      addMessage('assistant', reply, url);
      speak(reply);
      launchUrl(url);
      return true;
    }
  }

  // 9. Shopping Search (Amazon / Flipkart)
  if (/\b(amazon|flipkart|buy|kharidna|price)\b/i.test(t) && !/^(?:open|kholo)\s+(?:amazon|flipkart)$/i.test(t)) {
    const isFlipkart = /\bflipkart\b/i.test(t);
    const item = original
      .replace(/\b(amazon|flipkart|pe|par|mein|me|on|buy|kharidna|hai|ka|price|search|dikhao|karo)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (item) {
      const url = isFlipkart
        ? `https://www.flipkart.com/search?q=${encodeURIComponent(item)}`
        : `https://www.amazon.in/s?k=${encodeURIComponent(item)}`;
      const siteName = isFlipkart ? 'Flipkart' : 'Amazon';
      const reply = `${siteName} par "${item}" search kar raha hoon boss.`;
      addMessage('assistant', reply, url);
      speak(reply);
      launchUrl(url);
      return true;
    }
  }

  // 10. Direct App Open Command (30+ Apps)
  const openAppMatch = t.match(/^(?:(?:open|launch|start|run|kholo|khol do|chalu karo|chalao|खोलो)\s+([a-z0-9 ]+)|([a-z0-9 ]+?)\s+(?:open|launch|start|kholo|khol do|chalu karo|chalao|खोलो))$/i);
  if (openAppMatch) {
    const appName = (openAppMatch[1] || openAppMatch[2] || '').trim().toLowerCase();
    const appEntry = APP_DIRECTORY[appName];
    if (appEntry) {
      const reply = `${appName} open kar raha hoon boss.`;
      addMessage('assistant', reply, appEntry.url);
      speak(reply);
      launchUrl(appEntry.url);
      return true;
    } else if (appName && appName.split(' ').length <= 2) {
      const url = `https://play.google.com/store/search?q=${encodeURIComponent(appName)}&c=apps`;
      const reply = `"${appName}" direct web link list mein nahi hai, isliye Play Store search khol raha hoon boss.`;
      addMessage('assistant', reply, url);
      speak(reply);
      launchUrl(url);
      return true;
    }
  }

  // 11. Phone Call & SMS Shortcuts
  const callMatch = t.match(/^(?:call|dial|phone karo|call karo)\s+(.+)$/i);
  if (callMatch) {
    const target = callMatch[1].trim();
    const contacts = getContacts();
    const num = contacts[target.toLowerCase()] || target.replace(/[^\d+]/g, '');
    if (num && num.length >= 7) {
      const reply = `Dialer khol raha hoon boss (${target}: ${num}). Call karne se pehle number check kar lena.`;
      addMessage('assistant', reply);
      speak(reply);
      launchUrl(`tel:${num}`);
    } else {
      const reply = 'Call karne ke liye number ya saved contact naam bolo boss, jaise: call 9876543210.';
      addMessage('assistant', reply);
      speak(reply);
    }
    return true;
  }

  const smsMatch = t.match(/^(?:sms|text)\s+(\+?\d[\d\s-]{7,})(?:\s+(.+))?$/i);
  if (smsMatch) {
    const num = smsMatch[1].replace(/[^\d+]/g, '');
    const body = (smsMatch[2] || '').trim();
    const smsUrl = body ? `sms:${num}?body=${encodeURIComponent(body)}` : `sms:${num}`;
    const reply = `SMS app khol raha hoon boss (${num}). Message bhejne se pehle confirm kar lena.`;
    addMessage('assistant', reply);
    speak(reply);
    launchUrl(smsUrl);
    return true;
  }

  // 12. Time, Date, Day & Quick Notes
  if (/\b(time|समय|kitne baje|kya time)\b/i.test(t)) {
    const answer = `Abhi ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} baj rahe hain boss.`;
    addMessage('assistant', answer);
    speak(answer);
    return true;
  }

  if (/\b(date|tareekh|आज की तारीख|aaj kya din|day today)\b/i.test(t)) {
    const answer = `Aaj ${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} hai boss.`;
    addMessage('assistant', answer);
    speak(answer);
    return true;
  }

  const noteMatch = original.match(/^(?:note|save note|yaad rakhna|remember)\s*[:\-]?\s*(.+)$/i);
  if (noteMatch) {
    const note = noteMatch[1].trim();
    const notes = JSON.parse(localStorage.getItem('jarvis_notes') || '[]');
    notes.push({ text: note, time: new Date().toLocaleString() });
    localStorage.setItem('jarvis_notes', JSON.stringify(notes));
    const reply = `Note save kar liya boss: "${note}"`;
    addMessage('assistant', reply);
    speak(reply);
    return true;
  }

  if (/\b(show notes|mere notes|read notes|notes dikhao)\b/i.test(t)) {
    const notes = JSON.parse(localStorage.getItem('jarvis_notes') || '[]');
    const reply = notes.length
      ? 'Aapke saved notes:\n' + notes.map((n, i) => `${i + 1}. ${n.text} (${n.time})`).join('\n')
      : 'Abhi koi note save nahi hai boss.';
    addMessage('assistant', reply);
    speak(notes.length ? `Aapke ${notes.length} notes saved hain boss.` : reply);
    return true;
  }

  // 13. Explicit Web Search Command
  if (/\b(google|search|khojo|dhundo|web search)\b/i.test(t)) {
    const q = original
      .replace(/\b(google|pe|par|mein|me|on|web|search|khojo|dhundo|karo|please)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (q) {
      stateLabel.textContent = 'SEARCHING';
      subLabel.textContent = 'Checking web & knowledge base...';
      const wiki = await quickWebLookup(q);
      const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
      if (wiki) {
        const reply = `${wiki.text}\n\n(Google Search bhi neeche diya hai)`;
        addMessage('assistant', reply, googleUrl);
        speak(wiki.text);
      } else {
        const reply = `"${q}" ke liye Google Web Search open kar raha hoon boss.`;
        addMessage('assistant', reply, googleUrl);
        speak(reply);
        launchUrl(googleUrl);
      }
      stateLabel.textContent = 'SYSTEM STANDBY';
      subLabel.textContent = 'Tap the microphone and speak naturally.';
      return true;
    }
  }

  return false;
}

async function askJarvis(text) {
  if (!text.trim()) return;
  addMessage('user', text);
  input.value = '';

  // Step 1: Pehle Offline Assistant try karega
  const handledLocally = await runOfflineAssistant(text);
  if (handledLocally) return;

  // Step 2: AI + Automatic Web Search Fallback
  stateLabel.textContent = 'THINKING';
  subLabel.textContent = 'Jarvis is thinking & checking web...';

  try {
    if (!GEMINI_API_KEY || !GEMINI_API_KEY.startsWith('AIza')) {
      throw new Error('Invalid or missing AIza Gemini API key');
    }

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
            text: 'You are Jarvis, a helpful Android voice assistant. Address the user as boss. Reply naturally and concisely in Hindi, English or Hinglish. Never claim to have performed an Android action unless the browser actually did it.'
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

    const answer = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || 'Mujhe response nahi mila.';
    history.push({ role: 'assistant', content: answer });
    addMessage('assistant', answer);
    speak(answer);
  } catch (error) {
    const wiki = await quickWebLookup(text);
    const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
    if (wiki) {
      const reply = `${wiki.text}\n\n(AI key active nahi hai, isliye live web knowledge se jawab diya gaya hai)`;
      addMessage('assistant', reply, googleUrl);
      speak(wiki.text);
    } else {
      const reply = `"${text}" ke liye direct Web Search link taiyar hai boss (AI key invalid hone par auto web fallback active hai).`;
      addMessage('assistant', reply, googleUrl);
      speak('Main iske liye web search link de raha hoon boss.');
    }
  } finally {
    stateLabel.textContent = 'SYSTEM STANDBY';
    subLabel.textContent = 'Tap the microphone and speak naturally.';
  }
}

function normalizeSpeechText(rawTranscript) {
  let s = String(rawTranscript || '').trim();

  const devanagariWordMap = {
    'ओपन': 'open',
    'खोलो': 'kholo',
    'खोल': 'khol',
    'चलाओ': 'chalao',
    'चला': 'chala',
    'प्ले': 'play',
    'सर्च': 'search',
    'करो': 'karo',
    'यूट्यूब': 'youtube',
    'इंस्टा': 'insta',
    'इंस्टाग्राम': 'instagram',
    'व्हाट्सएप': 'whatsapp',
    'व्हॉट्सएप': 'whatsapp',
    'टेलीग्राम': 'telegram',
    'मैप्स': 'maps',
    'गूगल': 'google',
    'क्रोम': 'chrome',
    'स्पॉटिफाई': 'spotify',
    'मैसेज': 'message',
    'मसाज': 'message',
    'कॉल': 'call',
    'टाइम': 'time',
    'डेट': 'date',
    'क्या': 'kya',
    'हाल': 'haal',
    'है': 'hai',
    'हैं': 'hain',
    'कैसे': 'kaise',
    'हो': 'ho',
    'नमस्ते': 'namaste',
    'हेलो': 'hello',
    'हाय': 'hi'
  };

  s = s
    .split(/\s+/)
    .map((word) => {
      const cleanWord = word.replace(/^[।,?!.;:"'()]+|[।,?!.;:"'()]+$/g, '');
      return devanagariWordMap[cleanWord] || cleanWord;
    })
    .join(' ');

  s = s
    .replace(/\bista\b|\binsta gram\b|\binstgram\b/gi, 'instagram')
    .replace(/\byou tube\b|\byutube\b|\bwt\b/gi, 'youtube')
    .replace(/\bwhat's app\b|\bwatsapp\b|\bwhat app\b/gi, 'whatsapp')
    .replace(/\bkya hal hai\b|\bkya haal he\b/gi, 'kya haal hai')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

$('sendBtn').addEventListener('click', () => askJarvis(input.value));
input.addEventListener('keydown', (e) => { if (e.key === 'Enter') askJarvis(input.value); });
document.querySelectorAll('[data-command]').forEach(btn => btn.addEventListener('click', () => askJarvis(btn.dataset.command)));
$('clearBtn').addEventListener('click', () => {
  messages.replaceChildren();
  history.length = 0;
  addMessage('assistant', 'Conversation cleared boss. Ready for your next command.');
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = localStorage.getItem('jarvis_stt_lang') || 'en-IN';
  recognition.continuous = false;
  recognition.interimResults = false;

  micBtn.addEventListener('click', () => {
    try {
      recognition.lang = localStorage.getItem('jarvis_stt_lang') || 'en-IN';
      recognition.start();
    } catch (_) {}
  });

  recognition.onstart = () => {
    micBtn.classList.add('listening');
    stateLabel.textContent = 'LISTENING';
    subLabel.textContent = `Listening (${recognition.lang})...`;
  };

  recognition.onresult = (event) => {
    const raw = event.results[0][0].transcript;
    const normalized = normalizeSpeechText(raw);

    if (/^(hindi mode|switch to hindi)$/i.test(normalized)) {
      localStorage.setItem('jarvis_stt_lang', 'hi-IN');
      recognition.lang = 'hi-IN';
      const msg = 'Speech language Hindi (hi-IN) set kar di gayi hai boss.';
      addMessage('assistant', msg);
      speak(msg);
      return;
    }

    if (/^(english mode|hinglish mode|switch to english)$/i.test(normalized)) {
      localStorage.setItem('jarvis_stt_lang', 'en-IN');
      recognition.lang = 'en-IN';
      const msg = 'Speech language English/Hinglish (en-IN) set kar di gayi hai boss.';
      addMessage('assistant', msg);
      speak(msg);
      return;
    }

    askJarvis(normalized);
  };

  recognition.onerror = () => {
    addMessage('assistant', 'Voice input nahi chal paya boss. Microphone permission aur Chrome browser check karo.');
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
