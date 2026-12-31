import { seedComments } from './comments';
import type {
  AuditEntry,
  Client,
  Comment,
  ClientStatus,
  Priority,
  Profile,
  RequestRecord,
  RequestStatus,
} from '../types';

/**
 * Deterministic mock data: same rows every run, so screenshots, tests and
 * demos stay stable. Nothing here is imported by a component.
 */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function uuid(rng: () => number) {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 32; i += 1) {
    out += hex[Math.floor(rng() * 16)];
  }
  return `${out.slice(0, 8)}-${out.slice(8, 12)}-4${out.slice(13, 16)}-a${out.slice(17, 20)}-${out.slice(20, 32)}`;
}

function pick<T>(rows: readonly T[], rng: () => number): T {
  return rows[Math.floor(rng() * rows.length)] as T;
}

function isoDaysAgo(days: number, rng: () => number) {
  const d = new Date();
  d.setHours(9 + Math.floor(rng() * 9), Math.floor(rng() * 60), 0, 0);
  d.setDate(d.getDate() - days);
  return d;
}

/**
 * A plausible moment a request reached Done: a couple of days to six weeks after
 * it was created, and never in the future. It draws from its own seeded stream,
 * so adding this column left every other value in the demo data untouched.
 */
function closedStamp(createdAt: Date, rng: () => number, now: Date) {
  const span = now.getTime() - createdAt.getTime();
  const wanted = (2 + Math.floor(rng() * 40)) * 86_400_000;
  const offset = Math.max(60_000, Math.min(wanted, span - 60_000));
  return new Date(createdAt.getTime() + offset);
}

const PEOPLE: Array<Pick<Profile, 'full_name' | 'email' | 'role'>> = [
  { full_name: 'فارس الشافعي', email: 'fares.melshafey@gmail.com', role: 'manager' },
  { full_name: 'مريم عبد الرحمن', email: 'mariam.abdelrahman@sijil.app', role: 'employee' },
  { full_name: 'أحمد سيد', email: 'ahmed.sayed@sijil.app', role: 'employee' },
  { full_name: 'ياسمين فؤاد', email: 'yasmin.fouad@sijil.app', role: 'employee' },
  { full_name: 'كريم منصور', email: 'karim.mansour@sijil.app', role: 'employee' },
  { full_name: 'نور حسن', email: 'nour.hassan@sijil.app', role: 'viewer' },
];

const CLIENTS: Array<{ name: string; slug: string }> = [
  { name: 'شركة النيل للبرمجيات', slug: 'nile-software' },
  { name: 'مؤسسة الأمل للتجارة', slug: 'amal-trading' },
  { name: 'مصنع الدلتا للبلاستيك', slug: 'delta-plastics' },
  { name: 'مجموعة الرواد للاستثمار', slug: 'rowad-invest' },
  { name: 'شركة سمارت بايت', slug: 'smart-byte' },
  { name: 'مؤسسة البستان للمقاولات', slug: 'bustan-contracting' },
  { name: 'شركة أفق للتدريب', slug: 'ofoq-training' },
  { name: 'مكتبة المعرفة', slug: 'knowledge-bookshop' },
  { name: 'شركة تكنو ميد', slug: 'techno-med' },
  { name: 'مؤسسة الضياء للإعلان', slug: 'diyaa-ads' },
  { name: 'شركة دلتا فارما', slug: 'delta-pharma' },
  { name: 'مجموعة القاهرة للسياحة', slug: 'cairo-tourism' },
  { name: 'شركة الهرم للأثاث', slug: 'haram-furniture' },
  { name: 'مؤسسة نجمة الشرق', slug: 'nagmet-elsharq' },
  { name: 'شركة سايفر سوفت', slug: 'cypher-soft' },
  { name: 'مصنع الحرية للورق', slug: 'horreya-paper' },
  { name: 'شركة إيجيبت لوجستيك', slug: 'egypt-logistics' },
  { name: 'مؤسسة الفنار', slug: 'fanar' },
  { name: 'شركة بيزنس لينك', slug: 'business-link' },
  { name: 'مجموعة الوادي للمقاولات', slug: 'wadi-contracting' },
  { name: 'شركة تيلي ماتيكس', slug: 'telematics' },
  { name: 'مؤسسة شمس للطاقة', slug: 'shams-energy' },
  { name: 'شركة جرين فارم', slug: 'green-farm' },
  { name: 'مكتب المحاسبة الحديث', slug: 'modern-accounting' },
  { name: 'شركة نون للتصميم', slug: 'noon-design' },
  { name: 'مؤسسة بوابة الشرق', slug: 'bawabet-elsharq' },
  { name: 'شركة كلاود ناين', slug: 'cloud-nine' },
  { name: 'مجموعة السلام الطبية', slug: 'salam-medical' },
  { name: 'شركة رايل للنقل', slug: 'rail-transport' },
  { name: 'مؤسسة قمة للاستشارات', slug: 'qemma-consulting' },
  { name: 'شركة أطلس للبرمجيات', slug: 'atlas-software' },
  { name: 'مؤسسة المروة', slug: 'marwa' },
  { name: 'شركة ديجيتال إيدج', slug: 'digital-edge' },
  { name: 'مجموعة النخبة', slug: 'elite-group' },
  { name: 'شركة سكاي لاين', slug: 'skyline' },
  { name: 'مؤسسة الوفاء', slug: 'elwafaa' },
  { name: 'شركة بريميوم للتأمين', slug: 'premium-insurance' },
  { name: 'مجموعة الأندلس', slug: 'andalus-group' },
  { name: 'شركة ميدتيك', slug: 'medtec' },
  { name: 'مؤسسة إبداع', slug: 'ebdaa' },
];

