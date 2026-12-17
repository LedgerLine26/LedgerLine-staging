const validDate=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
const cash=v=>Number.isFinite(v)&&Math.abs(v)<1e12&&Number(v.toFixed(2))===v
function validate(s){
 const check=(ok,msg)=>{if(!ok)throw Error('Invalid '+msg)}
 const month=m=>typeof m==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m)
 function inspect(o){
  if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){
   check(!['__proto__','prototype','constructor'].includes(k),'key')
   if(k==='color')check(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v),'color')
   if(k==='date')check(validDate(v),'date')
   if(['amount','balance','allocated','value','netFlow','monthlyIncome'].includes(k))check(cash(v),k)
   if(['price','quantity','taxYear'].includes(k))check(Number.isFinite(v),k)
   if(['name','institution','merchant','symbol','group','type','notes','note','assetClass','categoryLabel'].includes(k))check(typeof v==='string',k)
   inspect(v)
  }
 }
 inspect(s);check([1,2].includes(s.version)&&month(s.selectedMonth),'version or month')
 function ids(rows,ok){
  check(Array.isArray(rows),'list');let set=new Set()
  for(let x of rows){check(typeof x.id==='string'&&/^[\w-]+$/.test(x.id)&&!Object.hasOwn(Object.prototype,x.id)&&!set.has(x.id)&&ok(x),'record '+x.id);set.add(x.id)}
  return set
 }
 const named=x=>typeof x.name==='string'&&x.name.trim()
 const account=x=>named(x)&&typeof x.institution==='string'
 let a=ids(s.accounts,account),c=ids(s.categories,x=>named(x)&&cash(x.allocated)&&x.allocated>=0)
 s.archivedCategories??=[];for(let k of ids(s.archivedCategories,named)){check(!c.has(k),'archive');c.add(k)}
 let tx=ids(s.transactions,x=>validDate(x.date)&&cash(x.amount)&&x.amount!==0&&a.has(x.accountId)&&(!x.categoryId||c.has(x.categoryId))&&['expense','income','transfer'].includes(x.type)&&typeof x.merchant==='string')
 if(!s.incomeItems&&s.version===1&&cash(s.monthlyIncome))s.incomeItems=[{id:'income-primary',name:'Primary income',amount:s.monthlyIncome}]
 const income=x=>named(x)&&cash(x.amount)&&x.amount>=0
 ids(s.incomeItems,income);s.incomes??={};s.monthBudgets??={}
 for(const obj of [s.incomes,s.monthBudgets])check(obj&&typeof obj==='object'&&!Array.isArray(obj),'plan')
 for(const [m,l] of Object.entries(s.incomes)){check(month(m),'month');ids(l,income)}
 for(const [m,l] of Object.entries(s.monthBudgets))check(month(m)&&l&&typeof l==='object'&&!Array.isArray(l)&&Object.entries(l).every(([k,v])=>c.has(k)&&cash(v)&&v>=0),'allocation')
 if(s.version===1)s.investments??={}
 const i=s.investments
 if(s.version===1)for(const k of ['accounts','holdings','contributions','snapshots'])i[k]??=[]
 let ia=ids(i.accounts,account),linked=new Set()
 ids(i.holdings,x=>ia.has(x.accountId)&&named(x)&&typeof x.symbol==='string'&&x.quantity>=0&&x.price>=0&&(x.costBasis==null||cash(x.costBasis)&&x.costBasis>=0))
 ids(i.contributions,x=>validDate(x.date)&&Number.isInteger(x.taxYear)&&cash(x.amount)&&x.amount>0&&i.accounts.some(y=>y.id===x.accountId&&y.type==='Roth IRA')&&(!x.txId||(!linked.has(x.txId)&&linked.add(x.txId)&&s.transactions.some(t=>t.id===x.txId&&t.date===x.date&&Math.abs(t.amount)===x.amount&&t.type!=='income'))))
 let dates=new Set()
 ids(i.snapshots,x=>validDate(x.date)&&!dates.has(x.date)&&dates.add(x.date)&&cash(x.value)&&x.value>=0&&cash(x.netFlow))
 if(i.flows)ids(i.flows,x=>validDate(x.date)&&cash(x.amount))
 check(!i.flows||Array.isArray(i.flows),'flows');s.version=2;return s
}
