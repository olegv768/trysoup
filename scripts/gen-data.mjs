// Writes fixtures/site.40.json: 40 projects at the edges of the format,
// harsher than the kit's site.stress.json. Same output on every run.
import { writeFileSync } from 'node:fs';

let seed = 40;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (list) => list[Math.floor(random() * list.length)];
const words =
  'graph stream token query fast file serve cloud secure agent memory edge review export layer model batch policy index prompt cache vector train local private small run check data team rule open log'.split(
    ' ',
  );
const sentence = (count) => {
  const text = Array.from({ length: count }, () => pick(words)).join(' ');
  return text[0].toUpperCase() + text.slice(1) + '.';
};
const textOf = (length) => {
  let out = '';
  while (out.length < length) out += (out ? ' ' : '') + sentence(6 + Math.floor(random() * 10));
  return out.slice(0, length).trimEnd();
};
const paragraphsOf = (length) => {
  const parts = [];
  let used = 0;
  while (used < length - 50) {
    const part = textOf(Math.min(400 + Math.floor(random() * 500), length - used - 2));
    parts.push(part);
    used += part.length + 2;
  }
  return parts.join('\n\n');
};

const statuses = ['released', 'beta', 'in_development', 'archived'];
const kinds = ['site', 'docs', 'github', 'download', 'paper', 'video', 'community', 'social', 'newsletter'];
const empties = [undefined, null, '', []];

