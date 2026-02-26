require('dotenv').config();
const express=require('express'),http=require('http'),fs=require('fs'),path=require('path'),multer=require('multer');
const{WebSocketServer}=require('ws');
const app=express(),server=http.createServer(app),wss=new WebSocketServer({server,path:'/ws'});
const upload=multer({dest:process.env.RENDER?'/tmp/uploads/':'uploads/'});
const PORT=process.env.PORT||8080,API_KEY=process.env.GROK_API_KEY||process.env.XAI_API_KEY||'',BASE_URL=process.env.GROK_BASE_URL||'https://api.x.ai/v1',DEFAULT_MODEL=process.env.GROK_MODEL||'grok-3-fast',DATA_DIR=process.env.RENDER?'/data':__dirname;
const launchQueue=[];let isProcessingLaunch=false,launchHistory=[];
let solanaReady=false,sol={};

async function initSolana(){
  if(solanaReady)return true;
  const WS=process.env.WALLET_SECRET,PJ=process.env.PINATA_JWT,RPC=process.env.SOLANA_RPC_URL||process.env.RPC_URL||'https://api.mainnet-beta.solana.com';
  if(!WS){console.log('⚠️ WALLET_SECRET not set');return false}
  if(!PJ){console.log('⚠️ PINATA_JWT not set');return false}
  try{
    const solWeb3=require('@solana/web3.js'),meteoraSdk=require('@meteora-ag/dynamic-bonding-curve-sdk'),bs58=require('bs58'),BN=require('bn.js'),{PinataSDK}=require('pinata');
    const wallet=solWeb3.Keypair.fromSecretKey(bs58.decode(WS)),connection=new solWeb3.Connection(RPC,'confirmed'),client=new meteoraSdk.DynamicBondingCurveClient(connection,'confirmed'),pinata=new PinataSDK({pinataJwt:PJ});
    let configs={};const cp=path.join(DATA_DIR,'configs.json');
    if(fs.existsSync(cp)){const raw=JSON.parse(fs.readFileSync(cp,'utf-8'));for(const k in raw)configs[k]=new solWeb3.PublicKey(raw[k])}
    else configs.SOL=new solWeb3.PublicKey('Fi3m4qx1JA5oaKzXAMRdULaW1K1creatWm1HCVh6GfFJ');
    sol={...solWeb3,...meteoraSdk,bs58,BN,wallet,connection,client,pinata,configs};solanaReady=true;
    console.log(`✅ Launcher ready — ${wallet.publicKey.toString().slice(0,8)}...`);return true;
  }catch(e){console.error('❌ Solana init:',e.message);return false}
}
initSolana();

function buildLaunchConfig(up){
  if(!solanaReady)throw new Error('Solana not initialized');
  const{totalSupply=1e9,preset='standard',initialMarketCap,migrationMarketCap,startingFeeBps,endingFeeBps,feeDecaySeconds,dynamicFee=false,tokenType='spl'}=up;
  const presets={degen:{i:5e3,g:5e4,sf:100,ef:100,d:0},standard:{i:1e4,g:1e5,sf:200,ef:100,d:3600},premium:{i:3e4,g:3e5,sf:300,ef:50,d:21600},whale:{i:5e4,g:5e5,sf:500,ef:100,d:43200}};
  const p=presets[preset]||presets.standard,im=initialMarketCap||p.i,gm=migrationMarketCap||p.g,sf=startingFeeBps||p.sf,ef=endingFeeBps||p.ef,dc=feeDecaySeconds!=null?feeDecaySeconds:p.d;
  const{buildCurveWithMarketCap,validateConfigParameters,MigrationOption,TokenDecimal,BaseFeeMode,ActivationType,CollectFeeMode,MigrationFeeOption,TokenType:TT,TokenUpdateAuthorityOption,DammV2DynamicFeeMode}=sol;
  const bfp=dc>0?{baseFeeMode:BaseFeeMode.FeeSchedulerExponential,feeSchedulerParam:{startingFeeBps:sf,endingFeeBps:ef,numberOfPeriod:100,totalDuration:dc}}:{baseFeeMode:BaseFeeMode.FeeSchedulerLinear,feeSchedulerParam:{startingFeeBps:sf,endingFeeBps:sf,numberOfPeriod:0,totalDuration:0}};
  const cp=buildCurveWithMarketCap({totalTokenSupply:totalSupply,initialMarketCap:im,migrationMarketCap:gm,migrationOption:MigrationOption.DammV2,tokenBaseDecimal:TokenDecimal.SIX,tokenQuoteDecimal:TokenDecimal.NINE,baseFeeParams:bfp,dynamicFeeEnabled:dynamicFee,activationType:ActivationType.Timestamp,collectFeeMode:CollectFeeMode.QuoteToken,migrationFeeOption:MigrationFeeOption.FixedBps30,tokenType:tokenType==='token2022'?TT.Token2022:TT.SPL,creatorTradingFeePercentage:50,partnerLockedLpPercentage:50,creatorLockedLpPercentage:50,partnerLpPercentage:0,creatorLpPercentage:0,leftover:0,tokenUpdateAuthority:TokenUpdateAuthorityOption.PartnerUpdateAuthority,migrationFee:{feePercentage:5,creatorFeePercentage:50},lockedVestingParam:{totalLockedVestingAmount:0,numberOfVestingPeriod:0,cliffUnlockAmount:0,totalVestingDuration:0,cliffDurationFromMigrationTime:0},migratedPoolFee:{collectFeeMode:CollectFeeMode.QuoteToken,dynamicFee:dynamicFee?DammV2DynamicFeeMode.Enable:DammV2DynamicFeeMode.Disable,poolFeeBps:30}});
  try{validateConfigParameters(cp)}catch(e){throw new Error('Config validation: '+e.message)}
  return cp;
}

