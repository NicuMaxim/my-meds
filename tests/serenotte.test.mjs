import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, normalizeSettings, validCourse, dailySlots, dailyProgress, active, medicineMarks, courseEnd } from '../app/model.ts';

function legacy() {
 const settings=structuredClone(defaults);
 delete settings.courses.serenotte;
 for(const c of Object.values(settings.courses))Object.assign(c,{start:'2026-01-01',days:10});
 return settings;
}
test('existing settings gain an independent open-ended Serenotte course without changing old courses',()=>{
 const old=legacy(), before=structuredClone(old), s=normalizeSettings(old);
 assert.deepEqual(old,before);
 assert.deepEqual(s.courses.serenotte,{start:'2026-12-23',days:null});
 for(const [id,c] of Object.entries(old.courses))assert.deepEqual(s.courses[id],c);
 for(const night of ['both','sedoxil','neurocalmin']){
  s.night=night;
  assert.equal(dailySlots(s,'2026-12-22').some(x=>x.med==='serenotte'),false);
  assert.equal(dailySlots(s,'2026-12-23').some(x=>x.med==='serenotte'),true);
  assert.equal(dailySlots(s,'2028-03-01').some(x=>x.med==='serenotte'),true);
 }
});
test('Serenotte counts separately from the bedtime alternative',()=>{
 const s=normalizeSettings(legacy());s.night='both';
 s.courses.neurocalmin={start:'2026-12-23',days:20};
 const mark=slot=>({date:'2026-12-23',slot,taken:1});
 assert.deepEqual(dailyProgress(s,'2026-12-23',[mark('sedoxil-night')]),{done:1,total:2});
 assert.deepEqual(dailyProgress(s,'2026-12-23',[mark('serenotte-pm')]),{done:1,total:2});
 assert.deepEqual(dailyProgress(s,'2026-12-23',[mark('serenotte-pm'),mark('sedoxil-night')]),{done:2,total:2});
});
test('a chosen final date stops future entries and preserves earlier Serenotte history',()=>{
 const s=normalizeSettings(legacy());s.courses.serenotte.end='2027-01-12';
 assert.equal(active(s,'serenotte','2027-01-12'),true);
 assert.equal(active(s,'serenotte','2027-01-13'),false);
 assert.equal(courseEnd(s.courses.serenotte),'2027-01-12');
 assert.equal(medicineMarks(s,'serenotte',[{date:'2026-12-24',slot:'serenotte-pm',taken:1}]).length,1);
 s.courses.serenotte={start:'2026-12-23',days:3};
 assert.equal(active(s,'serenotte','2026-12-25'),true);
 assert.equal(active(s,'serenotte','2026-12-26'),false);
});
test('open-ended course validation accepts only Serenotte and valid end dates',()=>{
 const c={start:'2026-12-23',days:null};
 assert.equal(validCourse('serenotte',c),true);
 assert.equal(validCourse('sedoxil',c),false);
 for(const end of ['2026-12-22','2027-02-30','nonsense'])assert.equal(validCourse('serenotte',{...c,end}),false);
 assert.equal(validCourse('serenotte',{...c,end:'2027-01-12'}),true);
 assert.equal(validCourse('serenotte',{...c,days:0}),false);
 assert.equal(validCourse('serenotte',{...c,days:30}),true);
 assert.equal(validCourse('serenotte',{...c,days:30,end:'2027-01-12'}),false);
});
