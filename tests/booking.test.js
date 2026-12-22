const test = require("node:test");
const assert = require("node:assert/strict");
const {reply,available,dates} = require("../booking/engine");
const now = new Date(2026, 11, 21);
function run(db,mode,user,inputs) { return inputs.map(x=>reply(db,mode,user,x,now)); }
test("barber booking, viewing, moving and cancellation",()=>{
  const db = {};
  const replies = run(db,"barber","a",["/start","1","1","1","1","1","Алия","+77001234567","1"]);
  assert.match(replies.at(-1),/подтверждена/);
  assert.equal(db.records.length,1);
  assert.equal(db.records[0].date,dates(now)[0]);
  assert.match(run(db,"barber","a",["2","1"]).at(-1),/Алия/);
  assert.match(run(db,"barber","a",["3","1","2","1","1"]).at(-1),/подтверждена/);
  assert.equal(db.records.length,1);
  assert.equal(db.records[0].date,dates(now)[1]);
  assert.match(run(db,"barber","a",["4","1"]).at(-1),/отменена/);
  assert.equal(db.records.length,0);
});
test("table capacity and final conflict check",()=>{
  const db = {};
  run(db,"table","a",["/start","1","4","3","1","1","Алия","+77001234567","1"]);
  assert.equal(db.records.length,1);
  const draft = {date:dates(now)[0],zone:"У окна"};
  assert.equal(available(db,draft,"table","10:00"),true);
  run(db,"table","b",["/start","1","2","3","1","1","Бек","+77001234568"]);
  run(db,"table","c",["/start","1","2","3","1","1","Ира","+77001234569","1"]);
  assert.match(run(db,"table","b",["1"]).at(-1),/занято/);
  assert.equal(db.records.length,2);
  assert.match(run(db,"table","c",["4","1"]).at(-1),/отменена/);
  assert.match(run(db,"table","other",["/start","2"]).at(-1),/нет записей/);
});
test("greeting occurs once and invalid input is handled",()=>{
  const db = {};
  assert.match(reply(db,"barber","a","/start",now),/Здравствуйте/);
  assert.doesNotMatch(reply(db,"barber","a","/start",now),/Здравствуйте/);
  assert.match(reply(db,"barber","a","не знаю",now),/Новая запись/);
});
