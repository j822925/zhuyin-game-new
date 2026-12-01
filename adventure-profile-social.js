const messages = {
  authentication_required: '請回學習廣場重新登入。',
  forest_closed: '老師暫時關閉了探險島。',
  writes_disabled: '目前暫停儲存，請稍後再試。',
  invalid_payload: '請檢查輸入的內容，再試一次。',
  rate_limited: '等一下再送出吧！',
  busy_retry: '先休息一下，稍後再來留言。',
  visit_unavailable: '這位同學的資料有變動，請回好友名單更新。'
};

function node(tag, text, className) {
  const result = document.createElement(tag);
  if (text !== undefined) result.textContent = text;
  if (className) result.className = className;
  return result;
}

function button(text, action, className) {
  const result = node('button', text, className);
  result.type = 'button';
  result.onclick = action;
  return result;
}

export function installProfileSocial({panel, overview, heading, request, thumbnail}) {
  const menu = node('nav', undefined, 'profile-social-menu');
  menu.setAttribute('aria-label', '同學與留言');
  const friendsButton = button('🤝 我的好友', () => open('friends'));
  const boardButton = button('🪧 班級留言板', () => open('board'));
  menu.append(friendsButton, boardButton);
  overview.append(menu);

  const page = node('section', undefined, 'profile-social-page');
  const tools = node('div', undefined, 'profile-social-tools');
  const back = button('‹ 角色狀態', () => home(true));
  const refresh = button('↻ 更新', () => {boardCursors = [null];void load();});
  tools.append(back, refresh);
  const notice = node('p', '', 'profile-social-notice');
  notice.setAttribute('role','status');
  const body = node('div', undefined, 'profile-social-body');
  page.append(tools, notice, body);
  page.hidden = true;
  panel.append(page);

  let view = '', serial = 0, origin, target = '', draft = '', operationId = '', draftVersion = 0;
  let writing = false;
  let boardCursors = [null];

  function home(focus = false) {
    ++serial;
    view = '';
    target = '';
    writing = false;
    heading.textContent = '角色狀態';
    page.hidden = true;
    body.replaceChildren();
    overview.hidden = false;
    if (focus && origin) origin.focus({preventScroll:true});
  }
  panel.addEventListener('close', () => home());

  function open(nextView) {
    origin = nextView === 'board' ? boardButton : friendsButton;
    overview.hidden = true;
    page.hidden = false;
    view = nextView;
    boardCursors = [null];
    target = '';
    back.textContent = '‹ 角色狀態';
    back.onclick = () => home(true);
    heading.textContent = nextView === 'board' ? '班級留言板' : '我的好友';
    panel.scrollTop = 0;
    back.focus({preventScroll:true});
    void load();
  }

  function visible(ticket) {
    return panel.open && Boolean(view) && serial === ticket;
  }

  async function load(success = '') {
    const ticket = ++serial;
    refresh.disabled = true;
    writing = false;
    notice.textContent = '讀取中…';
    body.replaceChildren();
    try {
      const result = await request(view === 'board' ? {kind:'social-board',cursor:boardCursors.at(-1)} :
        view === 'detail' ? {kind:'social-profile',target} : {kind:'social-friends'});
      if (!visible(ticket)) return;
      if (view === 'board' && Array.isArray(result.posts)) renderBoard(result);
      else if (view === 'friends' && Array.isArray(result.peers)) renderFriends(result.peers);
      else if (view === 'detail' && result.profile) renderProfile(result.profile);
      else throw Error('unavailable');
      notice.textContent = success;
    } catch (err) {
      if (visible(ticket)) {
        notice.textContent = messages[err.message] || '暫時讀不到，請點「更新」再試一次。';
      }
    } finally {
      if (visible(ticket)) refresh.disabled = false;
    }
  }

  async function change(payload, success, afterSave) {
    if (writing) return;
    writing = true;
    const ticket = serial;
    refresh.disabled = true;
    const buttons = [...body.querySelectorAll('button')];
    buttons.forEach(b => { b.disabled = true; });
    notice.textContent = '送出中…';
    try {
      const result = await request(payload);
      if (!result.saved) throw Error('unavailable');
      afterSave?.();
      if (visible(ticket)) await load(success);
    } catch (err) {
      if (!visible(ticket)) return;
      notice.textContent = messages[err.message] || '未能確認送出。可以按「更新」查看，或再試一次。';
      buttons.forEach(b => { b.disabled = false; });
      refresh.disabled = false;
    } finally {
      if (visible(ticket)) writing = false;
    }
  }

  function renderFriends(peers) {
    if (!peers.length) {
      body.append(node('p', '目前沒有可以邀請的同班同學。'));
      return;
    }
    for (const [relation, label] of [
      ['incoming','收到的邀請'], ['friend','已加入的好友'], ['outgoing','已送出邀請'], ['none','同班同學']
    ]) {
      const members = peers.filter(p => p.relation === relation);
      if (!members.length) continue;
      body.append(node('h3', label));
      for (const peer of members) {
        const row = node('div', undefined, 'profile-peer');
        const name = node('strong', peer.displayName);
        const controls = node('div', undefined, 'profile-peer-actions');
        row.append(thumbnail(peer.role || ''), name, controls);
        const action = (kind, text) => change({kind:'social-friend-' + kind,target:peer.seat}, text);
        if (relation === 'incoming') {
          controls.append(button('同意', () => action('accept', '你們成為好友了！'), 'social-primary'),
            button('婉拒', () => action('decline', '已收起邀請。')));
        } else if (relation === 'friend') {
          controls.append(button('看好友', () => {
            target = peer.seat;
            view = 'detail';
            heading.textContent = '好友資料';
            back.textContent = '‹ 我的好友';
            back.onclick = () => open('friends');
            back.focus({preventScroll:true});
            void load();
          }));
        } else if (relation === 'outgoing') {
          controls.append(node('small', '等候同意'));
        } else {
          controls.append(button('加好友', () => action('request', '已送出好友邀請。')));
        }
        body.append(row);
      }
    }
  }

  function renderProfile(friend) {
    const card = node('div', undefined, 'profile-friend-head');
    card.append(thumbnail(friend.role || ''), node('strong',friend.displayName));
    body.append(card);
    const facts = node('dl', undefined, 'profile-numbers');
    for (const [label, value] of [['等級',friend.level],['星幣',friend.stars],['房屋',friend.houses + ' 間']]) {
      const cell = node('div');
      cell.append(node('dt',label),node('dd',value));
      facts.append(cell);
    }
    body.append(facts);
  }

  function updateDraft(value) {
    if (draft !== value) {
      operationId = '';
      draftVersion++;
    }
    draft = value;
  }
  function previewBoard(shared) {
    const text = draft.trim();
    if (!text) return;
    notice.textContent = '';
    body.replaceChildren(node('h3', '確認這張留言'), node('p',text,'profile-post-text'));
    const actions = node('div',undefined,'profile-social-tools');
    actions.append(button('再改一下', () => load()),button('貼上留言', () => {
      operationId ||= crypto.randomUUID();
      const version = draftVersion;
      void change({kind:'social-post',text,operationId}, '留言貼好了！', () => {
        if (draftVersion === version) updateDraft('');
        boardCursors = [null];
      });
    }, 'social-primary'));
    body.append(node('small',shared ? '老師設定共用的班級都看得到。' : '自己的班級看得到。'), actions);
  }

  function renderBoard({posts,shared,cursor}) {
    body.append(node('p', shared ? '和老師選的班級一起留言' : '自己班的留言板', 'profile-board-scope'));
    const entry = node('textarea');
    entry.maxLength = 60;
    entry.rows = 2;
    entry.placeholder = '寫給同學的話';
    entry.setAttribute('aria-label','留言內容');
    entry.value = draft;
    const preview = button('預覽留言', () => previewBoard(shared), 'social-primary');
    const count = node('small');
    function sync() {
      updateDraft(entry.value);
      preview.disabled = !draft.trim();
      count.textContent = draft.length + ' / 60';
    }
    sync();
    entry.oninput = sync;
    const presets = node('div', undefined, 'profile-social-presets');
    for (const phrase of ['一起去探險吧！','歡迎來我家玩！','今天我升級了！']) {
      presets.append(button(phrase, () => {entry.value = phrase; sync();}));
    }
    const send = node('div', undefined, 'profile-social-tools');
    send.append(preview,count);
    body.append(presets,entry,send,node('h3',boardCursors.length > 1 ? '較早的留言' : '最新留言'));
    if (!posts.length) body.append(node('p','還沒有人留言。'));
    for (const post of posts) {
      const card = node('article', undefined, 'profile-post');
      const head = node('div', undefined, 'profile-post-head');
      head.append(thumbnail(post.role || ''),node('strong',post.displayName));
      if (Number.isFinite(post.createdAt)) {
        const date = new Date(post.createdAt);
        if (!Number.isNaN(date.valueOf())) {
          const time = node('time', date.toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Taipei'}));
          time.dateTime = date.toISOString();
          head.append(time);
        }
      }
      card.append(head,node('p',post.text,'profile-post-text'));
      body.append(card);
    }
    if (boardCursors.length > 1 || cursor) {
      const pages = node('nav',undefined,'profile-social-tools');
      pages.setAttribute('aria-label','留言分頁');
      if (boardCursors.length > 1) pages.append(button('‹ 較新留言', () => {
        boardCursors.pop();void load();
      }));
      if (cursor) pages.append(button('較早留言 ›', () => {
        boardCursors.push(cursor);void load();
      }));
      body.append(pages);
    }
  }
}
