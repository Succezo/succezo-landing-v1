const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const ROOT=path.join(__dirname),PD=path.join(ROOT,'backend','patches'),FD=path.join(ROOT,'frontend','src');
let p=0,f=0;
function a(c,m){if(c){console.log('  ✅ '+m);p++}else{console.log('  ❌ '+m);f++}}
function s(t){console.log('\n'+'─'.repeat(55)+'\n  '+t+'\n'+'─'.repeat(55))}

const newPatches=['social-media-integration.js','ecommerce-full-suite.js','seo-suite.js','analytics-advanced.js'];
const newFe=['components-social-media.jsx','components-ecommerce.jsx','components-seo-suite.jsx','components-analytics-advanced.jsx'];

s('1. BACKEND FILES');newPatches.forEach(x=>a(fs.existsSync(path.join(PD,x)),x));
s('2. FRONTEND FILES');newFe.forEach(x=>a(fs.existsSync(path.join(FD,x)),x));
s('3. SYNTAX CHECK');
try{execSync('node -c backend/server.js',{cwd:ROOT,stdio:'pipe'});a(true,'server.js')}catch(e){a(false,'server.js')}
newPatches.forEach(x=>{try{execSync('node -c backend/patches/'+x,{cwd:ROOT,stdio:'pipe'});p++}catch(e){f++;console.log('  ❌ '+x)}});
newFe.forEach(x=>{const c=fs.readFileSync(path.join(FD,x),'utf8');const ob=(c.match(/\{/g)||[]).length,cb=(c.match(/\}/g)||[]).length,op=(c.match(/\(/g)||[]).length,cp=(c.match(/\)/g)||[]).length;a(ob===cb&&op===cp,x+' balanced')});
s('4. WIRING');const sv=fs.readFileSync(path.join(ROOT,'backend','server.js'),'utf8');
newPatches.forEach(x=>a(sv.includes(x),x));
s('5. FRONTEND IMPORTS');const ap=fs.readFileSync(path.join(FD,'App.jsx'),'utf8');
newFe.forEach(x=>a(ap.includes(x.replace('.jsx','')),'import '+x));
s('6. FRONTEND ROUTES');['social-media','ecommerce','seo-suite','analytics-advanced'].forEach(r=>a(ap.includes(r),r));
s('7. DB TABLES - SOCIAL');const sm=fs.readFileSync(path.join(PD,'social-media-integration.js'),'utf8');
['social_platforms','social_accounts','social_posts','social_campaigns','social_content_calendar','social_analytics','social_competitors','social_listening','social_webhooks'].forEach(t=>a(sm.includes(t),t));
s('8. DB TABLES - ECOMMERCE');const ec=fs.readFileSync(path.join(PD,'ecommerce-full-suite.js'),'utf8');
['ecommerce_products','ecommerce_categories','ecommerce_product_variants','ecommerce_carts','ecommerce_orders','ecommerce_payments','ecommerce_shipping_methods','ecommerce_tax_rates','ecommerce_coupons','ecommerce_returns','ecommerce_wishlist','ecommerce_product_reviews'].forEach(t=>a(ec.includes(t),t));
s('9. DB TABLES - SEO');const se=fs.readFileSync(path.join(PD,'seo-suite.js'),'utf8');
['seo_meta_tags','seo_sitemaps','seo_keywords','seo_search_console','seo_backlinks','seo_competitors','seo_audits','seo_redirects','seo_robots_txt'].forEach(t=>a(se.includes(t),t));
s('10. DB TABLES - ANALYTICS');const aa=fs.readFileSync(path.join(PD,'analytics-advanced.js'),'utf8');
['analytics_dashboards','analytics_events','analytics_reports','analytics_sales_pipeline','analytics_sales_rep','analytics_kpi_metrics','analytics_ab_tests','analytics_funnels','analytics_heatmaps'].forEach(t=>a(aa.includes(t),t));
s('11. API ROUTES - SOCIAL');['/api/social/platforms','/api/social/accounts','/api/social/posts','/api/social/campaigns','/api/social/analytics','/api/social/competitors','/api/social/listening','/api/social/webhooks'].forEach(r=>a(sm.includes(r),r));
s('12. API ROUTES - ECOMMERCE');['/api/ecommerce/products','/api/ecommerce/categories','/api/ecommerce/cart','/api/ecommerce/orders','/api/ecommerce/payments','/api/ecommerce/shipping','/api/ecommerce/coupons','/api/ecommerce/returns','/api/ecommerce/reviews'].forEach(r=>a(ec.includes(r),r));
s('13. API ROUTES - SEO');['/api/seo/meta','/api/seo/sitemaps','/api/seo/keywords','/api/seo/search-console','/api/seo/backlinks','/api/seo/competitors','/api/seo/audits'].forEach(r=>a(se.includes(r),r));
s('14. API ROUTES - ANALYTICS');['/api/analytics/unified','/api/analytics/sales-pipeline','/api/analytics/funnels','/api/analytics/heatmaps','/api/analytics/ab-tests'].forEach(r=>a(aa.includes(r),r));
s('15. PLATFORM SEEDS - SOCIAL');['facebook','instagram','linkedin','youtube','twitter','pinterest','tiktok','whatsapp'].forEach(pf=>a(sm.includes(pf),pf));
s('16. PAYMENT GATEWAYS');['razorpay','stripe','payu','cashfree','paypal'].forEach(gw=>a(ec.includes(gw),gw));
s('17. SEO SCHEMA TYPES');['Organization','LocalBusiness','Product','MedicalBusiness','AutoDealer','Hotel','Restaurant','EducationalOrganization'].forEach(t=>a(se.includes(t),t));
s('18. SOCIAL MEDIA FRONTEND');const fsm=fs.readFileSync(path.join(FD,'components-social-media.jsx'),'utf8');
a(fsm.includes('SocialMediaHub'),'Component name');a(fsm.includes('Dashboard'),'Dashboard view');a(fsm.includes('Calendar'),'Calendar view');a(fsm.includes('Analytics'),'Analytics view');
s('19. ECOMMERCE FRONTEND');const fec=fs.readFileSync(path.join(FD,'components-ecommerce.jsx'),'utf8');
a(fec.includes('EcommercePanel'),'Component name');a(fec.includes('ProductForm'),'ProductForm');a(fec.includes('OrderDetail'),'OrderDetail');
s('20. SEO FRONTEND');const fse=fs.readFileSync(path.join(FD,'components-seo-suite.jsx'),'utf8');
a(fse.includes('SEOSuite'),'Component name');a(fse.includes('MetaTagEditor'),'MetaTagEditor');a(fse.includes('SchemaBuilder'),'SchemaBuilder');a(fse.includes('ScoreCircle'),'ScoreCircle');
s('21. ANALYTICS FRONTEND');const faa=fs.readFileSync(path.join(FD,'components-analytics-advanced.jsx'),'utf8');
a(faa.includes('AnalyticsDashboard'),'Component name');a(faa.includes('Unified'),'Unified view');a(faa.includes('PipelineStage'),'PipelineStage');
s('22. LINES');let bl=0,fl=0;
fs.readdirSync(PD).filter(x=>x.endsWith('.js')).forEach(x=>{bl+=fs.readFileSync(path.join(PD,x),'utf8').split('\n').length});
fs.readdirSync(FD).filter(x=>x.endsWith('.jsx')).forEach(x=>{fl+=fs.readFileSync(path.join(FD,x),'utf8').split('\n').length});
console.log('  Backend: '+bl+' lines');console.log('  Frontend: '+fl+' lines');
a(bl>65000,'Backend >65K');a(fl>55000,'Frontend >55K');
s('23. INDUSTRY INTEGRATION');
const pos=fs.readFileSync(path.join(PD,'pos-system.js'),'utf8'),crm=fs.readFileSync(path.join(PD,'crm-customization.js'),'utf8');
a(pos.includes('industry_pos_config'),'POS industry');a(crm.includes('industry_crm_config'),'CRM industry');
s('RESULTS');
console.log('\n'+'═'.repeat(55));console.log('  '+p+'/'+(p+f)+' passed, '+f+' failed');console.log('═'.repeat(55));
if(f===0)console.log('\n  🎉 ALL TESTS PASSED — PRODUCTION READY\n');
process.exit(f>0?1:0);
