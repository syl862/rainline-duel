"use strict";

// Supplemental rules audit. training-keyboard.py verifies the same recipes in Chromium.
require("./combat.js");
require("./training.js");
const assert = require("node:assert/strict");
const frameMs = 1000 * Fight.config.step;
const training = Fight.CONFIG.lessons;
const stages = ["basic", "intermediate", "advanced"];

function simulate(fighter, course) {
  const match = new Fight.Match([fighter, training.opponent], {showcase:true});
  const lesson = new Training.Lesson(course, true, "still", false);
  lesson.setup(match);
  for(let tick=0;tick<training.duration;tick++){
    const previous = match.players[0].action;
    match.step(lesson.steer([], match));
    lesson.observe(match.events, match, previous);
  }
  return lesson.state();
}

function acceptableInput(fighter, course, index, offset) {
  const script = course.script.map((row, i)=>i===index?{...row,tick:row.tick+offset}:row);
  return simulate(fighter, {...course,script}).pass;
}

const audit = Object.keys(training.routes).map(fighter=>{
  const lessons = Training.courses(fighter).filter(lesson=>stages.includes(lesson.key));
  return {fighter, recipes:lessons.map(course=>{
    const result = simulate(fighter, course);
    assert(result.pass, fighter+" "+course.key);
    const windows = () => course.script.slice(1).map((row, i)=>{
      let early=0, late=0;
      while(early<60&&acceptableInput(fighter,course,i+1,-early-1))early++;
      while(late<90&&acceptableInput(fighter,course,i+1,late+1))late++;
      const width=Number(((early+late)*frameMs).toFixed(1));
      assert(width>=100, fighter+" "+course.key+" "+row.key);
      return {timeMs:Math.round(row.tick*frameMs),earlyMs:Math.round(early*frameMs),lateMs:Math.round(late*frameMs),
        widthMs:width,below150ms:width<150};
    });
    const inputs=windows();
    const {input}=Fight.CONFIG;
    const newBuffer=input.pulseLinkBuffer;
    input.pulseLinkBuffer=input.buffer;
    const previousInputs=windows();
    input.pulseLinkBuffer=newBuffer;
    return {route:course.key, keys:course.script.map(Training.caption), inputs, hits:result.hits,
      previousInputs, flashes:result.flash, damage:result.damage};
  })};
});
const output=JSON.stringify({routes:Training.cancelGraph(), rehearsal:audit}, null, 2)+"\n";
if(process.argv[2]==="--check")console.log("Verified 12 grounded training routes");
else if(process.argv[2])require("node:fs").writeFileSync(process.argv[2],output);
else process.stdout.write(output);
