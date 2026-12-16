// Startup recovery only. The interrupted session did not save any game scenes.
// Keep the existing domain module and artwork intact; do not fabricate gameplay.
import './style.css';
import './domain.js';

const root = document.getElementById('game');
const panel = document.createElement('article');
panel.className = 'panel';
panel.style.margin = '20px';
panel.style.maxWidth = '540px';
panel.innerHTML = `
  <h1>سوبر يوسف</h1>
  <p>السيرفر المحلي شغّال. تنفيذ مشاهد اللعبة لم يكتمل قبل انقطاع الجلسة السابقة.</p>
  <div lang="en" dir="ltr">
    <h2>Local preview is running</h2>
    <p>The previous session stopped before saving the game entry point and scenes. The existing domain rules, styling, references, and generated artwork have been preserved.</p>
    <p>This recovery page verifies startup. Playable game scenes are not present in the saved project yet.</p>
  </div>`;
root.append(panel);
document.documentElement.dataset.startup = 'ready';