const CITIES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'طنطا',
  'المنصورة',
  'أسيوط',
  'بورسعيد',
  'الإسماعيلية',
  'الزقازيق',
  'بني سويف',
];

const TITLES = [
  'تصميم موقع تعريفي جديد',
  'تطوير لوحة تحكم للإدارة',
  'صيانة متجر إلكتروني',
  'تكامل بوابة دفع إلكتروني',
  'هجرة قاعدة البيانات للسحابة',
  'تحسين سرعة الموقع',
  'تطبيق موبايل للحجز',
  'نظام حضور وغياب للموظفين',
  'ربط النظام مع برنامج المحاسبة',
  'تحديث نسخة React وإصلاح الثغرات',
  'تصميم هوية بصرية كاملة',
  'إعداد تقارير مبيعات شهرية',
  'نقل الموقع لاستضافة جديدة',
  'إضافة خاصية البحث المتقدم',
  'مراجعة أمنية للتطبيق',
  'تطوير API للشركاء',
];

const DESCRIPTIONS = [
  'المطلوب تسليم أول نسخة قابلة للتجربة، ثم مراجعة مع فريق العميل.',
  'العمل على مراحل، وتُسلَّم كل مرحلة على حدة مع ملاحظات التسليم.',
  'لدى العميل تصميم جاهز، ويحتاج إلى تنفيذ ومطابقة على المتصفحات.',
  'هناك اجتماع أسبوعي للمتابعة، والتسليم النهائي قبل نهاية الربع.',
  'المشروع متأخر قليلًا عن الخطة، ويحتاج إلى تركيز على الجزء الأساسي أولًا.',
  'بيانات الدخول والملفات موجودة لدى العميل، ويلزم طلبها قبل البدء.',
];

const STATUS_WEIGHTS: Array<[RequestStatus, number]> = [
  ['new', 0.16],
  ['in_progress', 0.3],
  ['waiting', 0.14],
  ['done', 0.33],
  ['canceled', 0.07],
];

const PRIORITIES: Priority[] = ['low', 'normal', 'high'];

function weightedStatus(rng: () => number): RequestStatus {
  const r = rng();
  let acc = 0;
  for (const [status, weight] of STATUS_WEIGHTS) {
    acc += weight;
    if (r <= acc) return status;
  }
  return 'new';
}

export interface MockStore {
  profiles: Profile[];
  clients: Client[];
  requests: RequestRecord[];
  comments: Comment[];
  audit: AuditEntry[];
  nextAuditId: number;
}

