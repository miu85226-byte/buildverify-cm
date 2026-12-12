import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const start=scripts[0].indexOf('function validRecord(');
const end=scripts[0].indexOf(" $('backup')".trim(),start);
assert.ok(start>=0&&end>start,'Backup functions must exist');
const parse=vm.runInNewContext(scripts[0].slice(start,end)+';parseBackup');
const record={site:'가상 현장',trade:'가상 공종',issue:'가상 지적',due:'2026-12-31',closed:false};
const pack=records=>JSON.stringify({version:1,records});
test('inline scripts and service worker compile',()=>{for(const s of scripts)new vm.Script(s);new vm.Script(readFileSync(new URL('../sw.js',import.meta.url),'utf8'))});
test('legacy backup imports with empty history',()=>assert.deepEqual(JSON.parse(JSON.stringify(parse(pack([record])))),[{...record,history:[]}]));
test('history preserved and unknown fields removed',()=>{const history=[{at:'2026-12-12T00:00:00Z',closed:true,note:'가상 확인'}];assert.deepEqual(JSON.parse(JSON.stringify(parse(pack([{...record,closed:true,history,extra:'ignore'}])))),[{...record,closed:true,history}])});
test('invalid backups rejected',()=>{for(const raw of ['{','null',JSON.stringify({version:2,records:[]}),pack([{...record,closed:'false'}]),pack([{...record,site:''}]),pack([{...record,history:[{at:'invalid',closed:true,note:'x'}]}])])assert.throws(()=>parse(raw))});
test('manifest paths and icon exist',()=>{const m=JSON.parse(readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8'));assert.equal(m.scope,'./');assert.equal(m.start_url,'./');for(const icon of m.icons)assert.ok(readFileSync(new URL('../'+icon.src,import.meta.url)).length>0)});

test('calendar dates reject rollover and accept leap years',()=>{for(const due of ['2026-02-29','2026-04-31','0000-01-01','2026-13-01'])assert.throws(()=>parse(pack([{...record,due}])));for(const due of ['2024-02-29','2026-12-31'])assert.equal(parse(pack([{...record,due}]))[0].due,due)});
