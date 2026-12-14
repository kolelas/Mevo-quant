import assert from 'node:assert/strict';
import test from 'node:test';
import{createDemoUniverse,DEFAULT_SCREENING_FILTERS,filterAndSortUniverse,ScreeningFilters}from'./engine';
test('demo universes are deterministic and asset-class specific',()=>{assert.deepEqual(createDemoUniverse('stocks'),createDemoUniverse('stocks'));assert.notDeepEqual(createDemoUniverse('stocks'),createDemoUniverse('crypto'));});
test('the unified universe combines all asset classes into one 42-instrument set',()=>{const all=createDemoUniverse('all');assert.equal(all.length,42);assert.equal(new Set(all.map(r=>r.symbol)).size,42);assert.deepEqual(new Set(all.map(r=>r.market)),new Set(['NASDAQ','NYSE','DIGITAL ASSETS','G10 FX']));assert.deepEqual(all,createDemoUniverse('all'));});
test('filter matrix applies search, liquidity, momentum, spread and RSI gates',()=>{const f:ScreeningFilters={...DEFAULT_SCREENING_FILTERS,search:'USD',minChangePct:0,minLiquidityUsd:1e9,maxSpreadBps:3.5,minRsi:35,maxRsi:70};const rows=filterAndSortUniverse(createDemoUniverse('forex'),f);assert.ok(rows.every(r=>r.symbol.includes('USD')&&r.changePct>=0&&r.liquidityUsd>=1e9&&r.spreadBps<=3.5&&r.rsi>=35&&r.rsi<=70));});
test('watchlist-only mode restricts results to selected symbols',()=>{const rows=createDemoUniverse('crypto'),selected=[rows[0].symbol,rows[2].symbol],result=filterAndSortUniverse(rows,DEFAULT_SCREENING_FILTERS,{watchlist:selected,watchlistOnly:true});assert.deepEqual(new Set(result.map(r=>r.symbol)),new Set(selected));});
test('sort order supports ascending and descending',()=>{const rows=createDemoUniverse('stocks'),desc=filterAndSortUniverse(rows,DEFAULT_SCREENING_FILTERS,{sortBy:'liquidityUsd'}),asc=filterAndSortUniverse(rows,DEFAULT_SCREENING_FILTERS,{sortBy:'liquidityUsd',direction:'asc'});assert.ok(desc[0].liquidityUsd>=desc.at(-1)!.liquidityUsd);assert.ok(asc[0].liquidityUsd<=asc.at(-1)!.liquidityUsd);});
test('default filters preserve every demo instrument in each market view',()=>{for(const a of ['all','stocks','crypto','forex']as const)assert.equal(filterAndSortUniverse(createDemoUniverse(a),DEFAULT_SCREENING_FILTERS).length,a==='all'?42:14);});

for(const value of [undefined,'stock','equities','Stocks','unknown',''])assert.equal(isScreeningUniverse(value),false);});

test('the unified market screener has one combined default universe',()=>{const rows=createDemoUniverse('all');assert.equal(rows.length,42);assert.deepEqual(new Set(rows.map(r=>r.market)),new Set(['NASDAQ','NYSE','DIGITAL ASSETS','G10 FX']));});
