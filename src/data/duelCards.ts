import type { DuelCard, QuestionItem, BagFolder } from '../types';
import { CLOUD_CONFIG } from '../utils/config';

export const DUEL_CARDS: DuelCard[] = [
  { id: 'dc_01', track: 'المفكر', difficulty: 'سهل', prompt: 'ما مجموع الأعداد من $1$ إلى $20$؟', answer: '$210$', shortcut: 'قانون جاوس: $\\frac{n(n+1)}{2} = \\frac{20 \\times 21}{2} = 210$' },
  { id: 'dc_02', track: 'المفكر', difficulty: 'متوسط', prompt: 'زيادة $20\\%$ ثم خصم $20\\%$ من $500$ ريال؛ كم الناتج؟', answer: '$480$ ريالاً', shortcut: 'خسارة دائمة $= \\frac{20^2}{100} = 4\\%$، إذن $500 - 20 = 480$' },
  { id: 'dc_03', track: 'القدرات', difficulty: 'متوسط', prompt: 'سيارة تسير بسرعة $90\\text{ km/h}$ لمدة $40$ دقيقة. كم المسافة؟', answer: '$60\\text{ km}$', shortcut: '$40$ دقيقة $= \\frac{2}{3}$ ساعة $\\implies 90 \\times \\frac{2}{3} = 60$' },
  { id: 'dc_04', track: 'التحصيلي', difficulty: 'سهل', prompt: 'أوجد مشتقة $f(x) = 4x^3 - 2x + 9$.', answer: '$12x^2 - 2$', shortcut: 'اضرب الأس بالمعامل واطرح من الأس 1، ومشتقة الثابت صفر' },
  { id: 'dc_05', track: 'المفكر', difficulty: 'متوسط', prompt: 'مربع محيطه $24\\text{ cm}$. ما مساحته؟', answer: '$36\\text{ cm}^2$', shortcut: 'طول الضلع $= 24 \\div 4 = 6 \\implies$ المساحة $= 6^2 = 36$' },
  { id: 'dc_06', track: 'القدرات', difficulty: 'سهل', prompt: 'كم عدد الدقائق في $3.5$ ساعة؟', answer: '$210$ دقيقة', shortcut: '$3 \\times 60 + 30 = 210$' },
  { id: 'dc_07', track: 'التحصيلي', difficulty: 'متوسط', prompt: 'احسب قيمة $\\lim_{x \\to 3} \\frac{x^2 - 9}{x - 3}$.', answer: '$6$', shortcut: 'حلل إلى $(x+3)$ ثم عوض $x=3$' },
  { id: 'dc_08', track: 'المفكر', difficulty: 'متقدم', prompt: 'متوسط $5$ أعداد هو $12$، فإذا أضفنا $30$ كم يصبح المتوسط الجديد؟', answer: '$15$', shortcut: 'المجموع $= 60 + 30 = 90 \\implies 90 \\div 6 = 15$' },
  { id: 'dc_09', track: 'القدرات', difficulty: 'متوسط', prompt: 'اختر التناظر الصحيح لعلاقة «منجل : حصد»:', answer: 'أداة : وظيفة (مثل قلم : كتابة)', shortcut: 'اسأل نفسك: المنجل يُستخدم في الحصد' },
  { id: 'dc_10', track: 'التحصيلي', difficulty: 'سهل', prompt: 'ما تهجين الكربون في $\\text{CH}_4$ وفي $\\text{CO}_2$؟', answer: '$\\text{sp}^3$ و $\\text{sp}$', shortcut: 'عدّ مناطق الإلكترونات حول الذرة المركزية' },
  { id: 'dc_11', track: 'المفكر', difficulty: 'متوسط', prompt: 'عدد إذا ضُرب في $3$ وأُضيف له $5$ أصبح $26$. ما هو؟', answer: '$7$', shortcut: 'الحل العكسي: $(26 - 5) \\div 3 = 7$' },
  { id: 'dc_12', track: 'القدرات', difficulty: 'متوسط', prompt: 'مضلع سداسي منتظم؛ كم قياس زاويته الداخلية الواحدة؟', answer: '$120^\\circ$', shortcut: 'الزاوية الخارجية $= 360 \\div 6 = 60^\\circ \\implies$ الداخلية $= 120^\\circ$' },
  { id: 'dc_13', track: 'التحصيلي', difficulty: 'متوسط', prompt: 'جسم وزنه على الأرض $600\\text{ N}$، فما كتلته تقريباً؟ ($g=10$)', answer: '$60\\text{ kg}$', shortcut: '$m = \\frac{W}{g} = \\frac{600}{10} = 60$' },
  { id: 'dc_14', track: 'المفكر', difficulty: 'سهل', prompt: 'ساعتان ونصف بعد الساعة $10:45$ صباحاً، كم تكون الساعة؟', answer: '$1:15$ ظهراً', shortcut: 'أضف ساعتين ($12:45$) ثم $30$ دقيقة' },
  { id: 'dc_15', track: 'القدرات', difficulty: 'متقدم', prompt: 'قارن بين $2^{30}$ و $3^{20}$.', answer: '$3^{20}$ أكبر', shortcut: 'اقسم الأسين على 10: $2^3 = 8$ مقابل $3^2 = 9$' },
  { id: 'dc_16', track: 'التحصيلي', difficulty: 'متقدم', prompt: 'ما الرقم الهيدروجيني لمحلول فيه $[\\text{H}^+] = 10^{-4}\\text{ M}$؟', answer: '$\\text{pH} = 4$ (حمضي)', shortcut: 'قيمة $\\text{pH}$ تساوي الأس الموجب مباشرة عندما يكون المعامل 1' },
  { id: 'dc_17', track: 'المفكر', difficulty: 'متوسط', prompt: 'ثلث عدد يساوي $14$، فما نصفه؟', answer: '$21$', shortcut: 'العدد $= 42$ ونصفه $= 21$' },
  { id: 'dc_18', track: 'القدرات', difficulty: 'سهل', prompt: 'أكمل النمط: $2, 6, 18, 54, \\dots$', answer: '$162$', shortcut: 'الضرب في $3$ كل مرة' },
  { id: 'dc_19', track: 'التحصيلي', difficulty: 'سهل', prompt: 'ما المانح العام لفصائل الدم؟', answer: '$\\text{O}$ (والمستقبل العام $\\text{AB}$)', shortcut: 'O خالٍ من مولدات الضد A وB' },
  { id: 'dc_20', track: 'المفكر', difficulty: 'متوسط', prompt: 'مستطيل طوله ضعف عرضه ومحيطه $30\\text{ cm}$. ما مساحته؟', answer: '$50\\text{ cm}^2$', shortcut: 'الطول + العرض $= 15 \\implies 10$ و$5 \\implies 10 \\times 5 = 50$' },
  { id: 'dc_21', track: 'القدرات', difficulty: 'متوسط', prompt: 'كم عدداً زوجياً بين $1$ و$21$؟', answer: '$10$ أعداد', shortcut: 'الأعداد من $2$ إلى $20$' },
  { id: 'dc_22', track: 'التحصيلي', difficulty: 'متوسط', prompt: 'ما قيمة $\\log_{10}(1000) + \\log_5(25)$؟', answer: '$5$', shortcut: '$3 + 2 = 5$' },
];

