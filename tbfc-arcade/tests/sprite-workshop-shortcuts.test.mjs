import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=readFileSync('tbfc-arcade/src/spriteWorkshop.ts','utf8');
const start=source.indexOf("addEventListener('keydown',");
const handler=source.slice(start,source.indexOf("\n$('#next-unfinished')",start));
class Element{isContentEditable=false}
class Input extends Element{constructor(type){super();this.type=type}}
class Select extends Element{}
class Textarea extends Element{}
function setup(){let keydown,focus=0;const context=vm.createContext({HTMLElement:Element,HTMLInputElement:Input,HTMLSelectElement:Select,HTMLTextAreaElement:Textarea,importDialog:{open:false},tool:'pencil',controls(){},focusEditor(){focus++},addEventListener(_,fn){keydown=fn}});vm.runInContext(ts.transpileModule(handler,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText,context);return {context,press(key,target){let prevented=false;keydown({key,target,preventDefault(){prevented=true}});return {tool:context.tool,focus,prevented}}}}
test('P/E/R/O work when buttons and checkboxes retain focus',()=>{const h=setup();for(const [key,tool] of [['E','eraser'],['R','select'],['O','picker'],['P','pencil']]){const result=h.press(key,new Input('checkbox'));assert.equal(result.tool,tool);assert.equal(result.prevented,true)}assert.equal(h.press('r',new Element()).tool,'select')});
test('typing and uncommitted dropdown navigation do not change tools',()=>{const h=setup();for(const target of [new Input('text'),new Input('search'),new Input('number'),new Textarea(),new Select(),Object.assign(new Element(),{isContentEditable:true})]){const result=h.press('r',target);assert.equal(result.tool,'pencil');assert.equal(result.prevented,false);assert.equal(result.focus,0)}});
