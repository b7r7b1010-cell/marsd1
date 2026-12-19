export const CLOUD_CONFIG = {
  supabaseUrl:
    import.meta.env.VITE_SUPABASE_URL || 'https://sescmeynkvbywohmmnpt.supabase.co',
  supabaseAnonKey:
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_H6N8NZxjbEV9OQRKHS2pvg_VwjRGnF8',
  schoolDriveRoot:
    import.meta.env.VITE_SCHOOL_DRIVE_ROOT ||
    'https://drive.google.com/drive/folders/1erSBcwNipzbvUykY5J9ll1HmWPvxWOzu?usp=sharing',
  driveRootFolderId: '1erSBcwNipzbvUykY5J9ll1HmWPvxWOzu',
  defaultAppsScriptWebhook:
    import.meta.env.VITE_APPS_SCRIPT_WEBHOOK ||
    'https://script.google.com/macros/s/AKfycbxn7n6tGJmrG8g0hJuAduTETpqoAUD-oOPsEPSY7KQrtEXYTXdW8cFgVgRWkdhYOVuKyA/exec',
  ministryLogoUrl:
    import.meta.env.VITE_MINISTRY_LOGO_URL ||
    'https://salogos.b-cdn.net/logos/svg/1774895141785-5zgexuf8.svg',
  schoolName: 'ثانوية الأمير عبدالمجيد الأولى',
  city: 'جدة، المملكة العربية السعودية',
  platformName: 'مرصد القدرات والتحصيلي',
};

export const GRADES = ['الأول الثانوي', 'الثاني الثانوي', 'الثالث الثانوي'] as const;

export const CLASS_SECTIONS_BY_GRADE: Record<(typeof GRADES)[number], readonly string[]> = {
  'الأول الثانوي': ['1/1', '1/2', '1/3', '1/4', '1/5', '1/6', '1/7', '1/8'],
  'الثاني الثانوي': ['2/1', '2/2', '2/3', '2/4', '2/5', '2/6', '2/7', '2/8', '2/9'],
  'الثالث الثانوي': ['3/1', '3/2', '3/3', '3/4', '3/5', '3/6', '3/7', '3/8', '3/9'],
};

export function getSectionsForGrade(grade: string): readonly string[] {
  return (
    CLASS_SECTIONS_BY_GRADE[grade as (typeof GRADES)[number]] ||
    CLASS_SECTIONS_BY_GRADE['الثالث الثانوي']
  );
}

export const CLASS_SECTIONS = [
  ...CLASS_SECTIONS_BY_GRADE['الأول الثانوي'],
  ...CLASS_SECTIONS_BY_GRADE['الثاني الثانوي'],
  ...CLASS_SECTIONS_BY_GRADE['الثالث الثانوي'],
] as const;

export interface UniversityTemplate {
  id: string;
  name: string;
  acronym?: string;
  school: number;
  qudurat: number;
  tahsili: number;
}

export const UNIVERSITY_TEMPLATES: readonly UniversityTemplate[] = [
  { id: 'health_eng', name: 'الصحي / الهندسي', school: 30, qudurat: 30, tahsili: 40 },
  { id: 'kfupm', name: 'نموذج جامعة البترول', acronym: 'KFUPM', school: 20, qudurat: 30, tahsili: 50 },
  { id: 'kau', name: 'جامعة الملك عبدالعزيز', school: 40, qudurat: 30, tahsili: 30 },
  { id: 'admin_arts', name: 'إداري / نظري', school: 50, qudurat: 50, tahsili: 0 },
] as const;