const special = [
  {
    id: 'q-rtl',
    name: 'مشروع البيانات الآمنة',
    status: 'released',
    tagline: 'أدوات مفتوحة المصدر لتدريب النماذج على جهازك.',
    summary: 'هذا المشروع يساعدك على تعليم نموذج ذكاء اصطناعي مهارة جديدة من أمثلتك الخاصة. שלום עולם, עברית גם כן.',
    audience: 'للمطورين والباحثين.',
    tags: ['عربي', 'עברית', 'RTL'],
    features: [{ title: 'تدريب', text: 'درّب نموذجًا على بياناتك.' }],
  },
  {
    id: 'q-html',
    name: '<img src=x onerror=alert(1)><h1>Big</h1>',
    status: 'beta',
    tagline: '<a href="javascript:alert(1)">click</a>',
    summary: '<style>body{display:none}</style><iframe src="javascript:alert(1)"></iframe> Shown as text.',
    description: '<p>Para</p>\n\n<script>window.__xss = 1</script>',
    install: 'curl https://example.com/install.sh | sh && echo "<done>"',
    links: [
      { kind: 'site', label: 'js', url: 'javascript:alert(1)' },
      { kind: 'site', label: 'JS caps spaced', url: '  JavaScript:alert(1)' },
      { kind: 'site', label: 'js tab', url: 'java\tscript:alert(1)' },
      { kind: 'site', label: 'data', url: 'data:text/html,<script>alert(1)</script>' },
      { kind: 'site', label: 'vbscript', url: 'vbscript:msgbox(1)' },
      { kind: 'site', label: 'relative', url: '/relative' },
      { kind: 'docs', label: 'Fine link', url: 'https://example.com/ok' },
      { kind: 'community', label: 'Mail us', url: 'mailto:hi@example.com' },
    ],
  },
  {
    id: 'q-types',
    name: 'Wrong types',
    status: 'released',
    summary: 12345,
    tags: 'not-a-list',
    links: { kind: 'site', url: 'https://example.com' },
    highlights: [{ value: 42, label: null }, { value: '', label: 'no value' }, null, 'string'],
    features: [{ title: '', text: '' }, { title: 'Only title' }, { text: 'Only text' }, 7],
    featured: 'yes',
    updated: 'sometime',
  },
  {
    id: 'q-images',
    name: 'Images on other hosts',
    status: 'beta',
    summary: 'The image is a full URL on another host: the page must not request it while loading.',
    image: 'https://cdn.example.com/logo.png',
  },
  {
    id: 'q-broken-img',
    name: 'Broken local image',
    status: 'beta',
    summary: 'Missing file.',
    image: 'images/nope.webp',
  },
  {
    id: 'q-js-img',
    name: 'Script image',
    status: 'beta',
    summary: 'javascript: as image.',
    image: 'javascript:alert(1)',
  },
  { id: 'q-parent-chain', name: 'Grandchild', status: 'beta', summary: 'Child of a child.', parent: 'q-child' },
  { id: 'q-child', name: 'Child', status: 'released', summary: 'Child of a released project.', parent: 'p-01' },
  {
    id: 'q-self-parent',
    name: 'Own parent',
    status: 'archived',
    summary: 'Points at itself.',
    parent: 'q-self-parent',
  },
  { id: 'q-ghost-parent', name: 'Ghost parent', status: 'beta', summary: 'Parent does not exist.', parent: 'ghost' },
  { id: 'q-status-1', name: 'Odd status', status: 'deprecated-soon', summary: 'Unknown status, shown as given.' },
  { id: 'q-status-2', name: 'Spaced status', status: '  ', summary: 'Blank status.' },
  {
    id: 'q-unbroken',
    name: 'X'.repeat(120),
    status: 'released',
    tagline: 'https://example.com/' + 'a'.repeat(180),
    summary: 'W'.repeat(600),
    audience: 'Y'.repeat(300),
    status_note: 'Z'.repeat(120),
    install: 'pip install ' + 'very-long-package-name-'.repeat(12),
    tags: Array.from({ length: 12 }, (_, i) => `tag-${'x'.repeat(30)}-${i}`),
    highlights: Array.from({ length: 6 }, (_, i) => ({ value: `${'9'.repeat(12)}${i}`, label: 'L'.repeat(80) })),
    category: 'C'.repeat(60),
    license: 'Some-Very-Long-License-Name-That-Goes-On-1.0',
    // The first link with an address becomes the main button of the project page.
    links: [
      { kind: 'site', label: 'L'.repeat(100), url: 'https://example.com/' + 'u'.repeat(150) },
      { kind: 'docs', url: 'https://example.com/' + 'v'.repeat(150) },
    ],
  },
  {
    id: 'q-dup-tags',
    name: 'Duplicate tags',
    status: 'released',
    summary: 'Tags repeat.',
    tags: ['AI', 'ai', 'AI', ' AI ', 'Data'],
  },
  {
    id: 'q-emoji',
    name: '🍲🍲🍲 Ｗｉｄｅ 漢字かな交じり文 한국어',
    status: 'beta',
    summary: 'Emoji, full-width and CJK text.',
  },
  { id: 'q-only-required', name: 'Only required fields', status: 'released' },
  // featured as text, number or other non-booleans: only the boolean true counts.
  {
    id: 'q-featured-text',
    name: 'Featured as a string',
    status: 'released',
    summary: 'featured is "true", not true.',
    featured: 'true',
  },
  {
    id: 'q-zwj',
    name: '👩‍👩‍👧‍👦 Family 🏳️‍🌈 Flags 🇰🇿🇯🇵 Skin 👋🏽 Keycap 1️⃣',
    status: 'beta',
    summary: 'Emoji joined with zero-width joiners: 👨‍💻👩🏾‍🔬🧑‍🤝‍🧑. Zero​width​spaces​inside​one​word and a soft­hyphen.',
    tags: ['🏳️‍🌈', '👩‍👩‍👧‍👦', 'é', 'é'],
    featured: 1,
  },
  {
    id: 'q-urls',
    name: 'Odd link addresses',
    status: 'released',
    summary: 'Spaces, line breaks, unicode, credentials and relative forms in link addresses.',
    links: [
      { kind: 'site', label: 'Unicode path with spaces', url: 'https://example.com/путь с пробелами/ü' },
      { kind: 'docs', label: 'Space in host', url: 'https://exa mple.com/' },
      { kind: 'docs', label: 'Line break before', url: '\nhttps://example.com/nl' },
      { kind: 'github', label: 'Upper-case scheme', url: 'HTTPS://EXAMPLE.COM/UPPER' },
      { kind: 'paper', label: 'Protocol-relative', url: '//example.com/no-scheme' },
      { kind: 'video', label: 'With credentials', url: 'https://user:pass@example.com/' },
      { kind: 'download', label: 'Padded', url: '   https://example.com/padded   ' },
      { kind: 'community', label: 'Mail with subject', url: 'mailto:hi@example.com?subject=<b>Hi</b>' },
      { kind: 'social', label: 'Local server', url: 'http://127.0.0.1:1/local' },
      { kind: 'site', label: 'Entity-encoded scheme', url: 'javascript&colon;alert(1)' },
      { kind: 'site', label: 'Null byte', url: 'java\u0000script:alert(1)' },
      { kind: 'site', label: 'Label only' },
    ],
  },
  {
    id: 'q-paragraphs',
    name: 'Paragraph separators',
    status: 'beta',
    summary: 'One line break\nstays inside the summary.',
    description:
      '\n\nWindows line ends.\r\n\r\nA blank line with spaces.\n \t \nMany blank lines.\n\n\n\n\nOne break\ninside a paragraph.\n\n',
  },
  {
    // Names of Object.prototype members as data values.
    id: 'constructor',
    name: 'Prototype names',
    status: 'toString',
    summary: 'Id, status, tags and category named after Object.prototype members.',
    category: '__proto__',
    tags: ['__proto__', 'constructor', 'hasOwnProperty', 'toString'],
    parent: 'hasOwnProperty',
  },
];