export const PANIC_BANK: QuestionItem[] = [
  { id: 'pn_01', track: 'mufakkir', category: 'quant', skill: 'الحساب السريع', difficulty: 'متوسط', prompt: 'تبقى دقيقتان! ما قيمة $25\\% \\times 80 + 15$؟', options: ['30', '35', '40', '25'], correct: 1, trap: 'ترتيب العمليات', explanation: 'ربع 80 يساوي 20، ثم $+ 15 = 35$.' },
  { id: 'pn_02', track: 'mufakkir', category: 'quant', skill: 'الهندسة السريعة', difficulty: 'متوسط', prompt: 'مربع مساحته $49\\text{ cm}^2$، كم محيطه؟', options: ['28', '14', '21', '49'], correct: 0, trap: 'خلط الضلع بالمحيط', explanation: 'الضلع $= 7$ والمحيط $= 4 \\times 7 = 28$.' },
  { id: 'pn_03', track: 'qudurat', category: 'verbal', skill: 'التناظر السريع', difficulty: 'سهل', prompt: '«بذرة : شجرة» مثل:', options: ['رأس : جسم', 'بيضة : طائر', 'كتاب : ورقة', 'قلم : حبر'], correct: 1, trap: 'التدرج الزمني', explanation: 'مرحلية نمو وتطور: البذرة تصبح شجرة، والبيضة تصبح طائراً.' },
  { id: 'pn_04', track: 'qudurat', category: 'quant', skill: 'المقارنات السريعة', difficulty: 'متوسط', prompt: 'قارن: الأولى $\\sqrt{50}$، الثانية $7$', options: ['الأولى أكبر', 'الثانية أكبر', 'متساويتان', 'غير كافية'], correct: 0, lockOrder: true, trap: 'نسيان التربيع', explanation: 'ربع الطرفين: $50 > 49$، إذن الأولى أكبر.' },
  { id: 'pn_05', track: 'tahsili', category: 'math', skill: 'التفاضل السريع', difficulty: 'سهل', prompt: 'إذا كانت $f(x) = 7x^2 - 4$ فما $f\'(1)$؟', options: ['10', '14', '7', '3'], correct: 1, trap: 'نسيان التعويض بعد الاشتقاق', explanation: '$f\'(x) = 14x \\implies f\'(1) = 14$.' },
  { id: 'pn_06', track: 'tahsili', category: 'physics', skill: 'الفيزياء السريعة', difficulty: 'سهل', prompt: 'مقاومتان $4\\,\\Omega$ و$4\\,\\Omega$ على التوازي:', options: ['$8\\,\\Omega$', '$4\\,\\Omega$', '$2\\,\\Omega$', '$1\\,\\Omega$'], correct: 2, trap: 'استخدام قانون التوالي', explanation: '$R_{eq} = 4/2 = 2\\,\\Omega$.' },
  { id: 'pn_07', track: 'mufakkir', category: 'quant', skill: 'الأعداد السريعة', difficulty: 'متوسط', prompt: 'ما باقي قسمة $29$ على $4$؟', options: ['0', '1', '2', '3'], correct: 1, trap: 'القسمة الخاطئة', explanation: '$4 \\times 7 = 28$ والباقي $1$.' },
  { id: 'pn_08', track: 'qudurat', category: 'quant', skill: 'النسب السريعة', difficulty: 'متوسط', prompt: 'إذا كان سعر 3 أقلام 12 ريالاً، فكم سعر 5 أقلام؟', options: ['15', '18', '20', '24'], correct: 2, trap: 'الضرب في رقم خاطئ', explanation: 'القلم بـ 4 ريالات $\\implies 5 \\times 4 = 20$.' },
  { id: 'pn_09', track: 'tahsili', category: 'chemistry', skill: 'الكيمياء السريعة', difficulty: 'سهل', prompt: 'إذا كانت $\\text{pOH} = 5$ فما $\\text{pH}$؟', options: ['5', '7', '9', '10'], correct: 2, trap: 'الطرح من 10', explanation: '$14 - 5 = 9$.' },
  { id: 'pn_10', track: 'qudurat', category: 'verbal', skill: 'اللفظي السريع', difficulty: 'سهل', prompt: 'ضد كلمة «الإخلاص»:', options: ['الوفاء', 'الرياء', 'الصدق', 'الأمانة'], correct: 1, trap: 'اختيار المرادف بدل الضد', explanation: 'ضد الإخلاص هو الرياء.' },
  { id: 'pn_11', track: 'mufakkir', category: 'quant', skill: 'الزوايا السريعة', difficulty: 'سهل', prompt: 'زاوية مكملة للزاوية $130^\\circ$:', options: ['$40^\\circ$', '$50^\\circ$', '$60^\\circ$', '$30^\\circ$'], correct: 1, trap: 'الخلط بين المتممة والمكملة', explanation: '$180 - 130 = 50^\\circ$.' },
  { id: 'pn_12', track: 'tahsili', category: 'biology', skill: 'الأحياء السريعة', difficulty: 'سهل', prompt: 'أين توجد الكروموسومات؟', options: ['السيتوبلازم', 'النواة', 'الجدار الخلوي', 'الفجوة'], correct: 1, trap: 'التسرع', explanation: 'توجد الكروموسومات داخل نواة الخلية.' },
];

