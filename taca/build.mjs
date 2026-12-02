import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { archive, donation, law, original, senate, speech } from './content/archive.mjs';
import { board } from './content/board.mjs';

const dist = new URL('./dist/', import.meta.url);
const basePath = (process.env.TACA_BASE_PATH ?? '').replace(/\/$/, '');
if (basePath && !/^(?:\/[A-Za-z0-9_-]+)+$/.test(basePath)) {
  throw new Error('TACA_BASE_PATH must be a path such as /taca or /muviproject/taca.');
}
const sitePath = path => basePath + path;
const languages = ['en', 'es'];
const siteName = 'Teaching Anticommunism in America';
const email = 'bfdeyurre@gmail.com';
const phone = '+13058299086';
const number = '305-829-9086';
const sectionPaths = {
  home: {en:'', es:''},
  work: {en:'our-work', es:'nuestro-trabajo'},
  archive: {en:'archive', es:'archivo'},
  about: {en:'about', es:'nosotros'},
  participate: {en:'get-involved', es:'participa'},
};
const words = {
  en: {
    home:'Home', work:'Our Work', archive:'Archive', about:'About', participate:'Get Involved', donate:'Donate',
    article:'Articles', interview:'Interviews', video:'Videos', event:'Events', menu:'Menu', skip:'Skip to content',
    entry:{article:'Article', interview:'Interview', video:'Video', event:'Event'},
    locale:'en-US', original:'View original source', all:'All formats', allYears:'All years',
    search:'Search the archive', year:'Year', format:'Format', clear:'Clear filters',
    empty:'No entries match these filters.', matching:'entries', single:'entry', showMore:'Show more',
    board:'Board of Directors', boardId:'board', notFound:'Page not found', contact:'Contact',
  },
  es: {
    home:'Inicio', work:'Nuestro trabajo', archive:'Archivo', about:'Nosotros', participate:'Participa', donate:'Donar',
    article:'Artículos', interview:'Entrevistas', video:'Videos', event:'Eventos', menu:'Menú', skip:'Ir al contenido',
    entry:{article:'Artículo', interview:'Entrevista', video:'Video', event:'Evento'},
    locale:'es-US', original:'Ver fuente original', all:'Todos los formatos', allYears:'Todos los años',
    search:'Buscar en el archivo', year:'Año', format:'Formato', clear:'Limpiar filtros',
    empty:'No hay fichas que coincidan con estos filtros.', matching:'fichas', single:'ficha', showMore:'Ver más',
    board:'Junta directiva', boardId:'junta', notFound:'Página no encontrada', contact:'Contacto',
  },
};

const translate = (lang, english, spanish) => lang === 'en' ? english : spanish;
const other = lang => lang === 'en' ? 'es' : 'en';
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function pagePath(lang, section, id) {
  const parts = [lang === 'es' ? 'es' : '', sectionPaths[section][lang], id].filter(Boolean);
  return parts.length ? '/' + parts.join('/') + '/' : '/';
}
const route = (lang, section, id) => sitePath(pagePath(lang, section, id));
const today = new Date().toLocaleDateString('sv-SE', {timeZone:'America/New_York'});
const ordered = [...archive].sort((a,b) => b.date.localeCompare(a.date));
const scheduled = ordered.filter(entry => entry.type === 'event' && entry.date > today).reverse();
const years = [...new Set(ordered.map(entry => entry.date.slice(0,4)).filter(Boolean))];
function dateText(lang, date) {
  return new Intl.DateTimeFormat(words[lang].locale, {dateStyle:'long',timeZone:'UTC'}).format(new Date(date + 'T00:00:00Z'));
}
const time = (lang, date) => date ? `<time datetime="${date}">${dateText(lang,date)}</time>` : '';
const arrow = (up = false) => up
  ? '<span class="arrow arrow-external" aria-hidden="true"></span>'
  : '<span class="arrow" aria-hidden="true">→</span>';
