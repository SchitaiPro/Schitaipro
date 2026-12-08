const fs=require('node:fs');const vm=require('node:vm');const assert=require('node:assert/strict');
const cases=[[1,[5000,20],[4000,1000]],[2,[200,8,60],[16,960]],[3,[120000,0,12],[10000,0]],[4,[0,10000,12],[120000]],[5,[10,50,50,10],[44]],[6,[800,1000],[200,25,20]],[7,[2000,15],[300]],[8,[100,120],[20]],[9,[900,6],[150]],[10,[500,40],[8]],[11,[5,4],[20]],[12,[5,4,20],[4]],[13,[40,.1,2],[8]],[14,[20,150],[30]],[15,[160,500],[80000]],[16,[120,450],[54000]],[17,[30000,500,200],[100]],[18,[2,1000,3,4000],[10000]],[19,[10000,22],[2200,12200]],[20,[18,3,4],[50]],[21,[12,100],[88.78]],[22,[100,20],[5]],[23,[2,50,6],[600]],[24,[180,3],[60]],[25,[5,4],[18]],[26,[2],[12.57]],[27,[1,2],[6.28]],[28,[2,1,5],[78.5]],[29,[40,5,0],[8]],[30,[20,2,10],[11]],[31,[20,2,2.5],[8]],[32,[20,1.6],[32]],[33,[200,30],[7]],[34,[10,3500],[35000]],[35,[150,75],[2]],[36,[15,5000],[75000]],[37,[100000,70000],[30000]],[38,[-30000,70000],[-42.86]],[39,[700,30],[910]],[40,[700,30],[1000]],[41,[12200,22],[10000,2200]],[42,[100000,10,2],[120000]],[43,[100000,10,2],[121000]],[44,[100000,20000,10000],[8]],[45,[2000,10],[2200]],[46,[6000,4],[1500]],[47,[150,500],[300]],[48,[2],[20000]],[49,[2.5],[150]],[50,[8,10],[80]]];
for(const [id,args,expected] of cases){const html=fs.readFileSync('calculator-'+id+'.html','utf8');const source=html.match(/<script>((?:const ceilUnits=|const f=)[\s\S]*?);function update/)[1];const actual=vm.runInNewContext(source+';calc(...args)',{args});const nums=String(actual).replace(/[\u00a0\u202f]/g,'').match(/-?\d+(?:,\d+)?/g).map(x=>Number(x.replace(',','.')));assert.deepEqual(nums.slice(0,expected.length),expected,'calculator '+id);}
console.log('50 calculator checks passed');
const edgeCases=[[1,[100,101],null],[3,[1000,10,0],null],[3,[1000,10,1.5],null],[5,[10,0,50,10],null],[8,[0,100],null],[9,[100,0],null],[17,[100,10,10],null],[20,[10,2,30],null],[22,[.07,.01],'7 рейсов'],[22,[100,0],null],[24,[100,0],null],[30,[.28,.04,0],'7 уп.'],[33,[200,0],null],[38,[100,0],null],[40,[100,100],null],[44,[100,200,0],'0 мес.'],[44,[200,100,0],null],[46,[100,2.5],null],[47,[100,0],null]];for(const [id,args,expected] of edgeCases){const html=fs.readFileSync('calculator-'+id+'.html','utf8');const source=html.match(/<script>((?:const ceilUnits=|const f=)[\s\S]*?);function update/)[1];assert.equal(vm.runInNewContext(source+';calc(...args)',{args}),expected,'edge calculator '+id)}console.log('19 edge checks passed');

const home=fs.readFileSync('index.html','utf8');const start=home.indexOf('const ceilUnits=');const end=home.indexOf('const categories=');assert.ok(start>=0&&end>start);const homeSource=home.slice(start,end);for(const [id,args,expected] of cases){const actual=vm.runInNewContext(homeSource+';items[id-1][2](...args)',{id,args});const nums=String(actual).replace(/[\u00a0\u202f]/g,'').match(/-?\d+(?:,\d+)?/g).map(x=>Number(x.replace(',','.')));assert.deepEqual(nums.slice(0,expected.length),expected,'homepage calculator '+id)}for(const [id,args,expected] of edgeCases){assert.equal(vm.runInNewContext(homeSource+';items[id-1][2](...args)',{id,args}),expected,'homepage edge '+id)}console.log('69 homepage checks passed');

const sitemap=fs.readFileSync('sitemap.xml','utf8');const urls=[...sitemap.matchAll(/<loc>https:\/\/schitaipro\.ru\/([^<]*)<\/loc>/g)].map(m=>m[1]||'index.html');assert.equal(urls.length,[...sitemap.matchAll(/<loc>/g)].length,'All sitemap URLs must use the production domain');assert.equal(new Set(urls).size,urls.length);for(const file of urls)assert.ok(fs.existsSync(file),'Missing sitemap page '+file);for(const file of ['construction.html','finance.html','transport.html','everyday.html']){assert.ok(urls.includes(file));const html=fs.readFileSync(file,'utf8');for(const m of html.matchAll(/href="(calculator-\d+\.html)"/g))assert.ok(fs.existsSync(m[1]));assert.ok(!html.includes('>undefined</a>'));}console.log('Sitemap and category links checked');

