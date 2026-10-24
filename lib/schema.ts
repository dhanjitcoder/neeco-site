import { BADGE_TYPES, BADGE_SHAPES } from './badge-style';
// Field + section registry shared by the public renderer and the admin editor.

export type Field =
  | { key: string; label: string; type: 'text' | 'textarea' | 'markdown' | 'image' | 'icon' | 'color' | 'number' | 'boolean' | 'url' | 'html'; help?: string; placeholder?: string; folder?: string }
  | { key: string; label: string; type: 'select'; options: { value: string; label: string }[]; help?: string }
  | { key: string; label: string; type: 'link' | 'button' | 'form' | 'divider'; help?: string }
  | { key: string; label: string; type: 'range'; min: number; max: number; step?: number; unit?: string; help?: string }
  | { key: string; label: string; type: 'list'; fields: Field[]; itemLabel?: string; titleKey?: string; help?: string }
  | { key: string; label: string; type: 'group'; fields: Field[]; help?: string };

export type SectionDef = {
  type: string;
  label: string;
  description: string;
  fields: Field[];
  defaults: Record<string, any>;
};

const t = (key: string, label: string, extra: Partial<Field> = {}): Field => ({ key, label, type: 'text', ...extra } as Field);
const ta = (key: string, label: string): Field => ({ key, label, type: 'textarea' });
const img = (key: string, label: string): Field => ({ key, label, type: 'image' });
const link = (key: string, label: string): Field => ({ key, label, type: 'button' });
const range = (key: string, label: string, min: number, max: number, unit = '%', step = 5, help?: string): Field => ({ key, label, type: 'range', min, max, unit, step, help });
const divider = (label: string): Field => ({ key: '_' + label, label, type: 'divider' });
const icon = (key = 'icon', label = 'Icon'): Field => ({ key, label, type: 'icon' });
const bool = (key: string, label: string): Field => ({ key, label, type: 'boolean' });
const list = (key: string, label: string, fields: Field[], titleKey?: string, itemLabel = 'Item'): Field => ({ key, label, type: 'list', fields, titleKey, itemLabel });

export const BACKGROUNDS = [
  { value: 'white', label: 'White' },
  { value: 'muted', label: 'Light grey' },
  { value: 'soft', label: 'Brand tint' },
  { value: 'dark', label: 'Dark' },
  { value: 'brand', label: 'Brand colour' },
];

export const SIZE_FIELDS: Field[] = [
  divider('Sizes'),
  range('size_heading', 'Heading size', 50, 200),
  range('size_text', 'Text size', 70, 160),
  range('size_button', 'Button size', 60, 180),
  range('size_image', 'Image width', 20, 100),
  range('size_form', 'Form size', 70, 150),
  range('form_width', 'Form max width', 320, 1100, 'px', 20),
  range('content_width', 'Content width', 600, 1600, 'px', 20),
  range('pad_top', 'Space above section', 0, 240, 'px', 4),
  range('pad_bottom', 'Space below section', 0, 240, 'px', 4),
  range('min_height', 'Minimum section height', 0, 100, 'vh', 5),
];

export const COMMON_FIELDS: Field[] = [
  t('anchor', 'Section ID (for #links)', { help: 'e.g. services → link to /#services' }),
  { key: 'background', label: 'Background', type: 'select', options: BACKGROUNDS },
  { key: 'align', label: 'Heading alignment', type: 'select', options: [{ value: 'center', label: 'Centre' }, { value: 'left', label: 'Left' }] },
  { key: 'bg_color', label: 'Custom background colour (overrides Background)', type: 'color' },
  { key: 'text_color', label: 'Custom heading colour', type: 'color' },
  { key: 'accent_color', label: 'Accent colour (buttons, icons, links)', type: 'color' },
  divider('Background image'),
  { key: 'bg_image', label: 'Background image', type: 'image', folder: 'backgrounds', help: 'Pick one from Media → Backgrounds or upload your own' },
  range('bg_overlay', 'Overlay (keeps text readable)', 0, 90, '%', 5),
  divider('Badge (this section only)'),
  { key: 'badge_type', label: 'Badge background type', type: 'select', options: BADGE_TYPES, help: 'Default = the style set in the Badges editor' },
  { key: 'badge_shape', label: 'Badge shape', type: 'select', options: BADGE_SHAPES.map(({ value, label }) => ({ value, label })) },
  range('badge_size', 'Badge size', 60, 180),
  { key: 'badge_color', label: 'Badge colour', type: 'color' },
  { key: 'badge_bg', label: 'Badge background colour (optional)', type: 'color' },
  { key: 'badge_text', label: 'Badge text colour (optional)', type: 'color' },
  ...SIZE_FIELDS,
];

