import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mergeToolConfig,patchProvider,configureTools} from '../compat/patch-acp.mjs';
test('ACP tool configuration preserves unrelated options and approval policy',()=>{
 const input={approval:'ask',account:'unchanged',mcpToolPolicy:{groups:{other_plugins:'off'},replace:{web_search:'native'}}};
 const result=mergeToolConfig(input);
 assert.equal(result.approval,'ask'); assert.equal(result.account,'unchanged');
 assert.equal(result.mcpToolPolicy.groups.other_plugins,'off');
 assert.equal(result.mcpToolPolicy.replace.web_search,'native');
 assert.equal(result.mcpToolPolicy.replace.file_ops,'replace');
 assert.equal(input.mcpToolPolicy.replace.file_ops,undefined);
});
test('ACP patch rejects unknown builds without modifying files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'acp-patch-'));
 try {mkdirSync(join(dir,'dist'));writeFileSync(join(dir,'package.json'),JSON.stringify({name:'@morsewayne/dsh-agy-acp'}));writeFileSync(join(dir,'dist/index.js'),'unknown');assert.throws(()=>patchProvider(dir),/Unsupported/);assert.equal(readFileSync(join(dir,'dist/index.js'),'utf8'),'unknown');}
 finally {rmSync(dir,{recursive:true,force:true});}
});
test('ACP configuration supports wrapped stores and preserves backup',()=>{
 const dir=mkdtempSync(join(tmpdir(),'acp-config-'));const file=join(dir,'config.json');
 try {const old=JSON.stringify({version:1,config:{requestTimeoutMs:12345}});writeFileSync(file,old);configureTools(file);configureTools(file);const result=JSON.parse(readFileSync(file));assert.equal(result.config.requestTimeoutMs,12345);assert.equal(result.config.mcpBridge,true);assert.equal(readFileSync(file+'.before-sidequest-tools','utf8'),old);}
 finally {rmSync(dir,{recursive:true,force:true});}
});