const budgetCases=[['estimate-concrete.html',[10,6500,5000],70000],['estimate-materials.html',[100,10,200],22000],['estimate-renovation.html',[50,5000,4000,10],495000],['estimate-foundation.html',[40,.4,.8,6500,50000],133200]];
for(const [file,args,expected] of budgetCases){const html=fs.readFileSync(file,'utf8');const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(script);const formula=script.split(';function update')[0];assert.ok(Math.abs(vm.runInNewContext(formula+';calc(...args)',{args})-expected)<1e-7,file);assert.ok(urls.includes(file));}
const repair=fs.readFileSync('repair-budget.html','utf8');const repairScript=repair.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(repairScript);assert.ok(urls.includes('repair-budget.html'));for(const id of ['add','clear','download','print','apply-template','save-project','load-project','delete-project','backup','restore'])assert.ok(repair.includes('id="'+id+'"'),id);
console.log('Four budget formulas, estimate script syntax and control presence checked');

const estimateFormula=repairScript.match(/function calculate\(list,r\)\{[\s\S]*?\}function update/)[0].replace(/function update$/,'');const estimateCalc=vm.runInNewContext(estimateFormula+';calculate');const estimate=estimateCalc([['Работы','Монтаж',2,1000],['Материалы','Краска',3,500]],10);assert.ok(Math.abs(estimate.total-3850)<1e-8);assert.equal(estimate.labor,2000);assert.equal(estimate.materials,1500);assert.equal(estimateCalc([['Работы','',-1,100]],10),null);assert.equal(estimateCalc([], -1),null);console.log('Estimate calculation checks passed');

const commercialCases=[
['roof-budget.html',[1e-12,1,0,100],100],
['roof-budget.html',[0,1,0,100],0],
['roof-budget.html',[.3,.1,0,100],300],
['roof-budget.html',[10,0,0,100],null],
['fence-budget.html',[.3,.1,100,0],400],
['fence-budget.html',[0,1,100,10],0],
['fence-budget.html',[1,0,100,10],null],
['delivery-budget.html',[5,3500,2000],19500],
['delivery-budget.html',[1.5,3500,0],null],
['paving-budget.html',[100,10,500],55000],
['aggregate-budget.html',[100,10,20,1500],18000]
];
for(const [file,args,expected] of commercialCases){
 const html=fs.readFileSync(file,'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 new vm.Script(script);
 const actual=vm.runInNewContext(script.split(';function update')[0]+';calc(...args)',{args});
 if(expected===null)assert.equal(actual,null,file);else assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<1e-7,file);
}
console.log('11 commercial calculator regression checks passed');

const adSource=fs.readFileSync('rsya.js','utf8');
new vm.Script(adSource);
for(const [protocol,hostname] of [['http:','schitaipro.ru'],['https:','schitaipro.github.io'],['https:','example.com']]){
 vm.runInNewContext(adSource,{location:{protocol,hostname}});
}
function adTest(consent){
 const scripts=[],buttons=[];
 const element=tag=>({tag,dataset:{},style:{},remove(){},append(...nodes){if(tag==='div')buttons.push(...nodes.filter(n=>n.tag==='button'))}});
 const document={readyState:'complete',createElement:element,querySelector:()=>null,head:{append(s){scripts.push(s)}},body:{append(){}}};
 vm.runInNewContext(adSource,{location:{protocol:'https:',hostname:'schitaipro.ru',reload(){}},document,localStorage:{getItem:()=>consent,setItem(){}}});
 return {scripts,buttons};
}
for(const consent of [null,'no'])assert.equal(adTest(consent).scripts.length,0);
const accepted=adTest('yes');assert.equal(accepted.scripts.length,1);accepted.scripts[0].onload();assert.equal(accepted.scripts[1].dataset.pageId,'20604890');
const fresh=adTest(null);fresh.buttons[0].onclick();assert.equal(fresh.scripts.length,1);
console.log('Advertising host and consent checks passed');

const revoked=adTest(null);revoked.buttons[0].onclick();revoked.buttons[0].onclick();assert.equal(revoked.scripts.length,1);revoked.buttons[1].onclick();revoked.scripts[0].onload();assert.equal(revoked.scripts.length,1);console.log('Advertising duplicate and withdrawal checks passed');

// Guard production SEO settings against future regressions.
for(const file of urls){const html=fs.readFileSync(file,'utf8');const expected='https://schitaipro.ru/'+(file==='index.html'?'':file);const canonical=[...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(canonical,[expected],'Canonical mismatch: '+file);}
const robots=fs.readFileSync('robots.txt','utf8');assert.match(robots,/^Sitemap: https:\/\/schitaipro\.ru\/sitemap\.xml\s*$/m);console.log('Production canonical and robots checks passed');
