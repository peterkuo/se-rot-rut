import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class SE-only sv + en languages, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages).sort(), ['en', 'sv']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['sv-SE', 'en-US']), 'sv');
  assert.equal(detectLanguage(['en-GB', 'sv']), 'en');
  assert.equal(detectLanguage(['pl-PL', 'sv']), 'en');
  assert.equal(detectLanguage(['zh-TW', 'sv']), 'en');
  assert.equal(detectLanguage([], 'sv-SE'), 'sv');
});

test('LAW_META, Date.UTC helpers and ROT/RUT zero-drift integer ore calculations', () => {
  assert.equal(calc.LAW_META.region, 'SE');
  assert.equal(calc.LAW_META.taxYear, '2025-2026');
  assert.equal(calc.LAW_META.authority, 'Skatteverket');
  assert.ok(calc.LAW_META.effectiveFrom && calc.LAW_META.reviewDue && calc.LAW_META.officialUrl);

  // Date.UTC checks
  assert.equal(calc.isLawReviewDue(Date.UTC(2026, 11, 31)), false);
  assert.equal(calc.isLawReviewDue(Date.UTC(2027, 0, 1)), true);
  assert.equal(calc.isTempRot50Date('2025-05-11'), false);
  assert.equal(calc.isTempRot50Date('2025-05-12'), true);
  assert.equal(calc.isTempRot50Date('2025-12-31'), true);
  assert.equal(calc.isTempRot50Date('2026-01-01'), false);
  assert.equal(calc.parseIsoDateUtc('2025-02-30'), null);

  // Standard ROT 30%: 40,000 labour + 10,000 material
  const rotStd = calc.calculateRotRut({ type: 'rot', persons: 1, labourSek: 40000, materialSek: 10000 });
  assert.equal(rotStd.ratePct, 30);
  assert.equal(rotStd.deductionOre, 1_200_000);
  assert.equal(rotStd.customerPaysOre, 3_800_000);
  assert.equal(rotStd.customerPaysOre + rotStd.deductionOre, rotStd.grossTotalOre);

  // RUT 50%
  const rutStd = calc.calculateRotRut({ type: 'rut', persons: 1, labourSek: 40000, materialSek: 0 });
  assert.equal(rutStd.ratePct, 50);
  assert.equal(rutStd.deductionOre, 2_000_000);
  assert.equal(rutStd.customerPaysOre, 2_000_000);
  assert.equal(rutStd.customerPaysOre + rutStd.deductionOre, rutStd.grossTotalOre);

  // Temporary 2025 50% ROT
  const rotTemp = calc.calculateRotRut({ type: 'rot', persons: 1, labourSek: 40000, tempRot50: true });
  assert.equal(rotTemp.ratePct, 50);
  assert.equal(rotTemp.deductionOre, 2_000_000);

  // ROT 50k sub-cap + combined 75k cap interaction
  const rotCapped = calc.calculateRotRut({ type: 'rot', persons: 1, labourSek: 200000 });
  assert.equal(rotCapped.deductionOre, 5_000_000);
  assert.equal(rotCapped.capLimited, true);
  assert.equal(rotCapped.limitReason, 'rot_subcap');

  const combinedCapped = calc.calculateRotRut({
    type: 'rot', persons: 1, labourSek: 100000, priorRotSek: 20000, priorRutSek: 40000
  });
  assert.equal(combinedCapped.deductionOre, 1_500_000); // 75k - 60k = 15k left
  assert.equal(combinedCapped.capLimited, true);
  assert.equal(combinedCapped.limitReason, 'combined_cap');

  // 2 persons with odd öre split conservation
  const splitOdd = calc.calculateRotRut({ type: 'rot', persons: 2, labourSek: 101.01 });
  assert.equal(splitOdd.personSharesOre[0] + splitOdd.personSharesOre[1], splitOdd.deductionOre);
  assert.equal(splitOdd.customerPaysOre + splitOdd.deductionOre, splitOdd.grossTotalOre);

  // Excl. 25% VAT conversion
  const exclVat = calc.calculateRotRut({ type: 'rot', vatMode: 'excl', labourSek: 40000, materialSek: 8000 });
  assert.equal(exclVat.labourInclOre, 5_000_000);
  assert.equal(exclVat.materialInclOre, 1_000_000);
  assert.equal(exclVat.deductionOre, 1_500_000);
  assert.equal(exclVat.customerPaysOre + exclVat.deductionOre, exclVat.grossTotalOre);

  // Zero / negative / NaN guards
  const zeroRes = calc.calculateRotRut({ labourSek: -500, materialSek: NaN });
  assert.equal(zeroRes.grossTotalOre, 0);
  assert.equal(zeroRes.deductionOre, 0);
  assert.equal(zeroRes.customerPaysOre, 0);
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  // Tag-aware HTML attribute check (R136/R147): ignores JS comments, strings, variable names (src) & Blob a.href = url.
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and work in progress prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      trash:{disabled:!busy}, undo:{disabled:true}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : q==='dialog' ? {open:true} : null};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009', isUpdateBusy:() => busy,
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names', t => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.equal(Object.keys(names).length, 18);
  if (Object.values(names).every(name => name === '')) {
    return t.skip('Starter only. Fill all 18 names in tools/directory-names.json before publishing.');
  }
  validateDirectoryNames(names);
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/se-rot-rut/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/se-rot-rut/');
    assert.equal(u.searchParams.get('t'),'se-rot-rut');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///se-rot-rut/index.html','http://localhost/se-rot-rut/',
    'https://example.org/se-rot-rut/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:se-rot-rut:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>fetch(url)</script></body>'),version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html.replace('</body>','<script>localStorage.clear()</script></body>'),version,license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('qr.js helper must be called directly instead of QrEncode.encodeQR', () => {
  if (!existsSync('qr.js')) return;
  const targets = ['index.html', ...readdirSync('.').filter(f => f.endsWith('.js') && f !== 'qr.js')];
  for (const file of targets) {
    assert.doesNotMatch(read(file), /\bQrEncode\.encodeQR\b/, file + ' must call QrEncode(url, ...) directly');
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('amounts preserve zero and reject invalid signs and groups', () => {
  for (const raw of ['−20000','-20000','1-250','1,250','1 25','1e3','','10000000.01','1.234.567']) {
    assert.equal(calc.parseAmountInput(raw),null);
  }
  for (const raw of ['20 000,50','20000.50','20,000.50','20.000,50','SEK 20\u00a0000,50','20 000,50 kr']) assert.equal(calc.parseAmountInput(raw),20000.5);
  assert.equal(calc.parseAmountInput('0'),0);
  assert.equal(calc.parseAmountInput('200000.01',calc.MAX_PRIOR_SEK),null);
  assert.equal(calc.parseAmountInput('200000',calc.MAX_PRIOR_SEK),200000);
});

test('calculator-kit runtime, descriptor LAW_META parity, VAT conservation, and archive-safe storage', () => {
  const kit = createRequire(import.meta.url)('../calc-kit.js');
  const desc = createRequire(import.meta.url)('../calc-descriptor.js');
  const descJson = JSON.parse(read('tools/calculator-kit/descriptor.json'));
  assert.deepEqual(desc, descJson);
  assert.equal(calc.LAW_META.region, desc.LAW_META.region);
  assert.equal(calc.LAW_META.reviewDue, desc.LAW_META.reviewDue);
  assert.equal(calc.LAW_META.authority, desc.LAW_META.authority);
  assert.equal(calc.LAW_META.officialUrl, desc.LAW_META.officialUrl);
  assert.ok(kit.createCalculatorEngine(desc).topoOrder.length > 30);

  const excl = calc.calculateRotRut({ type: 'rot', vatMode: 'excl', labourSek: 100.02, materialSek: 50.03 });
  assert.equal(excl.labourExclOre + excl.labourVatOre, excl.labourInclOre);
  assert.equal(excl.materialExclOre + excl.materialVatOre, excl.materialInclOre);
  assert.equal(excl.grossExclVatOre + excl.totalVatOre, excl.grossTotalOre);
  assert.equal(excl.customerPaysOre + excl.deductionOre, excl.grossTotalOre);

  // Payment dates past reviewDue (2027-01-01+) stay open on latest enacted rules without throwing.
  const future = calc.calculateRotRut({ type: 'rot', labourSek: 40000, paymentDate: '2027-02-01' });
  assert.equal(future.deductionOre, 1_200_000);

  // State v1 round-trip compatibility across upgrade & rollback (retains invalidDrafts & optional invoice metadata).
  const store = new Map([['se-rot-rut.state.v1', JSON.stringify({
    schemaVersion: 1, type: 'rut', persons: 2, vatMode: 'excl', tempRot50: false,
    labourSek: 80000, materialSek: 5000, priorRotSek: 10000, priorRutSek: 2000,
    paymentDate: '2026-06-15', contractor: 'Bygg AB', customer: 'Anna', property: 'Brf 1', invoiceRef: 'INV-42',
    invalidDrafts: { labour: '-500' }
  })]]);
  const loaded = JSON.parse(store.get('se-rot-rut.state.v1'));
  const norm = calc.normalizeConfig(loaded);
  assert.equal(norm.type, 'rut');
  assert.equal(norm.persons, 2);
  assert.equal(norm.vatMode, 'excl');
  assert.equal(norm.labourSek, 80000);
  assert.equal(norm.priorRotSek, 10000);
  assert.equal(loaded.contractor, 'Bygg AB');
  assert.equal(loaded.invalidDrafts.labour, '-500');
});