const head: Field[] = [t('eyebrow', 'Small label above heading'), t('heading', 'Heading'), ta('subheading', 'Sub-heading')];

export const SECTION_DEFS: SectionDef[] = [
  {
    type: 'hero', label: 'Hero', description: 'Big top banner with headline, buttons and a visual',
    fields: [
      t('eyebrow', 'Badge text'), t('heading', 'Headline'), t('highlight', 'Highlighted words (gradient)', { help: 'Shown after the headline in brand gradient' }), ta('subheading', 'Sub-headline'),
      link('primary', 'Primary button'), link('secondary', 'Secondary button'),
      img('image', 'Image (leave empty for the built-in dashboard mockup)'),
      list('badges', 'Trust points under buttons', [t('text', 'Text')], 'text', 'Point'),
      { key: 'layout', label: 'Layout', type: 'select', options: [{ value: 'split', label: 'Text left, visual right' }, { value: 'center', label: 'Centred' }] },
    ],
    defaults: { eyebrow: 'New', heading: 'Your headline', highlight: '', subheading: '', primary: { label: 'Get started', href: '/contact' }, secondary: { label: '', href: '' }, image: '', badges: [], layout: 'split', background: 'white' },
  },
  {
    type: 'page_header', label: 'Page header', description: 'Title banner for inner pages',
    fields: [t('eyebrow', 'Small label'), t('heading', 'Title'), ta('subheading', 'Sub-title'), img('image', 'Background image (optional)')],
    defaults: { eyebrow: '', heading: 'Page title', subheading: '', image: '', background: 'dark' },
  },
  {
    type: 'logos', label: 'Logo strip', description: 'Clients, partners or technologies',
    fields: [t('heading', 'Heading'), bool('marquee', 'Scroll automatically'), list('items', 'Logos', [t('name', 'Name'), img('image', 'Logo image (optional)')], 'name', 'Logo')],
    defaults: { heading: 'Trusted by', marquee: true, items: [], background: 'white' },
  },
  {
    type: 'services', label: 'Services / cards grid', description: 'Grid of cards with icons',
    fields: [...head, { key: 'columns', label: 'Columns', type: 'select', options: [{ value: '2', label: '2' }, { value: '3', label: '3' }, { value: '4', label: '4' }] },
      list('items', 'Cards', [icon(), t('title', 'Title'), ta('description', 'Description'), list('points', 'Bullet points', [t('text', 'Text')], 'text', 'Point'), t('href', 'Link (optional)')], 'title', 'Card')],
    defaults: { eyebrow: '', heading: 'Our services', subheading: '', columns: '3', items: [], background: 'white', align: 'center' },
  },
  {
    type: 'features', label: 'Features with image', description: 'Image on one side, feature list on the other',
    fields: [...head, img('image', 'Image (optional)'), { key: 'image_side', label: 'Image side', type: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] },
      list('items', 'Features', [icon(), t('title', 'Title'), ta('description', 'Description')], 'title', 'Feature'), link('button', 'Button')],
    defaults: { eyebrow: '', heading: 'Why choose us', subheading: '', image: '', image_side: 'left', items: [], button: { label: '', href: '' }, background: 'muted', align: 'left' },
  },
  {
    type: 'stats', label: 'Numbers / stats', description: 'Big numbers row',
    fields: [t('heading', 'Heading (optional)'), list('items', 'Stats', [t('value', 'Number (e.g. 50+)'), t('label', 'Label')], 'label', 'Stat')],
    defaults: { heading: '', items: [], background: 'brand' },
  },
  {
    type: 'process', label: 'Process / steps', description: 'Numbered steps',
    fields: [...head, list('items', 'Steps', [icon(), t('title', 'Title'), ta('description', 'Description')], 'title', 'Step')],
    defaults: { eyebrow: '', heading: 'How we work', subheading: '', items: [], background: 'white', align: 'center' },
  },
  {
    type: 'about', label: 'About / text with image', description: 'Story paragraph with image and bullets',
    fields: [...head, { key: 'body', label: 'Body', type: 'markdown' }, img('image', 'Image'), list('bullets', 'Bullets', [t('text', 'Text')], 'text', 'Bullet'), link('button', 'Button'), { key: 'image_side', label: 'Image side', type: 'select', options: [{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }] }],
    defaults: { eyebrow: '', heading: 'About us', subheading: '', body: '', image: '', bullets: [], button: { label: '', href: '' }, image_side: 'right', background: 'white', align: 'left' },
  },
  {
    type: 'portfolio', label: 'Portfolio / projects', description: 'Project cards with images',
    fields: [...head, list('items', 'Projects', [t('title', 'Title'), t('category', 'Category'), ta('description', 'Description'), img('image', 'Image'), t('href', 'Link (optional)'), list('tags', 'Tags', [t('text', 'Tag')], 'text', 'Tag')], 'title', 'Project')],
    defaults: { eyebrow: '', heading: 'Our work', subheading: '', items: [], background: 'muted', align: 'center' },
  },
  {
    type: 'testimonials', label: 'Testimonials', description: 'Client quotes',
    fields: [...head, list('items', 'Testimonials', [ta('quote', 'Quote'), t('name', 'Name'), t('role', 'Role / organisation'), img('avatar', 'Photo (optional)'), { key: 'rating', label: 'Stars (1-5)', type: 'number' }], 'name', 'Testimonial')],
    defaults: { eyebrow: '', heading: 'What clients say', subheading: '', items: [], background: 'white', align: 'center' },
  },
  {
    type: 'pricing', label: 'Pricing plans', description: 'Plan cards with features',
    fields: [...head, list('items', 'Plans', [t('name', 'Plan name'), t('price', 'Price (e.g. ₹4,999)'), t('period', 'Period (e.g. /month)'), ta('description', 'Description'), list('features', 'Features', [t('text', 'Feature')], 'text', 'Feature'), link('button', 'Button'), bool('highlighted', 'Highlight this plan'), t('badge', 'Badge (e.g. Popular)')], 'name', 'Plan')],
    defaults: { eyebrow: '', heading: 'Pricing', subheading: '', items: [], background: 'muted', align: 'center' },
  },
  {
    type: 'team', label: 'Team', description: 'People cards',
    fields: [...head, list('items', 'Members', [t('name', 'Name'), t('role', 'Role'), img('photo', 'Photo'), ta('bio', 'Short bio'), t('linkedin', 'LinkedIn URL'), t('email', 'Email')], 'name', 'Member')],
    defaults: { eyebrow: '', heading: 'Our team', subheading: '', items: [], background: 'white', align: 'center' },
  },
  {
    type: 'faq', label: 'FAQ', description: 'Questions and answers accordion',
    fields: [...head, list('items', 'Questions', [t('question', 'Question'), ta('answer', 'Answer')], 'question', 'Question')],
    defaults: { eyebrow: '', heading: 'Frequently asked questions', subheading: '', items: [], background: 'white', align: 'center' },
  },
  {
    type: 'cta', label: 'Call to action', description: 'Bold banner with buttons',
    fields: [t('heading', 'Heading'), ta('subheading', 'Sub-heading'), link('primary', 'Primary button'), link('secondary', 'Secondary button')],
    defaults: { heading: 'Ready to start?', subheading: '', primary: { label: 'Contact us', href: '/contact' }, secondary: { label: '', href: '' }, background: 'white' },
  },
  {
    type: 'contact', label: 'Contact (form + details)', description: 'Contact form, details from Settings, and map',
    fields: [...head, bool('show_form', 'Show contact form'), bool('show_map', 'Show map'), t('form_button', 'Form button label'), t('success', 'Message after sending'), list('subjects', 'Enquiry types (dropdown)', [t('text', 'Option')], 'text', 'Option')],
    defaults: { eyebrow: 'Contact', heading: 'Get in touch', subheading: '', show_form: true, show_map: true, form_button: 'Send message', success: 'Thanks! We will get back to you shortly.', subjects: [], background: 'white', align: 'left' },
  },
  {
    type: 'blog_list', label: 'Latest blog posts', description: 'Shows published posts',
    fields: [...head, { key: 'count', label: 'How many posts', type: 'number' }, link('button', 'Button (e.g. View all)')],
    defaults: { eyebrow: 'Blog', heading: 'Latest insights', subheading: '', count: 3, button: { label: '', href: '' }, background: 'muted', align: 'center' },
  },
  {
    type: 'rich_text', label: 'Text block', description: 'Free text with headings, lists and links (Markdown)',
    fields: [t('heading', 'Heading (optional)'), { key: 'body', label: 'Content', type: 'markdown' }, { key: 'width', label: 'Width', type: 'select', options: [{ value: 'narrow', label: 'Narrow (reading)' }, { value: 'wide', label: 'Wide' }] }],
    defaults: { heading: '', body: '', width: 'narrow', background: 'white', align: 'left' },
  },
  {
    type: 'video', label: 'Video', description: 'YouTube video embed',
    fields: [...head, t('youtube', 'YouTube link')],
    defaults: { eyebrow: '', heading: '', subheading: '', youtube: '', background: 'white', align: 'center' },
  },
  {
    type: 'form', label: 'Form', description: 'Any form you built in Admin → Forms',
    fields: [...head, { key: 'form', label: 'Form', type: 'form', help: 'Create and edit forms in Admin → Forms' }, { key: 'side', label: 'Text beside the form (optional)', type: 'markdown' },
      { key: 'layout', label: 'Layout', type: 'select', options: [{ value: 'center', label: 'Form centred' }, { value: 'split', label: 'Text left, form right' }] }, bool('card', 'Show form in a card')],
    defaults: { eyebrow: '', heading: 'Send us your details', subheading: '', form: '', side: '', layout: 'center', card: true, background: 'white', align: 'center' },
  },
  {
    type: 'buttons', label: 'Buttons', description: 'A row of custom buttons with icons, colours and shapes',
    fields: [...head, list('items', 'Buttons', [link('button', 'Button')], undefined, 'Button'),
      { key: 'justify', label: 'Button alignment', type: 'select', options: [{ value: 'center', label: 'Centre' }, { value: 'start', label: 'Left' }, { value: 'end', label: 'Right' }] }, bool('stack_mobile', 'Stack full-width on mobile')],
    defaults: { eyebrow: '', heading: '', subheading: '', items: [{ button: { label: 'Call us', href: 'tel:+919678495570', style: 'solid', shape: 'pill', size: 'lg', icon: 'Phone', icon_pos: 'left' } }, { button: { label: 'WhatsApp', href: 'https://wa.me/919678495570', style: 'solid', shape: 'pill', size: 'lg', icon: 'MessageCircle', icon_pos: 'left', bg: '#25D366' } }], justify: 'center', stack_mobile: true, background: 'white', align: 'center' },
  },
  {
    type: 'jobs', label: 'Job openings', description: 'Open positions from Admin → Careers',
    fields: [...head, bool('filters', 'Show department filter'), ta('empty', 'Text when there are no openings'), link('empty_button', 'Button when there are no openings')],
    defaults: { eyebrow: 'Open roles', heading: 'Current openings', subheading: '', filters: true, empty: 'No open positions right now — but we are always happy to hear from good people.', empty_button: { label: 'Send your CV', href: '#apply' }, background: 'muted', align: 'center' },
  },
  {
    type: 'image', label: 'Image', description: 'A single image or banner with optional caption and link',
    fields: [img('image', 'Image'), t('alt', 'Alt text (for Google & screen readers)'), t('caption', 'Caption'), t('href', 'Link (optional)'), bool('rounded', 'Rounded corners'), bool('shadow', 'Shadow')],
    defaults: { image: '', alt: '', caption: '', href: '', rounded: true, shadow: true, size_image: 100, background: 'white' },
  },
  {
    type: 'custom_html', label: 'Custom HTML', description: 'Paste any HTML / embed code',
    fields: [{ key: 'html', label: 'HTML', type: 'html' }],
    defaults: { html: '', background: 'white' },
  },
];

