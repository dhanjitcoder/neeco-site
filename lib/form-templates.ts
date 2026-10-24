import type { FormField } from './types';
const id = () => Math.random().toString(36).slice(2, 9);
const f = (type: string, label: string, extra: Partial<FormField> = {}): FormField => ({ id: id(), type, label, required: false, width: 'full', ...extra });

export const FORM_TEMPLATES: { key: string; name: string; description: string; fields: () => FormField[]; settings: Record<string, any> }[] = [
  { key: 'blank', name: 'Blank form', description: 'Start from scratch', fields: () => [f('text', 'Full name', { required: true })], settings: { submit: { label: 'Submit', icon: 'Send' }, success_title: 'Thank you!', success_message: 'We have received your submission.' } },
  {
    key: 'contact', name: 'Contact / enquiry', description: 'Name, phone, email and message',
    fields: () => [f('text', 'Full name', { required: true, width: 'half', placeholder: 'Your name' }), f('tel', 'Phone', { required: true, width: 'half', placeholder: '+91' }), f('email', 'Email', { placeholder: 'you@example.com' }), f('textarea', 'Message', { required: true, placeholder: 'How can we help?' })],
    settings: { submit: { label: 'Send message', icon: 'Send', style: 'solid' }, success_title: 'Message sent', success_message: 'Thanks! We will get back to you shortly.' },
  },
  {
    key: 'job', name: 'Job application', description: 'CV upload, experience and links',
    fields: () => [
      f('text', 'Full name', { required: true, width: 'half' }), f('email', 'Email', { required: true, width: 'half' }), f('tel', 'Phone / WhatsApp', { required: true, width: 'half', placeholder: '+91' }), f('text', 'Current location', { width: 'half', placeholder: 'City, State' }),
      f('select', 'Experience', { required: true, width: 'half', options: 'Fresher\nLess than 1 year\n1–3 years\n3–5 years\n5+ years' }), f('select', 'Notice period', { width: 'half', options: 'Immediate\n15 days\n30 days\n60+ days' }),
      f('url', 'LinkedIn / GitHub / portfolio', { placeholder: 'https://' }), f('file', 'Resume / CV', { required: true, accept: '.pdf,.doc,.docx', max_mb: 4, help: 'PDF or Word, up to 4 MB' }),
      f('textarea', 'Why do you want to join us?', { placeholder: 'A few lines about yourself' }), f('checkbox', 'Consent', { required: true, placeholder: 'I agree that my details may be stored to process my application.' }),
    ],
    settings: { submit: { label: 'Submit application', icon: 'Send', style: 'solid', size: 'lg' }, success_title: 'Application received', success_message: 'Thank you for applying. We review every application and will contact shortlisted candidates.' },
  },
  {
    key: 'quote', name: 'Project quote request', description: 'Service, budget, timeline',
    fields: () => [
      f('text', 'Full name', { required: true, width: 'half' }), f('tel', 'Phone', { required: true, width: 'half' }), f('email', 'Email', { width: 'half' }), f('text', 'Organisation / business', { width: 'half' }),
      f('checkboxes', 'What do you need?', { required: true, options: 'School management software\nCustom CRM\nERP\nWebsite\nMobile app\nSomething else' }),
      f('select', 'Budget', { width: 'half', options: 'Under ₹50,000\n₹50,000 – ₹2 lakh\n₹2 – 5 lakh\nAbove ₹5 lakh\nNot sure yet' }), f('select', 'Timeline', { width: 'half', options: 'As soon as possible\n1–3 months\n3–6 months\nJust exploring' }),
      f('textarea', 'Tell us about the project', { required: true }),
    ],
    settings: { submit: { label: 'Get my free quote', icon: 'Rocket', style: 'gradient', size: 'lg' }, success_title: 'Request received', success_message: 'Thanks! We will call you within one working day.' },
  },
  {
    key: 'school', name: 'School demo request', description: 'School name, students, contact',
    fields: () => [f('text', 'School name', { required: true }), f('text', 'Your name', { required: true, width: 'half' }), f('select', 'Your role', { width: 'half', options: 'Principal\nOwner / Director\nTeacher\nAdministrator\nOther' }), f('tel', 'Phone', { required: true, width: 'half' }), f('number', 'Number of students', { width: 'half' }), f('date', 'Preferred demo date', { width: 'half' }), f('textarea', 'Anything we should know?')],
    settings: { submit: { label: 'Book a free demo', icon: 'CalendarCheck', style: 'solid', size: 'lg' }, success_title: 'Demo requested', success_message: 'We will call you to confirm the demo time.' },
  },
];
