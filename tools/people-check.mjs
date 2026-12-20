// Run on a fresh build. Visual fixtures for checking fit at
// both shoulders, around the waistband and while switching garments.
import {launchBrowser,waitForGame} from './capture.mjs';
import {pathToFileURL} from 'node:url';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const dir='.cache/wardrobe-check';
mkdirSync(dir,{recursive:true});
const browser=await launchBrowser();
try{
  const page=await browser.newPage({offline:true,viewport:{width:1600,height:900}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,350)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-800))});
  await page.goto(pathToFileURL('index.html').href+'?test',{timeout:120000});
  await waitForGame(page);
  await page.evaluate(async()=>{
    const g=debugGame;
    g.open('pause');g.command('presetUltra');g.resume();await g.texturesReady;
    g.jobs.start(null);g.jumpTo({x:-50.12,z:-157.77,a:.8});g.setTimeOfDay(860);
    g.open('character');
  });
  const click=key=>page.locator(key).first().click({timeout:8000});
  const tab=async i=>click('[data-category="'+i+'"]');
  const pick=async (key,i)=>click('[data-feature="'+key+'"][data-value="'+i+'"]');
  await pick('shape',1);
  await tab(1);await pick('cut',8);
  await tab(2);await pick('eyes',1);
  await tab(9);await pick('bag',1);
  await tab(7);await pick('dress',2);await pick('dressColour',3);
  const items=()=>page.evaluate(()=>debugGame.hud.wardrobe.actor.torso.geometry.userData.styles);
  assert.ok((await items()).includes('sun'));
  await page.screenshot({path:dir+'/wardrobe.png'});
  await tab(4);await pick('legwear',1);
  assert.ok((await items()).includes('jeans'));
  await tab(7);await pick('dress',4);
  await tab(3);await pick('jacket',3);
  assert.ok((await items()).includes('tee'));
  const dyes={shirt:'#186458',pants:'#263453',shoe:'#3b2536',sockColour:'#231c2e',dressColour:'#2d4977',
    bag:'#000000',hatColour:'#412746',frameColour:'#635a43'};
  for(const [key,value] of Object.entries(dyes)){
    await tab({shirt:3,pants:4,shoe:5,sockColour:6,dressColour:7,bag:9,hatColour:2,frameColour:2}[key]);
    const text=page.locator('input[type=text][data-dye="'+key+'"]');
    const picker=page.locator('input[type=color][data-dye="'+key+'"]');
    await picker.fill('#48232f');
    assert.equal(await text.inputValue(),'#48232f');
    if(key==='dressColour')assert.equal(await page.locator('[data-feature=dress][aria-pressed=true]').getAttribute('data-value'),'1');
    await text.fill('bad');
    await text.blur();
    assert.equal(await text.inputValue(),'#48232f');
    await text.fill(value.slice(1).toUpperCase());
    assert.equal(await picker.inputValue(),value);
    assert.equal(await page.evaluate(k=>debugGame.hud.wardrobe.values[k],key),value);
  }
  await tab(4);await pick('legwear',5);
  await tab(5);await pick('footwear',6);
  await tab(6);await pick('socks',5);
  await page.screenshot({path:dir+'/picker.png'});
  await pick('socks',6);
  await page.screenshot({path:dir+'/opaque-picker.png'});
  await click('[data-pose="apply"]');
  await page.reload({timeout:120000});
  await waitForGame(page);
  const saved=await page.evaluate(()=>debugGame.data.appearance);
  for(const [key,value] of Object.entries(dyes))assert.equal(saved[key],value);
  assert.equal(saved.socks,6);
  assert.ok(await page.evaluate(()=>!!debugGame.driver.walker.bag));
  await page.evaluate(()=>{
    const g=debugGame;
    g.jobs.start(null);g.jumpTo({x:-50.12,z:-157.77,a:.8});g.setTimeOfDay(860);
    g.open('character');
  });
  await tab(6);await pick('socks',0);
  await tab(9);await pick('bag',1);
  await tab(3);await pick('shirt',1);
  assert.equal(await page.evaluate(()=>debugGame.hud.wardrobe.values.shirt),1);
  for(const view of ['hosiery','cuffs','fishnets','tights','motion','layers']){
    const sheet=await page.evaluate(captureFit,view);
    const png=Buffer.from(sheet,'base64');
    writeFileSync(dir+'/'+view+'.png',png);
    if(view==='tights')await checkOpacity(png);
  }
  for(const side of ['front','back','dresses','legs','heads','fits','stride','shoulders']){
    const sheet=await page.evaluate(side=>{
      const w=debugGame.hud.wardrobe,r=w.renderer;
      const W=238,H=388,render=w.render;
      w.render=()=>{};
      r.setSize(W*7,H*2,false);
      r.setClearColor(0xa6acb4,1);r.setScissorTest(true);
      const c=w.camera;c.aspect=W/H;c.fov=27;c.position.set(0,1.52,-2.14);c.lookAt(0,1.388,0);c.updateProjectionMatrix();
      if(['dresses','legs','fits','stride'].includes(side)){c.position.set(0,1.12,-4.04);c.lookAt(0,.915,0)}
      if(side==='heads'){c.position.set(0,1.645,-.94);c.lookAt(0,1.62,0)}
      for(let i=0;i<14;i++){
        const x=i%7*W,y=(1-Math.floor(i/7))*H;
        r.setViewport(x,y,W,H);r.setScissor(x,y,W,H);
        Object.assign(w.values,{shape:i%2,dress:0,age:0,face:0,skin:2,hair:2,frame:0,shirt:[0,1,3,5,8,7,10,2,6,9,13,12,3,16][i],
          bag:1,cut:i,jacket:i%13,eyes:1,headwear:0,beard:0,legwear:i%9,footwear:i%7,socks:i%3});
        if(side==='heads')Object.assign(w.values,{face:i%5,age:i%3,beard:i%2===0?1+(i/2)%5:0,jaw:i%3,iris:i%4,expression:i%3,skin:i%7});
        if(side==='legs')Object.assign(w.values,{jacket:3,legwear:[2,5,7,8,2,2,5,8,7,2,5,5,2,2][i],socks:0});
        if(side==='fits')Object.assign(w.values,{shape:1-i%2,jacket:i<3?i+13:i,legwear:(i+2)%9,pants:5,shirt:14,headwear:i%4,eyes:i%5,bag:i%3});
        if(side==='dresses')Object.assign(w.values,{dress:1+i%5,dressColour:[0,1,2,3,7,8,15][i%7],fabric:i<7?0:i%5,socks:0,footwear:6});
        if(side==='shoulders')Object.assign(w.values,{shape:i<7?1:0,frame:[1,0,2,1,0,2,0][i%7],skin:2,age:0,jaw:0,
          expression:0,cut:i<7?1:0,face:0,headwear:0,eyes:1,bag:1,dress:i%7<3?1:0,dressColour:3,
          shirt:2,pants:0,fabric:0,jacket:i%7===6?7:3,legwear:1});
        if(side==='stride')Object.assign(w.values,{dress:i<10?i%5+1:0,shirt:3,dressColour:2,fabric:0,socks:0,
          headwear:0,eyes:1,bag:1,legwear:[2,5,7,8][i%4],footwear:i%7});
        w.build();w.actor.root.rotation.y=side==='back'||(side==='legs'&&i>=7)?Math.PI-.62:-.39;
        if(side==='shoulders')w.actor.root.rotation.y=0;
        if(side==='stride'){
          w.actor.blend=1;w.actor.phase=i<5?.19:.02;
          w.actor.pose(0,i<5?2.45:5.4);w.actor.root.rotation.y=i<5?1.06:-.71;
        }
        r.render(w.scene,c);
      }
      const data=r.domElement.toDataURL();r.setScissorTest(false);w.render=render;
      return data.split(',')[1];
    },side);
    writeFileSync(dir+'/'+side+'.png',Buffer.from(sheet,'base64'));
  }
  await page.addStyleTag({content:'#game{display:none!important}'});
  for(const [name,cut,jacket,angle,shirt,dress] of [['curls',5,4,.52,8,0],['long',4,7,2.52,2,0],['braids',8,8,.35,6,2],['coat',11,11,.58,12,0],['street',0,7,.35,5,0]]){
    await page.evaluate(({cut,jacket,angle,shirt,dress})=>{
      const g=debugGame;
      if(g.hud.screen!=='character')g.open('character');
      const w=g.hud.wardrobe;
      Object.assign(w.values,{skin:2,hair:2,frame:0,shirt,bag:1,cut,jacket,eyes:1,headwear:0,beard:0,shape:cut===4||cut===8?1:0,
        face:0,age:0,jaw:0,expression:0,dress,dressColour:3,fabric:0,legwear:1,socks:0,footwear:dress?6:0});
      w.el.querySelector('[data-pose="apply"]').click();
      const d=g.driver;
      d.updateCamera=()=>{
        d.walker.root.visible=true;const p=d.p,a=p.a+angle,dist=dress?4.08:2.46;
        g.camera.position.set(p.x+Math.sin(a)*dist,p.y+1.50,p.z-Math.cos(a)*dist);
        g.camera.lookAt(p.x,p.y+(dress?.94:1.32),p.z);
        g.camera.fov=27;g.camera.updateProjectionMatrix();g.camera.updateMatrixWorld(true);
      };
      d.updateCamera();g.markers.group.visible=false;g.guide.mesh.visible=false;
    },{cut,jacket,angle,shirt,dress});
    await page.waitForTimeout(600);
    await page.screenshot({path:dir+'/'+name+'.png'});
  }
  await page.reload({timeout:120000});
  await waitForGame(page);
  const loaded=await page.evaluate(()=>({style:debugGame.driver.walker.torso.geometry.userData.styles,
    dress:debugGame.data.appearance.dress}));
  assert.equal(loaded.dress,0);
  assert.ok(loaded.style.includes('jacket'));
  assert.deepEqual(errors,[]);
  console.log('Wardrobe changes and street checks passed. Captures in '+dir);
}finally{await browser.close()}

