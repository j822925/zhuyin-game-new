export function installProfileSettings(container, {characters, wardrobe, unavailable}) {
  const menu = document.createElement('nav');
  menu.className = 'profile-settings';
  menu.setAttribute('aria-label', '角色與顯示設定');
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  note.hidden = true;
  function button(text, action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.onclick = action;
    menu.append(b);
    return b;
  }
  function choose(action) {
    const explanation = unavailable?.();
    note.hidden = !explanation;
    note.textContent = explanation || '';
    if (!explanation) action();
  }
  button('🐰 角色商店與更換', () => choose(characters));
  button('🧥 換裝', () => choose(wardrobe));
  const doc = container.ownerDocument;
  const target = doc.documentElement;
  const full = button('⛶ 全螢幕', async () => {
    try {
      if (active()) await (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      else await (target.requestFullscreen || target.webkitRequestFullscreen).call(target);
    } catch {
      note.textContent = '這個視窗目前無法切換全螢幕。';
      note.hidden = false;
    }
    display();
  });
  function active() {return doc.fullscreenElement || doc.webkitFullscreenElement;}
  function display() {
    const enabled = doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled;
    const standalone = navigator.standalone || window.matchMedia('(display-mode: standalone)').matches;
    full.hidden = !active() && (standalone || !enabled || !(target.requestFullscreen || target.webkitRequestFullscreen));
    full.textContent = active() ? '⛶ 離開全螢幕' : '⛶ 全螢幕';
    full.setAttribute('aria-pressed', String(Boolean(active())));
  }
  doc.addEventListener('fullscreenchange', display);
  doc.addEventListener('webkitfullscreenchange', display);
  container.append(menu, note);
  return () => {display(); note.hidden = true;};
}
