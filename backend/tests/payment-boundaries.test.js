const test = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes, randomUUID, createHmac } = require('node:crypto');
const express = require('express');
const Database = require('better-sqlite3');
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.REFRESH_TOKEN_SECRET = process.env.JWT_SECRET;
process.env.RAZORPAY_KEY_SECRET = randomBytes(32).toString('hex');
process.env.BOOKME_SIMULATE_PAYMENTS = '0';
const jwt = require('jsonwebtoken');
const { auth } = require('../middlewares/auth');
const hub = require('../patches/integrations-hub');

test('payment requests require a tenant session and a provider response', async t => {
  const db = new Database(':memory:');
  db.exec(hub.schema);
  db.prepare("INSERT INTO integrations (id,admin_id,category,provider,config_json) VALUES ('one','a','payment','razorpay',?)")
    .run(JSON.stringify({key_id:'fixture',key_secret:'fixture'}));
  const app = express();
  app.use(express.json());
  hub.init(app, db, auth, () => {}, randomUUID);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => { server.close(); db.close(); });
  const local = global.fetch;
  let calls = 0;
  t.mock.method(global, 'fetch', async (url, options) => {
    calls++;
    assert.equal(url, 'https://api.razorpay.com/v1/orders');
    assert.equal(JSON.parse(options.body).amount, 1250);
    return calls === 1 ? Response.json({id:'order_test',amount:1250,currency:'INR'})
      : Response.json({error:'declined'}, {status:400});
  });
  const post = (claims, route = 'create-intent') => local(
    'http://127.0.0.1:' + server.address().port + '/api/integrations/payment/' + route, {
      method:'POST', headers:{'Content-Type':'application/json',
        ...(claims ? {Authorization:'Bearer ' + jwt.sign(claims, process.env.JWT_SECRET, {expiresIn:'1m'})} : {})},
      body:JSON.stringify({amount:12.50,currency:'INR'})
    });
  const admin = {id:'a',role:'admin'};
  const status = await local('http://127.0.0.1:' + server.address().port + '/api/integrations/status/payment', {
    headers:{Authorization:'Bearer ' + jwt.sign(admin,process.env.JWT_SECRET,{expiresIn:'1m'})}
  });
  assert.deepEqual(await status.json(), [{id:'one', provider:'razorpay', status:'active'}]);
  assert.equal((await post(null)).status,401);
  assert.equal((await post({...admin,type:'refresh'})).status,401);
  assert.equal((await post({...admin,purpose:'password_reset'})).status,401);
  assert.equal((await post({...admin,role:'viewer'})).status,403);
  assert.equal((await post({...admin,id:'b'})).status,400);
  assert.equal(calls,0);
  const response = await post(admin);
  assert.equal(response.status,200);
  assert.equal((await response.json()).order_id,'order_test');
  assert.equal((await post(admin)).status,502);
  assert.equal((await post(null,'webhook')).status,503);
  assert.equal(calls,2);
});

test('signature checks bind the order and payment, and fixtures fail closed', () => {
  const gateway = require('../integrations/payment/razorpay');
  const signature = createHmac('sha256',process.env.RAZORPAY_KEY_SECRET).update('ord|pay').digest('hex');
  assert.equal(gateway.verifyPayment({orderId:'ord',paymentId:'pay',signature}).valid,true);
  assert.equal(gateway.verifyPayment({orderId:'other',paymentId:'pay',signature}).valid,false);
  for (const [provider,method] of [['stripe','confirmPayment'],['paypal','captureOrder'],['cashfree','getPaymentStatus'],['payu','verifyPayment']]) {
    assert.throws(() => require('../integrations/payment/'+provider)[method]({}), /simulation disabled/);
  }
});

test('signed callbacks are scoped, tamper-resistant and idempotent', async t => {
  const webhook = require('../payment-webhook');
  const db = new Database(':memory:');
  db.exec(hub.schema);
  const secret = randomBytes(32).toString('hex');
  const app = express();
  app.use(express.json({verify:webhook.capture}));
  webhook.register(app, db);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => { server.close(); db.close(); });
  for (const provider of ['stripe','razorpay']) {
    db.prepare("INSERT INTO integrations (id,admin_id,category,provider,config_json) VALUES (?,'a','payment',?,?)")
      .run(provider,provider,JSON.stringify({webhook_secret:secret}));
    const body = JSON.stringify({id:'evt_1',type:'payment_intent.succeeded',data:{object:{id:'pi_1'}},
      event:'payment.captured',payload:{payment:{entity:{id:'pay_1'}}}},null,2);
    const headers = provider === 'stripe'
      ? {'stripe-signature':require('stripe').webhooks.generateTestHeaderString({payload:body,secret})}
      : {'x-razorpay-signature':createHmac('sha256',secret).update(body).digest('hex')};
    const send = payload => fetch('http://127.0.0.1:' + server.address().port + webhook.path + '?integration_id=' + provider,
      {method:'POST',headers:{...headers,'Content-Type':'application/json'},body:payload});
    assert.equal((await send(body+' ')).status,400);
    assert.deepEqual(await (await send(body)).json(),{received:true,duplicate:false});
    assert.deepEqual(await (await send(body)).json(),{received:true,duplicate:true});
  }
  assert.equal(db.prepare('SELECT COUNT(*) n FROM verified_payment_events').get().n,2);
});
