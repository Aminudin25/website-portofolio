import { useEffect, useState } from 'react'
import './App.css'
import ProjectVideo from './ProjectVideo'

const CV_URL = '/cv/CV-Dede-Aminudin-Nurdinillah.pdf'
const EMAIL = 'aminudinnurdinillah0@gmail.com'

const skills = [
  {
    title: 'Bahasa',
    items: ['Go', 'PHP', 'C#', 'Python', 'JavaScript'],
  },
  {
    title: 'Framework',
    items: ['Gin Gonic', 'GoFiber', 'Echo', 'Laravel', 'CodeIgniter', 'WPF (.NET)'],
  },
  {
    title: 'API & Arsitektur',
    items: ['REST API', 'gRPC', 'JWT', 'Swagger', 'Microservices', 'Monolith'],
  },
  {
    title: 'Database & Queue',
    items: ['PostgreSQL', 'MySQL', 'SQLite', 'Redis', 'RabbitMQ'],
  },
  {
    title: 'Tools & Testing',
    items: ['Docker', 'Git', 'Postman', 'Playwright', 'Selenium', 'Katalon', 'Jira'],
  },
]

type WorkProject = {
  name: string
  stack: string[]
  note?: string
  points: string[]
}

type Experience = {
  period: string
  role: string
  company: string
  location: string
  summary: string
  projects: WorkProject[]
}

const experience: Experience[] = [
  {
    period: 'Jul 2026 — Sekarang',
    role: 'Backend Developer',
    company: 'Signal House',
    location: 'Kontrak',
    summary:
      'Membangun platform KOL Profiling untuk mengumpulkan, menganalisis, dan menyajikan profil Key Opinion Leader bagi tim marketing brand.',
    projects: [
      {
        name: 'KOL Profiling Platform',
        stack: ['Go', 'Playwright', 'PostgreSQL', 'JWT', 'Message Queue'],
        points: [
          'Merancang arsitektur microservice (scraper, auth, AI, dashboard) agar tiap layanan dapat dikembangkan dan di-scale secara independen.',
          'Membangun Scraper-Service dengan Go dan Playwright yang mengambil data terjadwal dari 8 platform (X, TikTok, Instagram, Threads, YouTube, Facebook, Google Maps, dan portal berita), lengkap dengan rate limit, retry, dan validasi data.',
          'Menormalisasi data dari scraper internal dan pihak ketiga, serta mendukung pencarian berdasarkan keyword milik tiap brand.',
          'Mengembangkan Auth-Service berbasis JWT dan mengintegrasikan AI-Service untuk menganalisis serta mengklasifikasikan profil KOL.',
          'Membangun Dashboard-Service untuk pencarian, filter, perbandingan, dan visualisasi metrik.',
          'Merancang skema database, indexing, dan optimasi query; menghubungkan antar-service melalui REST API dan message queue.',
        ],
      },
    ],
  },
  {
    period: 'Sep 2022 — Mei 2026',
    role: 'Programmer',
    company: 'PT 360 Solusi Teknologi',
    location: 'Bandung',
    summary:
      'Perusahaan konsultan IT. Menerjemahkan kebutuhan klien di sektor pendidikan dan perbankan menjadi aplikasi web dan desktop, dari pengembangan hingga maintenance dan troubleshooting. Detail klien dan data bersifat rahasia.',
    projects: [
      {
        name: 'Smart Campus Academic System',
        stack: ['Go', 'Gin Gonic', 'PostgreSQL'],
        note: '±1 tahun lebih, termasuk maintenance',
        points: [
          'Membangun produk sistem akademik untuk klien vendor yang memasarkannya ke perguruan tinggi, sebagai salah satu dari 2 backend developer.',
          'Merancang backend monolith dengan Gin Gonic untuk alur akademik end-to-end: pendaftaran mahasiswa, penjadwalan kelas, KRS, hingga penilaian.',
          'Membangun layanan feeder dengan Go untuk sinkronisasi otomatis data akademik ke Feeder DIKTI.',
          'Mengintegrasikan data penilaian dari sistem eLearning milik klien ke sistem akademik.',
          'Mengoptimalkan query dan struktur data bersama tim Frontend dan QA.',
        ],
      },
      {
        name: '360ShortLink.id',
        stack: ['PHP', 'Laravel'],
        points: [
          'Membangun backend layanan pemendek tautan, termasuk integrasi API dan keamanan.',
          'Mengoptimalkan query database dan cache untuk mempercepat respons server.',
        ],
      },
      {
        name: 'Data Scraping & Automation Tool',
        stack: ['Python', 'Selenium', 'pandas', 'openpyxl'],
        points: [
          'Membangun bot scraping yang mengambil data nasabah dari aplikasi web internal klien secara otomatis, mulai dari login hingga pencarian berdasarkan ID nasabah.',
          'Merancang alur berbasis Excel: karyawan cukup mengisi daftar ID nasabah sebagai input, lalu hasil scraping dirapikan dan diekspor ke file Excel baru.',
          'Menggantikan proses pengambilan data manual satu per satu oleh karyawan.',
        ],
      },
      {
        name: 'Bank Withholding Tax Recon & Settlement',
        stack: ['C#', 'WPF', '.NET', 'VBA'],
        points: [
          'Menganalisis proses rekonsiliasi pajak bank yang sebelumnya berjalan di macro VBA Excel, lalu memigrasikannya menjadi aplikasi desktop.',
          'Membangun alur migrasi data: file rekonsiliasi Excel yang sudah dilaporkan diimpor sekali sebagai data awal, lalu proses bulan-bulan berikutnya sepenuhnya berjalan di aplikasi.',
          'Mengotomatisasi validasi, pencocokan transaksi, deteksi selisih pajak, dan settlement hingga menghasilkan laporan akhir bulanan.',
        ],
      },
      {
        name: 'Sistem Pelaporan SLIK OJK',
        stack: ['C#', 'WPF', '.NET'],
        points: [
          'Mengembangkan ulang aplikasi pelaporan SLIK OJK yang sudah ada agar lebih modern dan mudah dipelihara.',
          'Mengotomatisasi penyusunan, validasi, dan penyerahan laporan data kredit nasabah sesuai regulasi OJK.',
          'Membangun validation engine untuk mendeteksi anomali data sebelum dilaporkan, dan mengoptimalkan proses ETL dari core banking.',
        ],
      },
    ],
  },
]

