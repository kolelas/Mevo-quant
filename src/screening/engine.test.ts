import assert from 'node:assert/strict';
import test from 'node:test';
import{applyAdvancedConditions,calculateScreeningScores,createDemoUniverse,DEFAULT_SCREENING_FILTERS,filterAndSortUniverse,selectUniverse,serializeScreeningCsv,paginateScreeningRows,ScreeningFilters,DEFAULT_SCREENING_COLUMNS,normalizeScreeningColumns,reorderScreeningColumns,buildIllustrativeSeries,metricPercentile,metricDistribution,metricCorrelation}from'./engine';
test('demo universes are deterministic and asset-class specific',()=>{assert.deepEqual(createDemoUniverse('stocks'),createDemoUniverse('stocks'));assert.notDeepEqual(createDemoUniverse('stocks'),createDemoUniverse('crypto'));});
test('the unified universe combines all asset classes into one expanded synthetic set',()=>{const all=createDemoUniverse('all');assert.equal(all.length,118);assert.equal(new Set(all.map(r=>r.symbol)).size,118);assert.deepEqual(new Set(all.map(r=>r.market)),new Set(['NASDAQ','NYSE','DIGITAL ASSETS','G10 FX']));assert.deepEqual(all,createDemoUniverse('all'));});
test('filter matrix applies search, liquidity, momentum, spread and RSI gates',()=>{const f:ScreeningFilters={...DEFAULT_SCREENING_FILTERS,search:'USD',minChangePct:0,minLiquidityUsd:1e9,maxSpreadBps:3.5,minRsi:35,maxRsi:70};const rows=filterAndSortUniverse(createDemoUniverse('forex'),f);assert.ok(rows.every(r=>r.symbol.includes('USD')&&r.changePct>=0&&r.liquidityUsd>=1e9&&r.spreadBps<=3.5&&r.rsi>=35&&r.rsi<=70));});
test('watchlist-only mode restricts results to selected symbols',()=>{const rows=createDemoUniverse('crypto'),selected=[rows[0].symbol,rows[2].symbol],result=filterAndSortUniverse(rows,DEFAULT_SCREENING_FILTERS,{watchlist:selected,watchlistOnly:true});assert.deepEqual(new Set(result.map(r=>r.symbol)),new Set(selected));});
test('sort order supports ascending and descending',()=>{const rows=createDemoUniverse('stocks'),desc=filterAndSortUniverse(rows,DEFAULT_SCREENING_FILTERS,{sortBy:'liquidityUsd'}),asc=filterAndSortUniverse(rows,DEFAULT_SCREENING_FILTERS,{sortBy:'liquidityUsd',direction:'asc'});assert.ok(desc[0].liquidityUsd>=desc.at(-1)!.liquidityUsd);assert.ok(asc[0].liquidityUsd<=asc.at(-1)!.liquidityUsd);});
test('default filters preserve every demo instrument in each market view',()=>{for(const a of ['all','stocks','crypto','forex']as const)assert.equal(filterAndSortUniverse(createDemoUniverse(a),DEFAULT_SCREENING_FILTERS).length,a==='all'?118:a==='stocks'?50:a==='crypto'?40:28);});

test('the unified market screener has one combined default universe',()=>{const rows=createDemoUniverse('all');assert.equal(rows.length,118);assert.deepEqual(new Set(rows.map(r=>r.market)),new Set(['NASDAQ','NYSE','DIGITAL ASSETS','G10 FX']));});

test('category tabs scope the shared catalogue to expanded market groups',()=>{const all=createDemoUniverse('all');for(const asset of ['stocks','crypto','forex']as const){const rows=selectUniverse(all,asset);assert.equal(rows.length,asset==='stocks'?50:asset==='crypto'?40:28);assert.equal(new Set(rows.map(r=>r.symbol)).size,rows.length);assert.ok(rows.every(r=>asset==='stocks'?r.market==='NASDAQ'||r.market==='NYSE':asset==='crypto'?r.market==='DIGITAL ASSETS':r.market==='G10 FX'));}assert.equal(selectUniverse(all,'all').length,118);});

test('CSV export includes visible metrics and a synthetic-data disclosure',()=>{const rows=createDemoUniverse('stocks').slice(0,2),csv=serializeScreeningCsv(rows);assert.ok(csv.startsWith('"Symbol","Instrument","Market"'));assert.ok(csv.includes('"SYNTHETIC DEMO"'));assert.ok(csv.includes(rows[0].symbol));assert.equal(csv.split('\r\n').length,3);});


test('screening intelligence scores are deterministic, bounded and explain component contributions',()=>{const rows=createDemoUniverse('stocks').slice(0,5),scores=calculateScreeningScores(rows),again=calculateScreeningScores(rows);assert.deepEqual([...scores],[...again]);for(const value of scores.values()){assert.ok(value.score>=0&&value.score<=100);for(const component of Object.values(value.components))assert.ok(component>=0&&component<=100);}assert.equal(scores.size,5);});
test('screening score weights are normalized and zero weights return neutral scores',()=>{const rows=createDemoUniverse('crypto').slice(0,4),zero={momentum:0,liquidity:0,activity:0,stability:0,spread:0},scores=calculateScreeningScores(rows,zero);assert.ok([...scores.values()].every(value=>value.score===50));const weighted=calculateScreeningScores(rows,{momentum:100,liquidity:0,activity:0,stability:0,spread:0});assert.ok(Math.abs((weighted.get(rows[0].symbol)?.score??0)-(weighted.get(rows[0].symbol)?.components.momentum??0))<0.051);});

