import {chromium} from 'playwright-core'
import {browserChannels} from '../../tools/browser-channels.mjs'

// Playwright's Windows headless shell omits dxcompiler.dll, so Dawn D3D12
// falls back to WebGL 2 unless FXC is enabled. Full Chrome and Edge keep DXC.
export async function launchBrowser({args:extra=[],disableWebGPU=false}={}){
  const base=['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']
  if(process.platform==='win32') base.push('--use-angle=d3d11')
  if(disableWebGPU) base.push('--disable-webgpu','--disable-vulkan')
  const args=[...base,...extra]
  if(process.env.BROWSER_PATH){
    try{return await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args})}
    catch(cause){throw new Error(`Could not launch BROWSER_PATH (${process.env.BROWSER_PATH}): ${cause.message}`,{cause})}
  }
  let last
  for(const channel of browserChannels()){
    const launchArgs=!disableWebGPU&&process.platform==='win32'&&channel===undefined
      ?[...args,'--disable-dawn-features=use_dxc']:args
    try{return await chromium.launch({channel,headless:true,args:launchArgs})}
    catch(cause){last=cause}
  }
  throw new Error('Could not launch Chrome, Edge or Chromium. Install one or set BROWSER_PATH to its executable.',{cause:last})
}
