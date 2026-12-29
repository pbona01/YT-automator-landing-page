const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const moves = !matchMedia('(prefers-reduced-motion: reduce)').matches || location.search.includes('motion=full');
if (moves) document.documentElement.classList.add('full');

// Menu
const menu = $('#menu'), burger = $('.burger'), d = $('.d'), drop = $('.drop'), wide = matchMedia('(min-width:901px)');
const open = on => { burger.setAttribute('aria-expanded', on); menu.classList.toggle('on', on); }, help = on => d.setAttribute('aria-expanded', on), isHelp = () => d.getAttribute('aria-expanded') === 'true';
let wait, opened = 0;
burger.onclick = () => open(!menu.classList.contains('on'));
d.onclick = () => { if (Date.now() - opened > 600) help(!isHelp()); };
const mouse = e => e.pointerType === 'mouse' && wide.matches;
drop.addEventListener('pointerenter', e => { if (!mouse(e)) return; clearTimeout(wait); if (!isHelp()) opened = Date.now(); help(true); });
drop.addEventListener('pointerleave', e => { if (mouse(e)) wait = setTimeout(() => help(false), 180); });
drop.addEventListener('focusout', e => { if (wide.matches && e.relatedTarget && !drop.contains(e.relatedTarget)) help(false); });
document.addEventListener('click', e => { if (!e.target.closest('.top')) { open(false); help(false); } });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (isHelp()) { help(false); d.focus(); } else if (menu.classList.contains('on')) { open(false); burger.focus(); } });
const slim = () => $('.top').classList.toggle('on', scrollY > 8); addEventListener('scroll', slim, { passive: true }); slim();

// The strip starts with the middle video in the middle
const strip = $('.strip');
if (strip) {
  const c = strip.children[2], mid = () => strip.scrollTo({ left: c.offsetLeft - (strip.clientWidth - c.offsetWidth) / 2, behavior: 'instant' }); let mine = false;
  mid(); ['pointerdown', 'wheel', 'keydown', 'focusin'].forEach(e => strip.addEventListener(e, () => mine = true, { passive: true })); addEventListener('resize', () => mine || mid());
}

// Silent loops: play only while on screen. One button stops them all, and a tap plays or stops one style.
// They play even when the computer has animations off (many slow laptops do): they are the content, and they can be paused
const loops = $$('.clip video'), hold = $('.hold'); let paused = false;
const watch = new IntersectionObserver(l => l.forEach(x => { x.target.near = x.isIntersecting; run(x.target); }), { threshold: .2 });
function run(v) {
  if (v.near && !(v.mine ?? paused) && !(box && box.open)) { if (!v.src) { v.src = v.dataset.src; v.onplaying = () => { v.classList.add('go'); v.parentElement.classList.add('on'); }; v.onpause = () => v.parentElement.classList.remove('on'); } v.play().catch(() => {}); }
  else v.pause();
}
const label = () => { hold.setAttribute('aria-pressed', paused); hold.lastElementChild.textContent = paused ? 'Play the clips' : 'Pause the clips'; };
const box = $('.player');
if (hold) { hold.hidden = false; label(); hold.onclick = () => { paused = !paused; label(); loops.forEach(v => { v.mine = undefined; run(v); }); };
  $$('button.scr').forEach(b => b.onclick = () => { const v = b.querySelector('video'); v.near = true; v.mine = !v.paused; run(v); });
  loops.forEach(v => watch.observe(v)); }

// A sample opens in a window with sound
if (box) {
  const v = box.querySelector('video'); let from;
  $$('[data-play]').forEach(a => a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); from = a; $('#pt').textContent = a.querySelector('b').textContent; const s = $('#sync'); if (s) s.pause();
    v.poster = `/img/${a.dataset.play}-big.webp`; v.src = a.getAttribute('href'); box.showModal(); loops.forEach(run); v.play().catch(() => {});
  });
  $('.shut').onclick = () => box.close(); box.onclick = e => { if (e.target === box) box.close(); };
  box.onclose = () => { v.pause(); v.removeAttribute('src'); v.load(); loops.forEach(run); if (from) from.focus({ preventScroll: true }); };
}

// Script beside the video: the spoken line lights up, and a line jumps to its scene
const sync = $('#sync');
if (sync) {
  const lines = $$('.read a'), mark = () => { let n = -1; lines.forEach((b, i) => { if (sync.currentTime + .15 >= +b.dataset.t) n = i; }); lines.forEach((b, i) => { b.classList.toggle('now', i === n); i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); }); };
  lines.forEach(b => b.onclick = e => { e.preventDefault(); const go = () => { sync.currentTime = +b.dataset.t; mark(); }; waitFor(); sync.readyState ? go() : sync.addEventListener('loadedmetadata', go, { once: true }); sync.play().catch(() => {}); });
  sync.ontimeupdate = mark; mark();
  let slow; const load = $('.load'), waitFor = () => { clearTimeout(slow); slow = setTimeout(() => load.textContent = 'Loading the scene', 250); };
  ['playing', 'error', 'pause'].forEach(e => sync.addEventListener(e, () => { clearTimeout(slow); load.textContent = ''; }));
  sync.addEventListener('seeking', () => { if (!sync.paused) waitFor(); }); sync.addEventListener('seeked', () => { clearTimeout(slow); if (sync.readyState > 2) load.textContent = ''; });
}