function link(href, label, style = 'text-link', external = false) {
  return `<a class="${style}" href="${escape(href)}">${escape(label)} ${arrow(external)}</a>`;
}
function brand(lang) {
  return `<a class="brand" href="${route(lang,'home')}" aria-label="${siteName}, ${words[lang].home}">
  <img class="brand-mark" src="${sitePath('/images/taca-logo.svg?v=2')}" width="56" height="56" alt="">
  <span class="brand-name" aria-hidden="true"><span>Teaching Anticommunism</span><span class="brand-country">In America</span></span></a>`;
}
function nav(lang, section) {
  return ['work','archive','about','participate'].map(key => `<a href="${route(lang,key)}"${key === section ? ' aria-current="page"' : ''}>${words[lang][key]}</a>`).join('');
}
function header(lang, section, equivalent) {
  const copy = words[lang];
  return `<a href="#main" class="skip">${copy.skip}</a>
  <header class="site-header">
    <div class="wrap header-inner">
      ${brand(lang)}
      <nav class="desktop-nav" aria-label="${translate(lang,'Main','Principal')}">${nav(lang,section)}</nav>
      <div class="header-actions">
        <a class="language" aria-label="${lang === 'en' ? 'Versión en español' : 'English version'}" lang="${other(lang)}" hreflang="${other(lang)}" href="${escape(equivalent)}">${other(lang).toUpperCase()}</a>
        ${link(donation,copy.donate,'button button-donate',true)}
        <details class="mobile-nav">
          <summary aria-label="${copy.menu}"><span class="menu-icon" aria-hidden="true"></span></summary>
          <nav aria-label="${translate(lang,'Main','Principal')}">${nav(lang,section)}</nav>
        </details>
      </div>
    </div>
  </header>`;
}
function footer(lang) {
  const copy = words[lang];
  return `<footer class="site-footer">
    <div class="wrap footer-inner">
      <div class="footer-brand">${brand(lang)}
        <p>${translate(lang,'A civic education organization based in Miami, Florida.','Una organización de educación cívica con sede en Miami, Florida.')}</p>
      </div>
      <nav aria-label="${translate(lang,'Footer','Pie de página')}">${nav(lang,'')}${link(donation,copy.donate,'footer-donate',true)}</nav>
      <div class="footer-contact"><h2>${copy.contact}</h2>
        <address>15476 NW 77 CT, Suite 144<br>Miami Lakes, FL 33016</address>
        <a href="mailto:${email}">${email}</a><a href="tel:${phone}">${number}</a>
      </div>
    </div>
    <div class="wrap footer-end">© Teaching Anticommunism in America</div>
  </footer>`;
}
function page(lang, section, title, description, body, id) {
  const equivalent = route(other(lang),section,id);
  const titleText = escape(title === siteName ? title : title + ' | TACA');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escape(description)}">