export function createStore(): MockStore {
  const rng = mulberry32(20261221);
  // Closed dates get their own stream: the numbers above stay what they were.
  const closedRng = mulberry32(20261227);
  const now = new Date();

  const profiles: Profile[] = PEOPLE.map((person, index) => ({
    id: uuid(rng),
    full_name: person.full_name,
    email: person.email,
    role: person.role,
    locale: index === 0 ? 'ar' : index % 3 === 0 ? 'en' : 'ar',
    created_at: isoDaysAgo(400 - index * 10, rng).toISOString(),
    // Most roles were set when the account was created; two were changed since.
    role_changed_at:
      index === 1
        ? isoDaysAgo(26, rng).toISOString()
        : index === 5
          ? isoDaysAgo(9, rng).toISOString()
          : isoDaysAgo(400 - index * 10, rng).toISOString(),
  }));

  const manager = profiles[0] as Profile;
  const workers = profiles.filter((p) => p.role !== 'viewer');

  const clients: Client[] = CLIENTS.map((entry, index) => {
    const status: ClientStatus = index % 11 === 0 ? 'paused' : index % 17 === 0 ? 'archived' : 'active';
    const created = isoDaysAgo(30 + Math.floor(rng() * 500), rng);
    return {
      id: uuid(rng),
      name: entry.name,
      phone: `01${Math.floor(rng() * 3)}${String(Math.floor(rng() * 100000000)).padStart(8, '0')}`,
      email: `info@${entry.slug}.eg`,
      city: pick(CITIES, rng),
      status,
      notes: index % 4 === 0 ? 'عميل يتعامل بفواتير شهرية.' : null,
      created_by: pick(workers, rng).id,
      created_at: created.toISOString(),
      updated_at: created.toISOString(),
    };
  });

  const comments: Comment[] = [];
  const requests: RequestRecord[] = [];
  const audit: AuditEntry[] = [];
  let nextAuditId = 1;

  for (let i = 0; i < 600; i += 1) {
    const client = pick(clients, rng);
    const createdAt = isoDaysAgo(Math.floor(rng() * 210), rng);
    const status = weightedStatus(rng);
    const dueOffset = Math.floor(rng() * 70) - 25;
    const dueDate = new Date(createdAt);
    dueDate.setDate(dueDate.getDate() + Math.max(3, dueOffset + 25));
    const hasDue = rng() > 0.12;
    const assignee = rng() > 0.18 ? pick(workers, rng) : null;
    const creator = pick(workers, rng);
    const amount = Math.round((6000 + rng() * 244000) / 500) * 500;
    const title = pick(TITLES, rng);

    const record: RequestRecord = {
      id: uuid(rng),
      client_id: client.id,
      title,
      description: pick(DESCRIPTIONS, rng),
      status,
      priority: pick(PRIORITIES, rng),
      amount,
      due_date: hasDue ? dueDate.toISOString().slice(0, 10) : null,
      assignee_id: assignee ? assignee.id : null,
      created_by: creator.id,
      created_at: createdAt.toISOString(),
      updated_at: createdAt.toISOString(),
      // Only a done request has a closing date, and the chart files its money
      // under that month. Open rows stay null, as the trigger keeps them.
      closed_at: status === 'done' ? closedStamp(createdAt, closedRng, now).toISOString() : null,
    };

    requests.push(record);
    if (rng() < 0.34) comments.push(...seedComments(record, createdAt, workers, rng, () => uuid(rng), now));

    audit.push({
      id: nextAuditId++,
      table_name: 'requests',
      record_id: record.id,
      action: 'insert',
      actor_id: creator.id,
      actor_email: creator.email,
      changed_at: createdAt.toISOString(),
      before: null,
      after: record as unknown as Record<string, unknown>,
      changed_fields: [],
    });

    // A slice of the rows also carries one later update, so the audit log and
    // the detail history have real before/after pairs to show.
    if (rng() < 0.34) {
      const before = { ...record } as Record<string, unknown>;
      const nextStatus = weightedStatus(rng);
      const nextAmount = Math.round((record.amount ?? 0) * (0.9 + rng() * 0.3) / 500) * 500;
      const changedAt = new Date(createdAt);
      changedAt.setDate(changedAt.getDate() + Math.floor(rng() * 12) + 1);
      if (changedAt > now) changedAt.setTime(now.getTime() - 3600_000);
      const statusBefore = record.status;
      record.status = nextStatus;
      record.amount = nextAmount;
      record.updated_at = changedAt.toISOString();
      // Same rules as the trigger: becoming Done stamps the moment, leaving Done
      // clears it, and a status that did not move keeps the date it had.
      if (nextStatus === 'done') {
        if (statusBefore !== 'done') {
          record.closed_at = closedStamp(changedAt, closedRng, now).toISOString();
        }
      } else {
        record.closed_at = null;
      }
      const after = { ...record } as Record<string, unknown>;
      const changed = ['status', 'amount', 'updated_at', 'closed_at'].filter(
        (field) => before[field] !== after[field],
      );
      audit.push({
        id: nextAuditId++,
        table_name: 'requests',
        record_id: record.id,
        action: 'update',
        actor_id: assignee ? assignee.id : manager.id,
        actor_email: assignee ? assignee.email : manager.email,
        changed_at: changedAt.toISOString(),
        before,
        after,
        changed_fields: changed,
      });
    }
  }

  audit.sort((a, b) => (a.changed_at < b.changed_at ? 1 : -1));

  return { profiles, clients, requests, comments, audit, nextAuditId };
}
