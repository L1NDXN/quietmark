const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync('./QuietMark.user.js','utf8');

function browser(storage={},lang="ru") {
    const observers=[], events={}, layers=new Map();
    const element=()=>({
        children:[],style:{},append(...items){this.children.push(...items);},
        addEventListener(){},setAttribute(){},remove(){this.removed=true;},
        showModal(){this.open=true;},close(){this.open=false;this.onclose();},
        attachShadow(){return this.shadow=element();}
    });
    const body=element();
    const env={
        document:{body,head:element(),documentElement:{lang},createElement:element,querySelectorAll:()=>[]},
        location:{pathname:'/channels/@me/1'},
        window:{addEventListener:(k,fn)=>events[k]=fn},
        GM_registerMenuCommand:(label,fn)=>{env.open=fn;env.menu=label;},
        GM_getValue:k=>storage[k],GM_setValue:(k,v)=>storage[k]=v,
        MutationObserver:class {
            constructor(cb){this.cb=cb;observers.push(this);}
            observe(){this.active=true;}
            disconnect(){this.active=false;}
        },
        CSS:{highlights:layers},Highlight:Set,cancelAnimationFrame(){},
    };
    vm.runInNewContext(source,env);
    env.open();
    const box=body.children[0].shadow.children[0];
    const panel=box.children[1];
    const save=panel.children.at(-2);
    const field=panel.children[4].children[1];
    return {box,panel,select:panel.children[0].children[1],menu:env.menu,field,save,storage,layers,events,observers,go(path){
        env.location.pathname=path;
        observers[0].cb();
    }};
}
test('menu saves preferences only, excludes DMs and tracks server navigation',()=>{
    const b=browser();
    assert.equal(b.box.open,true);
    b.field.value='example';
    b.save.onclick();
    assert.deepEqual(Object.keys(b.storage),['preferences']);
    assert.equal(b.storage.preferences.groups[0].words,'example');
    assert.equal(b.layers.size,0);
    b.go('/channels/1/2');
    assert.equal(b.layers.size,4);
    b.go('/channels/@me/2');
    assert.equal(b.layers.size,0);
    b.go('/channels/2/3');
    b.events.pagehide();
    assert.equal(b.layers.size,0);
    assert.equal(b.box.open,false);
    assert.ok(b.observers.every(o=>!o.active));
    b.events.pageshow({persisted:true});
    assert.equal(b.layers.size,4);
});
test('invalid rules are rejected and blank rules stop highlighting',()=>{
    const b=browser();
    b.go('/channels/1/2');
    b.field.value='x'.repeat(97);
    b.save.onclick();
    assert.equal(b.storage.preferences,undefined);
    b.field.value='ok';
    b.save.onclick();
    assert.equal(b.layers.size,4);
    b.field.value='';
    b.save.onclick();
    assert.equal(b.layers.size,0);
});
test('browser and desktop share the same literal matcher',()=>{
    const matcher=s=>s.slice(s.indexOf('function compile('),s.indexOf('class QuietMark')).trim().replace(/module.exports =$/,'').trim();
    assert.equal(matcher(source),matcher(require('node:fs').readFileSync('./QuietMark.plugin.js','utf8')));
});

test('language changes preserve edits and persist across page loads',()=>{
    const b=browser({},'ru-RU');
    assert.equal(b.select.value,'auto');
    assert.equal(b.save.textContent,'Сохранить изменения');
    b.field.value='фраза + C++';
    b.select.value='en';
    b.select.onchange();
    assert.equal(b.box.lang,'en');
    assert.equal(b.save.textContent,'Save changes');
    assert.equal(b.box.children[0].children[0].textContent,'Close');
    assert.match(b.field.placeholder,/deadline/);
    assert.equal(b.field.value,'фраза + C++');
    assert.equal(b.storage.preferences,undefined);
    b.save.onclick();
    const reopened=browser(b.storage);
    assert.equal(reopened.menu,'QuietMark · Settings');
    assert.equal(reopened.select.value,'en');
    assert.equal(reopened.field.value,b.field.value);
    reopened.select.value='auto';
    reopened.select.onchange();
    assert.equal(reopened.save.textContent,'Сохранить изменения');
});
test('unknown locales fall back, validation follows the selected language',()=>{
    const b=browser({preferences:{language:'constructor'}},'fr-FR');
    assert.equal(b.box.lang,'en');
    b.select.value='ru';
    b.select.onchange();
    b.field.value='x'.repeat(97);
    b.save.onclick();
    assert.match(b.panel.children.at(-1).textContent,/Лимит/);
    assert.equal(b.storage.preferences.language,'constructor');
});
test('both editions ship identical translations with all English keys',()=>{
    const block=s=>s.slice(s.indexOf('const LOCALES = '),s.indexOf('function languageCode'));
    assert.equal(block(source),block(require('node:fs').readFileSync('./QuietMark.plugin.js','utf8')));
    const locales=vm.runInNewContext(block(source)+'\nLOCALES');
    for(const locale of Object.values(locales)){
        assert.deepEqual(Object.keys(locale).sort(),Object.keys(locales.en).sort());
        assert.equal(locale.examples.length,4);
    }
});

test('both editions use the same project ID and release their highlight names',()=>{
    const b=browser();
    b.field.value='example';
    b.save.onclick();
    b.go('/channels/1/2');
    const id='QM-30A01D56-2E67-430D';
    assert.deepEqual([...b.layers.keys()],[0,1,2,3].map(n=>id+'-group-'+n));
    assert.ok(b.panel.children.some(el=>el.title?.includes(id)));
    const desktop=require('node:fs').readFileSync('./QuietMark.plugin.js','utf8');
    assert.ok(desktop.includes("const PROJECT_ID = '"+id+"';"));
    b.go('/channels/@me/1');
    assert.equal(b.layers.size,0);
});
