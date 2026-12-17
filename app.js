(() => {
  'use strict';
  // LedgerLine v2.3.4: income section moved to the top and visually emphasized.
  const STORAGE_KEY = 'll24-staging:legacy';
  const SUPABASE_URL = 'https://cjlfxqhxfmxwabkrqrzg.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Sd_yHsUuxta8cSS29i8lWA_10oAoDTL';
  const CLOUD_TABLE = 'ledgerline_user_data';
  const supabase = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {auth:{storageKey:"ll24-staging:auth:cjlfxqhxfmxwabkrqrzg"}}) || null;
  let cloudUser = null;
  let cloudSaveTimer = null;
  const CURRENT_MONTH = '2026-12';
  const COLORS = ['#3ba681','#6f92b3','#d5a45b','#9b91b8','#d17e75','#72a8a3','#8d9bb0','#b48c68','#7d9d68','#b17b9a'];
  const INCOME_CATEGORIES = ['ACORE','Gartner','Other Income'];
  const EXPENSE_CATEGORIES = ['Annual Fee','Car','Car Insurance','Clothing','Dining & Drinks','Electricity','Gas','Gifts','Groceries','Healthcare','Home Decor','Internet','Other','Rent','RUBs','Streaming','TP Fund','Travel'];
  const BUDGET_CATEGORY_MAP = {'Annual Fee':'subscriptions','Car':'transport','Car Insurance':'insurance','Clothing':'shopping','Dining & Drinks':'dining','Electricity':'utilities','Gas':'transport','Gifts':'personal','Groceries':'groceries','Healthcare':'fitness','Home Decor':'shopping','Internet':'utilities','Other':'personal','Rent':'housing','RUBs':'utilities','Streaming':'subscriptions','TP Fund':'savings','Travel':'travel'};
  const LEGACY_TRANSACTION_LABEL_MAP = {'Housing':'Rent','Utilities':'Electricity','Groceries':'Groceries','Transportation':'Car','Insurance':'Car Insurance','Dining out':'Dining & Drinks','Shopping':'Clothing','Subscriptions':'Streaming','Personal':'Other','Fitness & health':'Healthcare','Travel':'Travel','Savings':'TP Fund','Emergency fund':'Other','Investing':'Other'};
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const money = (value, decimals = 2) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(Number(value)||0);
  const number = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
  const escapeHtml = (value='') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = () => (crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const monthName = (ym) => { const [y,m] = ym.split('-').map(Number); return new Date(y,m-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'}); };
  const initialState = () => ({
    version: 2,
    selectedMonth: CURRENT_MONTH,
    monthlyIncome: 6800,
    incomeItems: [{id:'income-primary',name:'Primary income',amount:6800}],
    categories: [
      {id:'housing',name:'Housing',allocated:1800,group:'Needs',color:COLORS[0]},
      {id:'utilities',name:'Utilities',allocated:220,group:'Needs',color:COLORS[1]},
      {id:'groceries',name:'Groceries',allocated:500,group:'Needs',color:COLORS[2]},
      {id:'transport',name:'Transportation',allocated:280,group:'Needs',color:COLORS[3]},
      {id:'insurance',name:'Insurance',allocated:180,group:'Needs',color:COLORS[4]},
      {id:'dining',name:'Dining out',allocated:400,group:'Lifestyle',color:COLORS[5]},
      {id:'shopping',name:'Shopping',allocated:250,group:'Lifestyle',color:COLORS[6]},
      {id:'subscriptions',name:'Subscriptions',allocated:80,group:'Lifestyle',color:COLORS[7]},
      {id:'personal',name:'Personal',allocated:140,group:'Lifestyle',color:COLORS[8]},
      {id:'fitness',name:'Fitness & health',allocated:150,group:'Lifestyle',color:COLORS[9]},
      {id:'travel',name:'Travel',allocated:500,group:'Goals',color:'#668aaf'},
      {id:'savings',name:'Savings',allocated:1300,group:'Goals',color:'#459d81'},
      {id:'investing',name:'Investing',allocated:500,group:'Goals',color:'#377fa8'},
      {id:'emergency',name:'Emergency fund',allocated:500,group:'Goals',color:'#c49a59'}
    ],
    accounts: [
      {id:'chase',name:'Chase Sapphire Preferred',institution:'Chase',type:'Credit card',mask:'•••• 4821',balance:1284.65,kind:'credit',status:'Sample data'},
      {id:'amex',name:'American Express Gold',institution:'American Express',type:'Credit card',mask:'•••• 1007',balance:642.18,kind:'credit',status:'Sample data'},
      {id:'checking',name:'Everyday Checking',institution:'Chase',type:'Checking',mask:'•••• 7712',balance:3842.76,kind:'cash',status:'Sample data'},
      {id:'savings-account',name:'High Yield Savings',institution:'Ally',type:'Savings',mask:'•••• 0914',balance:12650.00,kind:'cash',status:'Sample data'}
    ],
    transactions: [
      {id:'t1',date:'2026-12-09',merchant:'Whole Foods Market',amount:-68.42,accountId:'amex',categoryId:'groceries',notes:'Weekly groceries',type:'expense',source:'sample'},
      {id:'t2',date:'2026-12-09',merchant:'Shell',amount:-42.18,accountId:'chase',categoryId:'transport',notes:'Fuel',type:'expense',source:'sample'},
      {id:'t3',date:'2026-12-08',merchant:'Amazon',amount:-89.99,accountId:'amex',categoryId:'shopping',notes:'Household items',type:'expense',source:'sample'},
      {id:'t4',date:'2026-12-08',merchant:'Spotify',amount:-11.99,accountId:'chase',categoryId:'subscriptions',notes:'Monthly subscription',type:'expense',source:'sample'},
      {id:'t5',date:'2026-12-07',merchant:'Kroger',amount:-86.30,accountId:'amex',categoryId:'groceries',notes:'Groceries',type:'expense',source:'sample'},
      {id:'t6',date:'2026-12-06',merchant:'Local Table',amount:-58.20,accountId:'chase',categoryId:'dining',notes:'Dinner',type:'expense',source:'sample'},
      {id:'t7',date:'2026-12-05',merchant:'Electric Company',amount:-85.00,accountId:'checking',categoryId:'utilities',notes:'Electric bill',type:'expense',source:'sample'},
      {id:'t8',date:'2026-12-04',merchant:'Auto Insurance',amount:-145.00,accountId:'checking',categoryId:'insurance',notes:'Monthly premium',type:'expense',source:'sample'},
      {id:'t9',date:'2026-12-03',merchant:'Trader Joe’s',amount:-64.12,accountId:'amex',categoryId:'groceries',notes:'Groceries',type:'expense',source:'sample'},
      {id:'t10',date:'2026-12-02',merchant:'Netflix',amount:-15.49,accountId:'chase',categoryId:'subscriptions',notes:'Streaming',type:'expense',source:'sample'},
      {id:'t11',date:'2026-12-02',merchant:'DFW Parking',amount:-35.20,accountId:'chase',categoryId:'transport',notes:'Airport parking',type:'expense',source:'sample'},
      {id:'t12',date:'2026-12-01',merchant:'Rent',amount:-1750.00,accountId:'checking',categoryId:'housing',notes:'December rent',type:'expense',source:'sample'},
      {id:'t13',date:'2026-12-01',merchant:'Payroll',amount:6800.00,accountId:'checking',categoryId:null,categoryLabel:'Other Income',notes:'Monthly take-home pay (sample)',type:'income',source:'sample'}
    ],
    investments: {
      accounts: [
        {id:'ms-roth',name:'Morgan Stanley Roth IRA',institution:'Morgan Stanley',type:'Roth IRA',mask:'Demo account',status:'Sample data'},
        {id:'etrade-roth',name:'E*TRADE Roth IRA',institution:'E*TRADE',type:'Roth IRA',mask:'Demo account',status:'Sample data'},
        {id:'schwab-brokerage',name:'Charles Schwab Brokerage',institution:'Charles Schwab',type:'Individual brokerage',mask:'Demo account',status:'Sample data'}
      ],
      holdings: [
        {id:'ih1',accountId:'ms-roth',symbol:'VTI',name:'Vanguard Total Stock Market ETF',assetClass:'US stocks',quantity:30,price:300,costBasis:8200},
        {id:'ih2',accountId:'ms-roth',symbol:'VXUS',name:'Vanguard Total International Stock ETF',assetClass:'International stocks',quantity:40,price:65,costBasis:2400},
        {id:'ih3',accountId:'ms-roth',symbol:'BND',name:'Vanguard Total Bond Market ETF',assetClass:'Bonds',quantity:35,price:72,costBasis:2500},
        {id:'ih4',accountId:'ms-roth',symbol:'CASH',name:'Cash balance',assetClass:'Cash',quantity:1,price:4280,costBasis:4280},
        {id:'ih5',accountId:'etrade-roth',symbol:'FXAIX',name:'Fidelity 500 Index Fund',assetClass:'US stocks',quantity:70,price:150,costBasis:9500},
        {id:'ih6',accountId:'etrade-roth',symbol:'FTIHX',name:'Fidelity Total International Index',assetClass:'International stocks',quantity:40,price:100,costBasis:3700},
        {id:'ih7',accountId:'etrade-roth',symbol:'CASH',name:'Cash balance',assetClass:'Cash',quantity:1,price:1750,costBasis:1750},
        {id:'ih8',accountId:'schwab-brokerage',symbol:'AAPL',name:'Apple Inc.',assetClass:'US stocks',quantity:20,price:250,costBasis:4200},
        {id:'ih9',accountId:'schwab-brokerage',symbol:'VOO',name:'Vanguard S&P 500 ETF',assetClass:'US stocks',quantity:15,price:500,costBasis:7000},
        {id:'ih10',accountId:'schwab-brokerage',symbol:'CASH',name:'Cash balance',assetClass:'Cash',quantity:1,price:1500,costBasis:1500}
      ],
      contributions: [
        {id:'ic1',accountId:'ms-roth',taxYear:2024,date:'2024-04-01',amount:3500,notes:'Illustrative historical contribution'},
        {id:'ic2',accountId:'etrade-roth',taxYear:2024,date:'2024-04-01',amount:3500,notes:'Illustrative historical contribution'},
        {id:'ic3',accountId:'ms-roth',taxYear:2025,date:'2025-03-15',amount:4000,notes:'Illustrative annual contribution'},
        {id:'ic4',accountId:'etrade-roth',taxYear:2025,date:'2025-03-15',amount:4000,notes:'Illustrative annual contribution'},
        {id:'ic5',accountId:'ms-roth',taxYear:2026,date:'2026-02-15',amount:1000,notes:'Illustrative annual contribution'},
        {id:'ic6',accountId:'etrade-roth',taxYear:2026,date:'2026-02-15',amount:1000,notes:'Illustrative annual contribution'}
      ],
      snapshots: [
        {id:'is1',date:'2026-01-01',value:42000,netFlow:0,note:'Opening valuation · sample'},
        {id:'is2',date:'2026-06-30',value:45200,netFlow:0,note:'Mid-year valuation · sample (Roth contributions are recorded separately)'},
        {id:'is3',date:'2026-09-30',value:47000,netFlow:1000,note:'Quarter-end valuation · sample'},
        {id:'is4',date:'2026-12-10',value:48650,netFlow:500,note:'Latest valuation · sample'}
      ]
    }
  });
  let storageLocked=false;let state = loadState();
  ensureMonthBudget(state.selectedMonth);
  let currentPage = 'overview';
  let transactionFilter = {query:'',category:'all',account:'all',type:'all'};
  let hideNotice = false;
  function blank(){
    const s=initialState()
    s.transactions=[];s.accounts=[];s.incomeItems=[];s.monthlyIncome=0
    s.categories.forEach(c=>c.allocated=0)
    s.investments={accounts:[],holdings:[],snapshots:[],contributions:[]}
    return s
  }
  function loadState(){
    try{const raw=localStorage.getItem('ll24-staging:guest')
    if(raw)return validate(JSON.parse(raw))
    if(localStorage.getItem(STORAGE_KEY)){toast('Legacy data preserved separately. Restore a trusted backup to continue.');return blank()}
    return initialState()}catch{storageLocked=true;alert('Guest data could not be read. Original preserved. Guest saves disabled.');return blank()}
  }
  let epoch=0,revision=null,dirty=0,busy=false,ready=true
  function badge(label){$('#authButton').textContent=cloudUser?cloudUser.email+' · '+label:'Sign in / Sync'}
  const draftKey=()=> 'll24-staging:draft:'+cloudUser.id
  function persist(){
    try{
      if(cloudUser)localStorage.setItem(draftKey(),JSON.stringify({revision,state}))
      else if(!storageLocked)localStorage.setItem('ll24-staging:guest',JSON.stringify(state));else throw Error()
    }catch{alert('Device storage failed. Export a backup before leaving.')}
  }
  function saveState(){
    if(cloudUser&&!ready)return alert('Reload cloud before editing.')
    persist()
    if(!cloudUser)return
    dirty++;badge('Pending');clearTimeout(cloudSaveTimer);cloudSaveTimer=setTimeout(flush,500)
  }
  async function flush(){
    if(!dirty||busy||!ready||!cloudUser)return
    const g=epoch,n=dirty,user_id=cloudUser.id,app_state=structuredClone(state)
    busy=true
    try{
      validate(app_state)
      const table=supabase.from(CLOUD_TABLE)
      const q=revision===null?table.insert({user_id,app_state}):table.update({app_state,revision:revision+1}).eq('user_id',user_id).eq('revision',revision)
      const {data,error}=await q.select('revision').maybeSingle()
      if(g!==epoch)return
      if(error&&error.code!=='23505')throw error
      if(!data||error){badge('Conflict');ready=false;$$('.page').forEach(x=>x.inert=true);alert('Cloud changed. Your draft is preserved. Export it before choosing Reload cloud.');return}
      revision=data.revision
      if(n===dirty){dirty=0;localStorage.removeItem(draftKey());badge('Synced')}
      else{persist();setTimeout(flush)}
    }catch{if(g===epoch)badge('Save failed · Retry')}
    finally{if(g===epoch)busy=false}
  }
  function resetView(){
    for(const k of ['#csvInput','#jsonInput'])$(k).value='';
    closeModal();$$('.page').forEach(p=>{p.inert=false;p.replaceChildren()});$('.toast')?.remove()
    transactionFilter={query:'',category:'all',account:'all',type:'all'}
    investmentAccountFilter='all';window.ledgerlineSelectedTaxYear=null;investmentTab='portfolio'
    ensureMonthBudget();navigate('overview')
  }
  async function switchUser(user,force=false,retry=false){
    if(!retry&&!force&&user?.id===cloudUser?.id)return
    const g=++epoch;clearTimeout(cloudSaveTimer);busy=false;dirty=0;revision=null
    cloudUser=user;ready=!user;state=blank();resetView();badge('Loading')
    if(!user){state=loadState();resetView();return}
    try{
      const draft=JSON.parse(localStorage.getItem(draftKey()))
      if(draft&&!force){state=validate(draft.state);revision=draft.revision;dirty=1;ready=true;resetView();badge('Unsaved · Retry');return}
      const {data,error}=await supabase.from(CLOUD_TABLE).select('revision,app_state').eq('user_id',user.id).maybeSingle()
      if(g!==epoch)return
      if(error)throw error
      const next=data?validate(data.app_state):blank()
      if(data&&!Number.isSafeInteger(data.revision))throw Error()
      state=next;revision=data?.revision??null;ready=true;resetView()
      if(force)localStorage.removeItem(draftKey())
      badge(data?'Loaded':'Empty account')
    }catch{if(g===epoch)badge('Load failed · Retry')}
  }
  async function cloudSignOut(){
    const g=epoch
    try{
      const {error}=await supabase.auth.signOut({scope:'local'})
      if(error)throw error
      if(g===epoch)await switchUser(null)
    }catch{if(g===epoch)alert('Sign out failed. Session still active.')}
  }
  window.addEventListener('online',flush)
  document.addEventListener('click',e=>{
    if(cloudUser&&!ready&&!e.target.closest('#authButton,#modalRoot,#exportTop')){e.stopImmediatePropagation();e.preventDefault();toast('Resolve cloud status first.')}
  },true)
  function openAuthModal(){
    if(cloudUser){showModal('Cloud account',`<p>Signed in as <strong>${escapeHtml(cloudUser.email||'')}</strong>.</p><p class="helper">Your LedgerLine data is connected to Supabase and synchronizes when you make changes.</p>`,`<button class="btn" data-action="close-modal">Close</button><button class="btn btn-primary" data-action="cloud-signout">Sign out</button><button data-action="retry">Retry</button><button data-action="reload">Reload cloud</button>`);return;}
  showModal('Connect LedgerLine',`<p class="helper" style="margin-bottom:14px">Create an account or sign in to sync your budget across devices.</p><div class="form-grid"><div class="form-field full"><label for="cloudEmail">Email</label><input id="cloudEmail" class="field-input" type="email" autocomplete="email" required placeholder="you@example.com"></div><div class="form-field full"><label for="cloudPassword">Password</label><input id="cloudPassword" class="field-input" type="password" autocomplete="current-password" required minlength="8" placeholder="At least 8 characters"></div></div><p class="helper">New accounts may require email confirmation, depending on your Supabase settings.</p>`,`<button type="button" class="btn" data-action="close-modal">Cancel</button><button type="button" class="btn" data-action="cloud-signup">Create account</button><button type="button" class="btn btn-primary" data-action="cloud-signin">Sign in</button>`);
  }
  async function cloudAuth(mode){
    if(!supabase){toast('Supabase client did not load. Check your internet connection.');return;}
    const email=$('#cloudEmail')?.value.trim(),password=$('#cloudPassword')?.value;
    if(!email||!password){toast('Enter your email and password.');return;}
    const attempt=epoch;const result=mode==='signup'?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password});
    if(attempt!==epoch)return;if(result.error){toast(result.error.message);return;}
    if(mode==='signup'&&!result.data.session){toast('Account created. Check your email to confirm, then sign in.');return;}
    if(!cloudUser){const {data}=await supabase.auth.getSession();if(attempt===epoch&&data.session?.user.id===result.data.user.id)await switchUser(result.data.user)}
  }
  const catById = (categoryId) => state.categories.find(c=>c.id===categoryId);
  const acctById = (accountId) => state.accounts.find(a=>a.id===accountId);
  const categoryName = (categoryId) => catById(categoryId)?.name || (categoryId ? 'Uncategorized' : '—');
  const transactionCategoryName=t=>t.type==='expense'?(catById(t.categoryId)?.name||'Uncategorized'):t.type==='transfer'?'Transfer':t.categoryLabel||'Other Income'
  const categoryOptionsForType = (type) => type==='income'?INCOME_CATEGORIES:type==='expense'?state.categories.map(c=>c.name):['Transfer'];
  const budgetCategoryForLabel = (label) => state.categories.find(c=>c.name===label)?.id || null;
  const accountName = (accountId) => acctById(accountId)?.name || 'Manual account';
  const transactionsForMonth = () => state.transactions.filter(t=>String(t.date||'').slice(0,7)===state.selectedMonth);
  function ledger(m=state.selectedMonth){
    const rows=state.transactions.filter(t=>t.date.startsWith(m+'-')&&t.type==='expense').map(t=>({id:t.categoryId,cents:Math.round(Math.abs(t.amount)*100)}))
    for(const c of state.investments.contributions)if(c.date.startsWith(m+'-')&&!state.transactions.some(t=>t.id===c.txId&&t.type==='expense'))rows.push({id:'investing',cents:Math.round(c.amount*100)})
    return rows
  }
  function spendingByCategory(){
    const totals=Object.create(null)
    for(const r of ledger()){
      const key=catById(r.id)?r.id:'?'
      totals[key]=((Math.round((totals[key]||0)*100))+r.cents)/100
    }
    return totals
  }
  const totalSpent=(m=state.selectedMonth)=>ledger(m).reduce((s,t)=>s+t.cents,0)/100
  function actualSpendingGroups(){
    const result={Bills:0,Expenses:0,Other:0,Uncategorized:0}
    for(const t of ledger()){
      const c=catById(t.id)
      const k=!c?'Uncategorized':['Bills','Needs'].includes(c.group)?'Bills':['Expenses','Lifestyle'].includes(c.group)?'Expenses':'Other'
      result[k]+=t.cents
    }
    for(const k in result)result[k]/=100
    return result
  }
  function ensureMonthBudget(m=state.selectedMonth){
    state.archivedCategories??=[]
    state.monthBudgets??={}
    if(!Object.keys(state.monthBudgets).length)state.monthBudgets[m]=Object.fromEntries(state.categories.map(c=>[c.id,c.allocated]))
    state.incomes??={}
    if(!Object.keys(state.incomes).length)state.incomes[m]=structuredClone(state.incomeItems)
    const previous=obj=>Object.keys(obj).filter(k=>k<=m).sort().pop()
    const plan=state.monthBudgets[previous(state.monthBudgets)]||{}
    state.incomeItems=structuredClone(state.incomes[previous(state.incomes)]||[])
    state.monthlyIncome=state.incomeItems.reduce((n,x)=>n+Math.round(x.amount*100),0)/100
    for(const c of state.categories)c.allocated=plan[c.id]??0
    return plan
  }
  function createPlan(){
    state.monthBudgets[state.selectedMonth]=Object.fromEntries(state.categories.map(c=>[c.id,c.allocated]))
    state.incomes[state.selectedMonth]=structuredClone(state.incomeItems)
    saveState();renderBudget()
  }
  const budgetAmount=k=>catById(k)?.allocated??0
  const totalAllocated=()=>state.categories.reduce((n,c)=>n+Math.round(c.allocated*100),0)/100
  const leftToAssign = () => (Math.round(state.monthlyIncome*100)-Math.round(totalAllocated()*100))/100;
  const leftInPlan = () => totalAllocated()-totalSpent();
  function toast(message){ const old=$('.toast'); if(old) old.remove(); const el=document.createElement('div'); el.className='toast'; el.textContent=message; document.body.appendChild(el); setTimeout(()=>el.remove(),2600); }
  function pageTitle(page){return ({overview:'Overview',transactions:'Transactions',budget:'Budget plan',accounts:'Accounts',investments:'Investments',reports:'Reports'})[page]||'Overview';}
  function navigate(page){ currentPage=page; $$('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${page}`)); $$('.nav-item,.mobile-nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page)); $('#breadcrumbPage').textContent=pageTitle(page); $('#sidebar').classList.remove('mobile-open'); renderPage(page); window.scrollTo({top:0,behavior:'smooth'}); }
  function pageHeader(title,subtitle,actions=''){return `<div class="page-heading"><div><div class="eyebrow">PERSONAL FINANCE</div><h1>${title}</h1><div class="page-subtitle">${subtitle}</div></div><div class="heading-actions"><div class="month-control"><button data-month-shift="-1" aria-label="Previous month">‹</button><span>${escapeHtml(monthName(state.selectedMonth))}</span><button data-month-shift="1" aria-label="Next month">›</button></div>${actions}</div></div>`;}
  function statCard(label,value,foot,icon,variant=''){return `<div class="card stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-value ${variant}">${value}</div><div class="stat-foot">${foot}</div></div>`;}
  function progressBar(value,total,color){const pct=total>0?Math.min(100,Math.max(0,value/total*100)):0;return `<div class="progress-track"><div class="progress-fill" style="width:${pct}%;${color?`background:${color};`:''}"></div></div>`;}
  function renderOverview(){
    const spent=totalSpent(), allocated=totalAllocated(), left=leftInPlan(), assigned=leftToAssign();
    const monthTx=transactionsForMonth().sort((a,b)=>b.date.localeCompare(a.date));
    const cats=[...state.categories].sort((a,b)=>number(b.allocated)-number(a.allocated));
    const spending=spendingByCategory();
    const categoryRows=cats.slice(0,7).map(c=>{const s=spending[c.id]||0,remaining=number(c.allocated)-s;return `<div class="category-row"><div class="category-name"><span class="category-dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</div><div class="category-number">${money(s)} <span style="color:#a4adb6">/ ${money(c.allocated,0)}</span></div>${progressBar(s,c.allocated,c.color)}<div class="category-foot"><span>${Math.round(c.allocated? s/c.allocated*100:0)}% used</span><span class="left">${money(remaining)} left</span></div></div>`;}).join('');
    const latest=monthTx.slice(0,6).map(transactionItem).join('')||'<div class="empty-state">No transactions for this month yet.</div>';
    $('#page-overview').innerHTML = `${pageHeader('Good afternoon.','Here’s your financial snapshot for this month.',`<button class="btn" data-action="open-transaction" data-type="expense">＋ Add transaction</button><button class="btn btn-primary" data-page="budget">Review budget plan →</button>`)}
      <div class="grid stat-grid">
        ${statCard('PLANNED INCOME',money(state.monthlyIncome,0),'Your expected monthly take-home','↗')}
        ${statCard('TOTAL ALLOCATED',money(allocated,0),assigned===0?'Every dollar has a job':assigned>0?money(assigned)+' still to assign':money(Math.abs(assigned))+' over-allocated', '◫', assigned===0?'positive':assigned>0?'':'negative')}
        ${statCard('SPENT THIS MONTH',money(spent),'Across all tracked expenses','↘')}
        ${statCard('LEFT IN YOUR PLAN',money(left),left>=0?'Remaining across budget categories':'Your plan is over-spent','◎',left>=0?'positive':'negative')}
      </div>
      <div class="card panel actual-spending-panel">
        <div class="panel-head"><div><div class="panel-title">Actual spending</div><div class="panel-sub">${escapeHtml(monthName(state.selectedMonth))} · Based on recorded transactions</div></div></div>
        ${actualSpendingChartMarkup()}
      </div>
      <div class="grid overview-grid">
        <div class="card panel">
          <div class="panel-head"><div><div class="panel-title">Budget progress</div><div class="panel-sub">How your spending compares with your category allocations</div></div><button class="link-button" data-page="budget">View all →</button></div>
          <div class="allocation-summary"><div class="allocation-line"><span class="allocation-label">Total spent</span><strong class="allocation-value">${money(spent)}</strong></div>${progressBar(spent,allocated)}<div class="allocation-caption"><span>${Math.round(allocated?spent/allocated*100:0)}% of allocated budget used</span><span>${money(Math.max(0,allocated-spent))} remaining</span></div></div>
          <div class="category-list">${categoryRows}</div>
        </div>
        <div class="card panel">
          <div class="panel-head"><div><div class="panel-title">Recent transactions</div><div class="panel-sub">Latest activity across your accounts</div></div><button class="link-button" data-page="transactions">See all →</button></div>
          <div class="transaction-list">${latest}</div>
        </div>
      </div>
      <div class="grid quick-bottom">
        <div class="card quick-card"><div class="quick-card-title">Zero-based budget check</div><div class="quick-card-copy">${assigned===0?'Your planned income is fully assigned. Every dollar has a destination.':assigned>0?`You have ${money(assigned)} of income waiting to be assigned to a category.`:`Your allocations exceed planned income by ${money(Math.abs(assigned))}.`}</div><button class="btn btn-small" data-page="budget">Adjust allocations →</button></div>
        <div class="card quick-card"><div class="quick-card-title">Accounts overview</div><div class="quick-card-copy">${state.accounts.length} spending accounts in your workspace · currently showing sample balances.</div><button class="btn btn-small" data-page="accounts">View accounts →</button></div>
        <div class="card quick-card"><div class="quick-card-title">Investment portfolio</div><div class="quick-card-copy">${money(investmentMarketValue())} across ${state.investments.accounts.length} investment accounts · sample data.</div><button class="btn btn-small" data-page="investments">View investments →</button></div>
      </div>`;
  }
  function actualSpendingChartMarkup(){
    const totals=actualSpendingGroups(),colors={Bills:'#6f92b3',Expenses:'#3ba681',Other:'#d5a45b',Uncategorized:'#a24848'};
    const total=totalSpent();
    let cursor=0;
    const stops=Object.entries(totals).filter(([,value])=>value>0).map(([name,value])=>{
      const start=cursor;cursor+=value/total*100;return `${colors[name]} ${start}% ${cursor}%`;
    }).join(',');
    const split={Savings:0,Investing:0}
    for(const t of ledger()){
      const c=catById(t.id)
      if(c&&!['Bills','Needs','Lifestyle','Expenses'].includes(c.group))split[c.id==='investing'||c.group==='Investing'?'Investing':'Savings']+=t.cents
    }
    const legend=Object.entries(totals).map(([name,value])=>`<div class="legend-row"><span class="legend-left"><span class="legend-dot" style="background:${colors[name]}"></span>${name}</span><strong>${money(value)}</strong></div>`).join('');
    return `<div class="actual-spending-content"><div class="donut-wrap"><div class="donut actual-spending-donut" style="background:conic-gradient(${stops||'#e4e9ee 0 100%'})"><div class="donut-center"><strong>${money(total)}</strong><span>Actual outflow</span></div></div></div><div class="legend">${legend}<div class="helper">Within Other · Savings ${money(split.Savings/100)} · Investing ${money(split.Investing/100)}</div>${total===0?'<div class="empty-state">No spending recorded for this month.</div>':''}</div></div>`;
  }
  function transactionItem(t){const cat=catById(t.categoryId);const income=t.type==='income';const initial=(t.merchant||'?').trim().charAt(0).toUpperCase();const transfer=t.type==='transfer';return `<div class="transaction-item"><div class="merchant-mark">${escapeHtml(initial)}</div><div class="transaction-copy"><strong>${escapeHtml(t.merchant||'Untitled transaction')}</strong><span>${escapeHtml(transactionCategoryName(t))} · ${escapeHtml(acctById(t.accountId)?.institution||accountName(t.accountId))}</span></div><div><div class="transaction-amount ${income?'income':transfer?'transfer':''}">${income?'+':transfer?'↔':'−'}${money(Math.abs(number(t.amount)))}</div><div class="budget-mini">${formatDate(t.date)}</div></div></div>`;}
  function formatDate(date){if(!date)return '—';const d=new Date(`${date}T12:00:00`);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString('en-US',{month:'short',day:'numeric'});}
  function renderTransactions(){
    const key=t=>t.type==='expense'?'expense:'+ (t.categoryId||'?'):t.type+':'+transactionCategoryName(t)
    const opts=new Map(transactionsForMonth().map(t=>[key(t),transactionCategoryName(t)]))
    if(!opts.has(transactionFilter.category))transactionFilter.category='all'
    if(!state.accounts.some(a=>'account:'+a.id===transactionFilter.account))transactionFilter.account='all'

    const tx=transactionsForMonth().filter(t=>{
      const q=transactionFilter.query.toLowerCase();const matchQ=!q||`${t.merchant} ${t.notes||''} ${transactionCategoryName(t)} ${accountName(t.accountId)}`.toLowerCase().includes(q);
      return matchQ&&(transactionFilter.category==='all'||key(t)===transactionFilter.category)&&(transactionFilter.account==='all'||'account:'+t.accountId===transactionFilter.account)&&(transactionFilter.type==='all'||t.type===transactionFilter.type);
    }).sort((a,b)=>b.date.localeCompare(a.date));
    const uncategorizedCount=transactionsForMonth().filter(t=>t.type==='expense'&&(!t.categoryId||!catById(t.categoryId))).length;
    const rows=tx.map(t=>{const income=t.type==='income';const transfer=t.type==='transfer';const uncategorized=t.type==='expense'&&(!t.categoryId||!catById(t.categoryId));return `<tr class="${uncategorized?'uncategorized-row':''}"><td>${formatDate(t.date)}</td><td><div class="merchant-cell"><span class="mini-mark">${escapeHtml((t.merchant||'?').charAt(0).toUpperCase())}</span><div><strong>${escapeHtml(t.merchant||'Untitled transaction')}</strong><div class="merchant-sub">${escapeHtml(t.notes||'—')}</div></div></div></td><td><span class="category-chip ${uncategorized?'uncategorized-chip':''}">${uncategorized?'⚑ Uncategorized':escapeHtml(transactionCategoryName(t))}</span></td><td>${escapeHtml(accountName(t.accountId))}</td><td class="amount-cell ${income?'income':transfer?'transfer':''}">${income?'+':transfer?'↔':'−'}${money(Math.abs(number(t.amount)))}</td><td><span class="status-chip">${escapeHtml(t.status||'Posted')}</span></td><td><button class="row-action" data-edit-transaction="${escapeHtml(t.id)}" aria-label="Edit transaction">···</button></td></tr>`;}).join('');
    $('#page-transactions').innerHTML=`${pageHeader('Transactions','Review, categorize, and edit every transaction.',`<button class="btn" data-action="import-csv">↑ Import CSV</button><button class="btn btn-primary" data-action="open-transaction" data-type="expense">＋ Add transaction</button>`)}
      <div class="card table-card">${uncategorizedCount?`<div class="uncategorized-notice">⚑ ${uncategorizedCount} transaction${uncategorizedCount===1?'':'s'} need a category. Select a category to clear this flag.</div>`:''}<div class="table-toolbar"><button class="btn" data-action="clear-filters">Clear filters</button><div class="search-wrap"><input id="txSearch" placeholder="Search merchants, notes, categories…" value="${escapeHtml(transactionFilter.query)}"></div><select class="filter-select" id="categoryFilter"><option value="all">All categories</option>${[...opts].map(([k,v])=>`<option value="${escapeHtml(k)}" ${transactionFilter.category===k?'selected':''}>${escapeHtml(v)}</option>`).join('')}</select><select class="filter-select" id="accountFilter"><option value="all">All accounts</option>${state.accounts.map(a=>`<option value="account:${escapeHtml(a.id)}" ${transactionFilter.account==='account:'+a.id?'selected':''}>${escapeHtml(a.name)}</option>`).join('')}</select><select class="filter-select" id="typeFilter"><option value="all">All types</option><option value="transfer" ${transactionFilter.type==='transfer'?'selected':''}>Transfers</option><option value="expense" ${transactionFilter.type==='expense'?'selected':''}>Expenses</option><option value="income" ${transactionFilter.type==='income'?'selected':''}>Income</option></select></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Merchant / description</th><th>Category</th><th>Account</th><th style="text-align:right">Amount</th><th>Status</th><th></th></tr></thead><tbody>${rows||''}</tbody></table>${rows?'':`<div class="empty-state">No transactions match these filters. Try clearing a filter or add a transaction.</div>`}</div><div class="budget-footer"><strong>${tx.length} transaction${tx.length===1?'':'s'}</strong><span>Showing ${monthName(state.selectedMonth)}</span></div></div>`;
  }
  function groupCategories(){
    const groups={Bills:[],Expenses:[],Savings:[],Investing:[]};
    state.categories.forEach(c=>{
      const raw=c.group||'Savings';
      const group=(raw==='Needs'||raw==='Bills')?'Bills':(raw==='Lifestyle'||raw==='Expenses')?'Expenses':(raw==='Investing'||c.id==='investing'||String(c.name).toLowerCase()==='investing')?'Investing':'Savings';
      groups[group].push(c);
    });
    return groups;
  }
  function renderBudget(){
    const groups=groupCategories(),spent=spendingByCategory(),allocated=totalAllocated(),diff=leftToAssign();
    const categoryGroupMarkup=(group,cats)=>`<div class="budget-group budget-category-section budget-section-${group.toLowerCase()}"><div class="budget-group-head"><strong>${group}</strong><span>${cats.length} categories · ${money(cats.reduce((s,c)=>s+budgetAmount(c.id),0))} allocated</span></div><div class="budget-line budget-columns"><span>Category</span><span>Allocated</span><span>Spent</span><span>Left</span><span>Edit</span></div>${cats.length?cats.map(c=>{const s=spent[c.id]||0,allocation=budgetAmount(c.id),left=allocation-s;return `<div class="budget-line"><div class="budget-line-name"><span class="category-dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</div><input class="budget-line-input" type="number" min="0" step="0.01" value="${budgetAmount(c.id)}" data-budget-input="${escapeHtml(c.id)}" aria-label="${escapeHtml(c.name)} allocation"><div class="budget-line-spent">${money(s)} spent</div><div class="budget-line-left ${left<0?'over':''}">${money(left)}</div><button class="budget-line-delete" data-delete-category="${escapeHtml(c.id)}" title="Delete category">×</button></div>`;}).join(''):'<div class="budget-empty">No categories yet.</div>'}</div>`;
    const incomeSection=`<div class="budget-group budget-income-section"><div class="budget-group-head"><div><strong>Income</strong><div class="budget-section-subtitle">Manage your expected monthly take-home income.</div></div><strong class="budget-income-total" id="budgetIncomeTotal">${money(state.monthlyIncome)}</strong></div><div id="budgetIncomeItemsList">${incomeRowsMarkup()}</div><div class="budget-income-actions"><button type="button" class="btn btn-small" data-action="add-budget-income-item">＋ Add income source</button></div></div>`;
    const archive=(state.archivedCategories||[]).map(c=>`<div class="zero-detail"><span>${escapeHtml(c.name)} (archived)</span><strong>${money(state.monthBudgets[state.selectedMonth]?.[c.id]??0)}</strong></div>`).join('')
    const groupMarkup=incomeSection+categoryGroupMarkup('Bills',groups.Bills)+categoryGroupMarkup('Expenses',groups.Expenses)+categoryGroupMarkup('Savings',groups.Savings)+categoryGroupMarkup('Investing',groups.Investing);
    $('#page-budget').innerHTML=`${pageHeader('Budget plan','Edits apply to this month.',`<button class="btn btn-primary" data-action="add-category">＋ Add category</button>`)}
      <div class="grid budget-layout"><div class="card" style="overflow:hidden"><div class="budget-group"><div class="budget-group-head"><strong>Monthly allocation plan</strong><span>Amounts are editable</span></div></div>${groupMarkup}${archive?`<details class="panel"><summary>Archived allocations · excluded from active totals</summary>${archive}</details>`: ''}<div class="budget-footer"><strong>Total allocated</strong><strong>${money(allocated)}</strong></div></div>
      <div class="grid" style="gap:13px;align-content:start"><div class="card zero-card"><div class="zero-title">Zero-based budget status</div><div class="big-num ${diff===0?'positive':diff<0?'negative':''}" id="zeroBudgetDifference">${money(diff)}</div><div class="helper" id="zeroBudgetHelper">${diff>0?'Income not yet assigned':diff<0?'More allocated than planned income':'Unassigned income — your plan balances'}</div><div class="progress-track" style="margin-top:16px"><div class="progress-fill" id="zeroBudgetProgressFill" style="width:${Math.max(0,Math.min(100,allocated/Math.max(state.monthlyIncome,1)*100))}%;background:${diff===0?'#269c76':diff<0?'#c55e62':'#d4a24d'}"></div></div><div class="zero-detail"><span>Planned income</span><strong id="zeroPlannedIncome">${money(state.monthlyIncome)}</strong></div><div id="zeroIncomeItems" class="zero-income-items">${(state.incomeItems||[]).map(item=>`<div class="zero-detail"><span>${escapeHtml(item.name)}</span><strong>${money(item.amount)}</strong></div>`).join('')}</div><div class="zero-detail"><span>Total allocated</span><strong>${money(allocated)}</strong></div><div class="zero-detail"><span>Spent so far</span><strong>${money(totalSpent())}</strong></div><div class="zero-status ${diff===0?'':'warn'}" id="zeroBudgetStatus">${diff===0?'✓ Every dollar has a job. Your budget is balanced.':diff>0?`Assign the remaining ${money(diff)} to savings, goals, or another category.`:`Reduce allocations by ${money(Math.abs(diff))} to bring the plan back to zero.`}</div></div>
      <div class="card zero-card"><div class="zero-title">How zero-based budgeting works</div><p class="helper" style="font-size:10px;margin:11px 0 0">Start with your expected take-home income. Give every dollar a purpose, including bills, everyday spending, savings, and goals. Income minus allocations should equal zero. Transfers between your own accounts are tracked separately and do not count as income or spending. Roth contribution records count toward the Investing category's actuals.</p></div></div></div>`;
    if(!state.monthBudgets[state.selectedMonth]||!state.incomes[state.selectedMonth]){
      $$('#page-budget input,#page-budget [data-action],#page-budget [data-delete-category],#page-budget [data-remove-income]').forEach(el=>el.disabled=true)
      $('#page-budget').insertAdjacentHTML('afterbegin','<button class="btn" data-action="create-plan">Preview · Create plan from latest prior values (zero if none)</button>')
    }
  }
  function renderAccounts(){
    const cards=state.accounts.map(a=>`<div class="card account-card"><div class="account-top"><div class="bank-logo">${escapeHtml(a.institution.slice(0,2).toUpperCase())}</div><span class="account-type">${escapeHtml(a.type)}</span></div><div class="account-name">${escapeHtml(a.name)}</div><div class="account-number">${escapeHtml(a.institution)} · ${escapeHtml(a.mask||'Manual')}</div><div class="account-balance">${money(a.balance)}</div><div class="account-balance-label">${a.kind==='credit'?'Current balance (sample)':'Available balance (sample)'}</div><div class="account-bottom"><span><span class="status-dot" style="display:inline-block;background:#d5a64e;margin-right:5px"></span>${escapeHtml(a.status||'Manual account')}</span><div class="account-actions"><button class="link-button" data-edit-account="${escapeHtml(a.id)}">Edit</button><button class="link-button" data-delete-account="${escapeHtml(a.id)}">Remove</button></div></div></div>`).join('');
    $('#page-accounts').innerHTML=`${pageHeader('Accounts','A consolidated view of your cards, checking, and savings.',`<button class="btn btn-primary" data-action="connect-account">＋ Connect account</button><button class="btn" data-action="manual">Add manual account</button>`)}<div class="grid account-grid">${cards}<div class="card connect-card"><div><div class="connect-plus">＋</div><strong>Connect a financial institution</strong><p>Link checking, savings, and credit cards to import transactions automatically.</p><button class="btn btn-small" data-action="connect-account">Explore bank connections</button></div></div></div><div class="card panel" style="margin-top:16px"><div class="panel-head"><div class="panel-title">Data &amp; privacy</div><div class="account-actions"><button class="btn btn-small" data-action="import-json">Import backup</button><button class="btn btn-small" data-action="reset-demo">Reset sample data</button></div></div><p class="helper" style="font-size:10px;max-width:720px;margin:8px 0 0">Bank connectivity is not active in this prototype. The production version will use Plaid Link for account authorization and a secure server to store access tokens and sync transaction updates. Never enter your bank username, password, or card number into this prototype. Guest data stays in this browser. Signed-in changes require confirmed sync. Use Export backup in the top bar to keep a copy.</p></div>`;
  }
  // ----- Investments (V2) -----
  let investmentTab = 'portfolio';
  let investmentAccountFilter = 'all';
  const investmentAccounts = () => state.investments.accounts || [];
  const investmentHoldings = () => state.investments.holdings || [];
  const rothAccounts = () => investmentAccounts().filter(a=>a.type==='Roth IRA');
  const investmentAccountName = accountId => investmentAccounts().find(a=>a.id===accountId)?.name || 'Unknown investment account';
  const holdingMarketValue = h => number(h.quantity)*number(h.price);
  const investmentMarketValue = () => investmentHoldings().reduce((sum,h)=>sum+holdingMarketValue(h),0);
  const investmentCostBasis = () => investmentHoldings().reduce((sum,h)=>sum+number(h.costBasis),0);
  const investmentUnrealizedGain = () => investmentHoldings().some(h=>h.costBasis==null)?null:investmentMarketValue()-investmentCostBasis();
  function sortedSnapshots(){return [...(state.investments.snapshots||[])].sort((a,b)=>a.date.localeCompare(b.date));}
  function flows(){
    return [...(state.investments.flows??state.investments.snapshots.map(x=>({date:x.date,amount:x.netFlow}))),...state.investments.contributions]
  }
  function flowBetween(a,b){return flows().filter(x=>x.date>a&&x.date<=b).reduce((n,x)=>n+Math.round(x.amount*100),0)/100}
  function investmentTwr(){
    const a=sortedSnapshots();if(a.length<2)return null
    let factor=1
    for(let j=1;j<a.length;j++){
      const x=a[j-1],y=a[j],end=y.value-flowBetween(x.date,y.date)
      if(!x.value||end<0)return null
      factor*=end/x.value
    }
    return {rate:factor-1,startDate:a[0].date,endDate:a.at(-1).date,periods:a.length-1}
  }
  function investmentNetDollarGain(){
    const a=sortedSnapshots()
    return a.length<2?null:a.at(-1).value-a[0].value-flowBetween(a[0].date,a.at(-1).date)
  }
  function prepareFlows(){
    if(state.investments.flows)return true
    const old=sortedSnapshots().filter(x=>x.netFlow)
    if(old.length&&!confirm('Keep legacy flows on checkpoint dates? Verify dates first. '+old.map(x=>x.date+' '+money(x.netFlow)).join(', ')))return false
    state.investments.flows=old.map(x=>({id:id(),date:x.date,amount:x.netFlow,source:'legacy interval end'}))
    return true
  }
  function investmentTabButton(tab,label){return `<button class="investment-tab ${investmentTab===tab?'active':''}" data-investment-tab="${tab}">${label}</button>`;}
  function investmentHeaderActions(){return `<button class="btn" data-action="add-investment-snapshot">＋ Valuation snapshot</button><button class="btn btn-primary" data-action="add-investment-holding">＋ Add holding</button>`;}
  function investmentPageHeader(title,subtitle,actions=''){return `<div class="page-heading"><div><div class="eyebrow">PERSONAL FINANCE / INVESTMENTS</div><h1>${title}</h1><div class="page-subtitle">${subtitle}</div></div><div class="heading-actions">${actions}</div></div>`;}
  function renderInvestmentPortfolio(){
    const market=investmentMarketValue(), basis=investmentCostBasis(), unrealized=investmentUnrealizedGain(), twr=investmentTwr(), netGain=investmentNetDollarGain();
    const accts=investmentAccounts();
    const colors={'US stocks':'#3979b7','International stocks':'#329879','Bonds':'#c6974d','Cash':'#929eaa','Other':'#967fb2'};
    const groups=Object.create(null); investmentHoldings().forEach(h=>groups[h.assetClass]=(groups[h.assetClass]||0)+holdingMarketValue(h));
    const total=market||1; let cumulative=0;
    const stops=Object.entries(groups).map(([name,value])=>{const a=cumulative;cumulative+=value/total*100;return `${colors[name]||'#8b96a2'} ${a}% ${cumulative}%`;}).join(',');
    const legend=Object.entries(groups).map(([name,value])=>`<div class="legend-row"><span class="legend-left"><span class="legend-dot" style="background:${colors[name]||'#8b96a2'}"></span>${escapeHtml(name)}</span><strong>${money(value,0)} · ${Math.round(value/total*100)}%</strong></div>`).join('');
    const accountCards=accts.map(a=>{const value=investmentHoldings().filter(h=>h.accountId===a.id).reduce((sum,h)=>sum+holdingMarketValue(h),0);const cost=investmentHoldings().filter(h=>h.accountId===a.id).reduce((sum,h)=>sum+number(h.costBasis),0);return `<div class="card investment-account-card"><div class="investment-account-head"><span class="bank-logo">${escapeHtml(a.institution.slice(0,2).toUpperCase())}</span><span class="status-chip sample-chip">${escapeHtml(a.status)}</span></div><div class="investment-account-name">${escapeHtml(a.name)}</div><div class="investment-account-institution">${escapeHtml(a.institution)} · ${escapeHtml(a.type)}</div><div class="investment-account-value">${money(value)}</div><div class="investment-account-gain ${value-cost>=0?'positive':'negative'}">${investmentHoldings().some(h=>h.accountId===a.id&&h.costBasis==null)?'Basis unknown':`${value-cost>=0?'+':''}${money(value-cost)} unrealized`}</div><button class="link-button" data-investment-account-filter="${escapeHtml(a.id)}">View account holdings →</button></div>`;}).join('');
    $('#page-investments').innerHTML=`${investmentPageHeader('Investment portfolio','Track balances, investment performance, holdings, and Roth IRA contributions.',investmentHeaderActions())}
      <div class="investment-tabs">${investmentTabButton('portfolio','Portfolio')}${investmentTabButton('holdings','Holdings')}${investmentTabButton('contributions','Roth contributions')}${investmentTabButton('performance','Performance')}</div>
      <div class="grid investment-stat-grid">
        ${statCard('TOTAL MARKET VALUE',money(market),'Across all 3 investment accounts','◈')}
        ${statCard('ESTIMATED PERIODIC RETURN',twr?`${twr.rate>=0?'+':''}${(twr.rate*100).toFixed(2)}%`:'Not enough data',twr?`${formatDate(twr.startDate)} – ${formatDate(twr.endDate)}`:'Add at least two valuations','↗',twr&&twr.rate>=0?'positive':'')}
        ${statCard('NET DOLLAR GAIN / LOSS',netGain===null?'Not available':`${netGain>=0?'+':''}${money(netGain)}`,netGain===null?'Add a starting valuation and cash flows':'After recorded external cash flows','◎',netGain!==null&&netGain>=0?'positive':'negative')}
        ${statCard('UNREALIZED GAIN / LOSS',unrealized===null?'N/A':`${unrealized>=0?'+':''}${money(unrealized)}`,'Current holdings versus saved cost basis','◫',unrealized>=0?'positive':'negative')}
      </div>
      <div class="investment-demo-note"><strong>Sample portfolio data.</strong> These demo balances, positions, contribution records, and valuations are fictional. Connect or enter your own data before relying on any performance figure.</div>
      <div class="grid investment-overview-grid">
        <div class="card panel"><div class="panel-head"><div><div class="panel-title">Your investment accounts</div><div class="panel-sub">Two Roth IRAs and one taxable brokerage account</div></div></div><div class="investment-account-grid">${accountCards}</div></div>
        <div class="card panel"><div class="panel-head"><div><div class="panel-title">Asset allocation</div><div class="panel-sub">Based on current holding values</div></div></div><div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops||'#e4e9ee 0 100%'})"><div class="donut-center"><strong>${money(market,0)}</strong><span>Portfolio</span></div></div></div><div class="legend">${legend||'<div class="empty-state">Add holdings to see allocation.</div>'}</div></div>
      </div>
      <div class="card panel investment-cashflow-panel"><div class="panel-head"><div><div class="panel-title">Roth contribution snapshot</div><div class="panel-sub">Tax-year totals are kept separate for each Roth IRA</div></div><button class="link-button" data-investment-tab="contributions">View contribution history →</button></div><div class="contribution-mini-grid">${rothAccounts().map(a=>{const v=(state.investments.contributions||[]).filter(c=>c.accountId===a.id&&Number(c.taxYear)===new Date().getFullYear()).reduce((sum,c)=>sum+number(c.amount),0);return `<div><span>${escapeHtml(a.name)}</span><strong>${money(v)}</strong><small>Recorded for ${new Date().getFullYear()} tax year</small></div>`;}).join('')}</div></div>`;
  }
  function renderInvestmentHoldings(){
    const selectedHoldings=investmentHoldings().filter(h=>investmentAccountFilter==='all'||h.accountId===investmentAccountFilter);
    const rows=selectedHoldings.map(h=>{const value=holdingMarketValue(h),gain=value-number(h.costBasis),pct=number(h.costBasis)>0?gain/number(h.costBasis)*100:0;return `<tr><td><div class="merchant-cell"><span class="mini-mark">${escapeHtml((h.symbol||'?').slice(0,2))}</span><div><strong>${escapeHtml(h.symbol)}</strong><div class="merchant-sub">${escapeHtml(h.name)}</div></div></div></td><td>${escapeHtml(investmentAccountName(h.accountId))}</td><td><span class="category-chip">${escapeHtml(h.assetClass)}</span></td><td class="amount-cell">${number(h.quantity).toLocaleString('en-US',{maximumFractionDigits:5})}</td><td class="amount-cell">${money(h.price,4)}</td><td class="amount-cell">${money(value)}</td><td class="amount-cell ${gain>=0?'income':''}">${h.costBasis==null?'N/A (basis unknown)':`${gain>=0?'+':''}${money(gain)} <span class="merchant-sub">${h.costBasis===0?'N/A':`(${pct>=0?'+':''}${pct.toFixed(1)}%)`}</span>`}</td><td><button class="row-action" data-edit-investment-holding="${escapeHtml(h.id)}" aria-label="Edit holding">···</button></td></tr>`;}).join('');
    $('#page-investments').innerHTML=`${investmentPageHeader('Investment holdings','Review positions across Morgan Stanley, E*TRADE, and Charles Schwab.',`<button class="btn btn-primary" data-action="add-investment-holding">＋ Add holding</button>`)}<div class="investment-tabs">${investmentTabButton('portfolio','Portfolio')}${investmentTabButton('holdings','Holdings')}${investmentTabButton('contributions','Roth contributions')}${investmentTabButton('performance','Performance')}</div><div class="card table-card"><div class="table-toolbar"><div><strong class="toolbar-title">All positions</strong><div class="panel-sub">Market values and cost basis are manually maintained sample fields in this build.</div></div><select id="investmentAccountFilter" class="filter-select"><option value="all">All accounts</option>${investmentAccounts().map(a=>`<option value="${escapeHtml(a.id)}" ${investmentAccountFilter===a.id?'selected':''}>${escapeHtml(a.name)}</option>`).join('')}</select></div><div class="table-wrap"><table class="data-table investment-table"><thead><tr><th>Security</th><th>Account</th><th>Asset class</th><th>Quantity</th><th>Price</th><th>Market value</th><th>Unrealized P/L</th><th></th></tr></thead><tbody>${rows||''}</tbody></table>${rows?'':'<div class="empty-state">No holdings yet. Add a position to start tracking your portfolio.</div>'}</div></div><div class="investment-demo-note">A holding's unrealized gain/loss is calculated as current quantity × saved price minus its recorded cost basis. Realized gains, dividends, fees, and tax lots need investment activity records and will be handled separately from unrealized results.</div>`;
  }
  function renderRothContributions(){
    const contributions=state.investments.contributions||[];
    const years=[...new Set([...contributions.map(c=>Number(c.taxYear)),new Date().getFullYear()])].filter(Boolean).sort((a,b)=>b-a);
    const selectedYear=window.ledgerlineSelectedTaxYear&&years.includes(Number(window.ledgerlineSelectedTaxYear))?Number(window.ledgerlineSelectedTaxYear):years[0];
    window.ledgerlineSelectedTaxYear=selectedYear;
    const accounts=rothAccounts();
    const rows=accounts.map(a=>{const items=contributions.filter(c=>c.accountId===a.id&&Number(c.taxYear)===selectedYear).sort((x,y)=>x.date.localeCompare(y.date));const total=items.reduce((sum,c)=>sum+number(c.amount),0);return `<div class="card contribution-account-card"><div class="contribution-account-head"><div><strong>${escapeHtml(a.name)}</strong><span>${escapeHtml(a.institution)}</span></div><strong class="contribution-total">${money(total)}</strong></div>${items.map(c=>`<div class="contribution-row"><div><strong>${formatDate(c.date)}</strong><span>${escapeHtml(c.notes||'Roth contribution')}</span></div><strong>${money(c.amount)}</strong><button class="row-action" data-delete-contribution="${escapeHtml(c.id)}" title="Delete contribution">×</button></div>`).join('')||'<div class="empty-state compact-empty">No contributions recorded for this tax year.</div>'}</div>`;}).join('');
    const total=contributions.filter(c=>Number(c.taxYear)===selectedYear).reduce((sum,c)=>sum+number(c.amount),0);
    $('#page-investments').innerHTML=`${investmentPageHeader('Roth IRA contributions','Keep tax-year contribution records separate for your Morgan Stanley and E*TRADE Roth IRAs.',`<button class="btn btn-primary" data-action="add-roth-contribution">＋ Log contribution</button>`)}<div class="investment-tabs">${investmentTabButton('portfolio','Portfolio')}${investmentTabButton('holdings','Holdings')}${investmentTabButton('contributions','Roth contributions')}${investmentTabButton('performance','Performance')}</div><div class="card panel contribution-summary"><div class="contribution-year-select"><div><div class="panel-title">Contribution history</div><div class="panel-sub">Choose the tax year the contribution is designated for, which may differ from the deposit date.</div></div><select id="contributionYearFilter" class="filter-select">${years.map(y=>`<option value="${y}" ${y===selectedYear?'selected':''}>${y} tax year</option>`).join('')}</select></div><div class="contribution-combined"><span>Combined Roth contributions · ${selectedYear}</span><strong>${money(total)}</strong></div></div><div class="grid contribution-grid">${rows}</div><div class="investment-demo-note"><strong>Tax-year tracking is a recordkeeping feature, not tax advice.</strong> Enter the tax year the contribution is intended for, not automatically the calendar year of the transfer. The app does not determine eligibility, contribution limits, deductibility, or filing treatment.</div>`;
  }
  function renderInvestmentPerformance(){
    const snaps=sortedSnapshots(), twr=investmentTwr(), netGain=investmentNetDollarGain();
    const current=investmentMarketValue();
    const min=Math.min(...snaps.map(x=>number(x.value)),current), max=Math.max(...snaps.map(x=>number(x.value)),current), range=Math.max(1,max-min);
    const points=snaps.map((x,i)=>`${30+i*(340/Math.max(1,snaps.length-1))},${145-(number(x.value)-min)/range*110}`).join(' ');
    const svg=snaps.length>1?`<svg viewBox="0 0 400 170" role="img" aria-label="Illustrative portfolio valuation history" class="performance-chart"><line x1="25" y1="145" x2="375" y2="145" stroke="#e5eaf0"/><polyline points="${points}" fill="none" stroke="#2c9877" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${snaps.map((x,i)=>`<circle cx="${30+i*(340/Math.max(1,snaps.length-1))}" cy="${145-(number(x.value)-min)/range*110}" r="4" fill="#2c9877"/>`).join('')}</svg>`:'<div class="empty-state">Add at least two valuation snapshots to calculate a time-weighted return.</div>';
    const snapRows=snaps.map(x=>`<tr><td>${formatDate(x.date)}</td><td class="amount-cell">${money(x.value)}</td><td class="amount-cell ${number(x.netFlow)>=0?'income':'transfer'}">${number(x.netFlow)>=0?'+':''}${money(x.netFlow)}</td><td>${escapeHtml(x.note||'—')}</td><td><button class="row-action" data-delete-snapshot="${escapeHtml(x.id)}" title="Delete snapshot">×</button></td></tr>`).join('');
    $('#page-investments').innerHTML=`${investmentPageHeader('Investment performance','Compare dollar results with time-weighted returns that neutralize external cash flows.',`<button class="btn btn-primary" data-action="add-investment-snapshot">＋ Add valuation</button>`)}<div class="investment-tabs">${investmentTabButton('portfolio','Portfolio')}${investmentTabButton('holdings','Holdings')}${investmentTabButton('contributions','Roth contributions')}${investmentTabButton('performance','Performance')}</div><div class="grid investment-stat-grid">${statCard('ESTIMATED PERIODIC RETURN',twr?`${twr.rate>=0?'+':''}${(twr.rate*100).toFixed(2)}%`:'Not available',twr?`${formatDate(twr.startDate)} – ${formatDate(twr.endDate)}`:'Requires two or more valuations','↗',twr&&twr.rate>=0?'positive':'')}${statCard('NET DOLLAR GAIN / LOSS',netGain===null?'Not available':`${netGain>=0?'+':''}${money(netGain)}`,'After recorded net external flows','◎',netGain!==null&&netGain>=0?'positive':'')}${statCard('CURRENT PORTFOLIO VALUE',money(current),'Current saved holding prices','◈')}${statCard('VALUATION CHECKPOINTS',String(snaps.length),'Manual / future provider valuations','▦')}</div><div class="grid investment-overview-grid"><div class="card panel"><div class="panel-head"><div><div class="panel-title">Portfolio value history</div><div class="panel-sub">Valuation snapshots · sample data</div></div></div>${svg}<div class="chart-axis"><span>${snaps.length?formatDate(snaps[0].date):'Start'}</span><span>${snaps.length?formatDate(snaps[snaps.length-1].date):'End'}</span></div></div><div class="card panel"><div class="panel-title">How LedgerLine calculates return</div><p class="investment-method-copy">Opening value includes opening-day flows. Later flows are treated as interval-end movements. Zero starting value makes return unavailable. This estimate links the returns between valuation checkpoints. Roth contributions entered in the contribution ledger plus the other net external cash flow are removed from each value change before subperiod returns are compounded.</p><p class="investment-method-copy">For best accuracy, record a valuation on the date of each material contribution or withdrawal and enter that net flow on the checkpoint. Monthly checkpoints without flow-date valuations produce an estimate, not an exact daily TWR.</p><div class="investment-method-metric"><span>Unrealized gain/loss</span><strong>${investmentUnrealizedGain()>=0?'+':''}${investmentUnrealizedGain()===null?'N/A':money(investmentUnrealizedGain())}</strong></div><div class="investment-method-caption">Dated external movements (including retained flows)</div>${flows().filter(f=>f.amount).map(f=>`<div class="zero-detail"><span>${escapeHtml(f.date)}</span><strong>${money(f.amount)}</strong></div>`).join('')}<div class="investment-method-caption">Current market value minus recorded cost basis. Does not include realized gains/losses or income already paid out.</div></div></div><div class="card table-card"><div class="table-toolbar"><div><strong class="toolbar-title">Valuation checkpoints</strong><div class="panel-sub">Net external flow is positive for deposits and negative for withdrawals.</div></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Date</th><th>Portfolio value</th><th>Net external flow</th><th>Notes</th><th></th></tr></thead><tbody>${snapRows||''}</tbody></table></div></div><div class="investment-demo-note">${twr?`Current demo time-weighted return: ${(twr.rate*100).toFixed(2)}% over ${twr.periods} linked periods. `:''}Time-weighted return and dollar profit/loss answer different questions. Dollar results depend on complete starting values and external cash-flow records. All demo values are fictional.</div>`;
  }
  function renderInvestments(){
    if(investmentTab==='holdings') renderInvestmentHoldings();
    else if(investmentTab==='contributions') renderRothContributions();
    else if(investmentTab==='performance') renderInvestmentPerformance();
    else renderInvestmentPortfolio();
  }
  function openInvestmentHoldingModal(holding=null){
    const h=holding||{id:'',accountId:investmentAccountFilter!=='all'?investmentAccountFilter:(investmentAccounts()[0]?.id||''),symbol:'',name:'',assetClass:'US stocks',quantity:'',price:'',costBasis:''};
    showModal(holding?'Edit investment holding':'Add investment holding',`<form id="investmentHoldingForm"><div class="form-grid"><div class="form-field"><label for="ihAccount">Investment account</label><select id="ihAccount" class="field-select">${investmentAccounts().map(a=>`<option value="${escapeHtml(a.id)}" ${h.accountId===a.id?'selected':''}>${escapeHtml(a.name)}</option>`).join('')}</select></div><div class="form-field"><label for="ihSymbol">Ticker / symbol</label><input id="ihSymbol" class="field-input" maxlength="15" required value="${escapeHtml(h.symbol)}" placeholder="e.g. VTI"></div><div class="form-field full"><label for="ihName">Investment name</label><input id="ihName" class="field-input" maxlength="100" required value="${escapeHtml(h.name)}" placeholder="Fund or security name"></div><div class="form-field"><label for="ihAsset">Asset class</label><select id="ihAsset" class="field-select">${['US stocks','International stocks','Bonds','Cash','Other'].map(a=>`<option ${h.assetClass===a?'selected':''}>${a}</option>`).join('')}</select></div><div class="form-field"><label for="ihQuantity">Quantity / shares</label><input id="ihQuantity" class="field-input" type="number" min="0" step="0.00001" required value="${escapeHtml(h.quantity)}"></div><div class="form-field"><label for="ihPrice">Current unit price ($)</label><input id="ihPrice" class="field-input" type="number" min="0" step="0.0001" required value="${escapeHtml(h.price)}"></div><div class="form-field"><label for="ihBasis">Total cost basis ($)</label><input id="ihBasis" class="field-input" type="number" min="0" step="0.01" required value="${escapeHtml(h.costBasis??'')}"></div></div><input type="hidden" id="ihId" value="${escapeHtml(h.id)}"></form><p class="helper" style="margin-top:12px">Prices and cost basis are manual in this prototype. A future brokerage connection can refresh positions and provider-reported values.</p>`,`${holding?`<button class="btn" data-action="delete-investment-holding" data-id="${escapeHtml(holding.id)}" style="margin-right:auto;color:#b6545b">Delete</button>`:''}<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-investment-holding">Save holding</button>`);
  }
  function saveInvestmentHolding(){
    if(!['#ihQuantity','#ihPrice','#ihBasis'].every((k,j)=>{const v=$(k).value;return v.trim()&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(Number(v).toFixed([5,4,2][j]))===Number(v)})||!$('#investmentHoldingForm').reportValidity()||!investmentAccounts().some(a=>a.id===$('#ihAccount').value)||!cash(Number($('#ihBasis').value)))return alert('Check investment account and all numeric fields.')

    const item={id:$('#ihId').value||id(),accountId:$('#ihAccount').value,symbol:$('#ihSymbol').value.trim().toUpperCase(),name:$('#ihName').value.trim(),assetClass:$('#ihAsset').value,quantity:Math.max(0,number($('#ihQuantity').value)),price:Math.max(0,number($('#ihPrice').value)),costBasis:Math.max(0,number($('#ihBasis').value))};
    if(!item.symbol||!item.name){toast('Enter a ticker and investment name.');return;}
    const found=investmentHoldings().some(h=>h.id===item.id);
    if(found) state.investments.holdings=investmentHoldings().map(h=>h.id===item.id?item:h); else state.investments.holdings.push(item);
    saveState();closeModal();investmentTab='holdings';renderInvestments();toast('Investment holding saved');
  }
  function openRothContributionModal(){
    const currentYear=new Date().getFullYear();
    showModal('Log Roth IRA contribution',`<div class="form-grid"><div class="form-field full"><label for="rcAccount">Roth IRA account</label><select id="rcAccount" class="field-select">${rothAccounts().map(a=>`<option value="${escapeHtml(a.id)}">${escapeHtml(a.name)} · ${escapeHtml(a.institution)}</option>`).join('')}</select></div><div class="form-field"><label for="rcYear">Tax year</label><input id="rcYear" class="field-input" type="number" min="1900" max="2100" value="${currentYear}"></div><div class="form-field"><label for="rcDate">Deposit date</label><input id="rcDate" class="field-input" type="date" value="${new Date().toISOString().slice(0,10)}"></div><div class="form-field"><label for="rcAmount">Contribution amount ($)</label><input id="rcAmount" class="field-input" type="number" min="0.01" step="0.01" required placeholder="0.00"></div><div class="form-field full"><label for="linkTx">Same movement (optional)</label><select id="linkTx"><option value="">Standalone</option>${state.transactions.filter(t=>t.type!=='income').map(t=>`<option value="${escapeHtml(t.id)}">${t.date} ${escapeHtml(t.merchant)} ${money(t.amount)}</option>`).join('')}</select><label for="rcNotes">Notes (optional)</label><input id="rcNotes" class="field-input" maxlength="120" placeholder="e.g. Prior-year contribution"></div></div><p class="helper" style="margin-top:12px">Choose the tax year to which the contribution is designated. The deposit date may fall in a different calendar year. This is a personal record, not an IRS eligibility or limit calculation.</p>`,`<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-roth-contribution">Save contribution</button>`);
  }
  function saveRothContribution(){
    const accountId=$('#rcAccount').value, taxYear=Number($('#rcYear').value), date=$('#rcDate').value, amount=number($('#rcAmount').value);
    if(!rothAccounts().some(a=>a.id===accountId)||!Number.isInteger(taxYear)||!validDate(date)||!cash(amount)||taxYear<1900||taxYear>2100||!date||amount<=0){toast('Check the Roth account, tax year, date, and amount.');return;}
    const txId=$('#linkTx').value
    if(!txId&&state.transactions.some(t=>t.date===date&&Math.abs(t.amount)===amount&&t.type!=='income')&&!confirm('Possible matching transaction. Count as a separate movement?'))return
    if(txId&&(!state.transactions.some(t=>t.id===txId&&t.date===date&&Math.abs(t.amount)===amount&&t.type!=='income')||state.investments.contributions.some(c=>c.txId===txId)))return alert('Select an unused matching date and amount.')
    state.investments.contributions.push({txId,id:id(),accountId,taxYear,date,amount,notes:$('#rcNotes').value.trim()});
    saveState();closeModal();investmentTab='contributions';renderInvestments();toast('Roth contribution recorded');
  }
  function openInvestmentSnapshotModal(){
    const currentValue=investmentMarketValue();
    showModal('Add portfolio valuation',`<div class="form-grid"><div class="form-field"><label for="isDate">Valuation date</label><input id="isDate" class="field-input" type="date" value="${new Date().toISOString().slice(0,10)}"></div><div class="form-field"><label for="isValue">Total portfolio value ($)</label><input id="isValue" class="field-input" type="number" min="0" step="0.01" value="${currentValue.toFixed(2)}"></div><div class="form-field full"><label for="isFlow">Other external flow on this date ($)</label><input id="isFlow" class="field-input" type="number" step="0.01" value="0"><span class="helper">Other deposits are positive and withdrawals are negative. Roth contributions already logged in the contribution ledger are included automatically; do not enter them again here.</span></div><div class="form-field full"><label for="isNote">Notes</label><input id="isNote" class="field-input" maxlength="120" placeholder="e.g. Month-end account statements"></div></div><p class="helper" style="margin-top:12px">For a more precise time-weighted return, add a valuation on the date of each material external cash flow. If you only have monthly valuations, the displayed TWR is an approximation.</p>`,`<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-investment-snapshot">Save valuation</button>`);
  }
  function saveInvestmentSnapshot(){
    const date=$('#isDate').value, value=number($('#isValue').value), netFlow=number($('#isFlow').value);
    if(!validDate(date)||!['#isValue','#isFlow'].every(k=>$(k).value.trim()&&cash(Number($(k).value)))||value<0){toast('Enter a valid valuation date and value.');return;}
    const existing=state.investments.snapshots.find(x=>x.date===date);
    if(existing&&!confirm("Replace the existing valuation and its recorded flow?"))return;if(!prepareFlows())return
    const flow=state.investments.flows.find(x=>x.date===date)
    if(flow&&flow.amount!==netFlow&&!confirm('Explicitly change dated flow from '+money(flow.amount)+' to '+money(netFlow)+'?'))return
    if(flow)flow.amount=netFlow;else if(netFlow)state.investments.flows.push({id:id(),date,amount:netFlow})
    const item={id:existing?.id||id(),date,value,netFlow,note:$('#isNote').value.trim()};
    if(existing) state.investments.snapshots=state.investments.snapshots.map(x=>x.id===existing.id?item:x); else state.investments.snapshots.push(item);
    saveState();closeModal();investmentTab='performance';renderInvestments();toast('Portfolio valuation saved');
  }
  function deleteInvestmentHolding(holdingId){if(!confirm('Delete this investment holding?'))return;state.investments.holdings=investmentHoldings().filter(h=>h.id!==holdingId);saveState();closeModal();investmentTab='holdings';renderInvestments();toast('Holding deleted');}
  function deleteRothContribution(contributionId){if(!confirm('Delete this contribution record?'))return;state.investments.contributions=state.investments.contributions.filter(c=>c.id!==contributionId);saveState();renderInvestments();toast('Contribution record deleted');}
  function deleteInvestmentSnapshot(snapshotId){if(!confirm('Delete this valuation checkpoint? The time-weighted return and dollar results will be recalculated.'))return;if(!prepareFlows())return;state.investments.snapshots=state.investments.snapshots.filter(x=>x.id!==snapshotId);saveState();renderInvestments();toast('Valuation checkpoint deleted');}
  function renderReports(){
    const monthSpent=totalSpent(),spent=spendingByCategory()
    const topCats=[...state.categories,{id:'?',name:'Uncategorized',color:'#a24848'}].map(c=>({...c,spent:spent[c.id]||0})).filter(c=>c.spent)
    const cats=topCats,total=monthSpent||1
    let acc=0
    const stops=topCats.map(c=>{const start=acc;acc+=c.spent/total*100;c.percent=(Math.round(acc*100)-Math.round(start*100))/100;return c.color+' '+start+'% '+acc+'%'}).join(',')
    const [y,m]=state.selectedMonth.split('-').map(Number)
    const bars=Array.from({length:6},(_,i)=>{const key=new Date(Date.UTC(y,m-6+i,1)).toISOString().slice(0,7);return {m:monthName(key),v:totalSpent(key)}})
    const peak=Math.max(.01,...bars.map(x=>x.v))
    $('#page-reports').innerHTML=`${pageHeader('Reports','Understand where your money is going.',`<button class="btn" data-action="export-csv">↓ Export transactions</button>`)}<div class="grid stat-grid">${statCard('MONTHLY SPENDING',money(monthSpent),'Tracked expenses this month','↘')}${statCard('BUDGET UTILIZATION',`${Math.round(totalAllocated()?monthSpent/totalAllocated()*100:0)}%`,'Of total category allocations','◫')}${statCard('CATEGORIES USED',String(cats.length),'Categories with transactions','▦')}${statCard('REMAINING PLAN',money(leftInPlan()),'Allocated budget less spending','◎',leftInPlan()>=0?'positive':'negative')}</div><div class="grid report-grid"><div class="card panel"><div class="panel-head"><div><div class="panel-title">Spending overview</div><div class="panel-sub">Six months of recorded outflows</div></div></div><div class="bar-chart">${bars.map((b,i)=>`<div class="bar-col"><div class="bar-value">${money(b.v)}</div><div class="bar ${i===5?'current':''}" style="height:${b.v/peak*145}px"></div><div class="bar-label">${b.m}</div></div>`).join('')}</div><p class="helper" style="margin-top:29px">Zero includes months without records.</p></div><div class="card panel"><div class="panel-head"><div><div class="panel-title">Spending by category</div><div class="panel-sub">All recorded outflows</div></div></div><div class="donut-wrap"><div class="donut" style="background:conic-gradient(${stops||'#e4e9ee 0 100%'})"><div class="donut-center"><strong>${money(monthSpent)}</strong><span>Spent</span></div></div></div><div class="legend">${topCats.map(c=>`<div class="legend-row"><span class="legend-left"><span class="legend-dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</span><strong>${money(c.spent)} · ${c.percent.toFixed(2)}%</strong></div>`).join('')||'<div class="empty-state">No categorized spending yet.</div>'}</div></div></div>`;
  }
  function renderPage(page){({overview:renderOverview,transactions:renderTransactions,budget:renderBudget,accounts:renderAccounts,investments:renderInvestments,reports:renderReports}[page]||renderOverview)();}
  function refreshCurrent(){renderPage(currentPage);}
  let opener
  function showModal(title,body,actions){
    opener=document.activeElement
    $$('.app-shell,.mobile-nav').forEach(x=>x.inert=true)
    $('#modalRoot').innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="modal-head"><h2 id="modalTitle">${title}</h2><button class="modal-close" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">${body}</div><div class="modal-actions">${actions}</div></div>`;nameControls();$('#modalRoot input:not([type=hidden]),#modalRoot select,#modalRoot button.modal-close')?.focus()}
  function closeModal(){ $('#modalRoot').innerHTML='';$$('.app-shell,.mobile-nav').forEach(x=>x.inert=false);if(opener?.isConnected)opener.focus();opener=null; }
  function transactionCategorySelectMarkup(type,selectedValue=''){
    if(type==='expense') return `<option value="">Select category</option>${state.categories.map(c=>`<option value="${escapeHtml(c.id)}" ${selectedValue===c.id?'selected':''}>${escapeHtml(c.name)}</option>`).join('')}`;
    if(type==='income') return `<option value="">Select category</option>${INCOME_CATEGORIES.map(label=>`<option value="${escapeHtml(label)}" ${selectedValue===label?'selected':''}>${escapeHtml(label)}</option>`).join('')}`;
    return `<option value="Transfer" selected>Transfer</option>`;
  }
  function openTransactionModal(transaction=null,defaultType='expense'){
    const t=transaction||{id:null,date:new Date().toISOString().slice(0,10),merchant:'',amount:'',accountId:state.accounts.find(a=>!a.archived)?.id||'',categoryId:'',categoryLabel:'',notes:'',type:defaultType};
    const selectedLabel=t.type==='income'?(t.categoryLabel||'Other Income'):t.type==='transfer'?'Transfer':(catById(t.categoryId)?.id||''); 
    const type=t.type||defaultType;
    showModal(transaction?'Edit transaction':'Add transaction',`<form id="transactionForm"><div class="form-grid"><div class="form-field full"><label>Transaction type</label><div class="type-toggle"><button type="button" data-set-type="expense" class="${type==='expense'?'selected':''}">Expense</button><button type="button" data-set-type="income" class="${type==='income'?'selected':''}">Income</button><button type="button" data-set-type="transfer" class="${type==='transfer'?'selected':''}">Transfer</button></div><input type="hidden" name="type" value="${escapeHtml(type)}"></div><div class="form-field full"><label for="txMerchant">Merchant / description</label><input class="field-input" id="txMerchant" name="merchant" required maxlength="90" placeholder="e.g. Grocery store" value="${escapeHtml(t.merchant)}"></div><div class="form-field"><label for="txAmount">Amount (USD)</label><input class="field-input" id="txAmount" name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" value="${t.amount!==''?Math.abs(number(t.amount)):''}"></div><div class="form-field"><label for="txDate">Date</label><input class="field-input" id="txDate" name="date" type="date" required value="${escapeHtml(t.date)}"></div><div class="form-field"><label for="txAccount">Account</label><select class="field-select" id="txAccount" name="accountId">${state.accounts.filter(a=>!a.archived||a.id===t.accountId).map(a=>`<option value="${escapeHtml(a.id)}" ${t.accountId===a.id?'selected':''}>${escapeHtml(a.name)}</option>`).join('')}</select></div><div class="form-field"><label for="txCategory">${type==='income'?'Income source':type==='transfer'?'Category':'Expense category'}</label><select class="field-select" id="txCategory" name="categorySelection" required>${transactionCategorySelectMarkup(type,selectedLabel)}</select></div><div class="form-field full"><label for="txNotes">Notes</label><textarea class="field-textarea" id="txNotes" name="notes" maxlength="500" placeholder="Optional details">${escapeHtml(t.notes||'')}</textarea></div></div><input type="hidden" name="id" value="${escapeHtml(t.id||'')}"></form>`,`${transaction?'<button class="btn" data-action="delete-current-transaction" data-id="'+escapeHtml(t.id)+'" style="margin-right:auto;color:#b6545b">Delete</button>':''}<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-transaction">Save transaction</button>`);
  }
  function incomeRowsMarkup(){
    return (state.incomeItems||[]).map(item=>`<div class="form-grid income-item-row" data-income-row="${escapeHtml(item.id)}" style="align-items:end;margin-bottom:10px"><div class="form-field"><label>Income name</label><input class="field-input" name="incomeName_${escapeHtml(item.id)}" maxlength="60" value="${escapeHtml(item.name)}" placeholder="e.g. ACORE"></div><div class="form-field"><label>Monthly take-home ($)</label><input class="field-input" name="incomeAmount_${escapeHtml(item.id)}" type="number" min="0" step="0.01" value="${number(item.amount)}" placeholder="0.00"></div><div class="form-field" style="flex:0 0 auto"><button type="button" class="btn" data-remove-income="${escapeHtml(item.id)}" aria-label="Remove income">Remove</button></div></div>`).join('');
  }
  function updateBudgetIncomePreview(){
    const list=$('#budgetIncomeItemsList');
    if(!list) return;
    if($$('input[type=number]',list).some(x=>!x.value||!x.validity.valid||!cash(Number(x.value))))return toast('Enter valid income amounts')
    const items=$$('[data-income-row]',list).map(row=>({
      name:row.querySelector('input[name^="incomeName_"]')?.value.trim()||'Untitled income',
      amount:Math.max(0,number(row.querySelector('input[name^="incomeAmount_"]')?.value))
    }));
    const monthlyIncome=items.reduce((sum,item)=>sum+Math.round(item.amount*100),0)/100;
    state.incomeItems=$$('[data-income-row]',list).map(row=>({
      id:row.dataset.incomeRow,
      name:row.querySelector('input[name^="incomeName_"]')?.value.trim()||'Untitled income',
      amount:Math.max(0,number(row.querySelector('input[name^="incomeAmount_"]')?.value))
    }));
    state.incomes[state.selectedMonth]=structuredClone(state.incomeItems);state.monthlyIncome=monthlyIncome;
    saveState();
    const allocated=totalAllocated();
    const diff=leftToAssign();
    const total=$('#budgetIncomeTotal'); if(total) total.textContent=money(monthlyIncome);
    const planned=$('#zeroPlannedIncome'); if(planned) planned.textContent=money(monthlyIncome);
    const itemList=$('#zeroIncomeItems');
    if(itemList) itemList.innerHTML=items.map(item=>`<div class="zero-detail"><span>${escapeHtml(item.name)}</span><strong>${money(item.amount)}</strong></div>`).join('');
    const difference=$('#zeroBudgetDifference');
    if(difference){difference.textContent=money(diff);difference.classList.toggle('positive',diff===0);difference.classList.toggle('negative',diff<0);}
    const helper=$('#zeroBudgetHelper');
    if(helper) helper.textContent=diff>0?'Income not yet assigned':diff<0?'More allocated than planned income':'Unassigned income — your plan balances';
    const progress=$('#zeroBudgetProgressFill');
    if(progress){progress.style.width=`${Math.max(0,Math.min(100,allocated/Math.max(monthlyIncome,1)*100))}%`;progress.style.background=diff===0?'#269c76':diff<0?'#c55e62':'#d4a24d';}
    const status=$('#zeroBudgetStatus');
    if(status){status.classList.toggle('warn',diff!==0);status.textContent=diff===0?'✓ Every dollar has a job. Your budget is balanced.':diff>0?`Assign the remaining ${money(diff)} to savings, goals, or another category.`:`Reduce allocations by ${money(Math.abs(diff))} to bring the plan back to zero.`;}
  }
  function openIncomeModal(){
    showModal('Manage monthly income',`<p class="helper" style="margin:0 0 14px">Add each recurring source of take-home income separately. Your planned monthly income is the sum of these items.</p><div id="incomeItemsList">${incomeRowsMarkup()}</div><button type="button" class="btn" data-action="add-income-item">＋ Add income source</button><div class="card" style="padding:12px;margin-top:14px"><div class="helper">Total planned monthly income</div><strong id="incomeModalTotal" style="font-size:22px">${money(state.monthlyIncome)}</strong></div><p class="helper" style="margin-top:10px">Use expected take-home income, not credit-card payments or transfers between your own accounts.</p>`,`<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-income">Save income sources</button>`);
  }
  function openCategoryModal(){showModal('Add budget category',`<div class="form-grid"><div class="form-field full"><label for="categoryNameInput">Category name</label><input class="field-input" id="categoryNameInput" maxlength="45" placeholder="e.g. Home maintenance"></div><div class="form-field"><label for="categoryGroupInput">Budget group</label><select class="field-select" id="categoryGroupInput"><option>Bills</option><option>Expenses</option><option>Savings</option><option>Investing</option></select></div><div class="form-field"><label for="categoryAmountInput">Monthly allocation</label><input class="field-input" id="categoryAmountInput" type="number" min="0" step="0.01" value="0"></div></div><p class="helper" style="margin-top:10px">Any new allocation increases the amount you need to assign. Adjust other categories or income to keep your plan at zero.</p>`,`<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-category">Add category</button>`);}
  function openConnectModal(){showModal('Connect a financial account',`<div class="confirm-box"><strong>Bank connections are not active in this prototype.</strong><br>This build is a working local prototype. To connect real credit cards and checking/savings accounts, the next phase needs a Plaid developer account plus a secure backend. Plaid's Link flow authorizes the institution connection; your server then exchanges the short-lived public token and stores the resulting access token securely. That token must never be placed in browser code.</div><div style="display:grid;gap:10px;margin-top:15px"><div class="form-field"><label>Planned connection flow</label><div class="helper">1. Authorize an institution using Plaid Link.<br>2. Exchange the public token on the server.<br>3. Store the encrypted access token server-side.<br>4. Sync transactions and preserve your custom edits.</div></div></div>`,`<button class="btn" data-action="close-modal">Close</button><button class="btn btn-primary" data-action="go-accounts">Got it</button>`);}
  function openAccountModal(accountId){const a=acctById(accountId);if(!a)return;showModal('Edit account details',`<div class="form-grid"><div class="form-field full"><label for="accountNameInput">Account name</label><input class="field-input" id="accountNameInput" value="${escapeHtml(a.name)}"></div><div class="form-field"><label for="accountInstitutionInput">Institution</label><input class="field-input" id="accountInstitutionInput" value="${escapeHtml(a.institution)}"></div><div class="form-field"><label for="accountBalanceInput">Sample balance</label><input class="field-input" id="accountBalanceInput" type="number" step="0.01" value="${number(a.balance)}"></div></div><p class="helper" style="margin-top:10px">These are manually editable sample values. They are not synced to your financial institution.</p><input type="hidden" id="accountIdInput" value="${escapeHtml(a.id)}">`,`<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="save-account">Save details</button>`);}
  function saveAccount(){const acc=acctById($('#accountIdInput')?.value);if(acc){const field=$('#accountBalanceInput');if(!field.value.trim()||!cash(Number(field.value))){field.setCustomValidity('Enter a signed balance with at most two decimals.');field.reportValidity();field.oninput=()=>field.setCustomValidity('');return}acc.name=$('#accountNameInput').value.trim()||acc.name;acc.institution=$('#accountInstitutionInput').value.trim()||acc.institution;acc.balance=number($('#accountBalanceInput').value);saveState();closeModal();refreshCurrent();toast('Account details updated');}}
  function saveTransaction(){const form=$('#transactionForm');if(!form)return;const data=Object.fromEntries(new FormData(form).entries());const amount=Number(data.amount),prior=state.transactions.find(t=>t.id===data.id)
    if(!form.reportValidity()||!cash(amount)||amount<=0||!validDate(data.date)||!acctById(data.accountId)||acctById(data.accountId).archived&&prior?.accountId!==data.accountId||!['expense','transfer','income'].includes(data.type)||data.type==='expense'&&!catById(data.categorySelection)||data.type==='income'&&!INCOME_CATEGORIES.includes(data.categorySelection))return alert('Check account, category, date and positive amount in cents.')
    if(state.investments.contributions.some(c=>data.id&&c.txId===data.id&&(c.amount!==amount||c.date!==data.date||data.type==='income')))return alert('Remove the linked contribution before changing this movement.')
    if(!data.merchant.trim()||amount<=0||!data.date){toast('Please complete the required fields.');return;}if(data.type!=='transfer'&&!data.categorySelection){toast('Please select a category before saving this transaction.');$('#txCategory')?.focus();return;}const categoryId=data.type==='expense'?data.categorySelection:null;const label=data.type==='income'?data.categorySelection:data.type==='transfer'?'Transfer':'';const tx={id:data.id||id(),date:data.date,merchant:data.merchant.trim(),amount:data.type==='income'||data.type==='transfer'?amount:-amount,accountId:data.accountId,categoryId,categoryLabel:label,notes:data.notes.trim(),type:data.type,source:data.id?(state.transactions.find(t=>t.id===data.id)?.source||'manual'):'manual',status:'Posted'};const index=state.transactions.findIndex(t=>t.id===tx.id);if(index>=0)state.transactions[index]={...state.transactions[index],...tx};else state.transactions.push(tx);saveState();closeModal();refreshCurrent();toast(index>=0?'Transaction updated':'Transaction added');}
  function saveCategory(){const name=$('#categoryNameInput')?.value.trim();if(!name){toast('Enter a category name.');return;}if(state.categories.some(c=>c.name.toLowerCase()===name.toLowerCase())){toast('That category already exists.');return;}if(!$('#categoryAmountInput').value||!$('#categoryAmountInput').reportValidity()||!cash(Number($('#categoryAmountInput').value)))return alert('Check amount');const category={id:id(),name,allocated:Math.max(0,number($('#categoryAmountInput').value)),group:$('#categoryGroupInput').value,color:COLORS[state.categories.length%COLORS.length]};state.categories.push(category);state.monthBudgets[state.selectedMonth][category.id]=category.allocated;saveState();closeModal();refreshCurrent();toast('Category added');}
  function deleteTransaction(transactionId){if(state.investments.contributions.some(c=>c.txId===transactionId))return alert('Remove linked contribution first.');const t=state.transactions.find(x=>x.id===transactionId);if(!t)return;if(!confirm(`Delete the transaction “${t.merchant}”?`))return;state.transactions=state.transactions.filter(x=>x.id!==transactionId);saveState();closeModal();refreshCurrent();toast('Transaction deleted');}
  function deleteCategory(categoryId){const c=catById(categoryId);if(!c)return;const affected=state.transactions.some(t=>t.categoryId===categoryId);const warning=affected?'There are transactions that will become uncategorized':`Delete “${c.name}”?`;if(!confirm(warning+'\nArchive across all months? Saved plans retain previous amounts in backup. Reports show these expenses as uncategorized.'))return;state.categories=state.categories.filter(x=>x.id!==categoryId);(state.archivedCategories??=[]).push({...c,removedMonth:state.selectedMonth});transactionFilter.category='all';state.transactions=state.transactions.map(t=>t.categoryId===categoryId?{...t,previousCategoryId:t.categoryId,categoryId:null,categoryLabel:''}:t);saveState();refreshCurrent();toast('Category deleted');}
  function deleteAccount(accountId){const a=acctById(accountId);if(!a)return;if(!confirm(`Remove “${a.name}”? Transactions will retain their history but keep the archived account.`))return;a.archived=true;a.status='Archived';transactionFilter.account='all';saveState();refreshCurrent();toast('Account archived');}
  function exportBlob(filename,content,type){const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);}
  function exportJSON(){exportBlob(`ledgerline-backup-${state.selectedMonth}.json`,JSON.stringify(state,null,2),'application/json');toast('Backup exported');}
  function csvCell(v){
    if(typeof v==='number')return String(v)
    let s=String(v??'')
    if(/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s
    return '"'+s.replaceAll('"','""')+'"'
  }
  function exportCSV(){
    const rows=[['date','merchant','amount','type','account','category','notes','accountId','categoryId','id'],...state.transactions.map(t=>[t.date,t.merchant,t.amount,t.type,accountName(t.accountId),transactionCategoryName(t),t.notes,t.accountId,t.categoryId,t.id])]
    exportBlob('ledgerline-all.csv',rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv')
  }
  function parseCSV(text){
    let rows=[],row=[],v='',quoted=false,end=false
    const need=(ok,msg)=>{if(!ok)throw Error('Row '+(rows.length+1)+' '+msg)}
    for(let j=0;j<=text.length;j++){
      let ch=text[j]??'\n'
      if(quoted){
        if(ch!=='"')v+=ch
        else if(text[j+1]==='"'){v+='"';j++}
        else{quoted=false;end=true}
      }else if(ch===','||ch==='\n'||ch==='\r'){
        row.push(v);v='';end=false
        if(ch!==','){if(row.some(x=>x.trim()))rows.push(row);row=[]}
      }else if(ch==='"'){need(!v&&!end,'unexpected quote');quoted=true}
      else{need(!end,'text after quote');v+=ch}
    }
    need(!quoted&&rows.length>1,'missing data or incomplete quote')
    const h=rows.shift().map(k=>k.trim().toLowerCase().replace(/[^a-z0-9]/g,'')).map(k=>({transactiondate:'date',description:'merchant',payee:'merchant',name:'merchant',transactionamount:'amount',accountname:'account',budgetcategory:'category',transactiontype:'type',memo:'notes'})[k]||k)
    need(new Set(h).size===h.length&&['date','merchant','amount','account'].every(k=>h.includes(k)),'check headers')
    const key=t=>JSON.stringify([t.date,t.accountId,t.merchant.trim(),t.amount,t.type])
    const seen=new Set(state.transactions.map(key)),used=new Set(state.transactions.map(t=>t.id))
    let added=[],duplicates=0
    rows.forEach((r,index)=>{
      const x=Object.fromEntries(h.map((k,i)=>[k,r[i]?.trim()]))
      const check=(ok,msg)=>{if(!ok)throw Error('Row '+(index+2)+' '+msg)}
      const date=x.date?.replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,(_,m,d,y)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'))
      const amount=Number(x.amount),type=x.type?.toLowerCase()||(amount<0?'expense':'income')
      check(r.length===h.length&&validDate(date)&&x.merchant&&/^-?\d+(\.\d{1,2})?$/.test(x.amount)&&cash(amount)&&amount,'invalid date, amount or columns')
      check(['income','expense','transfer'].includes(type)&&(type==='transfer'||(type==='expense')===(amount<0)),'check signed type')
      const accounts=state.accounts.filter(a=>!a.archived&&(x.accountid?a.id===x.accountid:a.name.toLowerCase()===x.account?.toLowerCase()))
      check(accounts.length===1,'use a unique active account name or ID')
      const categories=state.categories.filter(c=>x.categoryid?c.id===x.categoryid:c.name.toLowerCase()===x.category?.toLowerCase())
      if(type==='expense'&&(x.categoryid||x.category&&x.category!=='Uncategorized'))check(categories.length===1,'choose an exact budget category or ID')
      const t={date,amount,type,id:x.id||id(),merchant:x.merchant,accountId:accounts[0].id,categoryId:type==='expense'?categories[0]?.id||null:null,categoryLabel:type==='income'?x.category||'Other Income':'',notes:x.notes||'',source:'csv'}
      if(seen.has(key(t))||used.has(t.id)){duplicates++;return}
      seen.add(key(t));used.add(t.id);added.push(t)
    })
    validate({...structuredClone(state),transactions:state.transactions.concat(added)})
    return {added,duplicates}
  }
  async function importCSV(file){
    const g=epoch
    try{
      const text=await file.text();if(g!==epoch||!ready)return
      const {added,duplicates}=parseCSV(text)
      if(!confirm('Import '+added.length+' rows? '+duplicates+' possible duplicates skipped.\n'+added.slice(0,10).map(t=>[t.date,t.merchant,money(t.amount),accountName(t.accountId),transactionCategoryName(t)].join(' · ')).join('\n'))||!added.length)return
      state.transactions.push(...added);saveState();navigate('transactions');toast(added.length+' imported')
    }catch(e){alert(e.message)}
  }
  async function importJSON(file){
    const g=epoch
    try{const next=validate(JSON.parse(await file.text()))
      if(g!==epoch||!ready||!confirm('Replace this budget including synced data? A rollback copy will download first.'))return
      exportJSON();state=next;resetView();saveState()
    }catch(e){alert('Restore cancelled. '+e.message)}
  }
  function resetDemo(){if(cloudUser)return alert("Sign out before resetting the demo.");if(!confirm('Reset the app to its original sample data? This replaces local changes. Export a backup first if you want to keep them.'))return;state=initialState();ensureMonthBudget();saveState();transactionFilter={query:'',category:'all',account:'all',type:'all'};navigate('overview');toast('Demo data restored');}

  document.addEventListener('click',e=>{
    if(e.target.id==='modalRoot'){closeModal();return;}
    const monthShift=e.target.closest('[data-month-shift]');if(monthShift){const [y,m]=state.selectedMonth.split('-').map(Number);const d=new Date(y,m-1+Number(monthShift.dataset.monthShift),1);state.selectedMonth=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;ensureMonthBudget();refreshCurrent();return;}
    const pageBtn=e.target.closest('[data-page]');if(pageBtn){navigate(pageBtn.dataset.page);return;}
    const editTx=e.target.closest('[data-edit-transaction]');if(editTx){const t=state.transactions.find(x=>x.id===editTx.dataset.editTransaction);if(t)openTransactionModal(t);return;}
    const action=e.target.closest('[data-action]');if(action){const a=action.dataset.action;switch(a){case'manual':{const name=prompt('Manual account name')?.trim();if(name){state.accounts.push({id:id(),name,institution:'Manual',type:'Manual',balance:0,kind:'cash',status:'Manual'});saveState();renderAccounts()}}break;case'create-plan':createPlan();break;case'clear-filters':transactionFilter={query:'',account:'all',type:'all',category:'all'};renderTransactions();break;case'open-transaction':openTransactionModal(null,action.dataset.type||'expense');break;case'close-modal':closeModal();break;case'save-transaction':saveTransaction();break;case'edit-income':openIncomeModal();break;case'add-budget-income-item':{const list=$('#budgetIncomeItemsList');if(list){const newId=id();list.insertAdjacentHTML('beforeend',`<div class="form-grid income-item-row" data-income-row="${escapeHtml(newId)}" style="align-items:end;margin-bottom:10px"><div class="form-field"><label>Income name</label><input class="field-input" name="incomeName_${escapeHtml(newId)}" maxlength="60" placeholder="e.g. Other income"></div><div class="form-field"><label>Monthly take-home ($)</label><input class="field-input" name="incomeAmount_${escapeHtml(newId)}" type="number" min="0" step="0.01" value="0"></div><div class="form-field"><button type="button" class="btn" data-remove-income="${escapeHtml(newId)}">Remove</button></div></div>`);updateBudgetIncomePreview();}}break;case'add-income-item':{const list=$('#incomeItemsList');if(list){const newId=id();list.insertAdjacentHTML('beforeend',`<div class="form-grid income-item-row" data-income-row="${escapeHtml(newId)}" style="align-items:end;margin-bottom:10px"><div class="form-field"><label>Income name</label><input class="field-input" name="incomeName_${escapeHtml(newId)}" maxlength="60" placeholder="e.g. Other income"></div><div class="form-field"><label>Monthly take-home ($)</label><input class="field-input" name="incomeAmount_${escapeHtml(newId)}" type="number" min="0" step="0.01" value="0"></div><div class="form-field"><button type="button" class="btn" data-remove-income="${escapeHtml(newId)}">Remove</button></div></div>`);}}break;case'save-income':{const rows=$$('[data-income-row]');const items=rows.map(row=>({id:row.dataset.incomeRow,name:row.querySelector('input[name^="incomeName_"]')?.value.trim()||'Other income',amount:Math.max(0,number(row.querySelector('input[name^="incomeAmount_"]')?.value))}));state.incomeItems=items;state.monthlyIncome=items.reduce((sum,item)=>sum+item.amount,0);saveState();closeModal();refreshCurrent();toast('Income sources updated');}break;case'add-category':openCategoryModal();break;case'save-category':saveCategory();break;case'connect-account':openConnectModal();break;case'cloud-signout':cloudSignOut();break;case'retry':closeModal();if(ready)flush();else if(dirty)alert('Export the draft and select Reload cloud to resolve the conflict.');else switchUser(cloudUser,false,true);break;case'reload':if(confirm('Discard local draft and reload cloud?'))switchUser(cloudUser,true);break;case'cloud-signup':console.log('SIGNUP CLICK DETECTED');cloudAuth('signup').catch(()=>alert('Authentication failed'));break;case'cloud-signin':console.log('SIGN IN CLICK DETECTED');cloudAuth('signin').catch(()=>alert('Authentication failed'));break;
    case'add-investment-holding':openInvestmentHoldingModal();break;case'save-investment-holding':saveInvestmentHolding();break;case'delete-investment-holding':deleteInvestmentHolding(action.dataset.id);break;case'add-roth-contribution':openRothContributionModal();break;case'save-roth-contribution':saveRothContribution();break;case'add-investment-snapshot':openInvestmentSnapshotModal();break;case'save-investment-snapshot':saveInvestmentSnapshot();break;case'go-accounts':closeModal();navigate('accounts');break;case'import-csv':$('#csvInput').click();break;case'export-csv':exportCSV();break;case'edit-account':break;case'save-account':saveAccount();break;case'delete-current-transaction':deleteTransaction(action.dataset.id);break;case'export-json':exportJSON();break;case'import-json':$('#jsonInput').click();break;case'reset-demo':resetDemo();break;}return;}
    const investTab=e.target.closest('[data-investment-tab]');if(investTab){investmentTab=investTab.dataset.investmentTab;renderInvestments();return;}
    const investAccount=e.target.closest('[data-investment-account-filter]');if(investAccount){investmentAccountFilter=investAccount.dataset.investmentAccountFilter;investmentTab='holdings';renderInvestments();return;}
    const editHolding=e.target.closest('[data-edit-investment-holding]');if(editHolding){const h=investmentHoldings().find(x=>x.id===editHolding.dataset.editInvestmentHolding);if(h)openInvestmentHoldingModal(h);return;}
    const delContribution=e.target.closest('[data-delete-contribution]');if(delContribution){deleteRothContribution(delContribution.dataset.deleteContribution);return;}
    const delSnapshot=e.target.closest('[data-delete-snapshot]');if(delSnapshot){deleteInvestmentSnapshot(delSnapshot.dataset.deleteSnapshot);return;}
    const editAccount=e.target.closest('[data-edit-account]');if(editAccount){openAccountModal(editAccount.dataset.editAccount);return;}
    const delAccount=e.target.closest('[data-delete-account]');if(delAccount){deleteAccount(delAccount.dataset.deleteAccount);return;}
    const delCat=e.target.closest('[data-delete-category]');if(delCat){deleteCategory(delCat.dataset.deleteCategory);return;}
    const removeIncome=e.target.closest('[data-remove-income]');if(removeIncome){const row=removeIncome.closest('[data-income-row]');const inBudget=!!row?.closest('#budgetIncomeItemsList');row?.remove();if(inBudget)updateBudgetIncomePreview();else{const rows=$$('[data-income-row]','#incomeItemsList');const total=rows.reduce((sum,item)=>sum+Math.max(0,number(item.querySelector('input[name^="incomeAmount_"]')?.value)),0);const out=$('#incomeModalTotal');if(out)out.textContent=money(total);}return;}
    const typeBtn=e.target.closest('[data-set-type]');if(typeBtn){const form=$('#transactionForm');const nextType=typeBtn.dataset.setType;const currentLabel=form.querySelector('[name="categorySelection"]')?.value||'';form.querySelector('[name="type"]').value=nextType;$$('[data-set-type]',form).forEach(b=>b.classList.toggle('selected',b===typeBtn));const select=form.querySelector('#txCategory');if(select){select.innerHTML=transactionCategorySelectMarkup(nextType,nextType==='expense'?(state.categories.some(c=>c.id===currentLabel)?currentLabel:''):categoryOptionsForType(nextType).includes(currentLabel)?currentLabel:'');const label=form.querySelector('label[for="txCategory"]');if(label)label.textContent=nextType==='income'?'Income source':nextType==='transfer'?'Category':'Expense category';}return;}
  });
  document.addEventListener('input',e=>{const row=e.target.closest('[data-income-row]');if(row){if(row.closest('#budgetIncomeItemsList'))updateBudgetIncomePreview();else{const rows=$$('[data-income-row]','#incomeItemsList');const total=rows.reduce((sum,item)=>sum+Math.max(0,number(item.querySelector('input[name^="incomeAmount_"]')?.value)),0);const out=$('#incomeModalTotal');if(out)out.textContent=money(total);}}});
  document.addEventListener('change',e=>{
    const budgetInput=e.target.closest('[data-budget-input]');if(budgetInput){const c=catById(budgetInput.dataset.budgetInput);if(c){if(!budgetInput.value||!budgetInput.validity.valid||!cash(Number(budgetInput.value)))return renderBudget();const amount=Number(budgetInput.value);state.monthBudgets[state.selectedMonth][c.id]=amount;c.allocated=amount;saveState();renderBudget();toast('Allocation saved for '+monthName(state.selectedMonth));}return;}
    if(e.target.id==='investmentAccountFilter'){investmentAccountFilter=e.target.value;renderInvestmentHoldings();}
    if(e.target.id==='contributionYearFilter'){window.ledgerlineSelectedTaxYear=Number(e.target.value);renderRothContributions();}
    if(e.target.id==='categoryFilter'){transactionFilter.category=e.target.value;renderTransactions();}
    if(e.target.id==='accountFilter'){transactionFilter.account=e.target.value;renderTransactions();}
    if(e.target.id==='typeFilter'){transactionFilter.type=e.target.value;renderTransactions();}
  });
  document.addEventListener('input',e=>{if(e.target.id==='txSearch'){transactionFilter.query=e.target.value;const pos=e.target.selectionStart;renderTransactions();const input=$('#txSearch');input.focus();input.setSelectionRange(pos,pos);}});
  $('#exportTop').addEventListener('click',exportJSON);
  $('#authButton').addEventListener('click',openAuthModal);
  if(supabase)supabase.auth.onAuthStateChange((event,session)=>{switchUser(session?.user||null)})
  $('#mobileMenu').addEventListener('click',()=>$('#sidebar').classList.toggle('mobile-open'));
  document.addEventListener('click',e=>{if(window.matchMedia('(max-width: 760px)').matches && $('#sidebar').classList.contains('mobile-open') && !e.target.closest('#sidebar') && !e.target.closest('#mobileMenu')) $('#sidebar').classList.remove('mobile-open');});
  $('#dismissNotice').addEventListener('click',()=>{$('#demoNotice').classList.add('hidden');hideNotice=true;});
  $('#csvInput').addEventListener('change',e=>{if(e.target.files[0])importCSV(e.target.files[0]);e.target.value='';});
  $('#jsonInput').addEventListener('change',e=>{if(e.target.files[0])importJSON(e.target.files[0]);e.target.value='';});
  function nameControls(){
    const names={txSearch:'Search transactions',categoryFilter:'Filter category',accountFilter:'Filter account',typeFilter:'Filter type',investmentAccountFilter:'Investment account',contributionYearFilter:'Contribution tax year',csvInput:'CSV import',jsonInput:'Backup import'}
    for(const [key,v] of Object.entries(names))$('#'+key)?.setAttribute('aria-label',v)
    $$('[data-income-row]').forEach((r,j)=>{
      $$('input',r).forEach((x,k)=>{x.id='income-'+j+'-'+k;const l=$$('label',r)[k];if(l)l.htmlFor=x.id;x.setAttribute('aria-label',(k?'Monthly amount':'Income name')+' '+(j+1))})
      $('[data-remove-income]',r)?.setAttribute('aria-label','Remove income '+(j+1))
    })
    $$('.row-action,[data-delete-category],[data-edit-account],[data-delete-account]').forEach(x=>{
      x.dataset.purpose??=x.getAttribute('aria-label')||x.title||x.textContent
      const r=x.closest('tr,.budget-line,.contribution-row,.account-card')
      x.setAttribute('aria-label',x.dataset.purpose+' '+(r?.innerText||'').slice(0,100))
    })
    $$('.nav-item,.mobile-nav-item').forEach(x=>x.dataset.page===currentPage?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'))
    $$('[data-set-type],[data-investment-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.classList.contains('selected')||x.classList.contains('active'))))
  }
  new MutationObserver(nameControls).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
  document.addEventListener('keydown',e=>{
    if(e.key!=='Tab'||!$('#modalRoot .modal'))return
    const f=$$('#modalRoot :is(button,input,select,textarea,a[href]):not(:disabled):not([type=hidden])')
    if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}
  })
  // Keyboard convenience: Escape closes open dialogs.
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();if(!$('#modalRoot .modal')&&ready&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='n'){e.preventDefault();openTransactionModal();}});
  // Initial render and offline app-shell registration.
  renderOverview();
  if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline cache not registered',err));
})();
