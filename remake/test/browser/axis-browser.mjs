import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {launchBrowser} from '../../tools/browser.mjs'
import {sights as destinations} from '../../dist/navigation.js'

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const ready=()=>page.waitForFunction(()=>window.ready&&window.stats?.walking)
  const shot=name=>page.screenshot({path:fileURLToPath(new URL('../../../.cache/remake/axis-'+name+'.png',import.meta.url))})
  const press=key=>page.keyboard.press(key)
  const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:4000})
  await page.goto(new URL('../../dist/index.html',import.meta.url).href)
  await ready()
  await shot('title')
  assert.ok(await page.locator('#continue').isHidden())
  await press('Escape')
  await press('m')
  await press('j')
  assert.ok(await page.locator('#start').isVisible())
  await click('Settings')
  await press('Escape')
  await click('New Game')
  const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('braga.remake.centre.v1')))
  const defaultNorth=await page.locator('#north').boundingBox()
  const initial=await profile()
  assert.equal(initial.progress.stage,'free')
  assert.ok(await page.locator('#mini').isVisible())
  assert.ok(await page.locator('footer').isHidden())
  await page.keyboard.down('w')
  await press('Escape')
  const position=()=>page.evaluate(()=>[window.stats.x,window.stats.z])
  const before=await position()
  await shot('pause')
  assert.deepEqual(await page.locator('#home button:disabled').allTextContents(),['Customize character'])
  await click('Settings')
  await shot('settings')
  const rotation=page.locator('#options label').filter({hasText:'Auto-rotate minimap'}).locator('button')
  assert.equal(await rotation.getAttribute('aria-pressed'),'true')
  const size=page.locator('#options label').filter({hasText:'Minimap size'}).locator('button')
  assert.equal(await size.innerText(),'Default')
  await size.click()
  await rotation.click()
  await page.locator('#options button').first().click()
  for(const name of ['Gameplay','Video','Audio','HUD']) await click(name)
  await press('Escape')
  assert.deepEqual(await position(),before)
  await click('Continue')
  await page.waitForTimeout(180)
  assert.deepEqual(await position(),before)
  await page.keyboard.up('w')
  await page.reload()
  await ready()
  await click('Continue')
  assert.ok(await page.locator('#mini').isHidden())
  assert.ok(await page.locator('#north').isHidden())
  await press('Escape')
  await click('Settings')
  assert.equal(await rotation.getAttribute('aria-pressed'),'false')
  assert.equal(await size.innerText(),'Large')
  await page.locator('#options button').first().click()
  await press('Escape')
  await click('Continue')
  await page.waitForFunction(()=>document.querySelector('#north').style.top==='0%')
  assert.ok((await page.locator('#mini').boundingBox()).width>(await page.locator('#clock').boundingBox()).width)
  const badge=page.locator('#north')
  assert.equal(await badge.evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)')
  const n=await badge.boundingBox(),box=await page.locator('#mini').boundingBox()
  assert.ok(n.width>defaultNorth.width)
  assert.ok(Math.abs(n.y+n.height/2-box.y)<1)
  await press('Escape')
  await click('Settings')
  await rotation.click()
  await press('Escape')
  await click('Map')
  const chart=await page.locator('#chart').boundingBox(),places=await page.locator('#places').boundingBox()
  assert.ok(places.x>chart.x+chart.width&&places.y===chart.y)
  await shot('map')
  const painted=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())))
  const parking=()=>page.locator('#chart strong').boundingBox()
  const original=await parking()
  const landcover=()=>page.locator('#chart canvas').evaluate(canvas=>{
    const ctx=canvas.getContext('2d')
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data
    let garden=0,water=0,tree=0
    for(let i=0;i<pixels.length;i+=4){
      const rgb=pixels[i]<<16|pixels[i+1]<<8|pixels[i+2]
      if(rgb===0x365147) garden++
      if(rgb===0x396883) water++
      if(rgb===0x527860) tree++
    }
    return {garden,water,tree}
  })
  const fit=page.getByRole('button',{name:'Fit all places'})
  await fit.focus()
  await press('Enter')
  assert.ok((await parking()).x>original.x+30)
  await shot('all-places')
  const wide=await landcover()
  assert.ok(wide.garden>100&&wide.water>10)
  assert.equal(wide.tree,0)
  await click('Reset map view')
  assert.deepEqual(await parking(),original)
  // The courtyard of way 17305243 is open to the sky. A skyline box fills it.
  const footprint=await page.evaluate(async()=>{
    const ctx=document.querySelector('#chart canvas').getContext('2d')
    const fill=ctx.fill
    let transform
    ctx.fill=function(path,...args){
      if(path instanceof Path2D) transform=ctx.getTransform()
      return fill.apply(this,arguments)
    }
    try{
      document.querySelector('#zoomIn').click()
      await new Promise(resolve=>requestAnimationFrame(resolve))
      const sample=(x,z)=>{
        const p=transform.transformPoint(new DOMPoint(x,z))
        return [...ctx.getImageData(p.x,p.y,1,1).data]
      }
      return [sample(-114.1,-28.6),sample(-121,-28.6)]
    }finally{ctx.fill=fill}
  })
  assert.deepEqual(footprint,[[48,50,54,255],[72,74,78,255]])
  assert.ok((await landcover()).tree>10)
  // Inspect the backing canvas, including street text hidden by the DOM controls.
  const obscured=await page.locator('#chart canvas').evaluate(canvas=>{
    const ctx=canvas.getContext('2d'),map=canvas.getBoundingClientRect()
    const sx=canvas.width/map.width,sy=canvas.height/map.height
    for(const button of document.querySelectorAll('#mapZoom button')){
      const box=button.getBoundingClientRect()
      const data=ctx.getImageData((box.left-map.left)*sx,(box.top-map.top)*sy,box.width*sx,box.height*sy).data
      for(let i=0;i<data.length;i+=4)
        if(data[i]===246&&data[i+1]===243&&data[i+2]===235) return button.id
    }
    return null
  })
  assert.equal(obscured,null)
  await shot('courtyards')
  await click('Reset map view')
  const mouse=page.mouse
  const x=original.x+original.width/2,y=original.y+original.height/2
  // A partial parking badge used to peek into the chart during pan and zoom.
  await mouse.move(x,y)
  await mouse.down()
  await mouse.move(chart.x+3,y,{steps:4})
  await mouse.up()
  await painted()
  assert.equal(await parking(),null)
  await click('Reset map view')
  assert.deepEqual(await parking(),original)
  await mouse.move(x+80,y)
  await mouse.wheel(0,-200)
  await page.waitForFunction(left=>document.querySelector('#chart strong').getBoundingClientRect().left<left-20,original.x)
  const anchored=await parking()
  assert.ok(Math.abs(anchored.y-original.y)<2)
  const zoomX=anchored.x+anchored.width/2
  await mouse.move(zoomX,y)
  await mouse.down()
  await mouse.move(zoomX+100,y+50,{steps:5})
  await mouse.up()
  await painted()
  const shifted=await parking()
  assert.ok(Math.hypot(shifted.x-anchored.x-100,shifted.y-original.y-50)<2)
  assert.match(await page.locator('#mapActions span').innerText(),/Arco da Porta Nova/)
  await shot('zoom')
  await mouse.click(zoomX+100,y+50)
  assert.match(await page.locator('#mapActions span').innerText(),/Waypoint/)
  await click('Reset map view')
  assert.deepEqual(await parking(),original)
  await click('Zoom out')
  await painted()
  assert.ok((await parking()).x>original.x+30)
  await click('Zoom in')
  await painted()
  assert.ok(Math.abs((await parking()).x-original.x)<1)
  await click('Reset map view')
  // Keep the zoomed-out work bounded independently of street count and wheel event rate.
  const draws=await page.evaluate(async()=>{
    const canvas=document.querySelector('#chart canvas'),ctx=canvas.getContext('2d')
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const {left,top,width,height}=canvas.getBoundingClientRect()
    const wheel=deltaY=>canvas.dispatchEvent(new WheelEvent('wheel',{
      clientX:left+width/2,clientY:top+height/2,deltaY
    }))
    for(let i=0;i<6;i++) wheel(300)
    await frame()
    const layers=new Set()
    let copies=0,strokes=0
    const draw=ctx.drawImage,stroke=ctx.stroke
    ctx.drawImage=function(layer,...args){layers.add(layer);copies++;draw.call(this,layer,...args)}
    ctx.stroke=function(...args){strokes++;stroke.apply(this,args)}
    try{
      for(let i=0;i<4;i++){
        for(let j=0;j<8;j++) wheel(i%2?5:-5)
        await frame()
      }
      return {layers:layers.size,copies,strokes}
    }finally{ctx.drawImage=draw;ctx.stroke=stroke}
  })
  assert.equal(draws.layers,1)
  assert.equal(draws.copies,4)
  assert.ok(draws.strokes<100)
  await shot('district')
  await click('Reset map view')
  const search=page.getByRole('searchbox'),category=page.getByRole('combobox',{name:'Place category'})
  const visiblePlaces=page.locator('#places button:visible')
  await category.focus()
  await press('End')
  assert.equal(await category.inputValue(),'transport')
  assert.deepEqual(await visiblePlaces.allTextContents(),[
    '9　Largo da Estação','10　Rotunda Estação I',
    '61　Elevador do Bom Jesus · Tenões','62　Elevador do Bom Jesus · Topo',
    '66　Estação de Braga','71　Via da Liberdade','105　Estação de Ferreiros','109　Aeródromo de Braga'
  ])
  await press('Tab')
  await press('Tab')
  await press('Enter')
  assert.match(await page.locator('#mapActions span').innerText(),/Rotunda Estação I/)
  // The station approach bends beyond the destination. Fit the entire line.
  const clipped=()=>page.locator('#chart canvas').evaluate(canvas=>{
    const ctx=canvas.getContext('2d')
    const pixels=ctx.getImageData(0,0,1,canvas.height).data
    return pixels.some((red,i)=>i%4===0&&red===247&&pixels[i+1]===176&&pixels[i+2]===91)
  })
  assert.equal(await clipped(),false)
  await shot('transport')
  // Numbered places disappear at district scale and return on zoom.
  const markers=await fit.evaluate(async button=>{
    const canvas=document.querySelector('#chart canvas'),ctx=canvas.getContext('2d')
    const draw=ctx.fillText,arc=ctx.arc
    let pins=[],dots=0
    ctx.fillText=function(text,...args){
      const {e:x,f:y}=this.getTransform()
      if(/^\d+$/.test(text)) pins.push({n:Number(text),x,y})
      draw.call(this,text,...args)
    }
    ctx.arc=function(x,y,r,...args){
      if(r===16) dots++
      arc.call(this,x,y,r,...args)
    }
    async function zoom(id){
      pins=[]
      dots=0
      for(let i=0;i<8;i++) document.getElementById(id).click()
      await new Promise(resolve=>requestAnimationFrame(resolve))
      return {pins,dots}
    }
    try{
      button.click()
      const wide={pins,dots},near=await zoom('zoomIn'),far=await zoom('zoomOut')
      button.click()
      return {wide,near,far}
    }finally{ctx.fillText=draw;ctx.arc=arc}
  })
  assert.equal(await category.inputValue(),'all')
  assert.deepEqual(markers.wide,{pins:[],dots:0})
  assert.deepEqual(markers.far,{pins:[],dots:0})
  const {pins,dots}=markers.near
  assert.ok(dots>0&&dots===pins.length)
  for(const a of pins) for(const b of pins) if(a.n<b.n)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>37,'Crowded pins '+a.n+' and '+b.n)
  await shot('fitted-sights')
  assert.match(await page.locator('#mapActions span').innerText(),/Rotunda Estação I/)
  assert.equal(await clipped(),false)
  for(const [query,result] of [
    ['igreja de santa cruz','18　Igreja de Santa Cruz'],
    ['igreja do hospital de sao marcos','19　Igreja do Hospital de São Marcos'],
    ['palacio do raio','20　Palácio do Raio'],
    ['basilica dos congregados','21　Basílica dos Congregados'],
    ['igreja e convento do populo','22　Igreja e Convento do Pópulo'],
    ['campo da vinha','23　Campo da Vinha'],
    ['gnration','24　gnration'],
    ['mercado municipal de braga','25　Mercado Municipal de Braga'],
    ['museu dos biscainhos','26　Museu dos Biscainhos'],
    ['torre de santiago','27　Torre de Santiago'],
    ['casa dos crivos','28　Casa dos Crivos'],
    ['capela dos coimbras e sao joao do souto','29　Capela dos Coimbras e São João do Souto'],
    ['fonte do idolo','30　Fonte do Ídolo'],
    ['termas romanas do alto da cividade','31　Termas Romanas do Alto da Cividade'],
    ['cafe a brasileira','32　Café A Brasileira'],
    ['casa rolao','33　Casa Rolão'],
    ['igreja do carmo','34　Igreja do Carmo'],
    ['igreja dos terceiros de sao francisco','35　Igreja dos Terceiros de São Francisco'],
    ['museu nogueira da silva','36　Museu Nogueira da Silva'],
    ['igreja de sao vicente','37　Igreja de São Vicente'],
    ['mercado cultural do caranda','38　Mercado Cultural do Carandá'],
    ['domus da escola velha da se','39　Domus da Escola Velha da Sé'],
    ['biblioteca lucio craveiro da silva','40　Biblioteca Lúcio Craveiro da Silva'],
    ['museu de arqueologia','41　Museu de Arqueologia D. Diogo de Sousa'],
    ['capela arvore da vida','42　Capela Árvore da Vida'],
    ['museu pio xii','43　Museu Pio XII'],
    ['museu do traje','44　Museu do Traje'],
    ['convento das convertidas','45　Convento das Convertidas'],
    ['capela de guadalupe','46　Capela de Guadalupe'],
    ['espaco vita','47　Capela Imaculada Conceição · Espaço Vita'],
    ['coreto do parque','49　Coreto do Parque da Ponte'],['monte do picoto','52　Miradouro do Monte do Picoto'],
    ['sete fontes · caminho nascente','57　Sete Fontes · Caminho nascente'],
    ['santuario do bom jesus','59　Santuário do Bom Jesus do Monte'],['senhora do sameiro','60　Santuário de Nossa Senhora do Sameiro'],
    ['elevador do bom jesus · tenoes','61　Elevador do Bom Jesus · Tenões'],
    ['elevador do bom jesus · topo','62　Elevador do Bom Jesus · Topo'],
    ['theatro circo','16　Theatro Circo'],['TORRE DE MENAGEM','17　Torre de Menagem'],
    ['Santa Bárbara','11　Jardim de Santa Bárbara'],['santa barbara','11　Jardim de Santa Bárbara']
  ]){
    await search.fill(query)
    assert.deepEqual(await visiblePlaces.allTextContents(),[result])
  }
  await search.fill('sameiro')
  assert.deepEqual(await visiblePlaces.allTextContents(),['60　Santuário de Nossa Senhora do Sameiro','110　Circuito Vasco Sameiro'])
  await category.selectOption('transport')
  await search.fill('se de braga')
  assert.equal(await visiblePlaces.count(),0)
  assert.equal(await page.locator('#placeCount').innerText(),'No matching places')
  assert.ok(await page.locator('#travel').isDisabled())
  assert.ok(await page.locator('#setPin').isDisabled())
  await category.selectOption('landmark')
  assert.deepEqual(await visiblePlaces.allTextContents(),['2　Sé de Braga'])
  await click('Set waypoint')
  await page.waitForFunction(()=>document.querySelector('#gps span').textContent==='Sé de Braga')
  assert.match(await page.locator('#gps b').innerText(),/m · Next turn/)
  await shot('hud')
  const mini=await page.locator('#mini').boundingBox(),gps=await page.locator('#gps').boundingBox()
  const rotated=await badge.boundingBox()
  assert.ok(Math.abs(rotated.x+rotated.width/2-mini.x)<1)
  assert.ok(Math.abs(gps.x+gps.width/2-page.viewportSize().width/2)<1)
  assert.equal(gps.y+gps.height,mini.y+mini.height)
  assert.ok(mini.x+mini.width<gps.x)
  // The minimap and GPS must track each camera frame even when waypoint
  // calculations are throttled. Turning alone reuses the same street layer.
  const rotationStats=await page.evaluate(async()=>{
    const scene=document.querySelector('body>canvas')
    const ctx=document.querySelector('#mini').getContext('2d')
    const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
    const draw=ctx.drawImage,angles=new Set(),bearings=new Set(),layers=new Set()
    let copies=0
    ctx.drawImage=function(layer,...args){
      layers.add(layer)
      angles.add(this.getTransform().a)
      copies++
      return draw.call(this,layer,...args)
    }
    try{
      for(let i=0;i<12;i++){
        scene.dispatchEvent(new PointerEvent('pointermove',{buttons:1,movementX:12}))
        await frame()
        bearings.add(document.querySelector('#gps i').style.transform)
      }
      const moving=copies
      for(let i=0;i<6;i++) await frame()
      return {layers:layers.size,angles:angles.size,bearings:bearings.size,moving,idle:copies-moving}
    }finally{ctx.drawImage=draw}
  })
  assert.deepEqual(rotationStats,{layers:1,angles:12,bearings:12,moving:12,idle:0})
  await shot('turn')
  await press('m')
  assert.equal(await category.inputValue(),'all')
  assert.equal(await search.inputValue(),'')
  assert.match(await page.locator('#places button[aria-pressed=true]').innerText(),/Sé de Braga/)
  await click('Clear waypoint')
  await press('m')
  await page.waitForSelector('#gps',{state:'hidden'})
  await press('m')
  const parked=await page.locator('#chart strong').boundingBox()
  await page.mouse.click(parked.x+parked.width/2,parked.y+parked.height/2)
  await click('Fast Travel')
  await page.getByText(/No clear arrival/).waitFor({timeout:5000})
  assert.deepEqual(await position(),before)
  await page.getByRole('button',{name:/Praça da República/}).click()
  await click('Fast Travel')
  await page.waitForFunction(()=>window.ready&&window.stats.x>100&&window.stats.clear)
  // Verify map, GPS, streamed collision and on-foot place names agree.
  const sights=await page.evaluate(()=>window.fixture.world.centre.sights)
  for(const [i,{id,name,walk,category:group}] of sights.entries()){
    await press('m')
    await category.selectOption(group)
    await page.locator('#places button').nth(10+i).click()
    assert.equal(await page.locator('#places button[aria-pressed=true]').textContent(),(11+i)+'　'+name)
    if(!i) await shot('sights')
    await click('Set waypoint')
    await page.waitForFunction(name=>document.querySelector('#gps span').textContent===name,name)
    assert.doesNotMatch(await page.locator('#gps b').innerText(),/Bearing/)
    await press('m')
    await click('Fast Travel')
    await page.waitForFunction(([x,z])=>window.ready&&window.stats.clear&&
      Math.hypot(window.stats.x-x,window.stats.z-z)<.1,walk.at(-1))
    await page.waitForFunction(name=>document.querySelector('#placeName').textContent===name,name)
    assert.ok(Math.abs((await profile()).player.a-destinations.find(s=>s.id===id).facing)<.001,name)
    assert.ok(await page.locator('#arrival').isHidden(),'Previous travel notice still visible at '+name)
    await shot('sight-'+id)
  }
  await press('m')
  await page.getByRole('button',{name:/6.*Café/}).click()
  await click('Fast Travel')
  await page.waitForFunction(()=>window.ready&&window.stats.x< -300&&window.stats.clear)
  await press('j')
  await page.waitForSelector('#gps:visible')
  const notice=await page.locator('#arrival').boundingBox()
  const objective=await page.locator('#journey').boundingBox()
  const location=await page.locator('#location').boundingBox()
  assert.ok(notice.y>=location.y&&notice.y+notice.height<=location.y+location.height)
  assert.ok(location.y+location.height<=(await page.locator('#mini').boundingBox()).y)
  assert.equal(await page.locator('#arrival').textContent(),'Arrived · Café')
  const hours=await page.locator('#cafeStatus:visible').boundingBox()
  const clock=await page.locator('#clock').boundingBox()
  const gap=hours.y-objective.y-objective.height
  assert.ok(gap>=6&&gap<16)
  assert.ok(Math.abs(hours.x-clock.x)<1)
  assert.equal(objective.x,clock.x)
  await shot('delivery')
  await press('m')
  assert.ok(await page.locator('#travel').isDisabled())
  assert.match(await page.locator('#places button[aria-pressed=true]').innerText(),/Praça Municipal/)
  await press('Escape')
  await press('Escape')
  await click('Return to menu')
  await shot('continue')
  const delivery=await profile()
  assert.equal(delivery.progress.stage,'collect')
  assert.match(await page.locator('#checkpoint').textContent(),/Café delivery/)
  await click('New Game')
  await click('Cancel')
  assert.deepEqual(await profile(),delivery)
  await page.reload()
  await ready()
  await click('Continue')
  await page.waitForSelector('#gps:visible')
  await press('Escape')
  await click('Settings')
  await rotation.click()
  await press('Escape')
  await click('Return to menu')
  await click('New Game')
  await click('Start New Game')
  await page.waitForFunction(x=>window.ready&&window.stats.x===x,initial.player.x)
  assert.deepEqual(await profile(),initial)
  await press('Escape')
  await click('Settings')
  assert.equal(await rotation.getAttribute('aria-pressed'),'false')
  assert.deepEqual(errors,[])
  console.log('Offline Axis UI passed')
}finally{await browser.close()}