// Keep the camera, dyes and phase fixed across changes to the fitting code.
// Compare the same calf on two different skin tones. Sheer tights
// should transmit the change while the opaque knit keeps its dye.
async function checkOpacity(png){
  const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width/4,h=info.height/2;
  for(const row of [0,1]){
    const changed=[0,0];
    for(let y=.4*h;y<.75*h;y++)for(let x=0;x<w;x++){
      for(const col of [0,1]){
        const i=((row*h+y)*info.width+col*w+x)*3;
        if(Math.abs(data[i]-data[i+6*w])>3)changed[col]++;
      }
    }
    assert.ok(changed[0]>1000,'expected skin to show through sheer tights');
    assert.ok(changed[1]<changed[0]*.01,'skin tone affected opaque tights');
  }
}

function captureFit(view){
  const w=debugGame.hud.wardrobe,r=w.renderer,c=w.camera;
  const render=w.render,values={...w.values};
  w.render=()=>{};
  const ankle=view==='cuffs',moving=view==='motion',layers=view==='layers',legs=!moving&&!layers;
  const W=legs?340:270,H=legs?560:410,cols=legs?4:6;
  r.setSize(W*cols,H*2,false);
  r.setClearColor(0xa6acb4,1);r.setScissorTest(true);
  c.aspect=W/H;c.fov=27;c.updateProjectionMatrix();
  const height=ankle?.216:legs?.476:.816;
  c.position.set(0,height+(ankle?.16:.11),ankle?-1.03:legs?-2.08:-3.86);
  c.lookAt(0,height,0);
  for(let i=0;i<cols*2;i++){
    const x=i%cols*W,y=i<cols?H:0;
    r.setViewport(x,y,W,H);r.setScissor(x,y,W,H);
    Object.assign(w.values,{shape:1,dress:0,age:0,face:0,skin:2,hair:2,frame:0,shirt:3,
      bag:1,cut:1,jacket:3,eyes:1,headwear:0,beard:0,legwear:2,pants:5,footwear:6,shoe:1,
      socks:1+i%4,sockColour:[0,1,7,1,1,0,1,4][i%8]});
    if(ankle)Object.assign(w.values,{footwear:i%7,socks:i<4?1:2,shoe:2,sockColour:i%2?7:1});
    if(view==='hosiery'&&i>=4)Object.assign(w.values,{legwear:8,footwear:i===4?0:i===6?1:3});
    if(view==='fishnets')Object.assign(w.values,{socks:5,sockColour:[1,0,5,7][i%4],legwear:i<4?5:2,
      skin:[2,4,0,1][i%4],footwear:[6,1,3,4][i%4]});
    if(view==='tights')Object.assign(w.values,{socks:i%2?6:4,skin:i%4<2?1:6,
      sockColour:i<4?'#201e29':'#743045',legwear:i<4?2:5,footwear:6});
    if(moving)Object.assign(w.values,{dress:[1,2,3,4,5,0][i%6],dressColour:2,legwear:7,socks:2,sockColour:0});
    if(layers)Object.assign(w.values,{shape:i%2,jacket:11,legwear:[8,5,7,8,2,1][i%6],pants:1,socks:4,sockColour:1});
    w.build();
    const actor=w.actor;
    actor.root.rotation.y=i<cols?-.37:Math.PI-.62;
    if(ankle)actor.root.rotation.y=i<cols?.92:-1.9;
    if(!legs){
      actor.blend=1;actor.phase=i<cols?.02:.28;actor.pose(0,5.4);
      if(i>=cols&&layers)actor.sit(0);
    }
    r.render(w.scene,c);
  }
  const data=r.domElement.toDataURL();r.setScissorTest(false);
  w.values=values;w.render=render;
  return data.split(',')[1];
}
