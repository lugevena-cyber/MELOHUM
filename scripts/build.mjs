import {build,transform} from 'esbuild';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {cpSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
rmSync('dist',{recursive:true,force:true});
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
cpSync('public','dist/client',{recursive:true});
// The workspace uses ordered classic scripts that share globals. Serve them
// together so an individual failed request cannot leave the workspace half initialized.
const markupPath = resolve('dist/workspace-page-markup.mjs');
await build({
 entryPoints:['client/workspace-page-markup.tsx'],outfile:markupPath,
 bundle:true,packages:'external',format:'esm',platform:'node',target:'node20'
});
let workspacePage, aiPage;
try {
 const {renderWorkspacePage,renderAiSettingsPage} = await import(pathToFileURL(markupPath).href);
 workspacePage = renderWorkspacePage(readFileSync('public/index.html', 'utf8'));
 aiPage = renderAiSettingsPage(readFileSync('public/ai-settings.html','utf8'));
} finally {
 rmSync(markupPath);
}
const workspaceScripts = /<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g;
async function browserModule(name, source) {
 const {outputFiles} = await build({
  entryPoints:[source],bundle:true,write:false,format:'esm',platform:'browser',target:'es2022',minify:true
 });
 const bytes = outputFiles[0].contents;
 const hash = createHash('sha256').update(bytes).digest('hex').slice(0,12);
 const asset = `${name}.${hash}.mjs`;
 writeFileSync(`dist/client/${asset}`,bytes);
 return asset;
}
const [scoreAsset, toolbarAsset, materialsAsset, aiAsset] = await Promise.all([
 browserModule('smart-score-data','client/smart-score-data.js'),
 browserModule('workspace-toolbar','client/workspace-toolbar.tsx'),
 browserModule('material-storage','client/material-storage.ts'),
 browserModule('ai-settings','client/ai-settings.tsx')
]);
writeFileSync('dist/client/ai-settings.html',aiPage.replace('src="ai-settings.mjs"','src="'+aiAsset+'"'));
const workspaceRuntimes = [
 ['MeldArrangementAudio', 'client/arrangement-audio.ts'],
 ['MeldArrangementTransport', 'client/arrangement-transport.ts'],
 ['MeldWorkspaceNavigation', 'client/workspace-navigation.ts'],
 ['MeldTimelineRegions', 'client/timeline-regions.ts'],
 ['MeldWorkspaceUI', 'client/workspace-ui.ts'],
 ['MeldArrangementRollRuntime', 'client/arrangement-roll.ts'],
 ['MeldArrangementEdit', 'client/arrangement-edit.ts'],
 ['MeldArrangementMixer', 'client/arrangement-mixer.ts']
];
const runtimes = await Promise.all(workspaceRuntimes.map(async ([globalName, source]) => {
 const {outputFiles} = await build({
  entryPoints:[source],bundle:true,write:false,
  format:'iife',globalName,platform:'browser',target:'es2022',
  define:{'process.env.NODE_ENV':'\"production\"'}
 });
 return outputFiles[0].text;
}));
const workspaceCode = [...runtimes,'MeldWorkspaceUI.mountWorkspacePages();','const {pianoRoll:MeldPianoRoll,pianoRollCore:MeldPianoRollCore} = MeldWorkspaceUI;',...[...workspacePage.matchAll(workspaceScripts)]
  .map(([, path]) => readFileSync(`public/${path}`, 'utf8'))
 ]
  .join('\n;\n')
  .replaceAll('./smart-score-data.mjs',`./${scoreAsset}`)
  .replaceAll('./material-storage.mjs',`./${materialsAsset}`)
  .replaceAll('./workspace-toolbar.mjs',`./${toolbarAsset}`);
const {code:workspaceOutput}=await transform(workspaceCode,{target:'es2022',minifyWhitespace:true});
const workspaceHash = createHash('sha256').update(workspaceOutput).digest('hex').slice(0, 12);
const workspaceAsset = `workspace.${workspaceHash}.js`;
writeFileSync(`dist/client/${workspaceAsset}`, workspaceOutput);
let workspaceScriptAdded = false;
writeFileSync('dist/client/index.html', workspacePage.replace('src="workspace-toolbar.mjs"', `src="${toolbarAsset}"`).replace(workspaceScripts, () => {
  if (workspaceScriptAdded) return '';
  workspaceScriptAdded = true;
  return `<script src="${workspaceAsset}"></script>`;
}));
await build({entryPoints:['worker/index.js'],outfile:'dist/server/index.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:false});
await build({entryPoints:['client/transcription-midi.js'],outfile:'dist/client/transcription-midi.js',bundle:true,format:'esm',platform:'browser',target:'es2022'});
await build({entryPoints:['client/stem-worker.js'],outfile:'dist/client/stem-worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022',external:['node:*']});
await build({entryPoints:['client/local-transcription-worker.js'],outfile:'dist/client/local-transcription-worker.js',bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true});
cpSync('node_modules/@spotify/basic-pitch/model','dist/client/basic-pitch',{recursive:true});
cpSync('node_modules/@spotify/basic-pitch/LICENSE','dist/client/basic-pitch/LICENSE');
cpSync('assets/stem-models','dist/client/stem-models',{recursive:true});
mkdirSync('dist/client/stem-runtime',{recursive:true});
for(const name of ['ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']){
 cpSync('node_modules/onnxruntime-web/dist/'+name,'dist/client/stem-runtime/'+name);
}
cpSync('node_modules/@audio/neural-separate/NOTICE','dist/client/stem-runtime/NOTICE.txt');
mkdirSync('dist/client/score-pdf',{recursive:true});
for(const name of ['pdf.min.mjs','pdf.worker.min.mjs']){
 cpSync('node_modules/pdfjs-dist/legacy/build/'+name,'dist/client/score-pdf/'+name);
}
for(const name of ['LICENSE','cmaps','standard_fonts','wasm','iccs']){
 cpSync('node_modules/pdfjs-dist/'+name,'dist/client/score-pdf/'+name,{recursive:true});
}

mkdirSync('dist/client/score-notation',{recursive:true});
cpSync('node_modules/opensheetmusicdisplay/build/opensheetmusicdisplay.min.js','dist/client/score-notation/opensheetmusicdisplay.min.js');
cpSync('node_modules/opensheetmusicdisplay/LICENSE','dist/client/score-notation/LICENSE');
cpSync('.openai/hosting.json','dist/.openai/hosting.json');
writeFileSync('dist/server/wrangler.json',JSON.stringify({name:'meld-studio',main:'index.js',compatibility_date:'2026-11-01',assets:{directory:'../client',binding:'ASSETS',run_worker_first:['/api/*']},d1_databases:[{binding:'DB',database_name:'meld',database_id:'00000000-0000-4000-8000-000000000000',migrations_dir:'../../drizzle'}],r2_buckets:[{binding:'BUCKET',bucket_name:'meld-audio'}]},null,2));
console.log('Built MELD Worker + existing music workspace assets');
