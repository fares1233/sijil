import type { Comment, Profile, RequestRecord } from '../types';

/** Comment bodies for the mock, in the voice of an Egyptian software house. */
export const COMMENT_BODIES = [
  'طلب العميل تعديلًا على التسليم الأول، وأُرسل إليه الموعد الجديد.',
  'اتفقنا مع العميل على تقسيم العمل على مرحلتين.',
  'وصلت الملفات المطلوبة، وبدأت التنفيذ اليوم.',
  'نحتاج موافقة العميل على التصميم قبل المتابعة.',
  'سأل العميل عن الفاتورة، فحوّلته إلى المحاسبة.',
  'أنجزت الجزء الأول، وهو جاهز للمراجعة.',
  'هناك تأخير من جهة العميل في الرد، وتحدثت معه هاتفيًا.',
];

type Rng = () => number;

/** 1–3 comments on a request, always dated after the request was created. */
export function seedComments(
  record: RequestRecord,
  createdAt: Date,
  workers: Profile[],
  rng: Rng,
  newId: () => string,
  now: Date,
): Comment[] {
  const count = 1 + Math.floor(rng() * 3);
  const out: Comment[] = [];

  for (let index = 0; index < count; index += 1) {
    const author = workers[Math.floor(rng() * workers.length)] as Profile;
    const at = new Date(createdAt);
    at.setDate(at.getDate() + index + 1);
    at.setHours(9 + Math.floor(rng() * 8), Math.floor(rng() * 60), 0, 0);
    if (at > now) at.setTime(now.getTime() - 1800000);

    out.push({
      id: newId(),
      request_id: record.id,
      author_id: author.id,
      author_name: author.full_name,
      body: COMMENT_BODIES[Math.floor(rng() * COMMENT_BODIES.length)] as string,
      created_at: at.toISOString(),
    });
  }

  return out;
}
