const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {buildSync}=require('esbuild');
const root=path.resolve(__dirname,'../public');
const navigationRuntime=buildSync({
 entryPoints:[path.resolve(__dirname,'../client/workspace-navigation.ts')],
 bundle:true,write:false,format:'iife',globalName:'MeldWorkspaceNavigation',platform:'browser',target:'es2022',
}).outputFiles[0].text;
function fixture(search=''){
 const element=()=>({hidden:false,dataset:{},attributes:{},classList:{values:new Set(),toggle(k,on){if(on)this.values.add(k);else this.values.delete(k);}},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];}});
 const views=Object.fromEntries(['studio','works','lab','arrangement','sounds','score'].map(k=>[k+'View',element()]));
 const body=element(),dx7Details={open:false},demoDrawer={open:false};
 const resources={dx7LibraryHost:{closest:()=>dx7Details},arrangementDemoDrawer:demoDrawer};
 const els={...views,saveProjectBtn:element(),exportBtn:element()};
 const links=['arrangement','sounds','studio'].map(page=>Object.assign(element(),{dataset:{page}}));
 const location={href:'https://meld.test/'+search,get search(){return new URL(this.href).search;}};
 const calls=[],history={entries:[],replaceState(_,__,url){location.href=String(url);this.entries.push(['replace',String(url)]);},pushState(_,__,url){location.href=String(url);this.entries.push(['push',String(url)]);}};
 const listeners={},domListeners={};
 const tracks=[{id:'keep-me',notes:[{midi:60,start:.123,duration:.42}]}];
 const state={currentView:'studio',isRecording:false,metronome:false},arrangement={tracks};
 const document={title:'',body,getElementById:id=>views[id]||resources[id],querySelectorAll:()=>links,
  querySelector:selector=>selector==='#arrangementDemoDrawer'?demoDrawer:element(),addEventListener:(k,v)=>domListeners[k]=v};
 class Element { static [Symbol.hasInstance](target){return Boolean(target?.closest);} }
 const window={document,history,location,addEventListener:(k,v)=>listeners[k]=v,setTimeout(){},scrollTo(){}};
 const context=vm.createContext({URL,URLSearchParams,Element,console,document,location,history,els,state,arrangement,
  performanceInput:{},window,MeldSourceInstruments:{stopPreview:()=>calls.push('stop-hk')},
  MeldDx7Library:{stop:()=>calls.push('stop-dx7')},cancelAnimationFrame(){},labAnimationFrame:null});
 for(const name of ['placeArrangementAssistant','stopLabRecording','stopProjectPreview','stopRecording','stopMelodyPlayback','stopLabPlayback','stopPerformanceTake','releasePerformanceKeys','stopArrangementPlayback','stopMetronome','renderProjects','renderLabKeyboard','syncLabControls','startLabVisualizer','ensureArrangementTracks','renderArrangement'])context[name]=()=>calls.push(name);
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
 vm.runInContext(app.slice(app.indexOf('function switchView(view)'),app.indexOf('function formatLabValue(')),context);
 vm.runInContext(navigationRuntime,context);
 vm.runInContext(fs.readFileSync(path.join(root,'workspace-pages.js'),'utf8'),context);
 return {context,state,views,links,location,history,listeners,domListeners,calls,tracks,body,dx7Details,demoDrawer};
}
test('Smart Score is a peer page and browser Back preserves the open arrangement',()=>{
 const f=fixture('?page=score');
 assert.equal(f.state.currentView,'score');
 assert.equal(f.views.scoreView.hidden,false);
 assert.equal(f.views.arrangementView.hidden,true);
 vm.runInContext("switchView('arrangement')",f.context);
 assert.equal(f.views.scoreView.hidden,true);
 f.location.href='https://meld.test/?page=score';
 f.listeners.popstate();
 assert.equal(f.views.scoreView.hidden,false);
 assert.equal(f.context.arrangement.tracks,f.tracks);
});
test('bare URLs open Studio and legacy stem URLs keep their arrangement without replacing tracks',()=>{
 for(const [search,page] of [['','studio'],['?stems=hong-kong&library=1','arrangement']]){
  const f=fixture(search);assert.equal(f.state.currentView,page);assert.equal(f.views[page+'View'].hidden,false);assert.equal(f.views.soundsView.hidden,true);assert.equal(f.context.arrangement.tracks,f.tracks);assert.equal(f.tracks[0].notes[0].start,.123);assert.equal(f.location.search,'?page='+page);assert.equal(f.history.entries.length,1);
 }
});
test('legacy resources open their current hosts and browser back preserves tracks',()=>{
 const f=fixture('?page=hongkong');
 assert.equal(f.state.currentView,'arrangement');
 assert.equal(f.demoDrawer.open,true);
 assert.equal(f.body.classList.values.has('show-arrangement-studio'),true);
 f.context.switchView('dx7');
 assert.equal(f.state.currentView,'sounds');
 assert.equal(f.dx7Details.open,true);
 assert.equal(f.views.arrangementView.hidden,true);
 assert.equal(f.views.soundsView.hidden,false);
 assert.equal(f.context.MeldWorkspacePages.getView(),'sounds');
 assert.equal(f.links[1].attributes['aria-current'],'page');
 assert.equal(f.location.search,'?page=sounds');
 assert.equal(f.body.classList.values.has('show-arrangement-studio'),false);
 const count=f.history.entries.length;
 f.location.href='https://meld.test/?page=arrangement';
 f.listeners.popstate();
 assert.equal(f.state.currentView,'arrangement');
 assert.equal(f.history.entries.length,count);
 assert.equal(f.calls.includes('stop-dx7'),true);
 assert.equal(f.context.arrangement.tracks,f.tracks);
 const legacy=fixture('?page=dx7');
 assert.equal(legacy.state.currentView,'sounds');
 assert.equal(legacy.dx7Details.open,true);
});

