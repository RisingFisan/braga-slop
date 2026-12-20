// Fresh Chrome profiles can trigger a failed Windows logon on every launch.
// Prefer Playwright's headless shell on Windows. BROWSER_PATH still wins.
export function browserChannels(platform=process.platform){
  return platform==='win32'?[undefined,'msedge','chrome']:['chrome','msedge',undefined];
}
