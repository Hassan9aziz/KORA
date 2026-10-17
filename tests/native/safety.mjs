// Exercise the installed app through real Tauri IPC in a new disposable folder.
// Catalog bytes are restored in finally; no existing workspace contents are read.
import { chromium, expect } from '@playwright/test';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
const run = promisify(execFile);
// Native verification temporarily owns the app catalog, so never share a run
// with an already-open user instance. Only the process launched below is killed.
const running = await run('tasklist.exe', ['/FI', 'IMAGENAME eq kora.exe', '/FO', 'CSV', '/NH']);
assert.ok(!running.stdout.toLowerCase().includes('"kora.exe"'), 'Close Kora before running native verification.');
const root = await fs.mkdtemp(path.join(process.env.KORA_TEST_ROOT || os.tmpdir(), 'kora-safety-check-'));
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'kora-webview-'));
const catalog = path.join(process.env.APPDATA, 'app.kora.desktop', 'workspaces.json');
const original = await fs.readFile(catalog).catch(e => { if(e.code !== 'ENOENT') throw e; return null; });
const file = path.join(root, 'Safety.md');
await fs.writeFile(file, '# Original\r\nWriting.\r\n');
await fs.mkdir(path.dirname(catalog), {recursive:true});
await fs.writeFile(catalog, JSON.stringify([{path:`\\\\?\\${root}`} ]));
let child, browser;
const errors=[];
async function launch() {
  // A fresh WebView profile avoids browser crash locks. Recovery itself is native
  // app data keyed by workspace/file and must survive this profile replacement.
  child=spawn(path.join(process.env.LOCALAPPDATA,'Kora','kora.exe'), [], {windowsHide:true,env:{...process.env,WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port=9231 --remote-debugging-address=127.0.0.1',WEBVIEW2_USER_DATA_FOLDER:path.join(profile,String(Date.now()))}});
  let connected=false;
  for(let i=0;i<100;i++) {
    try { if((await fetch('http://127.0.0.1:9231/json/version',{signal:AbortSignal.timeout(800)})).ok) {connected=true; break;} } catch {}
    await delay(200);
  }
  assert.ok(connected);
  browser=await chromium.connectOverCDP('http://127.0.0.1:9231');
  const page=browser.contexts()[0].pages()[0];
  page.on('pageerror', e=>errors.push(e.message));
  await page.waitForURL('http://tauri.localhost/**');
  await page.getByRole('button',{name:path.basename(root)+' \u2192',exact:true}).waitFor();
  // Manual save makes the crash test prove draft recovery, not ordinary autosave.
  await page.evaluate(()=>localStorage.setItem('kora.settings.v1',JSON.stringify({autoSave:false,reopenLast:false})));
  await page.reload();
  await page.getByRole('button',{name:path.basename(root)+' \u2192',exact:true}).click();
  await page.locator('.kora-tree').getByRole('button',{name:'Safety.md',exact:true}).first().click();
  return page;
}
async function stop() {
  if(child?.exitCode===null && child?.signalCode===null) await run('taskkill.exe',['/PID',String(child.pid),'/T','/F']);
  for(let i=0;i<100 && child?.exitCode===null && child?.signalCode===null;i++) await delay(100);
  assert.ok(child?.exitCode!==null || child?.signalCode!==null);
  await browser?.close().catch(()=>{});
  // Wait for the old WebView listener to disappear before reconnecting.
  for(let i=0;i<50;i++) {
    try { await fetch('http://127.0.0.1:9231/json/version',{signal:AbortSignal.timeout(800)}); } catch { break; }
    await delay(100);
  }
}
async function append(page, text) {
  await page.getByRole('textbox',{name:'Markdown document'}).focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type(text);
}
async function draft(page) {
  return page.evaluate(async()=>{
    const invoke=window.__TAURI_INTERNALS__.invoke;
    const rows=await invoke('list_revisions',{path:'Safety.md'});
    const latest=rows.find(r=>r.kind==='draft');
    return latest ? invoke('read_revision',{path:'Safety.md',id:latest.id}) : null;
  });
}
try {
  let page=await launch(); console.log('Opened disposable safety file');
  await append(page,'Crash draft.');
  const recovered='# Original\r\nWriting.\r\nCrash draft.';
  await expect.poll(()=>draft(page),{timeout:15000}).toBe(recovered);
  assert.equal(await fs.readFile(file,'utf8'),'# Original\r\nWriting.\r\n');
  await stop(); console.log('Terminated test app after durable draft');
  page=await launch();
  await page.getByRole('dialog',{name:'A recovery draft is available'}).waitFor();
  await page.getByRole('button',{name:'Load draft for review'}).click();
  assert.equal(await fs.readFile(file,'utf8'),'# Original\r\nWriting.\r\n');
  // Use the explicit button because the recovery dialog may leave focus outside CodeMirror.
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect.poll(()=>fs.readFile(file,'utf8')).toBe(recovered);
  console.log('Forced termination, draft prompt, review and explicit save passed');
  await run('attrib.exe',['+R',file]);
  await append(page,' Read-only edit.');
  await page.keyboard.press('Control+s');
  await expect(page.locator('.notice')).toBeVisible();
  assert.equal(await fs.readFile(file,'utf8'),recovered);
  await expect.poll(()=>draft(page)).toBe(recovered+' Read-only edit.');
  await run('attrib.exe',['-R',file]);
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect.poll(()=>fs.readFile(file,'utf8')).toBe(recovered+' Read-only edit.');
  console.log('Read-only failure, retained draft and retry passed');
  await fs.rename(file,path.join(root,'Moved.md'));
  await append(page,' Missing-file edit.');
  await page.keyboard.press('Control+s');
  const latest=recovered+' Read-only edit. Missing-file edit.';
  await expect.poll(()=>draft(page)).toBe(latest);
  await expect(page.locator('.notice')).toBeVisible();
  assert.equal(await fs.readFile(path.join(root,'Moved.md'),'utf8'),recovered+' Read-only edit.');
  await fs.rename(path.join(root,'Moved.md'),file);
  await page.getByRole('button',{name:'Save',exact:true}).click();
  await expect.poll(()=>fs.readFile(file,'utf8')).toBe(latest);
  console.log('Missing-file failure, retained draft and retry passed');
  await fs.writeFile(file,'# External edit\r\n');
  await append(page,' Conflicting edit.');
  await page.keyboard.press('Control+s');
  await expect.poll(()=>draft(page)).toBe(latest+' Conflicting edit.');
  await expect(page.locator('.notice')).toContainText(/changed|CONFLICT/);
  assert.equal(await fs.readFile(file,'utf8'),'# External edit\r\n');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({result:'passed',root,checks:['crash recovery','read-only','missing file','external conflict'],pageErrors:errors}));
} finally {
  await run('attrib.exe',['-R',file]).catch(()=>{});
  try { await stop(); } finally {
    if(original===null) await fs.unlink(catalog).catch(()=>{}); else await fs.writeFile(catalog,original);
  }
}