export const SECTION_MAP: Record<string, SectionDef> = Object.fromEntries(SECTION_DEFS.map((d) => [d.type, d]));

export const FONT_OPTIONS = ['Plus Jakarta Sans', 'Inter', 'Poppins', 'Manrope', 'DM Sans', 'Outfit', 'Sora', 'Space Grotesk', 'Nunito', 'Lato', 'Roboto'].map((f) => ({ value: f, label: f }));

export const SETTINGS_GROUPS: { key: string; label: string; description: string; fields: Field[] }[] = [
  {
    key: 'brand', label: 'Brand', description: 'Name, logo and favicon',
    fields: [t('name', 'Company name'), t('tagline', 'Tagline'), img('logo', 'Logo (header)'), img('logo_light', 'Logo for dark backgrounds (footer)'), img('favicon', 'Favicon / app icon (square PNG)'), bool('show_name', 'Show company name next to logo')],
  },
  {
    key: 'theme', label: 'Colours & fonts', description: 'Look and feel of the whole site',
    fields: [
      { key: 'primary', label: 'Primary colour', type: 'color' }, { key: 'accent', label: 'Accent colour (gradients)', type: 'color' },
      { key: 'ink', label: 'Text colour', type: 'color' }, { key: 'night', label: 'Dark section colour', type: 'color' },
      { key: 'font_display', label: 'Heading font', type: 'select', options: FONT_OPTIONS }, { key: 'font_body', label: 'Body font', type: 'select', options: FONT_OPTIONS },
      { key: 'radius', label: 'Corner roundness', type: 'select', options: [{ value: '6px', label: 'Small' }, { value: '12px', label: 'Medium' }, { value: '20px', label: 'Large' }, { value: '28px', label: 'Extra large' }] },
    ],
  },
  {
    key: 'sizes', label: 'Sizes & spacing', description: 'Scale text, headings, buttons, images and forms across the whole site. Each section can fine-tune these under Appearance.',
    fields: [
      range('base', 'Overall site size (scales everything)', 80, 125, '%', 1),
      range('heading', 'Headings', 60, 160), range('text', 'Body text', 80, 140), range('button', 'Buttons', 70, 160),
      range('image', 'Images', 40, 100), range('form', 'Forms', 80, 140), range('container', 'Page content width', 960, 1600, 'px', 20),
      range('logo', 'Logo height in header', 20, 80, 'px', 2),
      { key: 'button_shape', label: 'Default button shape', type: 'select', options: [{ value: '9999px', label: 'Pill' }, { value: '14px', label: 'Rounded' }, { value: '6px', label: 'Slightly rounded' }, { value: '0px', label: 'Square' }] },
    ],
  },
  {
    key: 'careers', label: 'Careers', description: 'Job application settings',
    fields: [{ key: 'default_form', label: 'Application form for jobs', type: 'form', help: 'Used on each job page unless the job picks its own form' }, t('apply_heading', 'Heading above the application form'), ta('apply_text', 'Text above the application form')],
  },
  {
    key: 'header', label: 'Header & announcement', description: 'Top bar and header button',
    fields: [link('cta', 'Header button'), bool('announcement_on', 'Show announcement bar'), t('announcement', 'Announcement text'), t('announcement_href', 'Announcement link')],
  },
  {
    key: 'contact', label: 'Contact details', description: 'Used in header, footer, contact section and SEO',
    fields: [t('phone', 'Phone'), t('whatsapp', 'WhatsApp number (digits with country code, e.g. 919678495570)'), t('email', 'Email'), ta('address', 'Address'), t('map_query', 'Map location (search text)'), t('hours', 'Working hours'), bool('whatsapp_button', 'Floating WhatsApp button')],
  },
  {
    key: 'social', label: 'Social links', description: 'Shown in the footer',
    fields: [t('linkedin', 'LinkedIn'), t('x', 'X / Twitter'), t('facebook', 'Facebook'), t('instagram', 'Instagram'), t('youtube', 'YouTube'), t('github', 'GitHub')],
  },
  {
    key: 'footer', label: 'Footer', description: 'Footer text and link columns',
    fields: [ta('about', 'About text'), list('columns', 'Link columns', [t('title', 'Column title'), list('links', 'Links', [t('label', 'Label'), t('href', 'Link')], 'label', 'Link')], 'title', 'Column'), t('copyright', 'Copyright line ({year} = current year)')],
  },
  {
    key: 'seo', label: 'SEO & sharing', description: 'Google and social media preview',
    fields: [t('title', 'Default page title'), ta('description', 'Meta description'), ta('keywords', 'Keywords (comma separated)'), img('og_image', 'Share image (1200×630)'), t('site_url', 'Site URL (e.g. https://www.neeco.live)'), t('google_verification', 'Google Search Console verification code')],
  },
  {
    key: 'advanced', label: 'Advanced', description: 'Extra code and analytics',
    fields: [{ key: 'head_html', label: 'Extra HTML for <head> (analytics, pixels)', type: 'html' }, bool('track_admins', 'Count my own visits in analytics')],
  },
];