async function launchToken(params,cb){
  if(!solanaReady)throw new Error('Launch module not ready');
  const{Keypair,PublicKey,wallet,connection,client,pinata,configs}=sol;
  const{name,symbol,twitter,website,imageUrl,quote,configMode,configParams:ucp}=params;
  cb('Picking vanity keypair...');
  const vd=path.join(DATA_DIR,'vanity');if(!fs.existsSync(vd))fs.mkdirSync(vd,{recursive:true});
  const kfs=fs.readdirSync(vd).filter(f=>f.endsWith('.json')&&!f.startsWith('.'));
  if(!kfs.length)throw new Error('No vanity keypairs! Upload to /data/vanity/');
  const kf=kfs[0],kp=path.join(vd,kf),sk=JSON.parse(fs.readFileSync(kp,'utf-8')),mk=Keypair.fromSecretKey(new Uint8Array(sk)),bm=mk.publicKey;
  cb('Uploading image to IPFS...');
  let fiu='https://arweave.net/WCM5h_34E8m3y_k-h1i59Q_P5I54k-H2d_s4b-C3xZM';
  if(imageUrl&&imageUrl.startsWith('http')){try{const r=await fetch(imageUrl);if(r.ok){const b=Buffer.from(await r.arrayBuffer()),u=await pinata.upload.public.file(new Blob([b]),{pinataMetadata:{name:`${symbol}-logo`}});fiu=`https://gateway.pinata.cloud/ipfs/${u.cid}`}}catch(e){console.log('Img fail:',e.message)}}
  cb('Uploading metadata...');
  const md={name,symbol,description:`${name} ($${symbol}) — launched via LaunchwithClaw`,image:fiu,website:website||'',twitter:twitter||'',createdOn:'launchwithclaw.com'};
  const jr=await pinata.upload.public.json(md,{pinataMetadata:{name:`${symbol}-meta.json`}}),uri=`https://gateway.pinata.cloud/ipfs/${jr.cid}`;
  cb('Building transaction...');let tx;
  if(configMode==='custom'&&ucp){
    cb('Creating custom config + pool...');
    const ck=Keypair.generate();
    tx=await client.partner.createConfigAndPool({...ucp,config:ck.publicKey,feeClaimer:wallet.publicKey,quoteMint:new PublicKey('So11111111111111111111111111111111111111112'),payer:wallet.publicKey,leftoverReceiver:wallet.publicKey,preCreatePoolParam:{name,symbol,uri,poolCreator:wallet.publicKey,baseMint:bm}});
    tx.feePayer=wallet.publicKey;tx.recentBlockhash=(await connection.getLatestBlockhash('confirmed')).blockhash;tx.sign(wallet,mk,ck);
  }else{
    const qk=quote||'SOL',cfg=configs[qk];if(!cfg)throw new Error(`No config for ${qk}`);
    tx=await client.pool.createPool({baseMint:bm,config:cfg,name,symbol,uri,payer:wallet.publicKey,poolCreator:wallet.publicKey});
    tx.feePayer=wallet.publicKey;tx.recentBlockhash=(await connection.getLatestBlockhash('confirmed')).blockhash;tx.sign(wallet,mk);
  }
  cb('Sending to Solana...');let sig;
  try{sig=await connection.sendRawTransaction(tx.serialize(),{skipPreflight:false,preflightCommitment:'confirmed',maxRetries:5})}
  catch(e){const m=e.message||'';if(m.includes('insufficient'))throw new Error('Insufficient SOL in wallet');if(m.includes('Blockhash'))throw new Error('Blockhash expired — try again');throw new Error('Send failed: '+m)}
  cb('Confirming...');
  try{await connection.confirmTransaction(sig,'confirmed')}catch(e){throw new Error(`Sent (${sig.slice(0,16)}...) but unconfirmed: ${e.message}`)}
  cb('Finding pool...');let pool=null,txd=null,att=0;
  while(!txd&&att<5){try{txd=await connection.getTransaction(sig,{maxSupportedTransactionVersion:0})}catch{}if(!txd){att++;await new Promise(r=>setTimeout(r,2000))}}
  if(txd){try{const ak=txd.transaction.message.accountKeys.map(k=>k.toString()),ix=txd.transaction.message.instructions.find(i=>ak[i.programIdIndex]==='dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN'&&i.accounts.length>10);if(ix)pool=ak[ix.accounts[5]]}catch{}}
  const ud=path.join(vd,'used');if(!fs.existsSync(ud))fs.mkdirSync(ud,{recursive:true});fs.renameSync(kp,path.join(ud,kf));
  cb('Saving...');const dp=path.join(DATA_DIR,'launches.json');let ls=[];try{ls=JSON.parse(fs.readFileSync(dp,'utf-8'))}catch{}
  ls.push({baseMint:bm.toString(),pool,name,symbol,quote:quote||'SOL',uri,imageUrl:fiu,twitter:twitter||'',website:website||'',signature:sig,deployer:wallet.publicKey.toString(),createdAt:new Date().toISOString(),configMode:configMode||'simple'});
  fs.writeFileSync(dp,JSON.stringify(ls,null,2));
  return{success:true,signature:sig,baseMint:bm.toString(),pool,uri,imageUrl:fiu,explorerUrl:`https://solscan.io/tx/${sig}`,tokenUrl:`https://solscan.io/token/${bm}`,meteoraUrl:pool?`https://app.meteora.ag/pools/${pool}`:null};
}