<meta name="theme-color" content="#10273a">
<title>${titleText}</title>
<link rel="icon" href="${sitePath('/favicon.png?v=2')}" type="image/png">
<link rel="alternate" hreflang="${other(lang)}" href="${equivalent}">
<link rel="alternate" hreflang="${lang}" href="${route(lang,section,id)}">
<link rel="stylesheet" href="${sitePath('/site.css')}">
<script type="module" src="${sitePath('/site.js')}"></script>
</head>
<body>
${header(lang,section,equivalent)}
<main id="main">${body}</main>
${footer(lang)}
</body>
</html>`;
}
function picture(lang, name, caption, alt, extra = '') {
  return `<figure class="picture ${extra}">
    <img src="${sitePath('/images/' + name + '.webp')}" alt="${escape(alt)}" width="1080" height="720" loading="lazy">
    <figcaption>${escape(caption || translate(lang,'Editorial illustration · AI-generated','Ilustración editorial · generada con IA'))}</figcaption>
  </figure>`;
}
function intro(lang, title, summary, crumb, extra = '') {
  return `<section class="page-intro ${extra}"><div class="wrap">
    <div class="eyebrow"><span></span>${escape(crumb)}</div>
    <h1>${escape(title)}</h1><p>${escape(summary)}</p>
  </div></section>`;
}
function meta(lang, entry) {
  return `<div class="entry-meta"><span class="entry-type">${words[lang].entry[entry.type]}</span>${time(lang,entry.date)}</div>`;
}
function entryCard(lang, entry, index) {
  const style = ['paper','blue','red'][index % 3];
  return `<article class="featured-card ${style}">
    ${meta(lang,entry)}
    <h3><a href="${route(lang,'archive',entry.id)}">${escape(entry.title[lang])}</a></h3>
    <p>${escape(entry.summary[lang])}</p>
    <span class="card-arrow" aria-hidden="true">→</span>
  </article>`;
}
function homepage(lang) {
  const t = (en,es) => translate(lang,en,es);
  const heroTitle = t('Civic education for a free society.','Educación cívica para una sociedad libre.');
  const deck = t('Teaching Anticommunism in America advocates for civic education that examines communism, its history and its consequences for freedom and democracy.',
    'Teaching Anticommunism in America promueve una educación cívica que estudia el comunismo, su historia y sus consecuencias para la libertad y la democracia.');
  const features = ['education-for-future-generations','univision-first-summit','fourth-anticommunism-summit'];
  return page(lang,'home',siteName,deck,`
    <section class="hero">
      <div class="hero-image">
        <img src="${sitePath('/images/classroom.webp')}" srcset="${sitePath('/images/classroom-small.webp')} 800w, ${sitePath('/images/classroom.webp')} 1536w" sizes="(max-width: 740px) 100vw, 60vw" width="1536" height="1024" fetchpriority="high" alt="${t('An instructor and adult learners study documents together around a table.','Un docente y varios estudiantes adultos estudian documentos alrededor de una mesa.')}">
        <span class="hero-caption">${t('Editorial illustration · AI-generated','Ilustración editorial · generada con IA')}</span>
      </div>
      <div class="wrap hero-inner">
        <div class="hero-content">
          <div class="eyebrow"><span></span>${t('Civic education · Miami, Florida','Educación cívica · Miami, Florida')}</div>
          <h1>${heroTitle}</h1>
          <p>${deck}</p>
          <div class="hero-actions">
            ${link(route(lang,'work'),t('Explore our work','Explora nuestro trabajo'),'button button-primary')}
            ${link(route(lang,'archive'),t('Browse the archive','Consulta el archivo'),'text-link on-dark')}
          </div>
        </div>
      </div>
    </section>
    <section class="wrap section-space">
      <div class="eyebrow"><span></span>${t('Our work','Nuestro trabajo')}</div>
      <div class="statement">
        <h2>${t('From a Miami initiative to a statewide conversation.','De una iniciativa en Miami a una conversación en toda Florida.')}</h2>
        <div><p>${t('TACA began as a group of Miami-area leaders, some with firsthand experience under communist systems. The organization has made teaching about communism and democratic principles a focus of its work.',
          'TACA nació entre líderes de Miami, algunos con experiencia directa bajo sistemas comunistas. La organización centra su trabajo en la enseñanza sobre el comunismo y los principios democráticos.')}</p>
          ${link(route(lang,'work'),t('Learn about the initiative','Conoce la iniciativa'))}
        </div>
      </div>
      <article class="milestone">
        ${picture(lang,'open-history-book','',t('An open book on a wooden table, with a blank left page and printed text on the right.','Un libro abierto sobre una mesa de madera, con la página izquierda en blanco y texto en la derecha.'))}
        <div class="milestone-copy">
          <div class="eyebrow"><span></span>${t('Florida · 2021','Florida · 2021')}</div>
          <h3>${t('A milestone for civic education','Un hito para la educación cívica')}</h3>
          <p>${t('Florida’s Civic Education Curriculum law called for high school U.S. Government courses to compare ideologies such as communism and totalitarianism with the nation’s founding principles.',
            'La ley de educación cívica de Florida estableció que los cursos de Gobierno de secundaria debían comparar ideologías como el comunismo y el totalitarismo con los principios fundacionales del país.')}</p>
          ${link(route(lang,'work')+'#hb-5',t('Explore Florida’s HB 5','Explora la ley HB 5 de Florida'))}
        </div>
      </article>
    </section>
    <section class="featured-section">
      <div class="wrap section-space">
        <div class="section-heading">
          <div><div class="eyebrow"><span></span>${t('Archive','Archivo')}</div><h2>${t('From the archive','Del archivo')}</h2></div>
          ${link(route(lang,'archive'),t('View the full archive','Ver todo el archivo'))}
        </div>
        <div class="featured-grid">${features.map((id,index) => entryCard(lang,archive.find(item => item.id === id),index)).join('')}</div>
      </div>
    </section>
    <section class="wrap section-space action-grid">
      <div><div class="eyebrow"><span></span>${t('About TACA','Sobre TACA')}</div><h2>${t('Meet the board','Conoce a la junta')}</h2>
        <p>${t('Learn about the people behind TACA and the experience they bring to its work.','Conoce a las personas detrás de TACA y la experiencia que aportan a su trabajo.')}</p>
        ${link(route(lang,'about')+'#'+words[lang].boardId,t('Meet the board of directors','Conoce a la junta directiva'))}</div>
      <div><div class="eyebrow"><span></span>${t('Get involved','Participa')}</div><h2>${t('Work with us','Colabora con nosotros')}</h2>
        <p>${t('Get in touch about volunteering, partnership opportunities or supporting the organization.','Ponte en contacto para ofrecerte como voluntario, proponer una alianza o apoyar a la organización.')}</p>
        ${link(route(lang,'participate'),t('Find ways to help','Descubre cómo ayudar'))}</div>
    </section>
  `);
}
function workPage(lang) {
  const t = (en,es) => translate(lang,en,es);
  const heading = t('Our work in civic education','Nuestro trabajo en educación cívica');
  const deck = t('TACA advocates for teaching about communism and totalitarianism alongside the principles of freedom, democracy and a market economy.',
    'TACA promueve la enseñanza sobre el comunismo y el totalitarismo junto con los principios de libertad, democracia y economía de mercado.');
  return page(lang,'work',heading,deck,`
    ${intro(lang,heading,deck,words[lang].work)}
    <section class="wrap section-space editorial-split">
      <div><h2>${t('How the initiative began','Cómo empezó la iniciativa')}</h2>
      <p>${t('TACA traces its education advocacy to Miami, where leaders familiar with communist systems called for students to study their history and effects. In an early El Nuevo Herald column, founder Benjamin de Yurre argued for teaching the subject to future generations.',
      'TACA sitúa el origen de su labor educativa en Miami. Allí, líderes familiarizados con sistemas comunistas plantearon que los estudiantes conocieran su historia y sus efectos. En una de sus primeras columnas en El Nuevo Herald, el fundador Benjamin de Yurre defendió enseñar el tema a las nuevas generaciones.')}</p>
      ${link(route(lang,'archive','education-for-future-generations'),t('Read about the 2019 column','Lee sobre la columna de 2019'))}</div>
      ${picture(lang,'open-history-book','',t('An open book on a wooden table, with a blank left page and printed text on the right.','Un libro abierto sobre una mesa de madera, con la página izquierda en blanco y texto en la derecha.'))}
    </section>
    <section class="tint" id="hb-5"><div class="wrap section-space reading">
      <div class="eyebrow"><span></span>2021 · Florida</div><h2>${t('Florida’s Civic Education Curriculum law','La ley de educación cívica de Florida')}</h2>
      <p>${t('Florida enacted HB 5 in 2021. The law called for an integrated civic education curriculum for public school students in kindergarten through grade 12. It also required the high school U.S. Government course to include a comparative discussion of political ideologies such as communism and totalitarianism.',
      'Florida promulgó la HB 5 en 2021. La ley dispuso un currículo integrado de educación cívica para estudiantes de escuelas públicas desde kínder hasta el grado 12. También exigió que el curso de Gobierno de Estados Unidos en secundaria incluyera una comparación de ideologías políticas como el comunismo y el totalitarismo.')}</p>
      <p>${t('TACA credits founder Benjamin de Yurre with proposing the initiative it advocated for in Florida. The legislative record documents the bill, its sponsors and its passage.',
      'TACA atribuye a su fundador, Benjamin de Yurre, la propuesta de la iniciativa que promovió en Florida. El expediente legislativo documenta el proyecto, sus patrocinadores y su aprobación.')}</p>
      <div class="inline-links">${link(law,t('Read the enacted law','Lee el texto de la ley'),'text-link',true)}
      ${link(senate,t('View the legislative record','Consulta el expediente legislativo'),'text-link',true)}</div>
    </div></section>
    <section class="wrap section-space editorial-split">
      <div><h2>${t('Public conversations','Conversaciones públicas')}</h2>
      <p>${t('TACA has used opinion columns, interviews and community events to discuss what students should learn about communism and why the organization considers that education important.',
      'TACA ha utilizado columnas de opinión, entrevistas y actos comunitarios para hablar de lo que los estudiantes deberían aprender sobre el comunismo y de por qué la organización considera importante esa enseñanza.')}</p></div>
      <div class="side-links">${link(route(lang,'archive')+'?type=article',words[lang].article)}${link(route(lang,'archive')+'?type=interview',words[lang].interview)}${link(route(lang,'archive')+'?type=event',words[lang].event)}</div>
    </section>`);
}
function archivePage(lang) {
  const t = (en,es) => translate(lang,en,es);
  const copy = words[lang];
  const deck = t('Explore articles, interviews, videos and events from TACA’s public record.','Explora artículos, entrevistas, videos y eventos de la trayectoria pública de TACA.');
  return page(lang,'archive',copy.archive,deck,`
    <section class="archive-hero"><div class="wrap archive-hero-inner">
      <div><div class="eyebrow"><span></span>${t('Public record','Trayectoria pública')}</div><h1>${copy.archive}</h1><p>${deck}</p></div>
      ${picture(lang,'archive','',t('A microphone, film reel and folders in a media archive.','Un micrófono, un rollo de película y carpetas en un archivo de medios.'))}
    </div></section>
    <section class="wrap archive-body" aria-label="${copy.archive}">
      <section class="event-note" aria-labelledby="upcoming">
        <h2 id="upcoming">${t('Upcoming events','Próximos eventos')}</h2>
        ${scheduled.length ? `<ul>${scheduled.map(entry => `<li>${time(lang,entry.date)} · <a href="${route(lang,'archive',entry.id)}">${escape(entry.title[lang])}</a></li>`).join('')}</ul>` : `<p>${t('There are no confirmed upcoming events.','Por ahora no hay próximos eventos confirmados.')} <a href="?type=event#archive-results" data-past-events>${t('Browse past events','Consulta los eventos pasados')}</a></p>`}
      </section>
      <div class="archive-controls" data-controls hidden>
        <form class="filters" role="search" aria-label="${copy.search}" data-filters>
          <label class="search-control">${copy.search}<span class="input-wrap"><span class="search-icon" aria-hidden="true"></span><input type="search" name="q" autocomplete="off" placeholder="${t('Search by keyword','Buscar por palabra clave')}"></span></label>
          <label>${copy.format}<select name="type"><option value="">${copy.all}</option>
            ${Object.entries(copy.entry).map(([key])=>`<option value="${key}">${copy[key]}</option>`).join('')}
          </select></label>
          <label>${copy.year}<select name="year"><option value="">${copy.allYears}</option>
            ${years.map(year => `<option value="${year}">${year}</option>`).join('')}
            <option value="undated">${t('Undated','Sin fecha')}</option>
          </select></label>
          <button type="reset" class="filter-clear">${copy.clear}</button>
        </form>
        <p class="results-count" aria-live="polite" data-count data-singular="${copy.single}" data-plural="${copy.matching}"></p>
      </div>
      <p class="no-results" hidden data-empty>${copy.empty}</p>
      <div class="archive-results" id="archive-results">
        ${ordered.map(entry => `<article class="archive-row" data-entry data-type="${entry.type}" data-year="${entry.date.slice(0,4) || 'undated'}">
          ${meta(lang,entry)}
          <div><h2><a href="${route(lang,'archive',entry.id)}">${escape(entry.title[lang])}</a></h2><p>${escape(entry.summary[lang])}</p></div>
          <span class="row-arrow" aria-hidden="true">→</span>
        </article>`).join('')}
      </div>
      <button type="button" class="button button-outline show-more" data-more hidden>${copy.showMore} ${arrow()}</button>
      <div class="archive-source">${link(original+'/blank-page',t('Browse the original TACA archive','Consulta el archivo original de TACA'),'text-link',true)}</div>
    </section>`);
}
function entryPage(lang, entry) {
  const t = (en,es) => translate(lang,en,es);
  const copy = words[lang];
  const title = entry.title[lang];
  const summary = entry.summary[lang];
  const language = entry.language === 'es' ? t('Spanish','Español') : t('English','Inglés');
  return page(lang,'archive',title,summary,`
    <section class="detail-heading"><div class="wrap reading">
      ${link(route(lang,'archive')+'?type='+entry.type,t('Back to archive','Volver al archivo'),'back-link')}
      ${meta(lang,entry)}<h1>${escape(title)}</h1><p>${escape(summary)}</p>
    </div></section>
    <section class="wrap section-space detail-body reading">
      <h2>${t('Sources','Fuentes')}</h2>
      ${entry.language ? `<p class="source-language">${t('Original material','Material original')} · ${language}</p>` : ''}
      <div class="side-links sources">
        ${entry.media ? link(entry.media,t('Watch the original video','Ver el video original'),'text-link',true) : ''}
        ${link(entry.source,t('View TACA’s archive record','Ver la ficha en el archivo de TACA'),'text-link',true)}
        ${entry.related ? link(entry.related,t('View related source','Ver fuente relacionada'),'text-link',true) : ''}
      </div>
    </section>`,entry.id);
}
function aboutPage(lang) {
  const t = (en,es) => translate(lang,en,es);
  const copy = words[lang];
  const heading = t('About TACA','Sobre TACA');
  const deck = t('We are a group of leaders based in the Miami area who advocate for education about communism and the principles of a free society.',
    'Somos un grupo de líderes del área de Miami que promueve la enseñanza sobre el comunismo y los principios de una sociedad libre.');
  return page(lang,'about',heading,deck,`
    ${intro(lang,heading,deck,copy.about)}
    <section class="wrap section-space statement about-statement">
      <h2>${t('From lived experience to civic education','De la experiencia vivida a la educación cívica')}</h2>
      <div><p>${t('Some members of TACA have firsthand experience under communist systems. The organization was formed to make that history and its consequences part of the conversation about what students learn.',
      'Algunos integrantes de TACA han vivido bajo sistemas comunistas. La organización se formó para incorporar esa historia y sus consecuencias a la conversación sobre lo que aprenden los estudiantes.')}</p>
      ${link(route(lang,'work'),t('Explore our work','Explora nuestro trabajo'))}</div>
    </section>
    <section class="tint" id="${copy.boardId}"><div class="wrap section-space">
      <div class="section-heading"><h2>${copy.board}</h2></div>
      <div class="board-grid">${board.map(member => `<article class="board-card" id="${member.id}">
        <img src="${sitePath('/images/board/' + member.id + '.webp')}" alt="" width="560" height="700" loading="lazy">
        <div><h3>${escape(member.name)}</h3><p class="board-role">${escape(member.role[lang])}</p><p>${escape(member.bio[lang])}</p></div>
      </article>`).join('')}</div>
    </div></section>`);
}
function participatePage(lang) {
  const t = (en,es) => translate(lang,en,es);
  const copy = words[lang];
  const deck = t('Connect with TACA to volunteer, explore a partnership or support its civic education work.',
    'Contacta con TACA para ofrecerte como voluntario, proponer una alianza o apoyar su labor de educación cívica.');
  const cards = [
    [t('Volunteer','Voluntariado'),t('Ask when and how you can contribute your time to TACA’s work.','Pregunta cuándo y cómo puedes dedicar tu tiempo a la labor de TACA.'), 'mailto:'+email+'?subject='+encodeURIComponent(t('Volunteering with TACA','Voluntariado con TACA')),t('Ask about volunteering','Consulta sobre voluntariado')],
    [t('Partner with us','Alianzas'),t('Get in touch to discuss how your organization could work with TACA.','Ponte en contacto para conversar sobre cómo tu organización podría colaborar con TACA.'), 'mailto:'+email+'?subject='+encodeURIComponent(t('Partnering with TACA','Alianza con TACA')),t('Discuss a partnership','Propón una alianza')],
    [copy.donate,t('Support TACA through the organization’s official donation page.','Apoya a TACA a través de la página oficial de donaciones.'),donation,t('Go to donations','Ir a donaciones')],
  ];
  return page(lang,'participate',copy.participate,deck,`
    ${intro(lang,copy.participate,deck,t('Support TACA','Apoya a TACA'))}
    <section class="wrap section-space featured-grid ways-grid" aria-label="${copy.participate}">
      ${cards.map(([title,description,url,label],index)=>`<article class="featured-card ${['paper','blue','red'][index]}">
        <h2>${title}</h2><p>${description}</p>${link(url,label,'text-link',index===2)}
      </article>`).join('')}
    </section>
    <section class="tint" id="contact"><div class="wrap section-space editorial-split contact">
      <h2>${t('Contact TACA','Contacta con TACA')}</h2>
      <div><address>15476 NW 77 CT, Suite 144<br>Miami Lakes, FL 33016</address>
      <p><a href="mailto:${email}">${email}</a><br><a href="tel:${phone}">${number}</a></p></div>
    </div></section>`);
}
async function writePage(path, markup) {
  const folder = new URL('.' + path, dist);
  await mkdir(folder,{recursive:true});
  await writeFile(new URL('index.html',folder),markup.replace(/[ \t]+$/gm,''));
}
const legacy = {
  '/programs':'/our-work/',
  '/upcoming-events':'/archive/?type=event#upcoming',
  '/blank-page':'/archive/',
  '/blank-page-1':'/archive/',
  '/contact':'/get-involved/#contact',
  '/get-involved':'/get-involved/',
  '/donate':donation,
  '/wix-donations':donation,
  '/donation-thank-you-page':new URL('/donation-thank-you-page',original).href,
  '/book-online':'/get-involved/',
  '/service-page/service-name':'/get-involved/',
  '/service-page/service-name-1':'/get-involved/',
  '/service-page/service-name-2':'/get-involved/',
  [decodeURIComponent(new URL(speech).pathname)]:'/archive/salazar-first-summit/',
};
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
await cp(new URL('./public/',import.meta.url),dist,{recursive:true});

for (const lang of languages) {
  for (const [key,view] of Object.entries({home:homepage,work:workPage,archive:archivePage,about:aboutPage,participate:participatePage})) {
    await writePage(pagePath(lang,key),view(lang));
  }
  for (const entry of archive) {
    await writePage(pagePath(lang,'archive',entry.id),entryPage(lang,entry));
  }
}
for (const [from,to] of Object.entries(legacy)) {
  if (from === '/get-involved') continue;
  const target = to.startsWith('/') ? sitePath(to) : to;
  await writePage(from+'/',`<!doctype html><html lang="en"><meta charset="utf-8">
  <title>TACA</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${escape(target)}"><a href="${escape(target)}">Continue to TACA</a></html>`);
}
await writeFile(new URL('404.html',dist),page('en','home',words.en.notFound,'Find other pages on the TACA website.',`
  <section class="wrap section-space"><h1>${words.en.notFound}</h1>
  <div class="inline-links">${link(route('en','home'),'Go to homepage')}${link(route('es','home'),'Ir al inicio en español')}</div></section>`));
console.log(`Built ${(5+archive.length)*languages.length} pages, ${archive.length} archive entries and ${board.length} board portraits.`);