export const DEFAULT_BAGS: BagFolder[] = [
  {
    id: 'bag_quant',
    key: 'bag_quant',
    title: 'حقيبة القسم الكمي',
    subtitle: 'تأسيس القوانين الهندسية، استراتيجيات المقارنات، النسب والأعمار',
    driveUrl: CLOUD_CONFIG.schoolDriveRoot,
    highlights: ['ملخص القوانين الذهبية للهندسة', 'استراتيجيات تجريب الخيارات والتعويض', 'بنك المقارنات الكمية'],
  },
  {
    id: 'bag_verbal',
    key: 'bag_verbal',
    title: 'حقيبة القسم اللفظي',
    subtitle: 'التناظر اللفظي، الخطأ السياقي، إكمال الجمل، استيعاب المقروء',
    driveUrl: CLOUD_CONFIG.schoolDriveRoot,
    highlights: ['أشهر 150 علاقة في التناظر اللفظي', 'مفاتيح اكتشاف الخطأ السياقي', 'استراتيجيات قراءة النصوص الطويلة'],
  },
  {
    id: 'bag_tahsili',
    key: 'bag_tahsili',
    title: 'حقيبة التحصيلي العلمي',
    subtitle: 'ملخصات الرياضيات والفيزياء والكيمياء والأحياء مع خرائط ذهنية',
    driveUrl: CLOUD_CONFIG.schoolDriveRoot,
    highlights: ['قوانين التفاضل والنهايات والمثلثات', 'ملخصات الفيزياء الكهربائية والميكانيكا', 'خرائط الكيمياء والأحياء'],
  },
  {
    id: 'bag_collections',
    key: 'bag_collections',
    title: 'حقيبة التجميعات والنماذج المتكررة',
    subtitle: 'نماذج تجميعات حديثة (1446 - 1447هـ) والأسئلة الأكثر تكراراً مع الحلول',
    driveUrl: CLOUD_CONFIG.schoolDriveRoot,
    highlights: ['تجميعات حديثة 1446-1447هـ', 'أكثر الأسئلة تكراراً مع الحل المختصر', 'نماذج محاكاة زمنية'],
  },
];

