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
  async function request(url, cache = 'default') {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const response = await fetch(url, {cache, credentials:'omit', referrerPolicy:'no-referrer', signal:controller.signal})
      if (!response.ok) throw Error('Stats unavailable')
      return await response.text()
    } finally { clearTimeout(timer) }
  }
  const count = n => Number.isSafeInteger(n) && n >= 0
  const visitElement = byId('visits')
  // The HTML includes a confirmed lower bound for first visits when the badge is unavailable.
  const published = Number.parseInt(visitElement.textContent.replaceAll(',', ''),10)
  const asOf = Date.parse(visitElement.dataset.asOf)
  const baseline = count(published) && count(asOf) ? {total:published,time:asOf} : null
  const stamp = new Intl.DateTimeFormat('th-TH', {
    day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit', timeZone:'Asia/Bangkok'
  })
  function showVisits(value, saved) {
    const label = (saved ? 'เครื่องหมาย + แสดงยอดที่ยืนยันได้ ณ ' : 'อัปเดตยอดเข้าชมเมื่อ ') + stamp.format(value.time) + ' น. ตามเวลาไทย'
    visitElement.textContent = number(value.total) + (saved ? '+' : '')
    visitElement.title = label
    byId('visitStatus').textContent = label
  }
  async function visits() {
    const key = 'visit-20261216'
    const old = read(key)
    const valid = old && count(old.total) && count(old.time) && old.time <= Date.now()
    const recent = valid && Date.now() - old.time < 1800000
    const prior = valid && (!baseline || old.total >= baseline.total) ? old : baseline
    if (prior) showVisits(prior, !recent || prior === baseline)
    if (recent) return
    if (location.hostname !== 'thitidev11.github.io' || !/^\/DEADZONE\/(index\.html)?$/.test(location.pathname)) return
    try {
      // This endpoint counts a hit. Never retry it automatically on timeout or parse errors.
      const svg = await request('https://api.visitorbadge.io/api/visitors?path=thitidev11.github.io%2FDEADZONE%2F20261216','no-store')
      const match = svg.match(/(?:aria-label\s*=\s*["']|<title>)\s*VISITORS:\s*(\d{1,3}(?:,\d{3})+|\d+)\s*(?:["']|<\/title>)/i)
      const total = Number(match?.[1].replaceAll(',', ''))
      if (!count(total)) throw Error('Invalid badge')
      const current = {total, time:Date.now()}
      save(key, current)
      showVisits(current, false)
    } catch {
      if (!prior) visitElement.textContent = 'รอข้อมูล'
      byId('visitStatus').textContent = 'ยังดึงยอดใหม่ไม่ได้ ' + visitElement.title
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
    // Snapshot of the public API on 25 Dec 2026, for rate-limited visitors.
    const snapshot = {play:18,setup:26,msi:52,lan:38}
    const prior = old && [old.play,old.setup,old.msi,old.lan].every(count)
      && old.play + old.setup + old.msi + old.lan >= snapshot.play + snapshot.setup + snapshot.msi + snapshot.lan ? old : snapshot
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
    downloads()
    if (navigator.locks) navigator.locks.request('dz-page-visit',visits).catch(visits)
    else visits()
  }
  document.addEventListener('visibilitychange',start)
  start()
})()