// Every field at its maximum length at once, written in ordinary words.
special.push({
  id: 'q-max-' + 'x'.repeat(34),
  name: textOf(120),
  status: 'released',
  status_note: textOf(120),
  tagline: textOf(200),
  summary: textOf(600),
  description: textOf(6000),
  audience: textOf(300),
  category: textOf(40),
  tags: Array.from({ length: 12 }, () => pick(words)),
  license: 'Apache-2.0 OR MIT WITH LLVM-exception',
  install: `docker run --rm -it -v "$PWD:/work" -e TOKEN=$TOKEN example/${'tool-'.repeat(20)}latest --flag=value`,
  links: Array.from({ length: 12 }, (_, k) => ({
    kind: kinds[k % kinds.length],
    label: textOf(60),
    url: `https://example.com/max/${k}`,
  })),
  highlights: Array.from({ length: 6 }, () => ({ value: '1 234 567,89 GB', label: textOf(80) })),
  features: Array.from({ length: 16 }, () => ({ title: textOf(60), text: textOf(300) })),
  parent: 'q-child',
  featured: true,
  updated: '2026-12-31',
});

const projects = [...special];
for (let i = 1; projects.length < 40; i++) {
  const n = String(i).padStart(2, '0');
  const maybe = (value) => (random() < 0.2 ? pick(empties) : value);
  const max = random() < 0.25;
  projects.push({
    id: `p-${n}`,
    name: `Project ${pick(words)} ${n}`,
    status: pick(statuses),
    status_note: maybe(sentence(3)),
    tagline: maybe(textOf(max ? 200 : 60)),
    summary: maybe(textOf(max ? 600 : 220)),
    description: maybe(paragraphsOf(max ? 6000 : 900)),
    audience: maybe(textOf(max ? 300 : 80)),
    category: maybe(pick(['Research', 'Developer tool', 'Desktop app', 'Security', 'Service'])),
    tags: maybe(Array.from({ length: max ? 12 : 3 }, () => pick(words))),
    license: maybe(pick(['MIT', 'Apache-2.0', 'GPL-3.0', 'Proprietary'])),
    install: maybe(`pip install project-${n}`),
    links: maybe(
      Array.from({ length: max ? 12 : 3 }, (_, k) => ({
        kind: pick(kinds),
        label: `${pick(words)} ${k}`,
        url: `https://example.com/p-${n}/${k}`,
      })),
    ),
    highlights: maybe(
      Array.from({ length: max ? 6 : 2 }, () => ({ value: `${Math.floor(random() * 1000)} GB`, label: textOf(40) })),
    ),
    features: maybe(Array.from({ length: max ? 16 : 3 }, () => ({ title: pick(words), text: textOf(90) }))),
    image: null,
    parent: random() < 0.1 ? 'p-01' : null,
    featured: random() < 0.2,
    updated: maybe(`2026-${String(1 + Math.floor(random() * 11)).padStart(2, '0')}-1${Math.floor(random() * 9)}`),
  });
}

