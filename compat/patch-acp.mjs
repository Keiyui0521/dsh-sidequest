import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

export const BASE_SHA256 = 'b06a9125d9b0f614be940467ef80427c918a38a1073284df19b93bc7057010de';
export function mergeToolConfig(config) {
  return {...config, mcpBridge:true, mcpToolPolicy:{...config.mcpToolPolicy,
    replace:{...config.mcpToolPolicy?.replace, file_ops:'replace', shell_jobs:'replace', subagents:'replace'}}};
}
export function patchProvider(directory) {
  const manifest=join(directory,'package.json'), entry=join(directory,'dist/index.js');
  const pkg=JSON.parse(readFileSync(manifest,'utf8'));
  if(pkg.name!=='@morsewayne/dsh-agy-acp') throw new Error('Not the Antigravity ACP provider');
  const code=readFileSync(entry,'utf8');
  if(pkg.sidequestCompatibility==='rc3-tools-v1' && code.includes('service.schemas(...args)') && code.includes('name: "ELECTRON_RUN_AS_NODE"')) return;
  if(createHash('sha256').update(code).digest('hex')!==BASE_SHA256) throw new Error('Unsupported provider build; no files changed');
  const patch=fileURLToPath(new URL('./dsh-agy-acp-2.2.2-rc3.patch',import.meta.url));
  const args=['--batch','--forward','-p1','-i',patch];
  const check=spawnSync('patch',['--dry-run',...args],{cwd:directory,encoding:'utf8'});
  if(check.status!==0) throw new Error('Compatibility patch did not match');
  if(!existsSync(entry+'.before-sidequest-tools')) copyFileSync(entry,entry+'.before-sidequest-tools');
  if(!existsSync(manifest+'.before-sidequest-tools')) copyFileSync(manifest,manifest+'.before-sidequest-tools');
  const result=spawnSync('patch',args,{cwd:directory,encoding:'utf8'});
  if(result.status!==0) throw new Error('Patch failed; restore the adjacent backup');
  pkg.version='2.2.2-rc3.2'; pkg.sidequestCompatibility='rc3-tools-v1';
  writeFileSync(manifest,JSON.stringify(pkg,null,2)+'\n');
}
export function configureTools(file) {
  let root=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{};
  if(!root || typeof root!=='object' || Array.isArray(root)) throw new Error('Invalid ACP configuration');
  const wrapped=root.config && typeof root.config==='object' && !Array.isArray(root.config);
  root=wrapped?{...root,config:mergeToolConfig(root.config)}:mergeToolConfig(root);
  mkdirSync(dirname(file),{recursive:true});
  if(existsSync(file) && !existsSync(file+'.before-sidequest-tools')) copyFileSync(file,file+'.before-sidequest-tools');
  writeFileSync(file,JSON.stringify(root,null,2)+'\n',{mode:0o600});
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [directory,config]=process.argv.slice(2);
  if(!directory || !config) throw new Error('Usage: node compat/patch-acp.mjs PROVIDER_DIRECTORY ACP_CONFIG_JSON (quit DSH first)');
  patchProvider(resolve(directory)); configureTools(resolve(config));
  console.log('ACP compatibility patch installed. Restart DSH. Session data and permission policies were not changed.');
}