test('ordinary resource links navigate in place while modified clicks keep native link behavior',()=>{
 const f=fixture();let prevented=false;const link={dataset:{page:'dx7'}},event={target:{closest:()=>link},button:0,preventDefault(){prevented=true;}};
 f.domListeners.click(event);assert.equal(prevented,true);assert.equal(f.state.currentView,'sounds');
 prevented=false;link.dataset.page='hongkong';f.domListeners.click({...event,ctrlKey:true});assert.equal(prevented,false);assert.equal(f.state.currentView,'sounds');
});
test('leaving the arrangement stops the current take and keys before entering a resource page',()=>{
 const f=fixture('?page=arrangement');f.context.switchView('sounds');for(const call of ['stopPerformanceTake','releasePerformanceKeys','stopArrangementPlayback'])assert.ok(f.calls.includes(call));assert.equal(f.context.arrangement.tracks,f.tracks);
});
test('unavailable history APIs do not break offline page switching',()=>{
 const f=fixture();f.history.pushState=()=>{throw Error('file mode');};assert.doesNotThrow(()=>f.context.switchView('dx7'));assert.equal(f.views.soundsView.hidden,false);
});

test('new work offers Save before clearing any unnamed melody, rhythm or arrangement',()=>{
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
 const helper=app.slice(app.indexOf('function hasProjectContent()'),app.indexOf('function openProjectDialog('));
 const handler=app.slice(app.indexOf('  worksNewBtn:'),app.indexOf('  helpCloseBtn:'));
 for(const [notes,rhythmHits,tracks,expected] of [
  [[{}],[],[],'save'],
  [[],[{}],[],'save'],
  [[],[],[{notes:[{}]}],'save'],
  [[],[],[{audioClips:[{}]}],'save'],
  [[],[],[{notes:[]}],'clear']
 ]){
  const actions=[];
  const context=vm.createContext({
   state:{notes,rhythmHits,activeProjectId:null},arrangement:{tracks},
   MeldMaterialCore:{hasContent:track=>Boolean(track.notes?.length||track.audioClips?.length)},
   showToast(){},openProjectDialog:mode=>actions.push(mode),clearSessionData:()=>actions.push('clear'),switchView(){}
  });
  vm.runInContext(helper+'\n({'+handler+'}).worksNewBtn()',context);
  assert.deepEqual(actions,[expected]);
 }
});

test('a failed cloud delete leaves the project visible and allows retry',async()=>{
 const app=fs.readFileSync(path.join(root,'app.js'),'utf8');
 const handler=app.slice(app.indexOf('async function confirmDeleteProject()'),app.indexOf('function updateCloudState('));
 const project={id:'one',title:'未删除'};
 let rejectDelete,closeCount=0;
 const context=vm.createContext({
  pendingDeleteProjectId:'one',projects:[project],cloudSession:{user:{id:'owner'}},cloudEnabled:true,
  els:{deleteConfirmBtn:{disabled:false},deleteDialog:{close:()=>closeCount++}},
  state:{activeProjectId:'one'},deleteDialogMode:'project',
  window:{MeldCloud:{deleteProject:()=>new Promise((_,reject)=>{rejectDelete=reject;})}},
  cacheBackendCollection(){},updateCloudState(){},showToast(){},renderProjects(){}
 });
 vm.runInContext(handler,context);
 const pending=vm.runInContext('confirmDeleteProject()',context);
 assert.equal(context.projects[0],project);
 assert.equal(context.els.deleteConfirmBtn.disabled,true);
 rejectDelete(new Error('offline'));
 await pending;
 assert.equal(context.projects[0],project);
 assert.equal(context.state.activeProjectId,'one');
 assert.equal(context.els.deleteConfirmBtn.disabled,false);
 assert.equal(closeCount,0);
 context.window.MeldCloud.deleteProject=async()=>{};
 await vm.runInContext('confirmDeleteProject()',context);
 assert.equal(context.projects.length,0);
 assert.equal(context.state.activeProjectId,null);
 assert.equal(closeCount,1);
});
