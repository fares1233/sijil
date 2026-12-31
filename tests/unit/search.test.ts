import { describe, expect, it } from 'vitest';
import { arabicIncludes, normalizeArabic } from '@/lib/search';

describe('normalizeArabic', () => {
  it('treats every alef form as the same letter', () => {
    for (const form of ['أحمد', 'إحمد', 'آحمد', 'ٱحمد', 'احمد']) {
      expect(normalizeArabic(form)).toBe(normalizeArabic('احمد'));
    }
  });

  it('treats teh marbuta and heh the same', () => {
    expect(normalizeArabic('مدرسة')).toBe(normalizeArabic('مدرسه'));
    expect(normalizeArabic('شركة')).toBe(normalizeArabic('شركه'));
  });

  it('treats alef maqsura and yeh the same', () => {
    expect(normalizeArabic('مصطفى')).toBe(normalizeArabic('مصطفي'));
    expect(normalizeArabic('على')).toBe(normalizeArabic('علي'));
  });

  it('strips tashkeel and tatweel', () => {
    expect(normalizeArabic('أَحْمَد')).toBe('احمد');
    expect(normalizeArabic('محـــمد')).toBe('محمد');
  });

  it('lowercases Latin and collapses whitespace', () => {
    expect(normalizeArabic('  Cloud   NINE ')).toBe('cloud nine');
  });

  it('is idempotent: normalising twice changes nothing', () => {
    const once = normalizeArabic('شركة النيل للبرمجيات');
    expect(normalizeArabic(once)).toBe(once);
  });
});

describe('arabicIncludes', () => {
  it('finds a name written with a different hamza', () => {
    expect(arabicIncludes('أحمد سيد', 'احمد')).toBe(true);
  });

  it('finds a word written with heh instead of teh marbuta', () => {
    expect(arabicIncludes('مؤسسة الأمل', 'مؤسسه')).toBe(true);
  });

  it('ignores tashkeel in the data', () => {
    expect(arabicIncludes('مُحَمَّد', 'محمد')).toBe(true);
  });

  it('does not match unrelated text', () => {
    expect(arabicIncludes('شركة النيل', 'الفنار')).toBe(false);
  });

  it('handles empty and null input', () => {
    expect(arabicIncludes(null, 'احمد')).toBe(false);
    expect(arabicIncludes('احمد', '')).toBe(false);
  });
});
