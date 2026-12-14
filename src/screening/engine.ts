export type ScreeningAssetClass='stocks'|'crypto'|'forex';
export type ScreeningUniverse=ScreeningAssetClass|'all';
export type ScreeningSortKey='changePct'|'liquidityUsd'|'relativeVolume'|'atrPct'|'rsi'|'strengthScore';
export interface ScreeningRow{symbol:string;name:string;market:string;price:number;changePct:number;liquidityUsd:number;relativeVolume:number;atrPct:number;rsi:number;spreadBps:number;strengthScore:number;correlationBtc:number;sessionRangePct:number}
export type AdvancedMetric='price'|'atrPct'|'sessionRangePct'|'spreadBps'|'relativeVolume'|'liquidityUsd'|'rsi'|'strengthScore'|'changePct';
export type AdvancedOperator='gt'|'gte'|'lt'|'lte';
export interface AdvancedCondition{ id:string;field:AdvancedMetric;operator:AdvancedOperator;value:number }
export function applyAdvancedConditions<T extends ScreeningRow>(rows:T[],conditions:AdvancedCondition[],logic:'and'|'or'='and'):T[]{if(!conditions.length)return rows;return rows.filter(row=>{const matches=conditions.map(condition=>{const value=row[condition.field];return condition.operator==='gt'?value>condition.value:condition.operator==='gte'?value>=condition.value:condition.operator==='lt'?value<condition.value:value<=condition.value;});return logic==='or'?matches.some(Boolean):matches.every(Boolean);});}
export interface ScreeningFilters{search:string;minChangePct:number;minLiquidityUsd:number;minRelativeVolume:number;maxSpreadBps:number;minRsi:number;maxRsi:number;minStrengthScore:number;maxAbsBtcCorrelation:number}
export const DEFAULT_SCREENING_FILTERS:ScreeningFilters={search:'',minChangePct:-100,minLiquidityUsd:0,minRelativeVolume:0,maxSpreadBps:100,minRsi:0,maxRsi:100,minStrengthScore:0,maxAbsBtcCorrelation:1};
const SYMBOLS:Record<ScreeningAssetClass,[string,string,string,number][]>={
stocks:[['AAPL','Apple Inc.','NASDAQ',214.3],['MSFT','Microsoft Corp.','NASDAQ',487.2],['NVDA','NVIDIA Corp.','NASDAQ',176.8],['AMZN','Amazon.com Inc.','NASDAQ',224.6],['META','Meta Platforms','NASDAQ',712.4],['TSLA','Tesla Inc.','NASDAQ',328.7],['AMD','Advanced Micro Devices','NASDAQ',153.8],['AVGO','Broadcom Inc.','NASDAQ',281.5],['JPM','JPMorgan Chase','NYSE',296.1],['LLY','Eli Lilly','NYSE',812.6],['NFLX','Netflix Inc.','NASDAQ',1184.2],['COST','Costco Wholesale','NASDAQ',962.3],['ORCL','Oracle Corp.','NYSE',196.4],['PLTR','Palantir Technologies','NASDAQ',143.7],['GOOGL','Alphabet Class A','NASDAQ',176.2],['BRK.B','Berkshire Hathaway B','NYSE',503.4],['V','Visa Inc.','NYSE',351.8],['MA','Mastercard Inc.','NYSE',561.3],['WMT','Walmart Inc.','NYSE',102.4],['XOM','Exxon Mobil','NYSE',113.6],['JNJ','Johnson & Johnson','NYSE',158.2],['ABBV','AbbVie Inc.','NYSE',192.4],['PG','Procter & Gamble','NYSE',166.8],['HD','Home Depot','NYSE',389.5],['KO','Coca-Cola','NYSE',71.2],['PEP','PepsiCo','NASDAQ',145.7],['BAC','Bank of America','NYSE',46.8],['CVX','Chevron Corp.','NYSE',158.4],['CRM','Salesforce','NYSE',276.3],['ADBE','Adobe Inc.','NASDAQ',389.2],['CSCO','Cisco Systems','NASDAQ',69.1],['ACN','Accenture','NYSE',318.5],['QCOM','Qualcomm','NASDAQ',158.6],['INTC','Intel Corp.','NASDAQ',24.8],['IBM','IBM','NYSE',292.7],['GE','GE Aerospace','NYSE',198.3],['DIS','Walt Disney','NYSE',112.6],['MCD','McDonald’s','NYSE',302.4],['NKE','Nike Inc.','NYSE',73.8],['UBER','Uber Technologies','NYSE',91.4],['SHOP','Shopify','NASDAQ',108.2],['COIN','Coinbase','NASDAQ',248.6],['SNOW','Snowflake','NYSE',171.3],['PANW','Palo Alto Networks','NASDAQ',198.4],['CRWD','CrowdStrike','NASDAQ',361.2],['INTU','Intuit','NASDAQ',648.5],['AMAT','Applied Materials','NASDAQ',181.7],['MU','Micron Technology','NASDAQ',112.3],['TMO','Thermo Fisher','NYSE',493.8],['CAT','Caterpillar','NYSE',342.1]],
crypto:[['BTCUSDT','Bitcoin','DIGITAL ASSETS',92350],['ETHUSDT','Ethereum','DIGITAL ASSETS',3180],['SOLUSDT','Solana','DIGITAL ASSETS',184.2],['BNBUSDT','BNB','DIGITAL ASSETS',642.8],['XRPUSDT','XRP','DIGITAL ASSETS',2.14],['ADAUSDT','Cardano','DIGITAL ASSETS',.74],['DOGEUSDT','Dogecoin','DIGITAL ASSETS',.19],['LINKUSDT','Chainlink','DIGITAL ASSETS',15.8],['AVAXUSDT','Avalanche','DIGITAL ASSETS',24.6],['SUIUSDT','Sui','DIGITAL ASSETS',3.21],['LTCUSDT','Litecoin','DIGITAL ASSETS',96.4],['TONUSDT','Toncoin','DIGITAL ASSETS',3.18],['DOTUSDT','Polkadot','DIGITAL ASSETS',4.21],['BCHUSDT','Bitcoin Cash','DIGITAL ASSETS',421.6],['TRXUSDT','TRON','DIGITAL ASSETS',.27],['XLMUSDT','Stellar','DIGITAL ASSETS',.31],['NEARUSDT','NEAR Protocol','DIGITAL ASSETS',5.42],['APTUSDT','Aptos','DIGITAL ASSETS',8.12],['ICPUSDT','Internet Computer','DIGITAL ASSETS',9.84],['ETCUSDT','Ethereum Classic','DIGITAL ASSETS',21.7],['FILUSDT','Filecoin','DIGITAL ASSETS',5.18],['ARBUSD','Arbitrum','DIGITAL ASSETS',.82],['OPUSDT','Optimism','DIGITAL ASSETS',1.72],['INJUSDT','Injective','DIGITAL ASSETS',23.4],['ATOMUSDT','Cosmos','DIGITAL ASSETS',6.84],['UNIUSDT','Uniswap','DIGITAL ASSETS',8.72],['AAVEUSDT','Aave','DIGITAL ASSETS',184.2],['MKRUSDT','Maker','DIGITAL ASSETS',2140],['RENDERUSDT','Render','DIGITAL ASSETS',7.12],['FETUSDT','Artificial Superintelligence','DIGITAL ASSETS',1.34],['SHIBUSDT','Shiba Inu','DIGITAL ASSETS',.000018],['PEPEUSDT','Pepe','DIGITAL ASSETS',.000012],['WIFUSDT','dogwifhat','DIGITAL ASSETS',2.18],['BONKUSDT','Bonk','DIGITAL ASSETS',.000028],['RUNEUSDT','THORChain','DIGITAL ASSETS',4.18],['EGLDUSDT','MultiversX','DIGITAL ASSETS',31.6],['GRTUSDT','The Graph','DIGITAL ASSETS',.19],['ALGOUSDT','Algorand','DIGITAL ASSETS',.21],['VETUSDT','VeChain','DIGITAL ASSETS',.032],['MANAUSDT','Decentraland','DIGITAL ASSETS',.42]],
forex:[['EURUSD','Euro / US Dollar','G10 FX',1.0842],['GBPUSD','British Pound / US Dollar','G10 FX',1.2714],['USDJPY','US Dollar / Japanese Yen','G10 FX',149.82],['USDCHF','US Dollar / Swiss Franc','G10 FX',.8924],['USDCAD','US Dollar / Canadian Dollar','G10 FX',1.3612],['AUDUSD','Australian Dollar / US Dollar','G10 FX',.6518],['NZDUSD','New Zealand Dollar / US Dollar','G10 FX',.6012],['EURGBP','Euro / British Pound','G10 FX',.8528],['EURJPY','Euro / Japanese Yen','G10 FX',162.45],['GBPJPY','British Pound / Japanese Yen','G10 FX',190.52],['AUDJPY','Australian Dollar / Japanese Yen','G10 FX',97.64],['EURCHF','Euro / Swiss Franc','G10 FX',.9674],['GBPCAD','British Pound / Canadian Dollar','G10 FX',1.7312],['AUDNZD','Australian Dollar / New Zealand Dollar','G10 FX',1.0848],['EURCAD','Euro / Canadian Dollar','G10 FX',1.4762],['EURAUD','Euro / Australian Dollar','G10 FX',1.6642],['EURNZD','Euro / New Zealand Dollar','G10 FX',1.8024],['GBPAUD','British Pound / Australian Dollar','G10 FX',1.9521],['GBPNZD','British Pound / New Zealand Dollar','G10 FX',2.1124],['GBPCHF','British Pound / Swiss Franc','G10 FX',1.1342],['CADJPY','Canadian Dollar / Japanese Yen','G10 FX',109.84],['CHFJPY','Swiss Franc / Japanese Yen','G10 FX',168.12],['CADCHF','Canadian Dollar / Swiss Franc','G10 FX',.6542],['EURSEK','Euro / Swedish Krona','G10 FX',11.24],['EURNOK','Euro / Norwegian Krone','G10 FX',11.62],['USDSEK','US Dollar / Swedish Krona','G10 FX',10.36],['USDNOK','US Dollar / Norwegian Krone','G10 FX',10.71],['USDSGD','US Dollar / Singapore Dollar','G10 FX',1.3421]]};
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function createAssetUniverse(assetClass:ScreeningAssetClass):ScreeningRow[]{return SYMBOLS[assetClass].map(([symbol,name,market,base])=>{const h=hash(assetClass+symbol),move=((h%1201)-420)/100,fx=assetClass==='forex',crypto=assetClass==='crypto';return{symbol,name,market,price:Number((base*(1+move/100)).toFixed(fx&&base<10?5:base<10?4:2)),changePct:Number(move.toFixed(2)),liquidityUsd:(fx?420e6:crypto?28e6:180e6)+(h%(fx?34e9:crypto?9e9:18e9)),relativeVolume:Number((.55+((h>>>5)%480)/100).toFixed(2)),atrPct:Number((.35+((h>>>9)%(crypto?1450:780))/100).toFixed(2)),rsi:Number((24+((h>>>13)%530)/10).toFixed(1)),spreadBps:Number((fx?.4+((h>>>17)%35)/10:1.2+((h>>>17)%95)/10).toFixed(1)),strengthScore:Number((35+((h>>>21)%610)/10).toFixed(1)),correlationBtc:crypto?Number(((h%181-90)/100).toFixed(2)):0,sessionRangePct:Number((.2+((h>>>19)%450)/100).toFixed(2))};}).sort((a,b)=>a.symbol.localeCompare(b.symbol));}
export function createDemoUniverse(assetClass:ScreeningUniverse):ScreeningRow[]{if(assetClass==='all')return(['stocks','crypto','forex']as const).flatMap(createAssetUniverse).sort((a,b)=>a.symbol.localeCompare(b.symbol));return createAssetUniverse(assetClass);}
export function selectUniverse(rows:ScreeningRow[],assetClass:ScreeningUniverse):ScreeningRow[]{if(assetClass==='all')return rows;const market=assetClass==='stocks'?new Set(['NASDAQ','NYSE']):assetClass==='crypto'?new Set(['DIGITAL ASSETS']):new Set(['G10 FX']);return rows.filter(row=>market.has(row.market));}
export function filterAndSortUniverse(rows:ScreeningRow[],f:ScreeningFilters,o:{watchlist?:string[];watchlistOnly?:boolean;sortBy?:ScreeningSortKey;direction?:'asc'|'desc'}={}):ScreeningRow[]{const q=f.search.trim().toLowerCase(),watch=new Set(o.watchlist??[]);return rows.filter(r=>(!q||r.symbol.toLowerCase().includes(q)||r.name.toLowerCase().includes(q))&&r.changePct>=f.minChangePct&&r.liquidityUsd>=f.minLiquidityUsd&&r.spreadBps<=f.maxSpreadBps&&r.rsi>=f.minRsi&&r.rsi<=f.maxRsi&&r.relativeVolume>=f.minRelativeVolume&&r.strengthScore>=f.minStrengthScore&&Math.abs(r.correlationBtc)<=f.maxAbsBtcCorrelation&&(!o.watchlistOnly||watch.has(r.symbol))).sort((a,b)=>{const k=o.sortBy??'changePct',d=o.direction==='asc'?1:-1;return(a[k]-b[k])*d||a.symbol.localeCompare(b.symbol);});}
export function formatScreeningValue(v:number):string{return v>=1e9?'$'+(v/1e9).toFixed(2)+'B':v>=1e6?'$'+(v/1e6).toFixed(1)+'M':v>=1e3?'$'+(v/1e3).toFixed(1)+'K':'$'+v.toFixed(0);}