type Project = {
  number: string
  title: string
  category: string
  status: string
  description: string
  highlights: string[]
  stack: string[]
  repo: string
  live?: { url: string; label: string }
  video?: { src: string; poster: string }
}

const projects: Project[] = [
  {
    number: '01',
    title: 'Booking Sport',
    category: 'Full-Stack Application',
    status: 'Dalam pengembangan',
    description:
      'Platform booking lapangan olahraga multi-venue: customer memesan slot per jam, mitra mengelola jadwal dan lapangan, admin memverifikasi mitra baru.',
    highlights: [
      'Monolith modular Go (Echo, GORM) dengan layer handler → service → repository di tiap module.',
      'Pencegahan bentrok booking, termasuk request bersamaan, dibuktikan dengan integration test di Postgres.',
      'Peran Super Admin, owner, dan staf venue; KYC mitra dengan enkripsi AES-GCM untuk NIK dan nomor rekening.',
      'CI GitHub Actions: gofmt, go vet, go test -race, serta build dan lint frontend.',
    ],
    stack: ['Go', 'Echo', 'GORM', 'PostgreSQL', 'Redis', 'React'],
    repo: 'https://github.com/Aminudin25/book-sport',
    video: { src: '/videos/booking-sport.mp4', poster: '/images/projects/booking-sport.webp' },
  },
  {
    number: '02',
    title: 'Silsilah Keluarga',
    category: 'Web Application',
    status: 'Sudah dirilis',
    description:
      'Situs silsilah keluarga besar yang privat: daftar anggota, profil, pohon silsilah visual, dan foto, hanya untuk anggota yang diundang.',
    highlights: [
      'Login tanpa password dengan kode sekali pakai lewat email; pendaftaran publik ditutup.',
      'Tiga peran (super admin, admin cabang, member) ditegakkan di database dengan Row Level Security Postgres.',
      'Skrip tes RLS dengan data keluarga fiktif untuk memastikan siapa boleh melihat dan mengubah apa.',
      'Data pribadi anggota yang masih hidup disembunyikan untuk member; foto di storage privat.',
    ],
    stack: ['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'Tailwind'],
    repo: 'https://github.com/Aminudin25/Silsilah-Keluarga',
    live: { url: 'https://silsilah-keluarga-atmodimedjo.vercel.app/', label: 'Situs live (khusus anggota)' },
    video: { src: '/videos/silsilah-keluarga.mp4', poster: '/images/projects/silsilah-keluarga.webp' },
  },
  {
    number: '03',
    title: 'Crowdfunding',
    category: 'Full-Stack Application',
    status: 'Dalam pengembangan',
    description:
      'Platform crowdfunding GoCrowd: pengguna membuat campaign penggalangan dana, backer mendukung lewat pembayaran Midtrans, dan admin memantau semuanya dari panel admin.',
    highlights: [
      'REST API Go (Gin, GORM, MySQL) dengan layer handler → service → repository per domain, termasuk API panel admin yang memeriksa token dan role admin di server.',
      'Integrasi Midtrans Snap: webhook diverifikasi lewat signature SHA-512 dan nominal, dan dana campaign hanya ditambah sekali walau notifikasi dikirim berulang.',
      'Cadangan webhook lewat Status API Midtrans dengan UPDATE bersyarat, jadi webhook dan pengecekan yang berjalan bersamaan tidak menggandakan dana.',
      'Autentikasi JWT dan bcrypt, dokumentasi Swagger UI, unit test untuk service; frontend Nuxt dan Tailwind CSS.',
    ],
    stack: ['Go', 'Gin', 'GORM', 'MySQL', 'Midtrans', 'Nuxt'],
    repo: 'https://github.com/Aminudin25/Crowdfunding',
    video: { src: '/videos/crowdfunding.mp4', poster: '/images/projects/crowdfunding.webp' },
  },
]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (localStorage.getItem('portfolio-theme') as 'light' | 'dark' | null) ?? 'light',
  )

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('portfolio-theme', theme)
  }, [theme])

  const closeMenu = () => setMenuOpen(false)

  return (
    <div className="site-shell">
      <header className={scrolled ? 'nav nav--scrolled' : 'nav'}>
        <a className="brand" href="#top" aria-label="Kembali ke atas" onClick={closeMenu}>
          DA<span>.</span>
        </a>

        <button
          className="menu-button"
          type="button"
          aria-expanded={menuOpen}
          aria-label="Buka menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>

        <div className="nav-actions">
          <nav className={menuOpen ? 'nav-links nav-links--open' : 'nav-links'} aria-label="Navigasi utama">
            <a href="#about" onClick={closeMenu}>Tentang</a>
            <a href="#experience" onClick={closeMenu}>Pengalaman</a>
            <a href="#work" onClick={closeMenu}>Project</a>
            <a href="#contact" onClick={closeMenu}>Kontak</a>
            <a href={CV_URL} download onClick={closeMenu}>CV ↓</a>
          </nav>
          <button
            className="theme-toggle"
            type="button"
            aria-label={theme === 'light' ? 'Aktifkan mode gelap' : 'Aktifkan mode terang'}
            title={theme === 'light' ? 'Mode gelap' : 'Mode terang'}
            onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
          >
            <span className="theme-toggle-icon">{theme === 'light' ? '☾' : '☼'}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section" id="top">
          <div className="hero-copy">
            <p className="eyebrow"><span /> Backend Developer · Go</p>
            <h1>
              Dede Aminudin
              <br />
              <em>Nurdinillah.</em>
            </h1>
            <p className="hero-description">
              Backend Developer dengan 4+ tahun pengalaman membangun sistem untuk klien
              di sektor pendidikan, perbankan, dan marketing. Fokus utama saya Go: REST API,
              microservice, dan integrasi data, didukung pengalaman di PHP/Laravel dan C#/.NET.
            </p>
            <p className="hero-status">
              <i aria-hidden="true" /> Terbuka untuk peluang baru · Bandung · Remote / Hybrid
            </p>
            <div className="hero-actions">
              <a className="button button--dark" href={CV_URL} download>Download CV <span>↓</span></a>
              <a className="text-link" href="#experience">Lihat pengalaman <span>→</span></a>
            </div>
          </div>

          <div className="portrait" aria-label="Foto Dede Aminudin">
            <div className="portrait-orbit portrait-orbit--one" />
            <div className="portrait-orbit portrait-orbit--two" />
            <div className="portrait-grid" />
            <img
              className="portrait-photo"
              src="/images/dede-aminudin.jpg"
              alt="Dede Aminudin Nurdinillah"
            />
            <div className="portrait-label">
              <span>Bandung, Indonesia</span>
              <b>GO / API / SQL</b>
            </div>
          </div>
        </section>

        <section className="stats" aria-label="Ringkasan">
          <div><strong>4+</strong><span>Tahun pengalaman backend</span></div>
          <div><strong>6</strong><span>Sistem & produk dibangun</span></div>
          <div><strong>8</strong><span>Platform data diintegrasikan</span></div>
        </section>

        <section className="about-section" id="about">
          <div className="section-heading">
            <p>01 / Tentang</p>
            <h2>Saya membangun fondasi<br />yang <em>berjalan stabil.</em></h2>
          </div>
          <div className="about-copy">
            <p>
              Saya memulai karier di perusahaan konsultan IT sebagai backend developer Go
              untuk sistem akademik kampus, termasuk integrasi Feeder DIKTI dan penilaian eLearning.
              Setelah itu saya membangun 360ShortLink.id dengan Laravel dan bot scraping data dengan
              Python/Selenium, lalu aplikasi desktop C#/WPF:
              memigrasikan rekonsiliasi pajak bank dari macro Excel dan memodernisasi pelaporan SLIK OJK.
            </p>
            <p>
              Kini saya kembali fokus di Go, merancang arsitektur microservice untuk platform
              KOL Profiling: scraper terjadwal dari 8 platform, autentikasi JWT, integrasi AI,
              dan dashboard analitik.
            </p>
          </div>
        </section>

        <section className="skills-section" aria-label="Kemampuan">
          {skills.map((group, index) => (
            <article className="skill-group" key={group.title}>
              <small>{String(index + 1).padStart(2, '0')} / {group.title}</small>
              <div>
                {group.items.map((skill) => <span key={skill}>{skill}</span>)}
              </div>
            </article>
          ))}
        </section>

        <section className="experience-section" id="experience">
          <div className="section-heading">
            <p>02 / Pengalaman</p>
            <h2>Riwayat <em>kerja.</em></h2>
          </div>
          <div className="experience-list">
            {experience.map((item) => (
              <article className="experience-item" key={`${item.company}-${item.period}`}>
                <div className="experience-meta">
                  <span>{item.period}</span>
                  <small>{item.location}</small>
                </div>
                <div className="experience-copy">
                  <h3>{item.role}</h3>
                  <p className="company">{item.company}</p>
                  <p className="experience-summary">{item.summary}</p>
                  <div className="work-projects">
                    {item.projects.map((project) => (
                      <div className="work-project" key={project.name}>
                        <div className="work-project-head">
                          <h4>{project.name}</h4>
                          {project.note && <small>{project.note}</small>}
                        </div>
                        <div className="stack">
                          {project.stack.map((tech) => <span key={tech}>{tech}</span>)}
                        </div>
                        <ul>
                          {project.points.map((point) => <li key={point}>{point}</li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
          <div className="education-grid">
            <article>
              <p>Pendidikan</p>
              <h3>S1 Teknik Informatika</h3>
              <span>Universitas Pasundan Bandung · 2017—2022 · IPK 3,56</span>
            </article>
            <article>
              <p>Sertifikasi</p>
              <h3>Katalon Certified: Practitioner, Professional & Expert</h3>
              <span>Credential ID 66a2eacd5c54d</span>
            </article>
            <article>
              <p>Pelatihan</p>
              <h3>Microservice & gRPC dengan Go</h3>
              <span>BWA: Microservice Golang, Go gRPC Masterclass (Go + React), Fullstack Go + Vue/Nuxt · Udemy: WPF Masterclass (C#)</span>
            </article>
          </div>
        </section>

        <section className="work-section" id="work">
          <div className="work-heading">
            <div className="section-heading">
              <p>03 / Project</p>
              <h2>Project <em>pribadi.</em></h2>
            </div>
            <p className="work-intro">
              Project yang saya bangun sendiri, dari desain sistem sampai rilis. Project klien
              bersifat rahasia, ringkasannya ada di bagian Pengalaman.
            </p>
          </div>

          <div className="project-grid">
            {projects.map((project) => (
              <article className="project-card" key={project.title}>
                {project.video ? (
                  <ProjectVideo src={project.video.src} poster={project.video.poster} title={project.title} />
                ) : (
                <div className="project-preview">
                  <div className="preview-number">{project.number}</div>
                  <div className="preview-window">
                    <div className="preview-bar"><span /><span /><span /></div>
                    <div className="preview-body">
                      <div className="preview-sidebar" />
                      <div className="preview-content">
                        <div className="preview-title" />
                        <div className="preview-chart" />
                        <div className="preview-row">
                          <span /><span /><span />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                )}
                <div className="project-info">
                  <p>{project.category} · <b className="project-status">{project.status}</b></p>
                  <h3>{project.title}</h3>
                  <div className="project-description">
                    <span>{project.description}</span>
                    <a
                      className="project-link"
                      href={project.repo}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Lihat GitHub ${project.title}`}
                    >↗</a>
                  </div>
                  <ul className="project-highlights">
                    {project.highlights.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                  <div className="stack">
                    {project.stack.map((item) => <span key={item}>{item}</span>)}
                  </div>
                  <div className="project-links">
                    <a href={project.repo} target="_blank" rel="noreferrer">Kode di GitHub ↗</a>
                    {project.live && (
                      <a href={project.live.url} target="_blank" rel="noreferrer">{project.live.label} ↗</a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="contact-section" id="contact">
          <p>04 / Kontak</p>
          <h2>Ayo <em>membangun</em><br />sesuatu yang berguna.</h2>
          <a className="contact-email" href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <div className="contact-links">
            <a className="contact-link" href={`mailto:${EMAIL}`}>
              Kirim email <span>↗</span>
            </a>
            <a className="contact-link" href={CV_URL} download>
              Download CV <span>↓</span>
            </a>
            <a className="contact-link" href="https://github.com/Aminudin25" target="_blank" rel="noreferrer">
              GitHub <span>↗</span>
            </a>
            <a
              className="contact-link"
              href="https://github.com/rasbulloe"
              target="_blank"
              rel="noreferrer"
              title="Akun GitHub lama yang saya gunakan selama di PT 360 Solusi Teknologi (2022–2026)"
            >
              GitHub lama <span>↗</span>
            </a>
            <a className="contact-link" href="https://linkedin.com/in/dede-aminudin-nurdinillah-023046370" target="_blank" rel="noreferrer">
              LinkedIn <span>↗</span>
            </a>
          </div>
        </section>
      </main>

      <footer>
        <a className="brand" href="#top">DA<span>.</span></a>
        <p>© 2026 Dede Aminudin Nurdinillah</p>
        <a href="#top">Kembali ke atas ↑</a>
      </footer>
    </div>
  )
}

export default App