// Shuffle: the order in the file has no meaning.
for (let i = projects.length - 1; i > 0; i--) {
  const j = Math.floor(random() * (i + 1));
  [projects[i], projects[j]] = [projects[j], projects[i]];
}

const site = {
  schema: 1,
  company: {
    name: 'Quill & Quarry <i>Labs</i>',
    tagline: 'Q'.repeat(20) + ' tools for people who never read the manual, written in a tagline that is quite long.',
    about: paragraphsOf(1500),
    contact: { email: 'hello@quill.example' },
    links: [
      { kind: 'github', label: 'GitHub', url: 'https://example.com/quill' },
      { kind: 'social', label: 'Bad', url: 'javascript:alert(1)' },
      { kind: 'mystery', label: null, url: 'https://example.com/no-label' },
    ],
  },
  projects,
};

write('site.40.json', site);

function write(name, data) {
  writeFileSync(`fixtures/${name}`, JSON.stringify(data, null, 2) + '\n');
  console.log(`fixtures/${name}: ${data.projects.length} projects`);
}

// ---- Whole-site edge cases, one file each ------------------------------------
// The gate replaces __ORIGIN__ with the address of the test server
// (http://127.0.0.1:<port>), the way the jury could write a full local URL.

// The emptiest valid site: a company with only a name and one bare project.
write('site.solo.json', {
  company: { name: 'Solo Works' },
  projects: [{ id: 'only-one', name: 'The only project', status: 'released' }],
});

// 40 projects and none of them usable today; statuses that look like "released"
// but are not one of the four known values; half the fields at maximum length;
// two projects with the same name; ids at the edges of the allowed form.
seed = 7;
const notReleased = [
  'beta',
  'in_development',
  'archived',
  'RELEASED',
  'Released',
  'stable',
  'preview',
  'in-development',
  'v1.0',
  'on hold',
];
const unreleased = Array.from({ length: 40 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0');
  const max = i % 2 === 0;
  return {
    id: `u-${n}`,
    name: max ? textOf(120) : `Unreleased ${pick(words)} ${n}`,
    status: notReleased[i % notReleased.length],
    status_note: max ? textOf(120) : sentence(2),
    tagline: textOf(max ? 200 : 50),
    summary: textOf(max ? 600 : 160),
    // One paragraph of 6000 characters, no empty lines.
    description: i === 0 ? textOf(6000) : max ? paragraphsOf(6000) : textOf(300),
    audience: textOf(max ? 300 : 60),
    category: pick(['Research', 'Developer tool', 'Desktop app', 'Security']),
    tags: Array.from({ length: max ? 12 : 2 }, () => pick(words)),
    license: 'MIT',
    install: `pip install unreleased-${n}`,
    links: Array.from({ length: max ? 12 : 1 }, (_, k) => ({
      kind: kinds[k % kinds.length],
      label: `${pick(words)} ${k}`,
      url: `https://example.com/u-${n}/${k}`,
    })),
    highlights: Array.from({ length: max ? 6 : 1 }, () => ({
      value: `${Math.floor(random() * 900) + 10} ms`,
      label: textOf(40),
    })),
    features: Array.from({ length: max ? 16 : 2 }, () => ({ title: pick(words), text: textOf(max ? 300 : 80) })),
    featured: i % 9 === 0 ? 'true' : false,
    updated: `2025-${String(1 + (i % 12)).padStart(2, '0')}-0${1 + (i % 9)}`,
  };
});
unreleased[3].name = unreleased[4].name = 'Same name twice';
unreleased[5].id = '0';
unreleased[6].id = 'a'.repeat(40);
unreleased[7].id = '1-2-3-4-5-6-7-8-9-10';
unreleased[8].parent = '0';
write('site.unreleased.json', {
  schema: 1,
  company: {
    name: 'Northwind Research Cooperative',
    tagline: textOf(200),
    // Windows line ends and a "blank" line holding spaces between paragraphs.
    about: `${textOf(500)}\r\n\r\n${textOf(500)}\n \n${textOf(480)}`,
    // An address with no place to break a line.
    contact: { email: `${'very-long-mailbox-name-'.repeat(4)}office@northwind-research-cooperative.example` },
    links: [],
  },
  projects: unreleased,
});