export function serializeScreeningCsv(rows:ScreeningRow[]):string{
 const headers=['Symbol','Instrument','Market','Demo last','Change %','Liquidity USD','Relative volume','ATR %','RSI','Spread bps','Strength score','BTC correlation','Session range %','Data status'];
 const quote=(value:string)=>'"'+value.replace(/"/g,'""')+'"';
 const records=rows.map(r=>[quote(r.symbol),quote(r.name),quote(r.market),r.price,r.changePct,r.liquidityUsd,r.relativeVolume,r.atrPct,r.rsi,r.spreadBps,r.strengthScore,r.correlationBtc,r.sessionRangePct,quote('SYNTHETIC DEMO')].join(','));
 return [headers.map(quote).join(','),...records].join('\r\n');
}


export type ScreeningScoreFactor='momentum'|'liquidity'|'activity'|'stability'|'spread';
export type ScreeningScoreWeights=Record<ScreeningScoreFactor,number>;
export interface ScreeningScoreBreakdown{score:number;components:Record<ScreeningScoreFactor,number>}
export const DEFAULT_SCREENING_SCORE_WEIGHTS:ScreeningScoreWeights={momentum:25,liquidity:25,activity:20,stability:15,spread:15};
function normalizeMetric(values:number[],invert=false):number[]{
 const min=Math.min(...values),max=Math.max(...values);
 if(!Number.isFinite(min)||!Number.isFinite(max)||max===min)return values.map(()=>50);
 return values.map(v=>{const n=(v-min)/(max-min);return (invert?1-n:n)*100;});
}
/** Descriptive 0–100 composite relative to the supplied synthetic comparison universe. */
export function calculateScreeningScores(rows:ScreeningRow[],weights:ScreeningScoreWeights=DEFAULT_SCREENING_SCORE_WEIGHTS):Map<string,ScreeningScoreBreakdown>{
 const metrics:Record<ScreeningScoreFactor,number[]>={momentum:normalizeMetric(rows.map(r=>r.changePct)),liquidity:normalizeMetric(rows.map(r=>Math.log1p(Math.max(0,r.liquidityUsd)))),activity:normalizeMetric(rows.map(r=>r.relativeVolume)),stability:normalizeMetric(rows.map(r=>r.atrPct),true),spread:normalizeMetric(rows.map(r=>r.spreadBps),true)};
 const total=Object.values(weights).reduce((sum,value)=>sum+Math.max(0,Number.isFinite(value)?value:0),0);
 return new Map(rows.map((row,index)=>{const components=Object.fromEntries((Object.keys(metrics) as ScreeningScoreFactor[]).map(key=>[key,metrics[key][index]])) as Record<ScreeningScoreFactor,number>;const score=total?Object.keys(components).reduce((sum,key)=>{const factor=key as ScreeningScoreFactor;return sum+components[factor]*Math.max(0,Number.isFinite(weights[factor])?weights[factor]:0)/total;},0):50;return[row.symbol,{score:Number(score.toFixed(1)),components}];}));
}

/** Return a bounded page slice without mutating the source result set. */
export function paginateScreeningRows<T>(rows:T[],page:number,pageSize:number):T[]{const safeSize=Math.max(1,Math.min(500,Math.floor(pageSize)||1));const safePage=Math.max(1,Math.floor(page)||1);const start=(safePage-1)*safeSize;return rows.slice(start,start+safeSize);}


export type ScreeningColumnKey='instrument'|'market'|'price'|'changePct'|'liquidityUsd'|'assetMetric'|'correlationBtc'|'sessionRangePct'|'atrPct'|'rsi'|'spreadBps'|'score'|'compare'|'watchlist';
export const DEFAULT_SCREENING_COLUMNS:ScreeningColumnKey[]=['instrument','market','price','changePct','liquidityUsd','assetMetric','atrPct','rsi','spreadBps','score','compare','watchlist'];
/** Reorder a column without mutating the saved layout. */
export function reorderScreeningColumns(columns:ScreeningColumnKey[],index:number,direction:'up'|'down'):ScreeningColumnKey[]{
 const next=[...columns],target=index+(direction==='up'?-1:1);
 if(index<0||index>=next.length||target<0||target>=next.length)return next;
 [next[index],next[target]]=[next[target],next[index]];
 return next;
}
/** Remove invalid/duplicate column keys while preserving the caller's order. */
export function normalizeScreeningColumns(columns:unknown,fallback:ScreeningColumnKey[]=DEFAULT_SCREENING_COLUMNS):ScreeningColumnKey[]{
 const allowed=new Set<ScreeningColumnKey>(['instrument','market','price','changePct','liquidityUsd','assetMetric','correlationBtc','sessionRangePct','atrPct','rsi','spreadBps','score','compare','watchlist']);
 if(!Array.isArray(columns))return [...fallback];
 const valid=columns.filter((key):key is ScreeningColumnKey=>typeof key==='string'&&allowed.has(key as ScreeningColumnKey));
 return [...new Set(valid)];
}


/** Deterministic illustrative sequence for profile visualisation; not historical market data. */
export function buildIllustrativeSeries(row:ScreeningRow,points=24):number[]{
 const count=Math.max(2,Math.min(120,Math.floor(points)||24));
 const seed=[...row.symbol].reduce((sum,char)=>sum+char.charCodeAt(0),0);
 const amplitude=Math.max(0.2,Math.min(4,row.atrPct*0.72));
 return Array.from({length:count},(_,index)=>{
  const progress=index/(count-1);
  const wave=Math.sin((progress*4.8)+(seed%11))*amplitude*0.42+
   Math.cos((progress*9.2)+(seed%7))*amplitude*0.18;
  return Number((100+(row.changePct*progress)+wave).toFixed(3));
 });
}
/** Percentile rank within the supplied synthetic comparison universe. */
export function metricPercentile(rows:ScreeningRow[],symbol:string,field:keyof Pick<ScreeningRow,'changePct'|'liquidityUsd'|'relativeVolume'|'atrPct'|'rsi'|'spreadBps'|'strengthScore'>,higherIsBetter=true):number{
 const selected=rows.find(row=>row.symbol===symbol);
 if(!selected||!rows.length)return 50;
 const value=selected[field];
 const below=rows.filter(row=>row[field]<value).length;
 const equal=rows.filter(row=>row[field]===value).length;
 const percentile=((below+(equal-1)/2)/Math.max(1,rows.length-1))*100;
 return Number((higherIsBetter?percentile:100-percentile).toFixed(1));
}


export type ResearchMetricKey = 'changePct'|'liquidityUsd'|'relativeVolume'|'atrPct'|'rsi'|'spreadBps'|'strengthScore';
export interface MetricDistribution { min:number; q1:number; median:number; q3:number; max:number; count:number }
/** Quartile summary for a metric within a supplied synthetic peer universe. */
export function metricDistribution(rows:ScreeningRow[],field:ResearchMetricKey):MetricDistribution {
 const values=rows.map(row=>row[field]).filter(Number.isFinite).sort((a,b)=>a-b);
 if(!values.length)return {min:0,q1:0,median:0,q3:0,max:0,count:0};
 const quantile=(p:number)=>{const position=(values.length-1)*p,lower=Math.floor(position),fraction=position-lower;return values[lower]+((values[Math.min(lower+1,values.length-1)]-values[lower])*fraction);};
 return {min:values[0],q1:quantile(.25),median:quantile(.5),q3:quantile(.75),max:values[values.length-1],count:values.length};
}


export interface MetricRelationship { correlation:number; sampleSize:number }
/** Pearson correlation across a supplied synthetic comparison set; descriptive only. */
export function metricCorrelation(rows:ScreeningRow[],xField:ResearchMetricKey,yField:ResearchMetricKey):MetricRelationship {
 const pairs=rows.map(row=>[row[xField],row[yField]] as const).filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y));
 if(pairs.length<2)return {correlation:0,sampleSize:pairs.length};
 const meanX=pairs.reduce((sum,pair)=>sum+pair[0],0)/pairs.length;
 const meanY=pairs.reduce((sum,pair)=>sum+pair[1],0)/pairs.length;
 let covariance=0,varianceX=0,varianceY=0;
 for(const [x,y] of pairs){const dx=x-meanX,dy=y-meanY;covariance+=dx*dy;varianceX+=dx*dx;varianceY+=dy*dy;}
 const denominator=Math.sqrt(varianceX*varianceY);
 return {correlation:denominator?Number((covariance/denominator).toFixed(4)):0,sampleSize:pairs.length};
}