export const EMERGENCY_CHECKLIST_ITEMS = [
  { id: 'ec_1', phase: 'قبل 48 ساعة', text: 'طباعة إشعار التسجيل وتجهيز الهوية الوطنية الأصلية أو الجواز.' },
  { id: 'ec_2', phase: 'قبل 48 ساعة', text: 'التأكد من موقع مقر الاختبار ووقت الوصول المقترح.' },
  { id: 'ec_3', phase: 'قبل 48 ساعة', text: 'مراجعة سريعة لقوانين المساحات والنسب والتفاضل دون فتح ملفات جديدة.' },
  { id: 'ec_4', phase: 'قبل 24 ساعة', text: 'الاطلاع على أخطاء رادار الفخاخ وصندوق التكرار المتباعد فقط.' },
  { id: 'ec_5', phase: 'قبل 24 ساعة', text: 'تجنب السهر والمقارنات المقلقة والنوم مبكراً (7-8 ساعات).' },
  { id: 'ec_6', phase: 'صباح الاختبار', text: 'تناول إفطار خفيف متوازن وتجنب الإكثار من المنبهات.' },
  { id: 'ec_7', phase: 'صباح الاختبار', text: 'الوصول قبل الموعد بـ 45 دقيقة والتأكد من ترك الجوال والساعة الذكية.' },
  { id: 'ec_8', phase: 'داخل القاعة', text: 'البدء بالسؤال السهل، وعدم ترك أي سؤال دون إجابة عند نهاية الوقت.' },
];

export const GOLDEN_RULES = [
  { num: '01', title: 'لا تضع أكثر من 60 ثانية على سؤال واحد', body: 'ضع تخميناً ذكياً وانتقل فوراً؛ السؤال السهل في نهاية القسم يعادل نفس درجة السؤال الصعب.' },
  { num: '02', title: 'احذر فخ المطلوب النهائي', body: 'كثير من أسئلة قياس تطلب $x + 2$ أو «الفرق» أو «المتبقي» وليس قيمة $x$ نفسها. اقرأ السطر الأخير مرتين.' },
  { num: '03', title: 'في المقارنة الكمية: جرّب الصفر والسالب والكسر', body: 'لا تحكم من تعويض واحد. إذا اختلفت النتيجة بين $2$ و$\\frac{1}{2}$ فالإجابة مباشرة «المعطيات غير كافية».' },
  { num: '04', title: 'اتجاه العلاقة في التناظر اللفظي مقدس', body: 'تكوّن جملة واضحة من اليمين لليسار قبل النظر للخيارات، وتأكد أن الخيار الصحيح بنفس الاتجاه تماماً.' },
  { num: '05', title: 'استخدم مسودة الحل اليدوي للأرقام والهندسة', body: 'تدوين الرسم والأطوال يمنع 70% من أخطاء التسرع الذهني في مسائل الدوائر والمثلثات والنسب.' },
];