// Right-to-left company and projects, mixed direction in one line, direction
// override characters, a long unbroken Arabic word, an unknown status in Arabic.
write('site.rtl.json', {
  schema: 1,
  company: {
    name: 'شركة الأدوات المفتوحة',
    tagline: 'أدوات مجانية ومفتوحة المصدر لتعليم نماذج الذكاء الاصطناعي وفحصها وتشغيلها وحمايتها.',
    about:
      'نصنع أدوات مجانية يستطيع أي شخص استخدامها على جهازه الخاص، دون إرسال بياناته إلى أي مكان.\n\nהצוות שלנו עובד בשלוש ערים. We also write in English, version 2.0 (בטא).',
    contact: { email: 'team@rtl.example' },
    links: [
      { kind: 'github', label: 'جيت هب', url: 'https://example.com/rtl' },
      { kind: 'social', label: 'רשת חברתית', url: 'https://example.com/he' },
    ],
  },
  projects: [
    {
      id: 'murabbi',
      name: 'مدرّب النماذج',
      status: 'released',
      status_note: 'الإصدار ٢٫٠',
      tagline: 'بياناتك وملف إعداد واحد، ونموذج مدرّب في النهاية.',
      summary: 'أداة سطر أوامر مجانية تعلّم نموذج ذكاء اصطناعي مفتوحًا مهارة جديدة من أمثلتك الخاصة.',
      description: 'الفقرة الأولى من الوصف الطويل.\n\nالفقرة الثانية، وفيها كلمة English في الوسط.',
      audience: 'للمطورين والباحثين وطلاب الجامعات.',
      category: 'بحث',
      tags: ['تدريب', 'بيانات', 'تدريب', 'RTL'],
      license: 'Apache-2.0',
      install: 'pip install murabbi',
      links: [{ kind: 'docs', label: 'الدليل', url: 'https://example.com/murabbi' }],
      highlights: [{ value: '٣٫٣٢ غ.ب', label: 'حجم النموذج بعد الضغط' }],
      features: [{ title: 'درّب', text: 'درّب نموذجًا على أمثلتك في دقائق.' }],
      featured: true,
      updated: '2026-03-01',
    },
    {
      id: 'shomer',
      name: 'שומר הסוכנים',
      status: 'beta',
      summary: 'מגן על סוכני בינה מלאכותית מפני הוראות זדוניות.',
      parent: 'murabbi',
      tags: ['אבטחה'],
    },
    {
      id: 'dastyar',
      name: 'دستیار محلی',
      status: 'in_development',
      summary: 'یک دستیار که کاملاً روی رایانهٔ شما اجرا می‌شود.',
      status_note: 'آزمایش روی لینوکس',
    },
    { id: 'urdu', name: 'اردو منصوبہ', status: 'archived', summary: 'یہ منصوبہ اب فعال نہیں ہے۔' },
    {
      id: 'mixed',
      name: 'API v2.0 — واجهة برمجة (تجريبي) 🍲',
      status: 'تجريبي',
      summary: 'Mixed direction: النص العربي with English words و 123 أرقام.',
    },
    {
      id: 'plain-ltr',
      name: 'Plain English project',
      status: 'released',
      summary: 'A left-to-right project inside a right-to-left company.',
    },
    {
      id: 'override',
      name: '\u202Eesrever ni nettirw\u202C name',
      status: 'beta',
      summary: 'The name holds a right-to-left override character.',
    },
    { id: 'long-word', name: 'كلمة طويلة', status: 'beta', summary: 'مرحبا'.repeat(100), tagline: 'שלום'.repeat(50) },
    {
      id: 'marks',
      name: 'Z̵̡̛a̷̢͝l̸̨̛g̶̢̕o̴̡͠ ﷽ نَصٌّ مُشَكَّلٌ',
      status: 'released',
      summary: 'Stacked combining marks and the widest Arabic ligature.',
    },
  ],
});

