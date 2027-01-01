const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync('index.html', 'utf8');
const js = src.split('<script>')[1].split('</script>')[0];

function run(search, saved) {
  const reads = [], writes = [], m = new Map(), events = new Map();
  const el = () => ({ innerHTML: '', textContent: '', dataset: {}, addEventListener() {} });
  const sandbox = {
    document: {
      documentElement: el(),
      querySelector(k) {
        if (k === '#suppDeck' || k === '.metric-water' || k === '#dayRingsContent' || k === '.swim-layer') return null;
        if (!m.has(k)) m.set(k, el());
        return m.get(k);
      },
      querySelectorAll() { return []; },
      addEventListener(k, fn) { if (!events.has(k)) events.set(k, []); events.get(k).push(fn); }
    },
    window: { addEventListener() {}, scrollTo() {} },
    location: { search },
    localStorage: {
      getItem(k) { reads.push(k); return saved?.[k] ?? null; },
      setItem(k, v) { writes.push([k, v]); }
    },
    URLSearchParams, Intl, crypto, setTimeout, clearTimeout, queueMicrotask, cancelAnimationFrame() {}, console
  };
  vm.createContext(sandbox);
  vm.runInContext(js, sandbox);
  return {
    reads, writes,
    eval: x => vm.runInContext(x, sandbox),
    html: () => m.get('#app').innerHTML,
    click(action, id) { const b = { dataset: { action, id } }; for (const f of events.get('click') || []) f({ target: { closest(q) { return q === 'button[data-action]' ? b : null; } } }); }
  };
}
const personalKey='my-year-2027-template:personal:v1', demoKey='my-year-2027-template:demo:v1', themeKey='my-year-2027-template:theme:v1';
const saved = {
  [personalKey]: JSON.stringify({version:1,profile:{name:'Старый профиль'},tasks:[{id:'sample1',title:'Прежняя запись',date:'2027-01-17',done:true}]})
};
let d=run('?demo=1',saved);
assert.deepEqual(d.reads,[themeKey,demoKey]);
assert.match(d.html(),/Привет, Саша/);
assert.equal(d.eval('Object.keys(data.days).length'),14);
assert.equal(d.eval('data.events.length'),10);
assert.equal(d.eval('data.supplements.length'),2);
assert.equal(d.eval("duration('23:45','07:45')"),8);
assert.match(d.eval('weekPage()'),/Календарь недели/);
assert.match(d.eval('lifeWheel()'),/Колесо жизни/);
assert.equal((d.eval('lifeWheel()').match(/class="wheel-sector"/g)||[]).length,8);
assert.match(d.eval('lifeWheel()'),/54 из 80/);
assert.match(d.eval('suppTile()'),/10:45/);
assert.match(d.eval('suppTile()'),/19:30/);
assert.match(d.eval('suppTile()'),/Следующая карточка/);
assert.equal(d.eval('deckTarget({children:[{offsetLeft:3},{offsetLeft:263},{offsetLeft:523}],scrollWidth:763,clientWidth:278},2)'),485);

// Verify all worlds render; demo changes cannot write to the personal key.
for(const scene of ['winter','meadow','sky','pond','reef','none']){
  d.eval(`data.profile.scene='${scene}';render();save()`);
  assert.match(d.html(),scene==='none'?/compact-hero/:new RegExp('world-'+scene));
  assert.equal(d.writes.at(-1)[0],demoKey);
  if(scene==='pond') assert.match(d.html(),/swim-layer/);
}
d.eval("data.profile.scene='winter';render()");
// Energy Morph derives all three views from existing local data.
assert.match(d.html(), /data-energy-morph="day"/);
assert.equal(d.eval("morphStats().week.days.length"),7);
assert.equal(d.eval("morphStats().goals.total"),d.eval("data.goals.length"));
assert.equal(d.eval("morphStats().day.water.done"),d.eval("current().water.reduce((a,b)=>a+b,0)"));
d.click("morphMode","week"); d.eval("render()");
assert.match(d.html(), /data-energy-morph="week"/);
d.click("morphMode","goals"); d.eval("render()");
assert.match(d.html(), /data-energy-morph="goals"/);
d.click("morphMode","day"); d.eval("render()");
assert.match(d.html(), /data-energy-morph="day"/);
const before=d.eval("current().water.length");
d.eval("updateWater('waterGlass')");
assert.equal(d.eval("current().water.length"),before+1);
const habit=d.eval('data.habits[0].id');
const was=d.eval("data.habits[0].history.includes(date)");
d.click('sceneHabit',habit);
assert.equal(d.eval("data.habits[0].history.includes(date)"),!was);
assert.match(d.html(),/Постоянство/);
assert.match(d.html(),/Моя книжная полка/);
assert.match(d.html(),/Баланс жизни/);
assert.match(d.html(),/Фокус/);
assert.equal(d.eval('data.challenges.length'),2);
assert.equal(d.eval('data.books.length'),3);
assert.equal(d.eval("voicePlan('сегодня проверить отчёт, завтра созвониться с командой','2026-12-13')[1].date"),'2026-12-14');
assert.equal(d.eval("voicePlan('сегодня проверить отчёт, завтра созвониться с командой','2026-12-13')[0].title"),'проверить отчёт');
assert.equal(d.eval("voicePlan('проверить отчёт','2026-12-13').length"),1);
assert.ok(d.writes.every(([k])=>[themeKey,demoKey].includes(k)));

