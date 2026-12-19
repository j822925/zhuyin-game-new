import {bootPreparation} from './preparation.js?v=20261123-starenvoys1';
(async()=>{void bootPreparation().catch(()=>{});
await import('./app.js?v=20261220-guidepath3');
await import('./forest-home-entry.js?v=20261023-zonemusic1');
await import('./child-navigation.js?v=20260928-all1');
await import('./reading-entry.js?v=20261025-homegallery1');
await import('./tone-entry.js?v=20261011-teacher1');
await import('./teacher-hub.js?v=20261202-annual1');
await import('./annual-challenge-entry.js?v=20261202-annual2').catch(()=>{});
await import('./arithmetic-entry.js?v=20261115-math3').catch(()=>{});
await import('./hanzi-entry.js?v=20261123-starenvoys1').catch(()=>{});
await import('./helper-entry.js?v=20261201-fragments1').catch(()=>{});
await import('./island-names.js?v=20261023-exam1').catch(()=>{});
// The last module moves the battle buttons out of setup. Until then the
// same screen coordinates can land on a different card after a tap.
document.getElementById('home')?.setAttribute('data-plaza-ready','');
})().catch(()=>{document.getElementById('app').innerHTML='<p>連線暫時不穩，請重新整理再試一次。</p><button onclick="location.reload()">重新讀取 ↻</button>';});
