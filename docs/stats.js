// Public aggregates only. No account tokens, cookies or generated visitor identifiers.
(() => {
  const byId = id => document.getElementById(id)
  const number = n => n.toLocaleString('th-TH')
  const read = key => {
    try { return JSON.parse(localStorage.getItem('dz:' + key)) } catch { return null }
  }
  const save = (key, value) => {
    try { localStorage.setItem('dz:' + key, JSON.stringify(value)) } catch {}
  }
  async function request(url) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const response = await fetch(url, {credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal})
      if (!response.ok) throw Error('Stats unavailable')
      return await response.text()
    } finally { clearTimeout(timer) }
  }
  const count = n => Number.isSafeInteger(n) && n >= 0
  async function visits() {
    const key = 'visit-20261216'
    const old = read(key)
    if (old && count(old.total)) {
      byId('visits').textContent = number(old.total)
      if (Date.now() >= old.time && Date.now() - old.time < 1800000) return
    }
    if (location.hostname !== 'thitidev11.github.io' || !/^\/DEADZONE\/(index\.html)?$/.test(location.pathname)) return
    try {
      const svg = await request('https://api.visitorbadge.io/api/visitors?path=thitidev11.github.io%2FDEADZONE%2F20261216')
      const match = svg.match(/aria-label="VISITORS:\s*([\d,]+)"/i)
      const total = Number(match?.[1].replaceAll(',', ''))
      if (!count(total)) throw Error('Invalid badge')
      save(key, {total, time:Date.now()})
      byId('visits').textContent = number(total)
    } catch {
      byId('visitStatus').textContent = old && count(old.total) ? 'ยอดเข้าชมเป็นค่าล่าสุดที่บันทึกไว้' : 'ยังอ่านยอดเข้าชมไม่ได้'
    }
  }
  function showDownloads({play, setup, msi, lan}, cached) {
    byId('downloads').textContent = number(play + setup + msi + lan)
    byId('breakdown').textContent = [
      'Play.exe ' + number(play), 'Setup.exe ' + number(setup),
      'MSI ' + number(msi), 'LAN ZIP ' + number(lan)
    ].join(' ครั้ง · ') + ' ครั้ง' + (cached ? ' (ยอดที่บันทึกไว้)' : '')
  }
  async function downloads() {
    const old = read('downloads-v2')
    // Snapshot of the public API on 16 Dec 2026, for rate-limited visitors.
    const prior = old && [old.play,old.setup,old.msi,old.lan].every(count) ? old : {play:0,setup:0,msi:20,lan:10}
    showDownloads(prior,true)
    let play = 0, setup = 0, msi = 0, lan = 0
    try {
      for (let page=1; ; page++) {
        const releases = JSON.parse(await request('https://api.github.com/repos/thitidev11/DEADZONE/releases?per_page=100&page=' + page))
        if (!Array.isArray(releases)) return
        for (const release of releases) {
          if (release.draft) continue
          for (const asset of release.assets) {
            if (!count(asset.download_count)) continue
            if (/^DEADZONE-Play-\d+\.\d+\.\d+\.exe$/i.test(asset.name)) play += asset.download_count
            if (/^DEADZONE-Setup-\d+\.\d+\.\d+\.exe$/i.test(asset.name)) setup += asset.download_count
            if (/^DEADZONE-\d+\.\d+\.\d+\.msi$/i.test(asset.name)) msi += asset.download_count
            if (/^DEADZONE-LAN-\d+\.\d+\.\d+\.zip$/i.test(asset.name)) lan += asset.download_count
          }
        }
        if (releases.length < 100) break
      }
      if (play+setup+msi+lan > 0) {
        save('downloads-v2',{play,setup,msi,lan})
        showDownloads({play,setup,msi,lan},false)
      }
    } catch { /* Keep the labelled last successful count. */ }
  }
  function start() {
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange', start)
    if (navigator.locks) navigator.locks.request('dz-page-visit',visits).catch(()=>{})
    else visits()
    downloads()
  }
  document.addEventListener('visibilitychange',start)
  start()
})()
