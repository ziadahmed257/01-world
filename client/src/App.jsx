import { useEffect, useRef, useState } from 'react'

// 01 World — الصفحة الرئيسية (الخط المتصل)
// React version of the exported static homepage. Registered area (client /
// media buyer / admin) is a later phase per Amir's brief, so this file is
// the public homepage only. All numbers / works are labelled demo data.

const BOOK_SERVICES = [
  'التسويق والإعلانات',
  'الهوية البصرية',
  'التصوير وإنتاج المحتوى',
  'المواقع والتطبيقات والأنظمة',
  'أكتر من خدمة / مش متأكد لسه',
]

export default function App() {
  const wrapRef = useRef(null)
  const svgRef = useRef(null)
  const pathBgRef = useRef(null)
  const pathRef = useRef(null)
  const travel1Ref = useRef(null)
  const travel2Ref = useRef(null)
  const dotsBoxRef = useRef(null)
  const layerRef = useRef(null)
  const dotsRef = useRef([])

  const [form, setForm] = useState({
    name: '', company: '', phone: '', email: '', service: '', type: 'استشارة', msg: '',
  })
  const [done, setDone] = useState(null) // { kind: 'error'|'ok', text?, name?, service?, type?, phone? }
  const [dlUrl, setDlUrl] = useState('')

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  /* ---------- Connected line drawn on scroll ---------- */
  useEffect(() => {
    const wrap = wrapRef.current
    const svg = svgRef.current
    const pathBg = pathBgRef.current
    const path = pathRef.current
    if (!wrap || !svg || !pathBg || !path) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let pathLen = 0
    let ticking = false

    function moveTravel() {
      const t1 = travel1Ref.current
      const t2 = travel2Ref.current
      if (reduced || !pathLen) {
        if (t1) t1.style.display = 'none'
        if (t2) t2.style.display = 'none'
        return
      }
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const prog = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      ;[[t1, prog], [t2, Math.max(0, prog - 0.035)]].forEach(([el, p]) => {
        if (!el) return
        try {
          const pt = path.getPointAtLength(p * pathLen)
          el.setAttribute('cx', pt.x)
          el.setAttribute('cy', pt.y)
        } catch (e) { /* ignore */ }
      })
    }

    function onScroll() {
      if (reduced) {
        dotsRef.current.forEach((d) => d.classList.add('on'))
        return
      }
      const doc = document.documentElement
      const max = doc.scrollHeight - window.innerHeight
      const prog = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      const drawProg = Math.min(1, prog * 1.12)
      path.style.strokeDashoffset = pathLen * (1 - drawProg)
      const tipY = drawProg * wrap.scrollHeight
      dotsRef.current.forEach((d) => {
        const y = parseFloat(d.style.top)
        d.classList.toggle('on', y <= tipY + 40)
      })
      moveTravel()
      ticking = false
    }

    function buildPath() {
      dotsRef.current.forEach((d) => d.remove())
      dotsRef.current = []
      const W = wrap.clientWidth
      const H = wrap.scrollHeight
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H)
      svg.setAttribute('height', H)
      const sections = Array.from(wrap.querySelectorAll('[data-journey]'))
      const pts = []
      const wrapRect = wrap.getBoundingClientRect()
      sections.forEach((sec, i) => {
        const r = sec.getBoundingClientRect()
        let y = (r.top - wrapRect.top) + Math.min(r.height * 0.45, 300)
        const x = W * (i % 2 === 0 ? 0.955 : 0.90)
        if (i === 0) y = (r.top - wrapRect.top) + 60
        pts.push({ x, y })
      })
      pts.unshift({ x: W * 0.955, y: 6 })
      let d = 'M ' + pts[0].x + ' ' + pts[0].y
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1]
        const p1 = pts[i]
        const midY = (p0.y + p1.y) / 2
        d += ' C ' + p0.x + ' ' + midY + ', ' + p1.x + ' ' + midY + ', ' + p1.x + ' ' + p1.y
      }
      pathBg.setAttribute('d', d)
      path.setAttribute('d', d)
      pathLen = path.getTotalLength()
      path.style.strokeDasharray = pathLen
      path.style.strokeDashoffset = reduced ? 0 : pathLen
      pts.slice(1).forEach((p) => {
        const dot = document.createElement('span')
        dot.className = 'journey-dot'
        dot.style.left = p.x + 'px'
        dot.style.top = p.y + 'px'
        if (dotsBoxRef.current) dotsBoxRef.current.appendChild(dot)
        dotsRef.current.push(dot)
      })
      onScroll()
    }

    const onScrollReq = () => {
      if (!ticking) {
        ticking = true
        requestAnimationFrame(onScroll)
      }
    }
    let rt
    const onResize = () => {
      clearTimeout(rt)
      rt = setTimeout(buildPath, 200)
    }
    window.addEventListener('scroll', onScrollReq, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('load', buildPath)
    buildPath()
    return () => {
      window.removeEventListener('scroll', onScrollReq)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('load', buildPath)
      clearTimeout(rt)
      dotsRef.current.forEach((d) => d.remove())
      dotsRef.current = []
    }
  }, [])

  /* ---------- Reveal on scroll + animated counters + bars ---------- */
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduced) document.body.classList.add('anim')
    function animateCount(el) {
      const target = parseFloat(el.getAttribute('data-count')) || 0
      const suffix = el.getAttribute('data-suffix') || ''
      if (reduced) {
        el.textContent = target + suffix
        return
      }
      let start = null
      function tick(ts) {
        if (!start) start = ts
        const k = Math.min(1, (ts - start) / 1200)
        const eased = 1 - Math.pow(1 - k, 3)
        el.textContent = Math.round(target * eased) + suffix
        if (k < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }
    let io = null
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return
          en.target.classList.add('in')
          en.target.querySelectorAll('.count').forEach(animateCount)
          if (en.target.classList.contains('count')) animateCount(en.target)
          io.unobserve(en.target)
        })
      }, { threshold: 0.18 })
      document.querySelectorAll('.reveal, .dash, .hero-card, section').forEach((el) => io.observe(el))
      document.querySelectorAll('.bar').forEach((b) => io.observe(b))
    } else {
      document.querySelectorAll('.reveal, .dash, .hero-card, section').forEach((el) => {
        el.classList.add('in')
        el.querySelectorAll('.count').forEach(animateCount)
      })
    }
    return () => {
      if (io) io.disconnect()
      document.body.classList.remove('anim')
    }
  }, [])

  /* ---------- Gentle mouse parallax on floating shapes ---------- */
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const layer = layerRef.current
    if (!layer || reduced || !window.matchMedia('(pointer:fine)').matches) return
    let mx = 0
    let my = 0
    let cx = 0
    let cy = 0
    let raf = 0
    let alive = true
    const onMove = (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 22
      my = (e.clientY / window.innerHeight - 0.5) * 16
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    const loop = () => {
      if (!alive) return
      cx += (mx - cx) * 0.05
      cy += (my - cy) * 0.05
      layer.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.removeEventListener('mousemove', onMove)
    }
  }, [])

  /* ---------- Booking form ---------- */
  function handleBook(e) {
    e.preventDefault()
    const name = form.name.trim()
    const phone = form.phone.trim()
    if (!name || !phone || !form.service) {
      setDone({ kind: 'error', text: 'من فضلك كمّل الاسم ورقم الموبايل واختار الخدمة، وبعدين ابعت.' })
      return
    }
    const lines = [
      'طلب جديد من موقع 01 World',
      'الاسم: ' + name,
      'الشركة/المشروع: ' + (form.company.trim() || '—'),
      'الموبايل: ' + phone,
      'الإيميل: ' + (form.email.trim() || '—'),
      'الخدمة: ' + form.service,
      'نوع الطلب: ' + form.type,
      'الفكرة: ' + (form.msg.trim() || '—'),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    setDlUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return url
    })
    setDone({ kind: 'ok', name, service: form.service, type: form.type, phone })
  }

  return (
    <div>
      <header>
        <div className="header-in">
          <a className="logo" href="#top" aria-label="01 World — الرئيسية">
            <span className="logo-mark"><span>01</span></span>
            <span>World<small>01 WORLD · من الفكرة للناس</small></span>
          </a>
          <nav className="main-nav" aria-label="التنقل الرئيسي">
            <a href="#services">خدماتنا</a>
            <a href="#platform">المنصة</a>
            <a href="#work">أعمالنا</a>
            <a href="#process">إزاي بنشتغل</a>
            <a href="#markets">أسواقنا</a>
            <a href="#professor">البروفسير</a>
          </nav>
          <div className="header-actions">
            <a className="btn btn-ghost btn-book" href="#book">احجز اجتماع</a>
            <a className="btn btn-platform" href="#platform">الدخول للمنصة <span className="arr" aria-hidden="true">←</span></a>
          </div>
        </div>
      </header>

      <div className="float-layer" aria-hidden="true" ref={layerRef}>
        <span className="fshape fs1" />
        <span className="fshape fs2" />
        <span className="fshape fs3" />
        <span className="fshape fs4" />
        <span className="fs-dots" />
      </div>

      <div className="page-wrap" id="pageWrap" ref={wrapRef}>
        <svg id="journey-svg" ref={svgRef} aria-hidden="true" focusable="false">
          <path id="journey-path-bg" ref={pathBgRef} d="" />
          <path id="journey-path" ref={pathRef} d="" />
          <circle className="travel-dot" ref={travel1Ref} r="7" fill="#FF8A70" stroke="#fff" strokeWidth="2.5" />
          <circle className="travel-dot" ref={travel2Ref} r="5" fill="#8FD6C4" stroke="#fff" strokeWidth="2" />
        </svg>
        <div ref={dotsBoxRef} aria-hidden="true" />

        <main id="top">
          {/* 1) Hero */}
          <section className="hero" data-journey>
            <div className="wrap hero-grid">
              <div>
                <span className="kicker">شركة تسويق إلكتروني وإنتاج وتقنية</span>
                <h1>
                  <span className="hw" style={{ '--i': 0 }}>فكرتك</span>{' '}
                  <span className="hw" style={{ '--i': 1 }}>تستاهل</span><br />
                  <span className="hw" style={{ '--i': 2 }}>تبقى</span>{' '}
                  <span className="hw hl-mint" style={{ '--i': 3 }}>براند</span>…<br />
                  <span className="hw" style={{ '--i': 4 }}>وإحنا</span>{' '}
                  <span className="hw hl-coral" style={{ '--i': 5 }}>نوصّلها للناس.</span>
                </h1>
                <p className="hero-lead">إحنا <strong>01 World</strong> — نحوّل فكرتك لبراند واضح: هوية، محتوى، إعلانات، وموقع أو نظام، وكل خطوة في الشغل قدام عينك على منصتنا من أول يوم لحد التسليم.</p>
                <div className="hero-ctas">
                  <a className="btn btn-coral btn-breathe" href="#book">احجز اجتماع <span className="arr" aria-hidden="true">←</span></a>
                  <a className="btn btn-ghost" href="#work">شوف أعمالنا</a>
                </div>
                <div className="hero-meta">
                  <span>مصر والخليج</span>
                  <span>٤ خدمات تحت سقف واحد</span>
                  <span>متابعة حية لمشروعك</span>
                </div>
              </div>
              <div className="hero-card reveal" aria-label="لمحة من نظام متابعة الشغل">
                <h3>مشروعك بيتحرك — وانت شايف <span className="demo-tag">بيانات تجريبية</span></h3>
                <p>دي لمحة من نظام متابعة الشغل: نسبة تقدم كل مرحلة، والموافقات اللي مستنياك.</p>
                <div className="mini-progress">
                  <div className="row">
                    <div className="row-top"><span>الهوية البصرية</span><span className="count" data-count="100" data-suffix="%">0%</span></div>
                    <div className="bar"><i style={{ '--w': '100%' }} /></div>
                  </div>
                  <div className="row">
                    <div className="row-top"><span>تصوير وإنتاج المحتوى</span><span className="count" data-count="70" data-suffix="%">0%</span></div>
                    <div className="bar"><i className="coral" style={{ '--w': '70%' }} /></div>
                  </div>
                  <div className="row">
                    <div className="row-top"><span>حملة الإطلاق</span><span className="count" data-count="40" data-suffix="%">0%</span></div>
                    <div className="bar"><i style={{ '--w': '40%' }} /></div>
                  </div>
                </div>
                <div className="foot">
                  <span className="chip">موافقة مستنية ردك: تصميم ٣</span>
                  <span className="chip">آخر تسليم: النهارده</span>
                </div>
              </div>
            </div>
          </section>

          <div className="marquee" aria-hidden="true">
            <div className="marquee-track">
              <span>تسويق وإعلانات <i>✦</i> هوية بصرية <i>✦</i> تصوير وإنتاج محتوى <i>✦</i> مواقع وأنظمة <i>✦</i> نظام متابعة الشغل <i>✦</i></span>
              <span>تسويق وإعلانات <i>✦</i> هوية بصرية <i>✦</i> تصوير وإنتاج محتوى <i>✦</i> مواقع وأنظمة <i>✦</i> نظام متابعة الشغل <i>✦</i></span>
            </div>
          </div>

          {/* 2) Services */}
          <section className="services" id="services" data-journey>
            <div className="wrap">
              <span className="kicker">إيه بنقدم</span>
              <h2 className="sec-title">أربع خدمات… وخط واحد بيوصّلهم ببعض</h2>
              <p className="sec-sub">مش كل خدمة لوحدها. الهوية بتغذي المحتوى، والمحتوى بيغذي الإعلانات، والموقع بيجمع كل ده قدام عميلك.</p>
              <div className="svc-grid">
                <article className="svc reveal">
                  <div className="num">01</div>
                  <h3>التسويق والإعلانات</h3>
                  <p>استراتيجية وحملات مدروسة على المنصات اللي جمهورك عليها، بتقارير واضحة بتوريك كل جنيه راح فين وجاب إيه — من غير وعود مضمونة، بشغل موثّق بالأرقام.</p>
                  <ul><li>إدارة حملات</li><li>استراتيجية محتوى</li><li>تقارير أداء</li></ul>
                </article>
                <article className="svc reveal d1">
                  <div className="num">02</div>
                  <h3>الهوية البصرية</h3>
                  <p>من فكرة البراند للوجو ونظام تصميم كامل: ألوان وخطوط وأسلوب بيتكلم بصوت واحد في كل مكان يظهر فيه اسمك.</p>
                  <ul><li>لوجو</li><li>دليل هوية</li><li>مطبوعات وتغليف</li></ul>
                </article>
                <article className="svc reveal d2">
                  <div className="num">03</div>
                  <h3>التصوير وإنتاج المحتوى</h3>
                  <p>فكرة وتصوير ومونتاج تحت سقف واحد: صور وريلز وفيديوهات معمولة لمنتجك الحقيقي ولجمهورك، مش محتوى عام.</p>
                  <ul><li>تصوير منتجات</li><li>ريلز وفيديو</li><li>موشن جرافيك</li></ul>
                </article>
                <article className="svc reveal d3">
                  <div className="num">04</div>
                  <h3>المواقع والتطبيقات والأنظمة</h3>
                  <p>مواقع وتطبيقات وأنظمة مخصصة لشركتك: من صفحة تعريفية لنظام يدير شغلك كله، بتصميم سريع وواضح على الموبايل قبل الديسكتوب.</p>
                  <ul><li>مواقع شركات</li><li>متاجر إلكترونية</li><li>أنظمة داخلية</li></ul>
                </article>
                <article className="svc svc-wide reveal">
                  <div className="num">05</div>
                  <h3>نظام متابعة الشغل — جزء أساسي من 01 World</h3>
                  <p>كل عميل له حساب على منصتنا: بيشوف نسبة تقدم مشروعه، يوافق على النسخ أو يطلب تعديل، ويتابع نتايج إعلاناته وتقاريره الشهرية — من غير ما يسأل «وصلنا لفين؟» ولا مرة.</p>
                  <ul><li>تقدم بالنسب</li><li>موافقات وتعديلات</li><li>مكتبة ملفات</li><li>تقارير شهرية</li></ul>
                </article>
              </div>
            </div>
          </section>

          {/* 3) Platform */}
          <section id="platform" data-journey>
            <div className="wrap">
              <span className="kicker">المنصة</span>
              <h2 className="sec-title">شغلك كله قدامك، لحظة بلحظة</h2>
              <p className="sec-sub">منصة 01 World هي المكان اللي بتتابع منه مشروعك: إيه اتعمل، إيه جاي، وإيه مستني موافقتك. <span className="demo-tag">اللقطات بأرقام تجريبية للتوضيح</span></p>
              <div className="platform-grid">
                <div className="feat-list">
                  <div className="feat reveal">
                    <div className="ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E3A43" strokeWidth="2" strokeLinecap="round"><path d="M4 19V5" /><path d="M4 15c3-2 5 2 8 0s5 2 8 0V6c-3 2-5-2-8 0S7 8 4 6" /></svg></div>
                    <div><h3>تقدم بالنسب المئوية</h3><p>نسبة تقدم كل مشروع وكل مرحلة فيه — خطة، محتوى، تصميم، تصوير، مونتاج، تقرير — محسوبة من المسلّمات المتفق عليها.</p></div>
                  </div>
                  <div className="feat reveal">
                    <div className="ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E3A43" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></div>
                    <div><h3>موافقات واضحة</h3><p>كل نسخة توصلك بعد مراجعتنا الداخلية، توافق عليها أو تطلب تعديل بملاحظة محددة — وكل خطوة متسجلة بتوقيتها.</p></div>
                  </div>
                  <div className="feat reveal">
                    <div className="ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E3A43" strokeWidth="2" strokeLinecap="round"><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-8" /><path d="M22 20H2" /></svg></div>
                    <div><h3>نتايج الإعلانات مبسطة</h3><p>أرقام حملاتك بشكل مفهوم من غير مصطلحات معقدة، وتقرير شهري بيجمع الشغل والنتايج في مكان واحد.</p></div>
                  </div>
                  <div className="feat reveal">
                    <div className="ic" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0E3A43" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg></div>
                    <div><h3>تواصل من غير تشتت</h3><p>رسايل وإشعارات وملفات مشروعك كلها في حسابك — مش متبعترة بين واتساب وإيميلات.</p></div>
                  </div>
                </div>

                <div className="dash reveal" role="img" aria-label="لقطة توضيحية من منصة 01 World: تقدم مشروع، موافقات معلقة، ومؤشرات نتائج الإعلانات بأرقام تجريبية">
                  <div className="dash-head">
                    <span className="dots" aria-hidden="true"><i /><i /><i /></span>
                    <strong>منصة العميل — مشروع إطلاق براند</strong>
                    <span className="demo-tag">بيانات تجريبية</span>
                  </div>
                  <div className="dash-body">
                    <div className="dash-proj">
                      <div className="row-top"><span>التقدم الكلي للمشروع</span><span className="count" data-count="68" data-suffix="%">0%</span></div>
                      <div className="bar"><i style={{ '--w': '68%' }} /></div>
                    </div>
                    <div className="dash-proj">
                      <div className="row-top"><span>مرحلة التصوير والمونتاج</span><span className="count" data-count="85" data-suffix="%">0%</span></div>
                      <div className="bar"><i className="mint" style={{ '--w': '85%' }} /></div>
                    </div>
                    <div className="dash-cols">
                      <div className="dash-box">
                        <h4>موافقات مستنية ردك</h4>
                        <div className="approve"><span>تصميم بوست الإطلاق — نسخة ٣</span><span className="st st-wait">بانتظارك</span></div>
                        <div className="approve"><span>ريل تعريفي — نسخة ٢</span><span className="st st-wait">بانتظارك</span></div>
                        <div className="approve"><span>شعار فرعي للمنتج</span><span className="st st-ok">تمت الموافقة</span></div>
                      </div>
                      <div className="dash-box">
                        <h4>نتايج إعلانات الشهر</h4>
                        <div className="kpi-row">
                          <div className="kpi"><b>١٢٤ ألف</b><span>مشاهدة</span></div>
                          <div className="kpi"><b>٣٬٨٠٠</b><span>تفاعل</span></div>
                          <div className="kpi"><b>٤٦٠</b><span>رسالة واستفسار</span></div>
                        </div>
                        <p style={{ fontSize: '.8rem', color: 'var(--ink-soft)', marginTop: '.6rem' }}>أرقام توضيحية لشكل العرض داخل المنصة، مش نتايج عميل حقيقي.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4) Work */}
          <section className="work" id="work" data-journey>
            <div className="wrap">
              <span className="kicker">أعمالنا</span>
              <h2 className="sec-title">شغل من قطاعات مختلفة، بنفس الخط</h2>
              <p className="sec-sub">كل مشروع بيبدأ من فكرة ويمشي على نفس الرحلة: هوية، محتوى، إعلانات، ومتابعة على المنصة. <span className="demo-tag">أمثلة توضيحية لحين نشر دراسات الحالة المعتمدة</span></p>
              <div className="work-grid">
                <article className="proj reveal">
                  <div className="proj-art art-1"><svg viewBox="0 0 24 24" fill="none" stroke="#F7F2E7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></svg></div>
                  <div className="proj-body">
                    <div className="tags"><span>عقارات</span><span>هوية + موقع</span></div>
                    <h3>إطلاق هوية وموقع لشركة تطوير عقاري</h3>
                    <p>هوية بصرية كاملة وموقع يعرض المشاريع بوضوح، مع حملة إطلاق لتعريف السوق بالبراند الجديد.</p>
                  </div>
                </article>
                <article className="proj reveal">
                  <div className="proj-art art-2"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11h16" /><path d="M5 11a7 7 0 0 1 14 0" /><path d="M3 16h18" /><path d="M5 20h14" /></svg></div>
                  <div className="proj-body">
                    <div className="tags"><span>ضيافة وأغذية</span><span>تصوير + إعلانات</span></div>
                    <h3>محتوى وإعلانات لسلسلة مطاعم</h3>
                    <p>تصوير منتجات وريلز شهرية وإدارة حملات، والعميل بيتابع كل نسخة ونتايجها من حسابه على المنصة.</p>
                  </div>
                </article>
                <article className="proj reveal">
                  <div className="proj-art art-3"><svg viewBox="0 0 24 24" fill="none" stroke="#062026" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M6 7h15l-1.7 8.5a2 2 0 0 1-2 1.5H8.6a2 2 0 0 1-2-1.6L4 3H2" /><circle cx="9" cy="21" r="1.4" /><circle cx="17" cy="21" r="1.4" /></svg></div>
                  <div className="proj-body">
                    <div className="tags"><span>تجزئة</span><span>متجر إلكتروني</span></div>
                    <h3>متجر إلكتروني لبراند تجزئة</h3>
                    <p>متجر سريع على الموبايل مربوط بهوية البراند، مع تصوير منتجات وحملة تعريف بالمتجر الجديد.</p>
                  </div>
                </article>
                <article className="proj reveal">
                  <div className="proj-art art-4"><svg viewBox="0 0 24 24" fill="none" stroke="#8FD6C4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M10 21h4" /><path d="m10.5 8.5 4 2.5-4 2.5z" /></svg></div>
                  <div className="proj-body">
                    <div className="tags"><span>تعليم</span><span>إنتاج فيديو</span></div>
                    <h3>سلسلة فيديوهات تعليمية لمنصة تدريب</h3>
                    <p>تخطيط وتصوير ومونتاج سلسلة محتوى تعليمي، بجدول نشر وموافقات مرحلية على المنصة.</p>
                  </div>
                </article>
                <article className="proj reveal">
                  <div className="proj-art art-5"><svg viewBox="0 0 24 24" fill="none" stroke="#4A3418" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></svg></div>
                  <div className="proj-body">
                    <div className="tags"><span>خدمات</span><span>هوية + سوشيال</span></div>
                    <h3>تجديد حضور شركة خدمات على السوشيال</h3>
                    <p>هوية محدثة ونظام محتوى شهري ثابت، مع تقارير أداء مبسطة لإدارة الشركة كل شهر.</p>
                  </div>
                </article>
                <article className="proj reveal">
                  <div className="proj-art art-6"><svg viewBox="0 0 24 24" fill="none" stroke="#F7F2E7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="m8 9 3 3-3 3" /><path d="M13 15h4" /></svg></div>
                  <div className="proj-body">
                    <div className="tags"><span>تقنية</span><span>نظام مخصص</span></div>
                    <h3>نظام داخلي لإدارة طلبات شركة تقنية</h3>
                    <p>نظام ويب مخصص بصلاحيات حسب الدور، صممّناه وبنيناه وربطناه بموقع الشركة التعريفي.</p>
                  </div>
                </article>
              </div>
            </div>
          </section>

          {/* 5) Process */}
          <section id="process" data-journey>
            <div className="wrap">
              <span className="kicker">إزاي بنشتغل</span>
              <h2 className="sec-title">رحلة واضحة من الفكرة للتسليم</h2>
              <p className="sec-sub">خمس خطوات ثابتة في كل مشروع، مهما كان حجمه — وكل خطوة باينة عندك على المنصة أول ما تحصل.</p>
              <div className="steps">
                <div className="step reveal">
                  <div className="n">١</div>
                  <div><h3>بنفهم الفكرة</h3><p>اجتماع تعارف وبريف واضح: نشاطك، جمهورك، وهدفك من المشروع. من هنا بيبدأ الخط.</p></div>
                </div>
                <div className="step reveal">
                  <div className="n">٢</div>
                  <div><h3>بنرسم الخطة</h3><p>استراتيجية ومسلّمات متفق عليها بأوزان واضحة — دي اللي بتتحسب منها نسبة تقدم مشروعك بعد كده.</p></div>
                </div>
                <div className="step reveal">
                  <div className="n">٣</div>
                  <div><h3>بننتج الشغل</h3><p>هوية، تصوير، محتوى، أو كود — الفريق بيشتغل والنسخ بتترفع على حسابك مرحلة مرحلة.</p></div>
                </div>
                <div className="step reveal">
                  <div className="n">٤</div>
                  <div><h3>بتراجع وتوافق</h3><p>كل نسخة بتعدي مراجعتنا الداخلية الأول، وبعدين توصلك: توافق أو تطلب تعديل، وكل ده متسجل.</p></div>
                </div>
                <div className="step reveal">
                  <div className="n">٥</div>
                  <div><h3>إطلاق ومتابعة</h3><p>النشر والإطلاق، وبعده نتايج وتقارير شهرية — والخط بيكمل معاك من مشروع لمشروع.</p></div>
                </div>
              </div>
            </div>
          </section>

          {/* 6) Markets */}
          <section className="markets" id="markets" data-journey>
            <div className="wrap">
              <span className="kicker">القطاعات والأسواق</span>
              <h2 className="sec-title">بنبدأ من مصر والخليج… والطريق مفتوح</h2>
              <p className="sec-sub">بنشتغل مع أي نشاط عايز براند واضح وحضور رقمي مظبوط، وبنفهم طبيعة كل سوق بنشتغل فيه.</p>
              <div className="market-cards">
                <article className="market reveal">
                  <div className="flag">مصر</div>
                  <h3>سوقنا الأساسي</h3>
                  <p>فريقنا ومقرات شغلنا هنا، وبنخدم شركات من كل المحافظات في كل القطاعات.</p>
                  <span className="st2">شغالين دلوقتي</span>
                </article>
                <article className="market reveal">
                  <div className="flag">السعودية</div>
                  <h3>أول أسواق الخليج</h3>
                  <p>بنخدم عملاء في المملكة بمحتوى وإعلانات تراعي ذوق السوق السعودي وطبيعته.</p>
                  <span className="st2">شغالين دلوقتي</span>
                </article>
                <article className="market reveal">
                  <div className="flag">قطر</div>
                  <h3>ثاني أسواق الخليج</h3>
                  <p>حضور بيتنامى مع شركات قطرية في التجزئة والخدمات، بنفس نظام المتابعة والموافقات.</p>
                  <span className="st2">شغالين دلوقتي</span>
                </article>
              </div>
              <div className="sectors">
                <h3>قطاعات بنخدمها</h3>
                <div className="sector-chips">
                  <span>تجزئة ومتاجر</span><span>ضيافة وأغذية</span><span>عقارات</span><span>خدمات مهنية</span><span>تعليم وتدريب</span><span>تقنية وشركات ناشئة</span><span>صحة وعيادات</span><span>سياحة وفعاليات</span>
                </div>
                <p style={{ marginTop: '1.2rem', color: '#C4D8D2', fontSize: '.95rem' }}>ومن الخليج، الطريق مفتوح لأسواق أبعد — نفس الخط، نفس النظام، بأي لغة يحتاجها براندك.</p>
              </div>
            </div>
          </section>

          {/* 7) Professor */}
          <section id="professor" data-journey>
            <div className="wrap">
              <span className="kicker">محتوى تعليمي</span>
              <h2 className="sec-title">نصايح «البروفسير»</h2>
              <p className="sec-sub">شخصية البروفسير هي صوتنا التعليمي: نصايح قصيرة وعملية في التسويق والبراندنج، من شغل حقيقي بنعمله كل يوم.</p>
              <div className="prof-grid">
                <article className="prof-card reveal">
                  <div className="who"><span className="avatar" aria-hidden="true">ب</span><span><b>البروفسير</b><small>نصيحة في البراندنج</small></span></div>
                  <h3>قبل ما تعمل لوجو، جاوب على سؤال واحد</h3>
                  <p>عميلك بيختارك ليه وانت مش أرخص واحد؟ لو الإجابة مش واضحة في جملة، اللوجو مش هيحلها. ابدأ من الإجابة، والتصميم هييجي وراها.</p>
                  <a href="#book">عايز تبدأ هويتك صح؟ كلمنا ←</a>
                </article>
                <article className="prof-card reveal">
                  <div className="who"><span className="avatar" aria-hidden="true">ب</span><span><b>البروفسير</b><small>نصيحة في الإعلانات</small></span></div>
                  <h3>إعلان من غير صفحة مقنعة = فلوس بتطير</h3>
                  <p>الإعلان بيجيب الزائر، بس الصفحة هي اللي بتقنعه. قبل ما تزود ميزانية أي حملة، بص على الصفحة اللي بيروح لها: واضحة؟ سريعة؟ فيها خطوة تالية واحدة؟</p>
                  <a href="#services">شوف خدمة التسويق والإعلانات ←</a>
                </article>
                <article className="prof-card reveal">
                  <div className="who"><span className="avatar" aria-hidden="true">ب</span><span><b>البروفسير</b><small>نصيحة في المحتوى</small></span></div>
                  <h3>صور منتجك الحقيقي، مش صور جاهزة</h3>
                  <p>الناس بتشتري اللي شايفاه بعينها. جلسة تصوير واحدة مظبوطة لمنتجك الحقيقي بتفرق أكتر من شهور محتوى عام مالوش علاقة بيك.</p>
                  <a href="#services">شوف خدمة التصوير وإنتاج المحتوى ←</a>
                </article>
              </div>
            </div>
          </section>

          {/* 8) CTA / Book */}
          <section className="cta" id="book" data-journey>
            <div className="wrap">
              <div className="cta-grid">
                <div>
                  <h2>جاهز نحوّل فكرتك<br />لـ<span className="hl">براند واضح؟</span></h2>
                  <p className="lead">احجز اجتماع تعارف قصير: نسمع فكرتك، ونقولك بصراحة إيه أول خطوة صح ليها — من غير أي التزام.</p>
                  <ul className="cta-points">
                    <li><span className="tick" aria-hidden="true">✓</span> اجتماع أونلاين أو في مقرنا، حسب اللي يناسبك</li>
                    <li><span className="tick" aria-hidden="true">✓</span> بعد الاجتماع بيوصلك عرض واضح بالمسلّمات والمدة</li>
                    <li><span className="tick" aria-hidden="true">✓</span> عميل حالي؟ <a href="#platform" style={{ color: 'var(--mint)', fontWeight: 800 }}>ادخل منصتك من هنا</a></li>
                  </ul>
                </div>
                <form className="book" onSubmit={handleBook} noValidate>
                  <h3>احجز اجتماعك أو اطلب خدمة</h3>
                  <div className="f-row">
                    <label className="f">الاسم بالكامل
                      <input type="text" value={form.name} onChange={set('name')} autoComplete="name" placeholder="اسمك" />
                    </label>
                    <label className="f">اسم الشركة / المشروع
                      <input type="text" value={form.company} onChange={set('company')} autoComplete="organization" placeholder="شركتك أو مشروعك" />
                    </label>
                  </div>
                  <div className="f-row">
                    <label className="f">رقم الموبايل
                      <input type="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" placeholder="01xxxxxxxxx" />
                    </label>
                    <label className="f">البريد الإلكتروني
                      <input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="name@mail.com" />
                    </label>
                  </div>
                  <label className="f">الخدمة اللي محتاجها
                    <select value={form.service} onChange={set('service')}>
                      <option value="">— اختار الخدمة —</option>
                      {BOOK_SERVICES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: '.88rem', color: '#0E3A43', marginBottom: '.45rem' }}>نوع الطلب</p>
                    <div className="radio-row" role="radiogroup" aria-label="نوع الطلب">
                      {['استشارة', 'عقد شراكة', 'خدمة محددة'].map((t) => (
                        <label className="radio-pill" key={t}>
                          <input type="radio" name="type" value={t} checked={form.type === t} onChange={() => setForm((f) => ({ ...f, type: t }))} />
                          <span>{t}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <label className="f">احكيلنا عن فكرتك باختصار
                    <textarea rows="3" value={form.msg} onChange={set('msg')} placeholder="نبذة سريعة عن مشروعك وهدفك…" />
                  </label>
                  <button className="btn btn-coral" type="submit" style={{ width: '100%', fontSize: '1.02rem' }}>ابعت الطلب <span className="arr" aria-hidden="true">←</span></button>
                  <p className="form-note">بإرسال الطلب انت موافق على سياسة الخصوصية. بياناتك بتتستخدم للتواصل بخصوص طلبك بس.</p>
                  {done && done.kind === 'error' && (
                    <div className="form-done show" role="status" style={{ background: '#FFE3D9', borderColor: '#E85F3F', color: '#8A2E14' }}>{done.text}</div>
                  )}
                  {done && done.kind === 'ok' && (
                    <div className="form-done show" role="status">
                      تمام يا {done.name}، طلبك اتجهّز بالكامل: {done.service} — {done.type}.{' '}
                      <a href={dlUrl} download="01world-request.txt">حمّل نسخة من طلبك</a>{' '}
                      واحتفظ بيها لحد ما نأكد معاك معاد الاجتماع على رقم {done.phone}.
                    </div>
                  )}
                </form>
              </div>
            </div>
          </section>
        </main>

        <footer>
          <div className="foot-in">
            <div>
              <a className="logo" href="#top" aria-label="01 World">
                <span className="logo-mark"><span>01</span></span>
                <span>World</span>
              </a>
              <p style={{ marginTop: '.7rem', fontSize: '.92rem', maxWidth: '34ch' }}>شركة تسويق إلكتروني وإنتاج وتقنية. نحوّل فكرتك لبراند واضح — من الفكرة للناس.</p>
            </div>
            <div>
              <h4>روابط سريعة</h4>
              <ul>
                <li><a href="#services">خدماتنا</a></li>
                <li><a href="#platform">نظام متابعة الشغل</a></li>
                <li><a href="#work">أعمالنا</a></li>
                <li><a href="#book">احجز اجتماع</a></li>
              </ul>
            </div>
            <div>
              <h4>أسواقنا</h4>
              <ul>
                <li>مصر</li>
                <li>السعودية</li>
                <li>قطر</li>
                <li>وأسواق أبعد في الطريق</li>
              </ul>
            </div>
          </div>
          <div className="foot-bottom">
            <span>© 2026 01 World — كل الحقوق محفوظة</span>
            <span>فكرتك تستاهل تبقى براند</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