export const JOB_FIELDS: Field[] = [
  t('title', 'Job title'), t('slug', 'Web address (auto from title)'), t('department', 'Department (e.g. Engineering)'), t('location', 'Location (e.g. Sapatgram, Dhubri / Remote)'),
  { key: 'employment_type', label: 'Type', type: 'select', options: ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'].map((v) => ({ value: v, label: v })) },
  t('experience', 'Experience (e.g. 0–2 years)'), t('salary', 'Salary (optional, e.g. ₹15,000–25,000 / month)'), ta('summary', 'Short summary (shown on the list)'),
  { key: 'description', label: 'Full description (responsibilities, requirements, benefits)', type: 'markdown' },
  { key: 'form_id', label: 'Application form (leave empty for the default)', type: 'form' }, t('closes_on', 'Applications close on (YYYY-MM-DD, optional)'),
];

export const FORM_FIELD_TYPES: { value: string; label: string; icon: string }[] = [
  { value: 'text', label: 'Short text', icon: 'Type' }, { value: 'email', label: 'Email', icon: 'Mail' }, { value: 'tel', label: 'Phone', icon: 'Phone' },
  { value: 'textarea', label: 'Long text', icon: 'AlignLeft' }, { value: 'number', label: 'Number', icon: 'Hash' }, { value: 'select', label: 'Dropdown', icon: 'ChevronDown' },
  { value: 'radio', label: 'Choice (one)', icon: 'CircleDot' }, { value: 'checkboxes', label: 'Checkboxes (many)', icon: 'ListChecks' }, { value: 'checkbox', label: 'Single checkbox', icon: 'SquareCheck' },
  { value: 'date', label: 'Date', icon: 'Calendar' }, { value: 'url', label: 'Website / link', icon: 'Link' }, { value: 'file', label: 'File upload', icon: 'Upload' },
  { value: 'heading', label: 'Heading', icon: 'Heading' }, { value: 'paragraph', label: 'Text / note', icon: 'Pilcrow' },
];