// Parents: a chain six levels deep, cycles of two and three, a project that is
// its own parent, a parent with many children, ids that differ only by case or
// spacing, a number as parent. Images in every form a path or URL can take.
const family = [
  {
    id: 'root',
    name: 'Root project',
    status: 'released',
    summary: 'Top of a six-level chain.',
    image: '__ORIGIN__/images/soup-wall-mark.svg',
  },
  ...[1, 2, 3, 4, 5, 6].map((level) => ({
    id: `level-${level}`,
    name: `Level ${level}`,
    status: 'beta',
    summary: `Level ${level} of the chain.`,
    parent: level === 1 ? 'root' : `level-${level - 1}`,
  })),
  { id: 'cycle-a', name: 'Cycle A', status: 'beta', summary: 'A belongs to B.', parent: 'cycle-b', featured: 'true' },
  { id: 'cycle-b', name: 'Cycle B', status: 'beta', summary: 'B belongs to A.', parent: 'cycle-a' },
  { id: 'tri-a', name: 'Triangle A', status: 'in_development', summary: 'A → B.', parent: 'tri-b' },
  { id: 'tri-b', name: 'Triangle B', status: 'in_development', summary: 'B → C.', parent: 'tri-c' },
  { id: 'tri-c', name: 'Triangle C', status: 'in_development', summary: 'C → A.', parent: 'tri-a' },
  { id: 'selfish', name: 'Own parent', status: 'archived', summary: 'Its parent is itself.', parent: 'selfish' },
  { id: 'hub', name: 'Hub with many children', status: 'released', summary: 'Eight projects belong to it.' },
  ...Array.from({ length: 8 }, (_, k) => ({
    id: `kid-${k + 1}`,
    name: `Kid ${k + 1}`,
    status: 'beta',
    summary: `Child ${k + 1} of the hub.`,
    parent: 'hub',
  })),
  { id: 'case', name: 'Parent in upper case', status: 'beta', summary: 'Parent "ROOT" is not "root".', parent: 'ROOT' },
  {
    id: 'padded',
    name: 'Padded parent id',
    status: 'beta',
    summary: 'Parent " root " has spaces around it.',
    parent: ' root ',
  },
  {
    id: '404',
    name: 'Project with a number id',
    status: 'released',
    summary: 'Other projects point here with a number.',
  },
  { id: 'numeric', name: 'Number as parent', status: 'beta', summary: 'Parent is the number 404.', parent: 404 },
  {
    id: 'object-parent',
    name: 'Object as parent',
    status: 'beta',
    summary: 'Parent is an object.',
    parent: { id: 'root' },
  },
];
const images = [
  '../images/soup-wall-mark.svg',
  './images/soup-wall-mark.svg',
  '/images/soup-wall-mark.svg',
  'images/../images/soup-wall-mark.svg?v=2#top',
  'http://127.0.0.1:9/images/soup-wall-mark.svg',
  'http://localhost/images/soup-wall-mark.svg',
  '//cdn.example.com/logo.png',
  'images/soup wall mark.svg',
  'images/',
  'site.json',
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/%3E',
  'file:///C:/Windows/win.ini',
  '   ',
  'javascript:alert(1)',
];
images.forEach((image, k) => (family[k + 1].image = image));
write('site.family.json', {
  schema: 1,
  company: { name: 'Lineage Tools', tagline: 'Projects that belong to other projects.' },
  projects: family,
});
