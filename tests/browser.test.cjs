/* Optional browser harness: install Playwright outside the extension directory.
   Uses synthetic ChatGPT pages and mocked extension storage, with no account access. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.DECK_PLAYWRIGHT_MODULE || 'playwright');
const M = require('../model.js');
const dir = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const sources = manifest.content_scripts[0].js.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
const hostCSS = fs.readFileSync(path.join(dir, 'host.css'), 'utf8');
const fixture = `<!doctype html><html><head><meta charset="utf-8"><title>ChatGPT</title><style>
  html,body{margin:0;height:100%;font:14px sans-serif;background:#14161b;color:#ddd}main{height:100%;display:flex;flex-direction:column;padding:24px;box-sizing:border-box}.thread{flex:1;overflow:auto}h1{font-size:22px;font-weight:500}p{line-height:1.7;color:#aaa}textarea{box-sizing:border-box;width:100%;height:76px;border:1px solid #ffffff24;border-radius:12px;background:#ffffff05;color:white;padding:14px;resize:none}button{padding:9px 15px;border:0;border-radius:7px;background:#eee;color:#111;margin-top:8px}form button{float:right}header,[data-testid="conversation-header"]{padding:10px;background:#222}dialog{color:#eee;background:#181818;border:1px solid #555}dialog input{display:block;padding:10px;margin:12px 0}dialog header{background:transparent}
  </style></head><body>
  <header id="page-header"><button aria-label="Toggle sidebar">Toggle sidebar</button><a aria-label="New chat" href="/">New chat</a><span>ChatGPT</span></header>
  <div data-testid="conversation-header" role="toolbar"><button data-testid="model-switcher-dropdown-button">ChatGPT model</button><button data-testid="conversation-options-button">More</button><button data-testid="share-chat-button">Share</button><button aria-label="Toggle summary">Toggle summary</button></div>
  <nav data-testid="sidebar"><a href="/c/saved-hh">HH Mobile Repair ads</a><a href="/c/saved-lp">LP candidate graphics</a><a href="/c/saved-app">App Development</a><a href="https://evil.test/c/fake">External fake chat</a></nav>
  <aside data-testid="summary-panel">Summary panel</aside>
  <main><div class="thread"><h1>How can I help?</h1><article data-testid="conversation-turn-0" data-message-author-role="assistant" data-message-id="historical-answer"><header class="message-header">Assistant</header><p>This is a synthetic conversation used to verify the extension.</p><button data-testid="message-menu">Message options</button></article></div><form><textarea id="prompt-textarea" placeholder="Message ChatGPT"></textarea><button>Send</button></form></main>
  <script>
  document.querySelector('form').onsubmit=e=>{e.preventDefault();let t=document.querySelector('textarea');let p=document.createElement('p');p.textContent=t.value;p.dataset.messageAuthorRole='user';document.querySelector('.thread').append(p);t.value='';history.replaceState(null,'','/c/test-'+crypto.randomUUID());let stop=document.createElement('button');stop.dataset.testid='stop-button';stop.textContent='Stop';document.body.append(stop);setTimeout(()=>{let answer=document.createElement('article');answer.dataset.messageAuthorRole='assistant';answer.dataset.messageId='new-answer-'+crypto.randomUUID();answer.textContent='Synthetic completed response';document.querySelector('.thread').append(answer);stop.remove();},2500);};
  document.querySelector('[data-testid="conversation-options-button"]').onclick=()=>{let menu=document.createElement('div');menu.setAttribute('role','menu');let rename=document.createElement('button');rename.setAttribute('role','menuitem');rename.textContent='Rename';menu.append(rename);document.body.append(menu);rename.onclick=()=>{menu.remove();let dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Rename chat');dialog.innerHTML='<header>Rename chat</header><label>Chat name<input value="Previous name"></label><button>Save</button>';document.body.append(dialog);dialog.showModal();dialog.querySelector('button').onclick=()=>{document.title=dialog.querySelector('input').value;dialog.remove();};};};
  </script></body></html>`;

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_BIN || undefined, headless:true, args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--disable-gpu']});
  try {
    const context = await browser.newContext({viewport:{width:1536,height:960}});
    const legacy = M.defaultState(); delete legacy.appearanceVersion;
    legacy.workspaces[0].columns.forEach(c=>c.tint=10);
    let stored={chatdeck:legacy};
    const errors=[];
    await context.exposeBinding('__deckStorageGet',()=>JSON.parse(JSON.stringify(stored)));
    await context.exposeBinding('__deckStorageSet',(_,value)=>{stored={...stored,...JSON.parse(JSON.stringify(value))};});
    await context.addInitScript({content:`
      globalThis.chrome={storage:{local:{get:async()=>await window.__deckStorageGet(),set:async value=>await window.__deckStorageSet(value)}}};
      document.addEventListener('DOMContentLoaded',()=>{let s=document.createElement('style');s.textContent=${JSON.stringify(hostCSS)};document.documentElement.append(s);},{once:true});
      ${sources}
    `});
    const syntheticHistory=new Map();
    await context.route('https://chatgpt.com/**',route=>{
      const history=syntheticHistory.get(new URL(route.request().url()).pathname);
      const body=history ? fixture.replace(/(<div class="thread">).*?(<\/div><form>)/s,(_,start,end)=>start+history+end) : fixture;
      return route.fulfill({contentType:'text/html',body,headers:{'Content-Security-Policy':"frame-ancestors 'self'"}});
    });
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('https://chatgpt.com/?chatdeck=1');
    await page.locator('.column').first().waitFor();
    await page.locator('iframe').first().waitFor();
    const firstId=stored.chatdeck.workspaces[0].columns[0].id;
    const first=page.frame({name:`chatdeck-column-${firstId}`});
    await page.waitForFunction(id=>document.querySelector('#chatdeck-host').shadowRoot.querySelector('[data-column-id="'+id+'"]').dataset.status==='Completed',firstId);
    assert.equal(await page.getByRole('button',{name:'Inbox',exact:true}).isVisible(),true);
    assert.equal(await cardUnread(page, firstId), false);
    await first.locator('textarea').fill('Unsent draft must survive');
    const columnMenu=async title=>page.getByRole('button',{name:`Options for ${title}`,exact:true}).click();
    const workspaceSettings=async()=>{await page.getByRole('button',{name:'Workspace options',exact:true}).click();await page.getByRole('menuitem',{name:'Workspace settings',exact:true}).click();};
    const addColumn=async()=>page.locator('.deck:not([hidden]) .add-card').click();
    const card=page.locator(`[data-column-id="${firstId}"]`);
    assert.equal(await page.locator('.toolbar, .bottom-bar, .column-footer, .save-status').count(),0);
    assert.equal(await card.locator('.column-header button').count(),2);
    const geometry=await card.evaluate(n=>{let d=n.parentElement;return{radius:getComputedStyle(n).borderRadius,gap:getComputedStyle(d).gap,padding:getComputedStyle(d).padding,background:n.style.getPropertyValue('--surface')};});
    assert.deepEqual(geometry,{radius:'0px',gap:'0px',padding:'0px',background:'#000000'});
    assert.ok((await page.getByLabel('Jump to column').boundingBox()).width>=225);
    assert.equal(await first.locator('body').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(0, 0, 0)');
    for(const selector of ['#page-header','[data-testid="conversation-header"]','[data-testid="sidebar"]','[data-testid="summary-panel"]']) assert.equal(await first.locator(selector).isVisible(),false);
    assert.equal(await first.locator('article header').isVisible(),true);
    assert.equal(await first.getByRole('button',{name:'Message options',exact:true}).isVisible(),true);
    console.log('PASS: black, square, flush columns; redundant bars and native header controls removed; message controls preserved');

    await columnMenu('First chat');await page.getByRole('menuitem',{name:'Column settings',exact:true}).click();
    await page.getByLabel('Column title',{exact:true}).fill('My client work');
    await page.getByRole('button',{name:'Color #ba93ed',exact:true}).click();
    await page.getByRole('slider',{name:'Background tint strength',exact:true}).fill('8');
    await page.getByRole('button',{name:'Save changes',exact:true}).click();
    assert.equal(await first.locator('textarea').inputValue(),'Unsent draft must survive');
    assert.equal(await card.evaluate(n=>n.style.getPropertyValue('--surface')),M.surface('#ba93ed',8));
    const resize=page.getByRole('slider',{name:'Resize My client work',exact:true});
    await resize.focus();await page.keyboard.press('ArrowRight');
    assert.equal(await resize.getAttribute('aria-valuenow'),'440');
    await columnMenu('My client work');await page.getByRole('menuitem',{name:'Expand column',exact:true}).click();
    await columnMenu('My client work');await page.getByRole('menuitem',{name:'Restore columns',exact:true}).click();
    assert.equal(await first.locator('textarea').inputValue(),'Unsent draft must survive');
    console.log('PASS: menu-based settings, tint, resize, and expand preserve the panel and draft');

    await addColumn();
    await page.getByRole('searchbox',{name:'Search your chats',exact:true}).fill('HH Mobile');
    await page.getByRole('button',{name:'HH Mobile Repair ads',exact:true}).click();
    assert.equal(await page.getByLabel('Column title',{exact:true}).inputValue(),'HH Mobile Repair ads');
    await page.getByLabel('Column title',{exact:true}).fill('HH Mobile Repair');
    await page.getByRole('button',{name:'Add column',exact:true}).click();
    const selected=stored.chatdeck.workspaces[0].columns.find(c=>c.title==='HH Mobile Repair');
    assert.equal(selected.url,'https://chatgpt.com/c/saved-hh');
    await page.locator(`[data-column-id="${selected.id}"] iframe`).waitFor();
    const selectedFrame=page.frame({name:`chatdeck-column-${selected.id}`});
    await selectedFrame.locator('textarea').waitFor();
    await columnMenu('HH Mobile Repair');await page.getByRole('menuitem',{name:'Rename ChatGPT chat',exact:true}).click();
    await selectedFrame.getByRole('dialog',{name:'Rename chat',exact:true}).waitFor();
    assert.equal(await selectedFrame.locator('dialog header').isVisible(),true);
    await selectedFrame.getByLabel('Chat name',{exact:true}).fill('Renamed actual conversation');
    await selectedFrame.getByRole('button',{name:'Save',exact:true}).click();
    assert.equal(await selectedFrame.title(),'Renamed actual conversation');
    assert.equal(await page.locator(`[data-column-id="${selected.id}"] .column-title`).innerText(),'HH Mobile Repair');
    console.log('PASS: existing-chat picker, automatic title, and native rename dialog through the three-dot menu');

    for(let i=4;i<=15;i++){
      await addColumn();await page.getByRole('button',{name:'New chat',exact:true}).click();
      await page.getByLabel('Column title',{exact:true}).fill(`Chat ${i}`);
      await page.getByRole('button',{name:'Add column',exact:true}).click();
    }
    assert.equal(await page.locator('.column').count(),15);
    await page.getByLabel('Jump to column').selectOption(firstId);
    assert.equal(await first.locator('textarea').inputValue(),'Unsent draft must survive');
    await columnMenu('My client work');await page.getByRole('menuitem',{name:'Move right',exact:true}).click();
    assert.equal(await first.locator('textarea').inputValue(),'Unsent draft must survive');
    await page.getByRole('button',{name:'New workspace',exact:true}).click();
    await page.getByLabel('Workspace title',{exact:true}).fill('Second workspace');
    await page.getByRole('button',{name:'Create workspace',exact:true}).click();
    assert.equal(await page.locator('.deck:not([hidden]) .column').count(),0);
    await page.getByRole('tab',{name:'My workspace',exact:true}).click();
    assert.equal(await first.locator('textarea').inputValue(),'Unsent draft must survive');
    console.log('PASS: 15 columns, jump selector, reordering, and workspaces preserve draft and frame identity');

    const notes='Next release\n- Review completed chats\n- Plan the next feature';
    await page.getByRole('button',{name:'Notepad',exact:true}).click();
    await page.getByRole('textbox',{name:'Planning notes',exact:true}).fill(notes);
    await page.getByText('Saved on this device',{exact:true}).waitFor();
    assert.equal(stored.chatdeck.notes,notes);
    await page.getByRole('button',{name:'Close notepad',exact:true}).click();
    await page.getByRole('tab',{name:'Second workspace',exact:true}).click();
    await page.getByRole('button',{name:'Notepad',exact:true}).click();
    assert.equal(await page.getByRole('textbox',{name:'Planning notes',exact:true}).inputValue(),notes);
    await page.keyboard.press('Escape');
    await page.getByRole('tab',{name:'My workspace',exact:true}).click();
    console.log('PASS: autosaved notepad is shared across workspaces and closes with Escape');

    await page.getByLabel('Jump to column').selectOption(firstId);
    await first.getByRole('button',{name:'Send',exact:true}).click();
    await page.waitForFunction(id=>document.querySelector('#chatdeck-host').shadowRoot.querySelector('[data-column-id="'+id+'"]').dataset.status==='Responding',firstId);
    await page.waitForTimeout(50);
    const active=stored.chatdeck.workspaces[0].columns.find(c=>c.id===firstId);
    assert.match(active.url,/^https:\/\/chatgpt.com\/c\/test-/);
    await page.getByRole('tab',{name:'Second workspace',exact:true}).click();
    await page.waitForTimeout(1300);
    assert.equal(await card.getAttribute('data-status'),'Responding');
    assert.equal(await page.getByRole('tab',{name:'My workspace, 1 working',exact:true}).locator('.working-dot').isVisible(),true);
    await page.getByRole('tab',{name:'My workspace, 1 completed chats to review',exact:true}).waitFor();
    assert.equal(await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).isVisible(),true);
    assert.equal(await cardUnread(page,firstId),true);
    assert.equal(await page.title(),'(1) ChatGPT Deck');
    await first.evaluate(()=>window.parent.postMessage({type:'chatdeck:panel',url:location.href,status:'Completed',completionKey:'message:'+document.querySelector('.thread article:last-child').dataset.messageId,title:'ChatGPT'},location.origin));
    await page.waitForTimeout(100);
    assert.equal(stored.chatdeck.workspaces[0].columns.find(c=>c.id===firstId).activity.unread,true);
    await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).click();
    await page.getByRole('button',{name:'Review My client work in My workspace',exact:true}).click();
    assert.equal(await page.getByRole('tab',{name:'My workspace',exact:true}).getAttribute('aria-selected'),'true');
    assert.equal(await cardUnread(page,firstId),false);
    assert.equal(await page.title(),'ChatGPT Deck');
    // A new response finishing in under one polling interval is still observed.
    await first.evaluate(()=>{const stop=document.createElement('button');stop.dataset.testid='stop-button';document.body.append(stop);setTimeout(()=>{const answer=document.createElement('article');answer.dataset.messageAuthorRole='assistant';answer.dataset.messageId='fast-answer';answer.textContent='Fast response';document.querySelector('.thread').append(answer);stop.remove();},80);});
    await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).waitFor();
    await selectedFrame.evaluate(()=>{const stop=document.createElement('button');stop.dataset.testid='stop-button';document.body.append(stop);setTimeout(()=>{const answer=document.createElement('article');answer.dataset.messageAuthorRole='assistant';answer.dataset.messageId='another-answer';document.querySelector('.thread').append(answer);stop.remove();},80);});
    await page.getByRole('button',{name:'Inbox, 2 completed chats to review',exact:true}).waitFor();
    assert.equal(await page.getByRole('tab',{name:'My workspace, 2 completed chats to review',exact:true}).isVisible(),true);
    await page.getByRole('button',{name:'Inbox, 2 completed chats to review',exact:true}).click();
    await page.getByRole('button',{name:'Review HH Mobile Repair in My workspace',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).isVisible(),true);
    await page.getByRole('button',{name:'Notepad',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).isVisible(),true);
    await page.getByRole('button',{name:'Close notepad',exact:true}).click();
    console.log('PASS: background working indicators, completed-chat counts, inbox navigation, read acknowledgement, and fast completions');
    assert.equal(await page.locator('.column-footer').count(),0);
    await workspaceSettings();
    const downloadPromise=page.waitForEvent('download');
    await page.getByRole('button',{name:'Export layout',exact:true}).click();
    const download=await downloadPromise;
    const backup=JSON.parse(fs.readFileSync(await download.path(),'utf8'));
    assert.equal(backup.workspaces[0].columns.length,15);
    assert.equal(backup.workspaces[1].title,'Second workspace');
    assert.equal(backup.notes,notes);
    assert.equal(backup.workspaces[0].columns.find(c=>c.id===firstId).activity.unread,true);
    await page.getByRole('button',{name:'Close dialog',exact:true}).click();
    for(const frame of page.frames().filter(f=>f!==page.mainFrame() && new URL(f.url()).pathname.startsWith('/c/'))){
      syntheticHistory.set(new URL(frame.url()).pathname,await frame.locator('.thread').innerHTML());
    }
    await page.reload();await page.locator('.column').first().waitFor();
    assert.equal(await page.locator('.column').count(),15);
    assert.ok((await page.locator('.column-title').allTextContents()).includes('My client work'));
    await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).waitFor();
    await page.getByRole('button',{name:'Notepad',exact:true}).click();
    assert.equal(await page.getByRole('textbox',{name:'Planning notes',exact:true}).inputValue(),notes);
    await page.getByRole('button',{name:'Close notepad',exact:true}).click();
    await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).click();
    await page.getByRole('button',{name:'Mark all read',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'Inbox',exact:true}).isVisible(),true);
    await page.getByRole('button',{name:'Close inbox',exact:true}).click();
    await firstReloaded(page,firstId).locator('textarea').click();
    assert.equal(await cardUnread(page,firstId),false);
    const reloaded=firstReloaded(page,firstId);
    await reloaded.evaluate(()=>{const stop=document.createElement('button');stop.dataset.testid='stop-button';document.body.append(stop);setTimeout(()=>{const answer=document.createElement('article');answer.dataset.messageAuthorRole='assistant';answer.dataset.messageId='after-reload-answer';document.querySelector('.thread').append(answer);stop.remove();},80);});
    await page.getByRole('button',{name:'Inbox, 1 completed chats to review',exact:true}).waitFor();
    await reloaded.locator('textarea').click();
    await page.getByRole('button',{name:'Inbox',exact:true}).waitFor();
    assert.equal(await cardUnread(page,firstId),false);
    console.log('PASS: unread counts and notes survive reload and export; mark-all and in-chat interaction clear completions');
    console.log('PASS: silent saving, conversation navigation, export and reload');

    if(process.env.DECK_SCREENSHOT){
      await page.getByLabel('Jump to column').selectOption(firstId);
      await page.waitForTimeout(300);
      await page.screenshot({path:process.env.DECK_SCREENSHOT});
      await addColumn();
      await page.screenshot({path:process.env.DECK_SCREENSHOT.replace('.png','-picker.png')});
      await page.getByRole('button',{name:'Cancel',exact:true}).click();
    }
    const large=JSON.parse(JSON.stringify(backup));
    const columns=large.workspaces[0].columns;
    while(columns.length<125)columns.push(M.newColumn(`Stress test ${columns.length+1}`));
    await workspaceSettings();
    await page.locator('input[type="file"]').setInputFiles({name:'large-layout.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(large))});
    await page.getByRole('button',{name:'Restore layout',exact:true}).click();
    assert.equal(await page.locator('.column').count(),125);
    assert.ok(await page.locator('iframe').count()<10);
    await page.getByLabel('Jump to column').selectOption(columns[124].id);
    await page.locator(`[data-column-id="${columns[124].id}"] iframe`).waitFor();
    const unsafe=JSON.parse(JSON.stringify(large));unsafe.workspaces[0].columns[0].url='https://evil.test/';
    await workspaceSettings();
    await page.locator('input[type="file"]').setInputFiles({name:'unsafe-layout.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(unsafe))});
    await page.getByText('Use a ChatGPT address beginning with https://chatgpt.com/.',{exact:true}).waitFor();
    assert.equal(await page.locator('.column').count(),125);
    await page.getByRole('button',{name:'Close dialog',exact:true}).click();
    console.log('PASS: 125-column import, lazy loading, and rejection of external destinations');
    const regular=await context.newPage();await regular.goto('https://chatgpt.com/c/regular');
    assert.equal(await regular.locator('#chatdeck-host').count(),0);
    assert.equal(await regular.locator('html').getAttribute('data-chatdeck-open'),null);
    assert.equal(await regular.locator('#page-header').isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log('PASS: ordinary ChatGPT tabs remain untouched; no browser script errors');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});

async function cardUnread(page,id){return (await page.locator(`[data-column-id="${id}"] .column-activity .count-badge`).getAttribute('hidden')) === null;}
function firstReloaded(page,id){return page.frame({name:`chatdeck-column-${id}`});}
