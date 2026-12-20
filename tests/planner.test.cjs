const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0];
function run(search,saved){
 const reads=[],writes=[], el=()=>({innerHTML:'',dataset:{},addEventListener(){}}), m=new Map();
 const sandbox={document:{querySelector(k){if(k==='#suppDeck')return null;if(!m.has(k))m.set(k,el());return m.get(k)},addEventListener(){}},location:{search}, localStorage:{getItem(k){reads.push(k);return saved?.[k]??null},setItem(k,v){writes.push([k,v])}},URLSearchParams,Intl,crypto, setTimeout,clearTimeout,console};
 vm.createContext(sandbox);vm.runInContext(src,sandbox);return {reads,writes, eval:x=>vm.runInContext(x,sandbox),html:()=>m.get('#app').innerHTML};
}
const personalKey='my-year-2027-template:personal:v1';
const saved={[personalKey]:JSON.stringify({version:1,profile:{name:'Старый профиль'},tasks:[{id:'sample1',title:'Прежняя запись',date:'2027-01-17',done:true}]})};
let d=run('?demo=1',saved);assert.deepEqual(d.reads,['my-year-2027-template:demo:v1']);assert.match(d.html(),/Привет, Саша/);assert.equal(d.eval('Object.keys(data.days).length'),14);
assert.equal(d.eval('data.events.length'),10);assert.equal(d.eval('data.supplements.length'),2);assert.equal(d.eval("duration('23:45','07:45')"),8);d.eval('save()');assert.equal(d.writes[0][0],'my-year-2027-template:demo:v1');
const p=run('',saved);assert.deepEqual(p.reads,[personalKey]);assert.equal(p.eval('data.tasks[0].title'),'Прежняя запись');assert.match(p.html(),/Старый профиль/);assert.doesNotMatch(p.html(),/Саша|Демонстрация/);assert.equal(p.eval('data.profile.modules.length'),5);assert.match(d.eval('weekPage()'),/Календарь недели/);assert.match(d.eval('lifeWheel()'),/Колесо жизни/);
assert.equal((d.eval('lifeWheel()').match(/class="wheel-sector"/g)||[]).length,8);
assert.match(d.eval('lifeWheel()'), /54 из 80/);
assert.match(d.eval('suppTile()'), /10:45/);
assert.match(d.eval('suppTile()'), /19:30/);
assert.match(d.eval('suppTile()'), /Следующая карточка/);
assert.doesNotMatch(p.eval('suppTile()'), /Следующая карточка/);
assert.equal(d.eval('deckTarget({children:[{offsetLeft:3},{offsetLeft:263},{offsetLeft:523}],scrollWidth:763,clientWidth:278},2)'),485);
const fresh=run('',{});assert.match(fresh.html(), /Мой год/);
assert.equal(fresh.eval('data.tasks.length+data.habits.length+data.supplements.length+data.goals.length'),0);
assert.deepEqual(fresh.writes,[]);
assert.doesNotMatch(src,/kuratoraiexpert|appgprj|Юля/);
console.log('PASS: new users start empty, demo is separate, calendar and wheel render');