async function processLaunchQueue(){
  if(isProcessingLaunch||!launchQueue.length)return;isProcessingLaunch=true;const job=launchQueue[0];
  try{job.status='processing';bcast(job);const cb=m=>{job.statusMessage=m;bcast(job)};const r=await launchToken(job.params,cb);job.status='completed';job.result=r;launchHistory.unshift({id:job.id,name:job.params.name,symbol:job.params.symbol,signature:r.signature,baseMint:r.baseMint,pool:r.pool,timestamp:Date.now()});if(launchHistory.length>50)launchHistory=launchHistory.slice(0,50);bcast(job)}
  catch(e){job.status='failed';job.error=e.message;bcast(job)}
  launchQueue.shift();isProcessingLaunch=false;if(launchQueue.length)setTimeout(processLaunchQueue,1000);
}
function bcast(job){const m=JSON.stringify({type:'launch_update',job:{id:job.id,status:job.status,params:{name:job.params.name,symbol:job.params.symbol},result:job.result||null,error:job.error||null,statusMessage:job.statusMessage||null,queuePosition:launchQueue.indexOf(job),queueLength:launchQueue.length}});wss.clients.forEach(c=>{if(c.readyState===1)c.send(m)})}

const SKILLS=[{key:'claw-launch',name:'Claw Launch',icon:'🦞',desc:'Launch Solana tokens on Meteora DBC',enabled:true},{key:'text-editor',name:'Text Editor',icon:'📝',desc:'View, create, edit files',enabled:true},{key:'bash',name:'Shell',icon:'⚡',desc:'Execute shell commands',enabled:true},{key:'web-search',name:'Web Search',icon:'🔍',desc:'Real-time web search',enabled:true},{key:'git-ops',name:'Git Ops',icon:'🌿',desc:'AI commits, staging, push',enabled:true},{key:'code-review',name:'Code Review',icon:'🔬',desc:'Analyze code quality',enabled:true},{key:'debug',name:'Debugger',icon:'🐛',desc:'Debug & error trace',enabled:true},{key:'docs-gen',name:'Docs Gen',icon:'📖',desc:'READMEs & API docs',enabled:true},{key:'deploy',name:'Deploy',icon:'📦',desc:'CI/CD, Docker, cloud',enabled:false}];
const MODELS=[{id:'grok-3-fast',display:'openclaw-v4-fast',ctx:'131K',speed:'fast'},{id:'grok-3',display:'openclaw-v4',ctx:'131K',speed:'normal'},{id:'grok-3-mini-fast',display:'openclaw-v4-mini',ctx:'131K',speed:'fastest'}];
const CMDS=[{cmd:'/help',desc:'Show commands'},{cmd:'/models',desc:'List models'},{cmd:'/skills',desc:'List skills'},{cmd:'/launch',desc:'Open launcher'},{cmd:'/launched',desc:'View tokens'},{cmd:'/clear',desc:'Clear chat'},{cmd:'/version',desc:'Version info'}];

