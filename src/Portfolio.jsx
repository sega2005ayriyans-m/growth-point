import {
  candidateContacts,
  candidateProfile,
  documents,
  experience,
  portfolioProjects,
  portfolioReasons,
  skillGroups,
} from './portfolioData.js';

function Arrow({ diagonal = false }) {
  return diagonal
    ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
    : <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>;
}

const navigation = [
  ['portfolio-about', 'Обо мне'],
  ['portfolio-reasons', 'Почему я'],
  ['portfolio-projects', 'Проекты'],
  ['portfolio-experience', 'Опыт'],
  ['portfolio-skills', 'Навыки'],
  ['portfolio-contact', 'Контакты'],
];

function DocumentActions({ href, label }) {
  return (
    <div className="portfolio-document-actions">
      <a className="button button-primary" href={href} target="_blank" rel="noreferrer">
        Открыть {label} <Arrow diagonal />
      </a>
      <a className="button button-quiet" href={href} download>
        Скачать PDF <span aria-hidden="true">↓</span>
      </a>
    </div>
  );
}

export default function Portfolio({ onClose }) {
  function goToSection(event, id) {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  return (
    <div className="portfolio-shell" aria-label={`Портфолио: ${candidateProfile.name}`}>
      <header className="portfolio-header">
        <div className="portfolio-identity">
          <span className="portfolio-monogram" aria-hidden="true">СА</span>
          <span><strong>{candidateProfile.name}</strong><small>AI · АВТОМАТИЗАЦИЯ · ИНТЕГРАЦИИ</small></span>
        </div>
        <nav className="portfolio-nav" aria-label="Разделы портфолио">
          {navigation.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(event) => goToSection(event, id)}>{label}</a>)}
        </nav>
        <button className="button button-primary portfolio-return" data-dialog-autofocus type="button" onClick={onClose}>
          Вернуться к обучению <Arrow />
        </button>
      </header>

      <div className="portfolio-scroll">
        <main className="portfolio-content">
          <section className="portfolio-hero portfolio-section" id="portfolio-about" aria-labelledby="portfolio-title">
            <p className="eyebrow"><span className="eyebrow-dot" /> ПОРТФОЛИО · 2026</p>
            <h2 id="portfolio-title">{candidateProfile.name}<span className="portfolio-period">.</span></h2>
            <p className="portfolio-direction">{candidateProfile.direction}</p>
            <p className="portfolio-intro">{candidateProfile.summary}</p>
            <div className="portfolio-hero-meta"><span>Самарканд, Узбекистан</span><i /> <span>Удалённо · офис · релокация</span></div>
          </section>

          <section className="portfolio-section" id="portfolio-reasons" aria-labelledby="portfolio-reasons-title">
            <div className="portfolio-section-heading"><div><p className="eyebrow">МОЙ ПОДХОД</p><h2 id="portfolio-reasons-title">Почему со мной стоит работать</h2></div><span className="portfolio-section-index">01 / 06</span></div>
            <div className="portfolio-reasons-grid">
              {portfolioReasons.map((reason) => (
                <a className="portfolio-reason" key={reason.number} href={`#${reason.target}`} onClick={(event) => goToSection(event, reason.target)}>
                  <span className="portfolio-reason-number">{reason.number}</span>
                  <h3>{reason.title}</h3>
                  <p>{reason.detail}</p>
                  <span className="portfolio-case-link">К кейсу <Arrow diagonal /></span>
                </a>
              ))}
            </div>
          </section>

          <section className="portfolio-section" id="portfolio-projects" aria-labelledby="portfolio-projects-title">
            <div className="portfolio-section-heading"><div><p className="eyebrow">ПРАКТИКА</p><h2 id="portfolio-projects-title">Проекты</h2></div><span className="portfolio-section-index">02 / 06</span></div>
            <div className="portfolio-project-list">
              {portfolioProjects.map((project) => (
                <article className="portfolio-project" id={project.id} key={project.id} aria-labelledby={`${project.id}-title`}>
                  <div className="portfolio-project-heading">
                    <span className="portfolio-project-number">{project.number}</span>
                    <div><p className="portfolio-project-kicker">CASE STUDY</p><h3 id={`${project.id}-title`}>{project.title}</h3><p className="portfolio-project-subtitle">{project.subtitle}</p></div>
                  </div>
                  <div className="portfolio-project-details">
                    <div className="portfolio-project-summary">
                      <div><h4>Задача и контекст</h4><p>{project.context}</p></div>
                      <div><h4>Моя роль</h4><p>{project.role}</p></div>
                    </div>
                    <div className="portfolio-project-work">
                      <h4>Что сделал</h4>
                      <ul>{project.actions.map((action) => <li key={action}>{action}</li>)}</ul>
                    </div>
                    {(project.tools.length > 0 || project.result) && <div className="portfolio-project-meta">
                      {project.tools.length > 0 && <div><h4>Инструменты</h4><div className="portfolio-tags">{project.tools.map((tool) => <span key={tool}>{tool}</span>)}</div></div>}
                      {project.result && <div><h4>Результат и статус</h4><p>{project.result}</p></div>}
                    </div>}
                    {(project.evidence || project.resumePage) && <div className="portfolio-evidence"><strong>Материалы:</strong> <span>{project.evidence}</span>
                      {project.resumePage && <a href={`${documents.resume}#page=${project.resumePage}`} target="_blank" rel="noreferrer">Открыть объединённый документ <Arrow diagonal /></a>}
                    </div>}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="portfolio-section" id="portfolio-experience" aria-labelledby="portfolio-experience-title">
            <div className="portfolio-section-heading"><div><p className="eyebrow">ПУТЬ</p><h2 id="portfolio-experience-title">Опыт работы</h2></div><span className="portfolio-section-index">03 / 06</span></div>
            <div className="portfolio-experience-list">
              {experience.map((item) => <article className="portfolio-experience-item" key={item.title}><div><h3>{item.title}</h3><p>{item.details}</p></div>{item.duration && <span>{item.duration}</span>}</article>)}
            </div>
          </section>

          <section className="portfolio-section" id="portfolio-skills" aria-labelledby="portfolio-skills-title">
            <div className="portfolio-section-heading"><div><p className="eyebrow">ИНСТРУМЕНТАРИЙ</p><h2 id="portfolio-skills-title">Навыки</h2></div><span className="portfolio-section-index">04 / 06</span></div>
            <p className="portfolio-section-lead">Python — базовый уровень · Английский — B1</p>
            <div className="portfolio-skills-grid">
              {skillGroups.map((group) => <article className="portfolio-skill-group" key={group.title}><h3>{group.title}</h3><div className="portfolio-tags">{group.items.map((skill) => <span key={skill}>{skill}</span>)}</div></article>)}
            </div>
          </section>

          <section className="portfolio-section portfolio-contact-section" id="portfolio-contact" aria-labelledby="portfolio-contact-title">
            <div className="portfolio-section-heading"><div><p className="eyebrow">СВЯЗЬ И ДОКУМЕНТЫ</p><h2 id="portfolio-contact-title">Контакты и материалы</h2></div><span className="portfolio-section-index">05 / 06</span></div>
            <div className="portfolio-contact-grid">
              <div className="portfolio-contact-list">
                <a href={`mailto:${candidateContacts.email}`}><small>EMAIL</small><strong>{candidateContacts.email}</strong><Arrow diagonal /></a>
                <a href={`tel:${candidateContacts.phone.replaceAll(' ', '')}`}><small>ТЕЛЕФОН</small><strong>{candidateContacts.phone}</strong><Arrow diagonal /></a>
                <a href="https://t.me/Sega_Ayriyans" target="_blank" rel="noreferrer"><small>TELEGRAM</small><strong>{candidateContacts.telegram}</strong><Arrow diagonal /></a>
                <div className="portfolio-contact-facts"><span>{candidateContacts.location}</span><span>English · {candidateContacts.english}</span></div>
              </div>
              <div className="portfolio-documents">
                <article><div><h3>Резюме</h3><p>PDF на русском языке с профилем, навыками и двумя AI-проектами.</p></div><DocumentActions href={documents.resume} label="резюме" /></article>
              </div>
            </div>
          </section>
        </main>
        <footer className="portfolio-footer"><span>GROWTH POINT <i>·</i> КАНДИДАТСКОЕ ПОРТФОЛИО</span><button type="button" onClick={onClose}>Вернуться к обучению <Arrow /></button></footer>
      </div>
    </div>
  );
}