test('pagination returns stable bounded slices and handles invalid page inputs',()=>{const rows=createDemoUniverse('all');assert.deepEqual(paginateScreeningRows(rows,1,25),rows.slice(0,25));assert.deepEqual(paginateScreeningRows(rows,2,25),rows.slice(25,50));assert.deepEqual(paginateScreeningRows(rows,5,25),rows.slice(100,118));assert.deepEqual(paginateScreeningRows(rows,0,0),rows.slice(0,1));assert.equal(paginateScreeningRows(rows,1,1000).length,118);});

test('advanced condition groups support AND and OR across quantitative fields',()=>{const rows=createDemoUniverse('stocks');const conditions=[{id:'a',field:'rsi' as const,operator:'gte' as const,value:50},{id:'b',field:'atrPct' as const,operator:'lte' as const,value:3}];const andRows=applyAdvancedConditions(rows,conditions,'and'),orRows=applyAdvancedConditions(rows,conditions,'or');assert.ok(andRows.every(row=>row.rsi>=50&&row.atrPct<=3));assert.ok(orRows.every(row=>row.rsi>=50||row.atrPct<=3));assert.ok(orRows.length>=andRows.length);assert.deepEqual(applyAdvancedConditions(rows,[]),rows);});

test('column layouts retain valid unique columns and support stable reordering',()=>{
 const moved=reorderScreeningColumns(DEFAULT_SCREENING_COLUMNS,2,'up');
 assert.deepEqual(moved.slice(0,4),['instrument','price','market','changePct']);
 assert.deepEqual(reorderScreeningColumns(DEFAULT_SCREENING_COLUMNS,0,'up'),DEFAULT_SCREENING_COLUMNS);
 assert.deepEqual(normalizeScreeningColumns(['instrument','price','instrument','bad']),['instrument','price']);
 assert.deepEqual(normalizeScreeningColumns(null),DEFAULT_SCREENING_COLUMNS);
});

test('instrument research series is deterministic, bounded and explicitly illustrative',()=>{
 const row=createDemoUniverse('stocks')[0];
 const series=buildIllustrativeSeries(row,24);
 assert.equal(series.length,24);
 assert.deepEqual(series,buildIllustrativeSeries(row,24));
 assert.ok(series.every(Number.isFinite));
 assert.notDeepEqual(series,buildIllustrativeSeries(createDemoUniverse('stocks')[1],24));
});
test('peer percentile research returns bounded and direction-aware ranks',()=>{
 const rows=createDemoUniverse('crypto');
 const row=rows[0];
 const high=metricPercentile(rows,row.symbol,'liquidityUsd',true);
 const low=metricPercentile(rows,row.symbol,'liquidityUsd',false);
 assert.ok(high>=0&&high<=100);
 assert.equal(Number((high+low).toFixed(1)),100);
 assert.equal(metricPercentile(rows,'UNKNOWN','rsi'),50);
});

test('peer metric distributions calculate interpolated quartiles and empty-set defaults',()=>{
 const base=createDemoUniverse('stocks')[0];
 const rows=[1,2,3,4].map((value,index)=>({...base,symbol:'TEST'+index,changePct:value}));
 const distribution=metricDistribution(rows,'changePct');
 assert.deepEqual(distribution,{min:1,q1:1.75,median:2.5,q3:3.25,max:4,count:4});
 assert.deepEqual(metricDistribution([],'changePct'),{min:0,q1:0,median:0,q3:0,max:0,count:0});
});
test('peer metric distributions remain sorted and scoped to the supplied comparison set',()=>{
 const rows=createDemoUniverse('crypto').slice(0,8);
 const stats=metricDistribution(rows,'atrPct');
 assert.equal(stats.count,8);
 assert.ok(stats.min<=stats.q1&&stats.q1<=stats.median&&stats.median<=stats.q3&&stats.q3<=stats.max);
 assert.equal(metricDistribution(rows.slice(0,3),'atrPct').count,3);
});

test('metric correlation is bounded, direction-aware and handles constant or tiny samples',()=>{
 const base=createDemoUniverse('stocks')[0];
 const rows=[1,2,3,4].map((value,index)=>({...base,symbol:'COR'+index,changePct:value,relativeVolume:value*2,atrPct:5-value}));
 assert.deepEqual(metricCorrelation(rows,'changePct','relativeVolume'),{correlation:1,sampleSize:4});
 assert.deepEqual(metricCorrelation(rows,'changePct','atrPct'),{correlation:-1,sampleSize:4});
 assert.deepEqual(metricCorrelation(rows,'changePct','changePct'),{correlation:1,sampleSize:4});
 assert.deepEqual(metricCorrelation(rows.slice(0,1),'changePct','atrPct'),{correlation:0,sampleSize:1});
 assert.deepEqual(metricCorrelation(rows.map(row=>({...row,atrPct:2})),'changePct','atrPct'),{correlation:0,sampleSize:4});
});

test('illustrative series are deterministic and clamp requested point counts',()=>{
 const row=createDemoUniverse('stocks')[0];
 assert.deepEqual(buildIllustrativeSeries(row,8),buildIllustrativeSeries(row,8));
 assert.equal(buildIllustrativeSeries(row,1).length,2);
 assert.equal(buildIllustrativeSeries(row,500).length,120);
});
