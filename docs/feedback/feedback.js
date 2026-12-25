const examples = [
  "อยากให้เพิ่มอะไรในเกม หรืออยากให้ปรับตรงไหนบ้าง?",
  "เจอปัญหาในโหมดหรือด่านไหน? ก่อนเกิดปัญหาคุณทำอะไรอยู่?",
  "ตอนไหนที่เล็งหรือเคลื่อนที่ลำบาก? ใช้เมาส์หรือจอสัมผัส?",
  "อาวุธ ด่าน หรือสกิลไหนยากหรือง่ายเกินไป เพราะอะไร?",
  "เล่าเรื่องที่อยากให้ทีมพัฒนารู้ได้เลย"
]

const el = selector => document.querySelector(selector)
const form = el('form')
const submit = el('button[type=submit]')
const field = el('#message')
const warn = el('#warning')
const label = submit.querySelector('span')

function update() {
  warn.hidden = true
  field.setAttribute('aria-invalid','false')
  label.textContent = 'ส่งคำแนะนำ'
  el('#counter').textContent = field.value.length + ' / 1,500'
  const choices = [...form.querySelectorAll('input[name=topic]')]
  field.placeholder = examples[choices.findIndex(choice=>choice.checked)]
}

function error(text) {
  warn.textContent = text
  warn.hidden = false
}

form.addEventListener('input', update)
form.addEventListener('submit', async event => {
  event.preventDefault()
  if (submit.disabled) return
  const topic = form.querySelector('input[name=topic]:checked').value
  const message = field.value.trim()
  if (!message.replace(/[\s\u200B-\u200F\uFEFF]/gu,'') || message.length > 1500) {
    error('พิมพ์ข้อความ 1 ถึง 1,500 ตัวอักษรก่อนส่งคำแนะนำ')
    field.setAttribute('aria-invalid','true')
    field.focus()
    return
  }
  el('fieldset').disabled = field.disabled = submit.disabled = true
  warn.hidden = true
  label.textContent = 'กำลังส่ง…'
  const controller = new AbortController()
  const timer = setTimeout(()=>controller.abort(),15000)
  try {
    const res = await fetch('https://deadzone-inbox-thitidev11.vercel.app/api/feedback', {
      method:'POST', headers:{'Content-Type':'application/json'},
      credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
      body:JSON.stringify({topic,message}), signal:controller.signal
    })
    if (!res.ok || (await res.json())?.ok !== true) throw new Error()
    form.reset()
    el('#entry').hidden = true
    el('#thanks').hidden = false
    el('#thanks h1').focus()
  } catch {
    label.textContent = 'ลองส่งอีกครั้ง'
    error('ยังยืนยันการส่งไม่ได้ ตรวจการเชื่อมต่อแล้วลองส่งอีกครั้ง')
  } finally {
    clearTimeout(timer)
    el('fieldset').disabled = field.disabled = submit.disabled = false
  }
})
el('#again').addEventListener('click', () => {
  update()
  el('#thanks').hidden = true
  el('#entry').hidden = false
  form.querySelector('input:checked').focus()
})
update()
submit.disabled = false