// Styles page: show one topic at a time
const picker = $('.picker');
if (picker) {
  picker.hidden = false; const bs = [...picker.children], show = (g, move) => { bs.forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g)); $$('.set').forEach(s => s.hidden = g !== 'all' && s.id !== g); if (move && picker.getBoundingClientRect().top < 80) picker.scrollIntoView({ block: 'start', behavior: 'instant' }); };
  bs.forEach(b => b.onclick = () => show(b.dataset.g, true)); const h = location.hash.slice(1); if (bs.some(b => b.dataset.g === h)) show(h);
}

// Which advert brought them (same place the old site kept it), sent with the order
const advert = () => { const K = 'yta_utm_attribution_v1', q = new URLSearchParams(location.search), o = {}; for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ttclid']) { const v = (q.get(k) || '').trim(); if (v) o[k] = v.slice(0, 120); }
  try { if (Object.keys(o).length) sessionStorage.setItem(K, JSON.stringify(o)); else return JSON.parse(sessionStorage.getItem(K)) || {}; } catch {} return o; };
advert();

// A GitHub username, also when someone types @name or pastes their profile link
const gitName = t => t.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '').replace(/^@+/, '').replace(/[/?#].*$/, ''), gitOk = t => /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(t);

// Order form. The preview sends nothing; the real site opens Paystack.
const form = $('form');
if (form) {
  const say = { name: 'your full name', email: 'your email', whatsapp: 'your WhatsApp number', github: 'your GitHub username' }, err = $('.err'), pay = form.querySelector('.btn');
  const pick = () => { const e = form.edition.value; $('.sum').textContent = $('.sum2').textContent = e === 'pc' ? '₦30,000' : '₦15,000'; $('.which').textContent = e === 'pc' ? 'PC Studio' : 'Mobile Edition'; $$('.ck.pc,.ck.mobile').forEach(l => { const on = l.classList.contains(e); l.hidden = !on; l.querySelector('input').disabled = !on; }); };
  if (location.hash === '#mobile') form.edition.value = 'mobile';
  $$('[name=edition]').forEach(r => r.onchange = pick); pick(); pay.disabled = false;
  const gh = form.elements.github, to = $('.to'), a = to.querySelector('a');
  const invite = () => { const n = gitName(gh.value), ok = gitOk(n); gh.setCustomValidity(gh.value.trim() && !ok ? 'x' : ''); to.hidden = !ok; if (ok) { a.textContent = 'github.com/' + n; a.href = 'https://github.com/' + n; } };
  gh.oninput = invite; gh.onchange = () => { const n = gitName(gh.value); if (gitOk(n)) gh.value = n; invite(); }; invite();
  form.onsubmit = e => {
    e.preventDefault(); gh.onchange(); $$('.fe').forEach(x => x.hidden = true); $$('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    const bad = [...form.elements].filter(x => x.willValidate && (!x.checkValidity() || (x.type === 'text' && !x.value.trim()))); err.hidden = !bad.length;
    if (bad.length) {
      bad.forEach(x => { x.setAttribute('aria-invalid', 'true'); const n = document.getElementById(x.name + 'e'); if (n) { n.hidden = false; n.textContent = (x.value.trim() ? 'Please check ' : 'Please add ') + say[x.name] + '.'; } });
      const boxes = bad.some(x => x.type === 'checkbox');
      const empty = bad.filter(x => x.type !== 'checkbox' && !x.value.trim()), wrong = bad.filter(x => x.type !== 'checkbox' && x.value.trim());
      err.textContent = empty.length ? 'Please add ' + empty.map(x => say[x.name]).join(', ').replace(/, ([^,]*)$/, ' and $1') + (boxes ? ', and tick each box.' : '.') : wrong.length ? 'Please check ' + say[wrong[0].name] + '.' : 'Please tick each box to confirm.';
      bad[0].focus(); return;
    }
    if ('live' in form.dataset) return order();
    try { sessionStorage.setItem('yta_sample', JSON.stringify({ plan: form.edition.value, githubUsername: gh.value })); } catch {}
    location.href = '/success/';
  };
  const order = async () => {
    const v = n => form.elements[n].value.trim(), on = n => form.elements[n].checked, pc = form.edition.value === 'pc', words = pay.innerHTML;
    const fail = t => { err.hidden = false; err.textContent = t; pay.disabled = false; pay.innerHTML = words; pay.focus(); };
    pay.disabled = true; pay.textContent = 'Opening Paystack';
    try {
      const r = await fetch('/api/payment/initialize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan: form.edition.value, fullName: v('name'), email: v('email'), whatsapp: v('whatsapp'), githubUsername: v('github'), confirmComputer: pc ? on('computer') : on('phone'), confirmAgent: pc ? on('agent') : true, confirmApiSeparate: on('costs'), utm: advert() }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok && /^https:\/\//.test(d.authorizationUrl || '')) { location.href = d.authorizationUrl; return; }
      const f = d.fieldErrors || {}, at = { fullName: 'name', email: 'email', whatsapp: 'whatsapp', githubUsername: 'github' }; let first;
      for (const k in at) if (f[k]) { const x = form.elements[at[k]], n = document.getElementById(at[k] + 'e'); x.setAttribute('aria-invalid', 'true'); n.hidden = false; n.textContent = 'Please check ' + say[at[k]] + '.'; first = first || x; }
      fail(first ? 'Please check the marked details.' : 'We couldn’t open Paystack. No money was taken. Please try again, or message us on WhatsApp.'); if (first) first.focus();
    } catch { fail('We couldn’t reach the payment page. No money was taken. Please check your connection and try again.'); }
  };
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
}

// After paying: the order, then the setup steps
const slip = $('#receipt');
if (slip) {
  const q = new URLSearchParams(location.search), ref = q.get('reference') || q.get('trxref'), part = c => slip.querySelector(c), only = c => ['.wait', '.paid', '.unpaid'].forEach(x => part(x).hidden = x !== c);
  // WhatsApp opens with the order already written in the message
  const chat = d => slip.querySelectorAll('.ask').forEach(x => { const r = d.reference ? ' My order reference is ' + d.reference + '.' : '', u = d.githubUsername ? ' My GitHub username is ' + d.githubUsername + '.' : '';
    x.href = x.href.split('?')[0] + '?text=' + encodeURIComponent({ name: 'Hello, I typed the wrong GitHub username for YT Automator.' + r + ' The right username is: ', pay: 'Hello, I need help with my YT Automator payment.' + r, help: 'Hello, I have a question about YT Automator.' + r + u + ' ' }[x.dataset.ask]); });
  const paid = d => {
    const phone = d.plan === 'mobile', dl = part('.receipt'); dl.textContent = '';
    for (const [k, x] of [['Edition', phone ? 'Mobile Edition' : 'PC Studio'], ['Paid', '₦' + Number(d.amountPaidNgn).toLocaleString('en-NG')], ['Order reference', d.reference], ['GitHub username', d.githubUsername], ['Email', d.email]]) if (x) { const w = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = x; w.append(a, b); dl.append(w); }
    if (d.githubUsername) part('.user').textContent = d.githubUsername;
    slip.querySelectorAll('.paid .pc').forEach(x => x.hidden = phone); slip.querySelectorAll('.paid .mobile').forEach(x => x.hidden = !phone); chat(d); only('.paid');
  };
  const no = t => { part('.why').textContent = t; if (ref) { part('.ref').hidden = false; part('.ref b').textContent = ref; } part('.again').hidden = !ref; chat({ reference: ref }); only('.unpaid'); part('.unpaid').focus(); };
  const check = async () => {
    if (!ref) return no('This page has no order reference.');
    only('.wait');
    try {
      const r = await fetch('/api/payment/verify?reference=' + encodeURIComponent(ref)), d = await r.json();
      if (!d.verified) return no(r.ok ? 'Paystack says this payment is not complete.' : 'We couldn’t check it with Paystack just now.');
      paid(d); part('.paid').focus();
    } catch { no('We couldn’t reach the payment check. Please check your connection.'); }
  };
  if ('live' in slip.dataset) { part('.again').onclick = check; check(); }
  else { let d = {}; try { d = JSON.parse(sessionStorage.getItem('yta_sample')) || {}; } catch {} const m = d.plan === 'mobile'; paid({ plan: m ? 'mobile' : 'pc', amountPaidNgn: m ? 15000 : 30000, reference: 'SAMPLE', githubUsername: d.githubUsername || 'yourusername' }); }
  slip.querySelectorAll('.copy').forEach(b => b.onclick = async () => {
    const pre = document.getElementById(b.dataset.of), ok = b.nextElementSibling;
    try { await navigator.clipboard.writeText(pre.textContent); ok.textContent = 'Copied. Now paste it in your coding agent.'; }
    catch { pre.closest('details').open = true; getSelection().selectAllChildren(pre); ok.textContent = 'The prompt is selected below. Copy it from there.'; }
  });
}

// Sections fade in once
const seen = new IntersectionObserver(l => l.forEach(x => { if (x.isIntersecting) { x.target.classList.add('show'); seen.unobserve(x.target); } }), { threshold: .04, rootMargin: '0px 0px -5% 0px' });
$$('.in').forEach(x => seen.observe(x));