const p=run('',saved);
assert.deepEqual(p.reads,[themeKey,personalKey]);
assert.equal(p.eval('data.tasks[0].title'),'Прежняя запись');
assert.match(p.html(),/Старый профиль/);
assert.doesNotMatch(p.html(),/Привет, Саша|Демонстрация/);
assert.equal(p.eval('data.profile.modules.length'),5);
assert.doesNotMatch(p.eval('suppTile()'),/Следующая карточка/);

// Calendar movement changes only the date, stays within the visible week,
// and persists exclusively to the matching demo or personal storage key.
const cal=run('?demo=1',{});
cal.eval("view='week';render()");
assert.match(cal.html(),/data-calendar-day="2026-12-09"/);
const eventJSON=cal.eval("JSON.stringify(data.events.find(e=>e.id==='demo-event-1'))");
const event=JSON.parse(eventJSON);
assert.equal(event.date,'2026-12-09');
assert.equal(cal.eval("moveCalendarEvent('demo-event-1','2026-12-09')"),false);
assert.equal(cal.eval("moveCalendarEvent('demo-event-1','2026-12-30')"),false);
assert.equal(cal.eval("moveCalendarEvent('demo-event-1','2026-02-31')"),false);
assert.equal(cal.eval("moveCalendarEvent('missing','2026-12-10')"),false);
assert.equal(cal.eval("moveCalendarEvent('demo-event-1','2026-12-10')"),true);
assert.deepEqual(JSON.parse(cal.eval("JSON.stringify(data.events.find(e=>e.id==='demo-event-1'))")),{...event,date:'2026-12-10'});
assert.equal(cal.writes.at(-1)[0],demoKey);
const calReload=run('?demo=1',{[demoKey]:cal.writes.at(-1)[1]});
assert.equal(calReload.eval("data.events.find(e=>e.id==='demo-event-1').date"),'2026-12-10');
assert.equal(calReload.eval("moveCalendarEvent('demo-event-1','2026-12-11')"),false);

// Fresh personal mode never imports the demo or writes a personal state on load.
const fresh=run('',{});
assert.match(fresh.html(),/Мой год/);
assert.equal(fresh.eval('data.tasks.length+data.habits.length+data.supplements.length+data.goals.length+data.challenges.length+data.books.length+Object.keys(data.days).length'),0);
assert.ok(fresh.writes.every(([k])=>k===themeKey));
assert.doesNotMatch(src,/kuratoraiexpert|appgprj|sslip\.io|Юля|<script src=/);
assert.doesNotMatch(src, /my-year-planner-demo-dec26|my-year-planner-v1/);

// Normalization keeps old and new fields and validates user-provided data.
assert.equal(p.eval("normalize({version:1,profile:{scene:'pond',rhythm:'Активный'},days:{'2027-01-01':{focusBlocks:5,fatigue:3,workout:true,breaths:2,water:[250,123],foodChecks:['veg','bad']}},challenges:[{id:'abc',title:'Тест',start:'2027-01-01'}]}).profile.scene"),'pond');
assert.equal(p.eval("normalize({version:1,profile:{scene:'bad'}}).profile.scene"),'winter');
assert.equal(p.eval("normalize({version:1,days:{'2027-01-01':{water:[250,123],foodChecks:['veg','bad']}}}).days['2027-01-01'].water.length"),1);
console.log('PASS: personal data migration and isolated demo, calendar, all six scenes, habit and water controls, new blocks, local task parser, validation');

for (const name of ['pond-clear','koi1','koi2']) assert.ok(fs.statSync('worlds-3d/'+name+'.webp').size > 1000);