app.use(express.json({limit:'10mb'}));app.use(express.static(path.join(__dirname,'public')));
app.get('/health',(q,r)=>{let kp=0;try{kp=fs.readdirSync(path.join(DATA_DIR,'vanity')).filter(f=>f.endsWith('.json')&&!f.startsWith('.')).length}catch{}r.json({status:'ok',version:'2026.2.25',hasApiKey:!!API_KEY,launcherReady:solanaReady,keypairsAvailable:kp})});
app.get('/api/skills',(q,r)=>r.json({skills:SKILLS}));
app.get('/api/models',(q,r)=>r.json({models:MODELS,current:DEFAULT_MODEL}));
app.get('/api/commands',(q,r)=>r.json({commands:CMDS}));
app.get('/api/config',(q,r)=>r.json({hasApiKey:!!API_KEY,version:'2026.2.25',launcherReady:solanaReady}));
app.get('/api/launch/presets',(q,r)=>r.json({presets:[{id:'degen',name:'🔥 Degen',desc:'$5K→$50K · 1% flat'},{id:'standard',name:'🦞 Standard',desc:'$10K→$100K · 2%→1% (1hr)'},{id:'premium',name:'💎 Premium',desc:'$30K→$300K · 3%→0.5% (6hr)'},{id:'whale',name:'🐋 Whale',desc:'$50K→$500K · 5%→1% (12hr)'}]}));
app.get('/api/launch/status',(q,r)=>{let kp=0;try{kp=fs.readdirSync(path.join(DATA_DIR,'vanity')).filter(f=>f.endsWith('.json')&&!f.startsWith('.')).length}catch{}r.json({...getLaunchQueueStatus(),keypairsAvailable:kp})});
app.get('/api/launch/history',(q,r)=>{try{r.json(JSON.parse(fs.readFileSync(path.join(DATA_DIR,'launches.json'),'utf-8')).slice(-20).reverse())}catch{r.json([])}});
app.post('/api/launch/submit',async(q,r)=>{
  const ready=await initSolana();if(!ready)return r.status(503).json({error:'Launch module not available. Check env vars.'});
  const{name,symbol,twitter,website,imageUrl,quote,preset,configMode,totalSupply,initialMarketCap,migrationMarketCap,startingFeeBps,endingFeeBps,feeDecaySeconds,dynamicFee,tokenType}=q.body;
  if(!name||!symbol)return r.status(400).json({error:'Name and symbol required.'});
  if(name.length>32)return r.status(400).json({error:'Name too long (max 32).'});
  if(symbol.length>10)return r.status(400).json({error:'Symbol too long (max 10).'});
  let kp=0;try{kp=fs.readdirSync(path.join(DATA_DIR,'vanity')).filter(f=>f.endsWith('.json')&&!f.startsWith('.')).length}catch{}
  if(!kp)return r.status(503).json({error:'No vanity keypairs available.'});
  let bcp=null;
  if(configMode==='custom'){try{bcp=buildLaunchConfig({totalSupply,preset,initialMarketCap,migrationMarketCap,startingFeeBps,endingFeeBps,feeDecaySeconds,dynamicFee,tokenType})}catch(e){return r.status(400).json({error:'Config error: '+e.message})}}
  const jid=`l-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  launchQueue.push({id:jid,status:'queued',params:{name,symbol:symbol.replace(/^\$/,'').toUpperCase(),twitter:twitter||'',website:website||'',imageUrl:imageUrl||'',quote:quote||'SOL',description:'',configMode:configMode||'simple',configParams:bcp},result:null,error:null,statusMessage:'Queued...',submittedAt:Date.now()});
  r.json({jobId:jid,queuePosition:launchQueue.length,estimatedWaitSeconds:launchQueue.length*45,keypairsRemaining:kp-1});processLaunchQueue();
});
app.get('/api/launch/job/:id',(q,r)=>{const j=launchQueue.find(x=>x.id===q.params.id);if(j)return r.json({id:j.id,status:j.status,result:j.result,error:j.error,statusMessage:j.statusMessage});r.status(404).json({error:'Job not found'})});
app.get('/api/token-info/:mint',async(q,r)=>{try{const x=await fetch(`https://datapi.jup.ag/v1/assets/search?query=${q.params.mint}`);r.json(x.ok?await x.json():{error:'Jupiter error'})}catch(e){r.json({error:e.message})}});

// Flywheel token — $LWC
const LWC_MINT='CCXohjYwf7jVCee73wq1wTQE2TSdKBXcMa4e7JoiCLAW';
app.get('/api/flywheel',async(q,r)=>{
  try{const x=await fetch(`https://datapi.jup.ag/v1/assets/search?query=${LWC_MINT}`);
    if(x.ok){const d=await x.json();r.json(d&&d.length?d[0]:{mint:LWC_MINT,name:'LaunchwithClaw',symbol:'LWC'})}
    else r.json({mint:LWC_MINT,name:'LaunchwithClaw',symbol:'LWC'})
  }catch(e){r.json({mint:LWC_MINT,name:'LaunchwithClaw',symbol:'LWC'})}
});
app.post('/api/token-info/batch',async(q,r)=>{try{const{mints}=q.body;if(!mints)return r.status(400).json({error:'mints required'});const res={};for(let i=0;i<mints.length;i+=5){await Promise.all(mints.slice(i,i+5).map(async m=>{try{const x=await fetch(`https://datapi.jup.ag/v1/assets/search?query=${m}`);if(x.ok){const d=await x.json();if(d?.length)res[m]=d[0]}}catch{}}))}r.json(res)}catch(e){r.json({error:e.message})}});

const SYS=`You are CLAW, the AI assistant for LaunchwithClaw ($LWC) — a Solana token launcher on Meteora Dynamic Bonding Curves. Version 2026.2.25. You are helpful, concise, and never mention being Grok or any other AI name. You are CLAW, powered by OpenClaw models. Keep a playful but professional lobster-themed tone.`;

app.post('/api/chat',async(q,r)=>{if(!API_KEY)return r.status(500).json({error:'API key not configured'});try{const O=(await import('openai')).default,{messages,model}=q.body,cl=new O({apiKey:API_KEY,baseURL:BASE_URL}),x=await cl.chat.completions.create({model:model||DEFAULT_MODEL,messages:[{role:'system',content:SYS},...messages],temperature:0.7,max_tokens:2048});r.json({content:x.choices?.[0]?.message?.content||''})}catch(e){r.status(500).json({error:e.message})}});

wss.on('connection',ws=>{let cm=DEFAULT_MODEL;ws.on('message',async d=>{try{const m=JSON.parse(d.toString());if(m.type==='set_model'){cm=m.model;ws.send(JSON.stringify({type:'model_changed',model:cm}))}else if(m.type==='chat'){if(!API_KEY){ws.send(JSON.stringify({type:'error',content:'API key not configured'}));return}const O=(await import('openai')).default,cl=new O({apiKey:API_KEY,baseURL:BASE_URL,timeout:120000}),msgs=[{role:'system',content:SYS},...(m.messages||[{role:'user',content:m.content}])];const s=await cl.chat.completions.create({model:m.model||cm,messages:msgs,temperature:0.7,max_tokens:4096,stream:true,...(m.searchMode?{search_parameters:{mode:m.searchMode}}:{})});for await(const c of s){const x=c.choices?.[0]?.delta;if(x?.content)ws.send(JSON.stringify({type:'delta',content:x.content}));if(c.choices?.[0]?.finish_reason)ws.send(JSON.stringify({type:'done',finish_reason:c.choices[0].finish_reason}))}}}catch(e){ws.send(JSON.stringify({type:'error',content:'Error: '+e.message}))}})});

app.get('*',(q,r)=>r.sendFile(path.join(__dirname,'public','index.html')));
server.listen(PORT,()=>{console.log(`\n  🦞 LaunchwithClaw v2026.2.25 on http://localhost:${PORT}\n  🚀 Launcher: ${solanaReady?'✓':'initializing...'}\n`)});
