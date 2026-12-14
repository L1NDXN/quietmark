// Run with node --test quietmark.test.cjs. No network or Discord account required.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const file = require.resolve('./QuietMark.plugin.js');
const source = fs.readFileSync(file,'utf8');
const mod = new Module(file);
mod._compile(source + '\nmodule.exports={QuietMark:module.exports,compile,options,isServer};', file);
const {QuietMark,compile,options,isServer} = mod.exports;
global.document = {documentElement:{lang:'en'}};
const make = (words,whole=false) => compile(options({whole,groups:words.map(words=>({words}))}));
test('no preset words', () => assert.equal(compile(options()),null));
test('literal punctuation, case and Cyrillic', () => {
    assert.deepEqual([...make(['C++\n[ok]','план'])('c++ [OK] ПЛАН')],[[0,3,0],[4,8,0],[9,13,1]]);
});
test('whole words and flexible whitespace', () => {
    assert.deepEqual([...make(['план\nnext step'],true)('планета план next   step')],[[8,12,0],[13,24,0]]);
});
test('longest phrase wins, first group breaks ties', () => {
    assert.deepEqual([...make(['day','day off','DAY OFF'])('day off')],[[0,7,1]]);
});
test('bounds and color validation', () => {
    assert.throws(()=>make(['x'.repeat(97)]));
    assert.throws(()=>make(['x\n'.repeat(161)]));
    assert.equal(options({groups:[{color:'red;'}]}).groups[0].color,'#ffd166');
});
test('DMs and non-channel routes are excluded', () => {
    for (const pathname of ['/channels/@me/1','/channels/@me','/settings','/channels/1']) {
        global.location={pathname};
        assert.equal(isServer(),false);
    }
    global.location={pathname:'/channels/1/2'};
    assert.equal(isServer(),true);
});
test('range replacement, removal, route change and stop with a mocked host', () => {
    global.location={pathname:'/channels/1/2'};
    global.CSS={highlights:new Map()};
    global.Highlight=Set;
    global.NodeFilter={SHOW_TEXT:4};
    global.Range=class {setStart(){} setEnd(){}};
    global.MutationObserver=class {observe(){} disconnect(){}};
    global.requestAnimationFrame=fn=>{global.flush=fn;return 1;};
    global.cancelAnimationFrame=()=>{};
    global.BdApi={Data:{load:()=>({groups:[{words:'test'}]})},DOM:{addStyle(){},removeStyle(){}}};
    const row={isConnected:true,closest:()=>null,nodeType:1,matches:()=>true,querySelectorAll:()=>[]};
    const node={data:'test',parentElement:row};
    document.querySelectorAll=()=>[row];
    document.createTreeWalker=()=>{let next=node;return {nextNode(){const out=next;next=null;return out;}};};
    const plugin=new QuietMark();
    plugin.start();flush();
    assert.equal(plugin.layers[0].size,1);
    node.data='test test';
    plugin.changed([{target:{nodeType:1,closest:()=>row},addedNodes:[],removedNodes:[]}]);flush();
    assert.equal(plugin.layers[0].size,2);
    row.matches=()=>false;
    plugin.changed([{type:'attributes',target:row}]);
    assert.equal(plugin.layers[0].size,0);
    row.matches=()=>true;
    node.data='test '.repeat(120);
    plugin.changed([{type:'attributes',target:row}]);flush();
    assert.equal(plugin.layers[0].size,100);
    plugin.changed([{target:row,addedNodes:[],removedNodes:[row]}]);
    assert.equal(plugin.layers[0].size,0);
    location.pathname='/channels/@me/2';
    plugin.onSwitch();
    assert.equal(CSS.highlights.size,0);
    plugin.stop();
});

test('bad saved rules do not prevent loading the settings editor',()=>{
    global.location={pathname:'/channels/1/2'};
    global.BdApi.Data.load=()=>({groups:[{words:'a'.repeat(97)}]});
    const plugin=new QuietMark();
    const warn=console.warn;
    let message='';
    try {
        console.warn=(_,value)=>{message=value;};
        plugin.start();
        assert.match(message,/160/);
        assert.equal(plugin.match,null);
        assert.equal(plugin.running,true);
    } finally { console.warn=warn; plugin.stop(); }
});
test('Unicode boundaries include combining marks and underscores',()=>{
    assert.deepEqual([...make(['a'],true)('a\u0301 a_b a')],[[7,8,0]]);
});
