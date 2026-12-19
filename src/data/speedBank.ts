import type { SpeedQuestion } from '../types';

const STATIC_SPEED: SpeedQuestion[] = [
  { id: 'sp_1', category: 'كمي', prompt: '$15 \\times 6 = ?$', options: ['80', '90', '85', '95'], correct: 1 },
  { id: 'sp_2', category: 'كمي', prompt: '$20\\%$ من $350 = ?$', options: ['70', '65', '75', '60'], correct: 0 },
  { id: 'sp_3', category: 'كمي', prompt: '$\\sqrt{169} = ?$', options: ['11', '12', '13', '14'], correct: 2 },
  { id: 'sp_4', category: 'كمي', prompt: '$2^5 = ?$', options: ['16', '24', '64', '32'], correct: 3 },
  { id: 'sp_5', category: 'كمي', prompt: '$144 \\div 12 = ?$', options: ['12', '11', '14', '16'], correct: 0 },
  { id: 'sp_6', category: 'كمي', prompt: 'مجموع زوايا المثلث؟', options: ['$90^\\circ$', '$180^\\circ$', '$270^\\circ$', '$360^\\circ$'], correct: 1 },
  { id: 'sp_7', category: 'كمي', prompt: 'مجموع زوايا الشكل الرباعي؟', options: ['$180^\\circ$', '$270^\\circ$', '$360^\\circ$', '$540^\\circ$'], correct: 2 },
  { id: 'sp_8', category: 'كمي', prompt: '$\\frac{3}{4} + \\frac{1}{4} = ?$', options: ['$\\frac{4}{8}$', '$\\frac{1}{2}$', '$2$', '$1$'], correct: 3 },
  { id: 'sp_9', category: 'كمي', prompt: '$0.5 \\times 0.4 = ?$', options: ['$0.2$', '$2.0$', '$0.02$', '$0.9$'], correct: 0 },
  { id: 'sp_10', category: 'كمي', prompt: '$13^2 = ?$', options: ['159', '169', '179', '149'], correct: 1 },
  { id: 'sp_11', category: 'كمي', prompt: '$7 \\times 8 = ?$', options: ['54', '58', '56', '48'], correct: 2 },
  { id: 'sp_12', category: 'كمي', prompt: '$100 - 37 = ?$', options: ['73', '67', '53', '63'], correct: 3 },
  { id: 'sp_13', category: 'كمي', prompt: '$\\frac{1}{2}$ من $\\frac{1}{2} = ?$', options: ['$\\frac{1}{4}$', '$1$', '$\\frac{1}{8}$', '$\\frac{2}{4}$'], correct: 0 },
  { id: 'sp_14', category: 'كمي', prompt: 'أصغر عدد أولي هو؟', options: ['1', '2', '3', '0'], correct: 1 },
  { id: 'sp_15', category: 'كمي', prompt: '$3^3 = ?$', options: ['9', '18', '27', '81'], correct: 2 },
  { id: 'sp_16', category: 'كمي', prompt: 'محيط مربع ضلعه $7$؟', options: ['14', '49', '21', '28'], correct: 3 },
  { id: 'sp_17', category: 'كمي', prompt: 'مساحة مربع ضلعه $8$؟', options: ['64', '32', '16', '48'], correct: 0 },
  { id: 'sp_18', category: 'كمي', prompt: '$50\\%$ من $98 = ?$', options: ['48', '49', '46', '51'], correct: 1 },
  { id: 'sp_19', category: 'كمي', prompt: '$12 \\times 11 = ?$', options: ['121', '144', '132', '122'], correct: 2 },
  { id: 'sp_20', category: 'كمي', prompt: '$\\sqrt{225} = ?$', options: ['12', '13', '14', '15'], correct: 3 },
  { id: 'sp_21', category: 'لفظي', prompt: 'مرادف كلمة «وجيز»:', options: ['مختصر', 'طويل', 'صعب', 'بطيء'], correct: 0 },
  { id: 'sp_22', category: 'لفظي', prompt: 'ضد كلمة «تواضع»:', options: ['رفق', 'كبر', 'حلم', 'صدق'], correct: 1 },
  { id: 'sp_23', category: 'لفظي', prompt: 'مرادف كلمة «رؤوف»:', options: ['قاسٍ', 'سريع', 'رحيم', 'كثير'], correct: 2 },
  { id: 'sp_24', category: 'لفظي', prompt: 'ضد كلمة «إقدام»:', options: ['شجاعة', 'عزم', 'سرعة', 'إحجام'], correct: 3 },
  { id: 'sp_25', category: 'لفظي', prompt: 'مرادف كلمة «دأب»:', options: ['استمرار', 'توقف', 'تسرع', 'نوم'], correct: 0 },
  { id: 'sp_26', category: 'لفظي', prompt: 'ضد كلمة «وفرة»:', options: ['كثرة', 'ندرة', 'غزارة', 'اتساع'], correct: 1 },
  { id: 'sp_27', category: 'لفظي', prompt: 'مفرد «سواعد»:', options: ['سعيد', 'سعد', 'ساعد', 'مساعد'], correct: 2 },
  { id: 'sp_28', category: 'لفظي', prompt: 'جمع «حكمة»:', options: ['أحكام', 'حكومات', 'محاكم', 'حِكَم'], correct: 3 },
  { id: 'sp_29', category: 'لفظي', prompt: 'علاقة «عين : إبصار»:', options: ['أذن : سمع', 'قلم : دفتر', 'ليل : نهار', 'أسد : عرين'], correct: 0 },
  { id: 'sp_30', category: 'لفظي', prompt: 'علاقة «سفينة : بحر»:', options: ['نار : ماء', 'طائرة : سماء', 'كتاب : قلم', 'فجر : صبح'], correct: 1 },
  { id: 'sp_31', category: 'تحصيلي', prompt: 'مشتقة $f(x) = x^3$:', options: ['$x^2$', '$3x$', '$3x^2$', '$6x$'], correct: 2 },
  { id: 'th_32', category: 'تحصيلي', prompt: 'مشتقة الثابت $7$:', options: ['7', '1', '-7', '0'], correct: 3 },
  { id: 'sp_33', category: 'تحصيلي', prompt: 'وحدة قياس القوة:', options: ['نيوتن', 'جول', 'واط', 'أمبير'], correct: 0 },
  { id: 'sp_34', category: 'تحصيلي', prompt: 'وحدة قياس الطاقة:', options: ['نيوتن', 'جول', 'أوم', 'فولت'], correct: 1 },
  { id: 'sp_35', category: 'تحصيلي', prompt: 'وحدة قياس المقاومة:', options: ['فولت', 'أمبير', 'أوم', 'هيرتز'], correct: 2 },
  { id: 'sp_36', category: 'تحصيلي', prompt: 'الرمز الكيميائي للذهب:', options: ['Ag', 'Fe', 'Na', 'Au'], correct: 3 },
  { id: 'sp_37', category: 'تحصيلي', prompt: 'الرمز الكيميائي للفضة:', options: ['Ag', 'Au', 'Cu', 'Pb'], correct: 0 },
  { id: 'sp_38', category: 'تحصيلي', prompt: '$\\text{pH}$ للماء النقي:', options: ['5', '7', '9', '14'], correct: 1 },
  { id: 'sp_39', category: 'تحصيلي', prompt: 'أقوى الروابط بين الجزيئات:', options: ['تشتت', 'ثنائية قطب', 'هيدروجينية', 'ضعيفة'], correct: 2 },
  { id: 'sp_40', category: 'تحصيلي', prompt: 'عضية البناء الضوئي:', options: ['ميتوكوندريا', 'نواة', 'ريبوسوم', 'بلاستيدة خضراء'], correct: 3 },
  { id: 'sp_41', category: 'كمي', prompt: '$9 \\times 9 = ?$', options: ['81', '72', '91', '79'], correct: 0 },
  { id: 'sp_42', category: 'كمي', prompt: '$25 \\times 4 = ?$', options: ['90', '100', '120', '80'], correct: 1 },
  { id: 'sp_43', category: 'كمي', prompt: '$10\\%$ من $630 = ?$', options: ['6.3', '60', '63', '36'], correct: 2 },
  { id: 'sp_44', category: 'كمي', prompt: '$\\sqrt{121} = ?$', options: ['10', '12', '13', '11'], correct: 3 },
  { id: 'sp_45', category: 'كمي', prompt: '$2^6 = ?$', options: ['64', '32', '48', '128'], correct: 0 },
  { id: 'sp_46', category: 'كمي', prompt: '$180 \\div 9 = ?$', options: ['18', '20', '22', '15'], correct: 1 },
  { id: 'sp_47', category: 'كمي', prompt: '$14 + 29 = ?$', options: ['42', '44', '43', '41'], correct: 2 },
  { id: 'sp_48', category: 'كمي', prompt: '$85 - 28 = ?$', options: ['55', '67', '63', '57'], correct: 3 },
  { id: 'sp_49', category: 'كمي', prompt: '$15^2 = ?$', options: ['225', '215', '235', '195'], correct: 0 },
  { id: 'sp_50', category: 'كمي', prompt: '$\\frac{3}{5} = ?\\%$', options: ['$30\\%$', '$60\\%$', '$50\\%$', '$40\\%$'], correct: 1 },
  { id: 'sp_51', category: 'كمي', prompt: '$\\frac{1}{4} = ?\\%$', options: ['$20\\%$', '$15\\%$', '$25\\%$', '$40\\%$'], correct: 2 },
  { id: 'sp_52', category: 'كمي', prompt: '$\\frac{4}{5} = ?\\%$', options: ['$45\\%$', '$75\\%$', '$85\\%$', '$80\\%$'], correct: 3 },
  { id: 'sp_53', category: 'كمي', prompt: 'متوسط $10, 20, 30$:', options: ['20', '15', '25', '30'], correct: 0 },
  { id: 'sp_54', category: 'كمي', prompt: 'مساحة مثلث قاعدته $10$ وارتفاعه $6$:', options: ['60', '30', '16', '25'], correct: 1 },
  { id: 'sp_55', category: 'كمي', prompt: 'وتر مثلث قائم ضلعاه $3, 4$:', options: ['7', '6', '5', '8'], correct: 2 },
  { id: 'sp_56', category: 'كمي', prompt: 'وتر مثلث قائم ضلعاه $5, 12$:', options: ['17', '15', '14', '13'], correct: 3 },
  { id: 'sp_57', category: 'كمي', prompt: '$0! = ?$', options: ['1', '0', 'غير معرف', '-1'], correct: 0 },
  { id: 'sp_58', category: 'كمي', prompt: '$5^0 = ?$', options: ['0', '1', '5', '-1'], correct: 1 },
  { id: 'sp_59', category: 'كمي', prompt: '$4! = ?$', options: ['12', '16', '24', '20'], correct: 2 },
  { id: 'sp_60', category: 'كمي', prompt: '$3! = ?$', options: ['3', '9', '5', '6'], correct: 3 },
  { id: 'sp_61', category: 'لفظي', prompt: 'مرادف «الظفر»:', options: ['الفوز', 'الهزيمة', 'الخطأ', 'السكوت'], correct: 0 },
  { id: 'sp_62', category: 'لفظي', prompt: 'ضد «جزل»:', options: ['كثير', 'ضئيل', 'سخي', 'كريم'], correct: 1 },
  { id: 'sp_63', category: 'لفظي', prompt: 'مرادف «الإطناب»:', options: ['الإيجاز', 'الكتمان', 'الإطالة', 'الوضوح'], correct: 2 },
  { id: 'sp_64', category: 'لفظي', prompt: 'ضد «الوضوح»:', options: ['البيان', 'الجلاء', 'الصدق', 'الغموض'], correct: 3 },
  { id: 'sp_65', category: 'لفظي', prompt: 'مفرد «قرائن»:', options: ['قرينة', 'قرن', 'قرآن', 'قارئ'], correct: 0 },
  { id: 'sp_66', category: 'لفظي', prompt: 'مرادف «التريّث»:', options: ['العجلة', 'التأنّي', 'النسيان', 'الخوف'], correct: 1 },
  { id: 'sp_67', category: 'لفظي', prompt: 'علاقة «نحل : عسل»:', options: ['نار : ثلج', 'سماء : طائر', 'بقرة : حليب', 'ماء : كأس'], correct: 2 },
  { id: 'sp_68', category: 'لفظي', prompt: 'علاقة «غني : فقير»:', options: ['نور : ضياء', 'شمس : قمر', 'بحر : ماء', 'طويل : قصير'], correct: 3 },
  { id: 'sp_69', category: 'لفظي', prompt: 'المفردة الشاذة:', options: ['مكة', 'الرياض', 'الدمام', 'جدة'], correct: 0 }, //Wait: make unambiguous!
  { id: 'sp_70', category: 'لفظي', prompt: 'المفردة الشاذة:', options: ['مربع', 'كرة', 'مثلث', 'مستطيل'], correct: 1 },
  { id: 'sp_71', category: 'تحصيلي', prompt: '$\\cos(0^\\circ) = ?$', options: ['0', '-1', '1', '0.5'], correct: 2 },
  { id: 'sp_72', category: 'تحصيلي', prompt: '$\\sin(90^\\circ) = ?$', options: ['0', '-1', '0.5', '1'], correct: 3 },
  { id: 'sp_73', category: 'تحصيلي', prompt: 'سرعة الضوء في الفراغ تقريباً:', options: ['$3\\times 10^8\\text{ m/s}$', '$3\\times 10^6\\text{ m/s}$', '$340\\text{ m/s}$', '$9.8\\text{ m/s}^2$'], correct: 0 },
  { id: 'sp_74', category: 'تحصيلي', prompt: 'تسارع الجاذبية الأرضية تقريباً:', options: ['$3.14\\text{ m/s}^2$', '$9.8\\text{ m/s}^2$', '$6.67\\text{ m/s}^2$', '$1.6\\text{ m/s}^2$'], correct: 1 },
  { id: 'sp_75', category: 'تحصيلي', prompt: 'وحدة قياس التردد:', options: ['أوم', 'متر', 'هيرتز', 'فولت'], correct: 2 },
  { id: 'sp_76', category: 'تحصيلي', prompt: 'غاز نبيل:', options: ['الأكسجين', 'النيتروجين', 'الكلور', 'الهيليوم'], correct: 3 },
  { id: 'sp_77', category: 'تحصيلي', prompt: 'أقل الأرقام الهيدروجينية حمضية:', options: ['pH = 1', 'pH = 4', 'pH = 6', 'pH = 7'], correct: 0 },
  { id: 'sp_78', category: 'تحصيلي', prompt: 'الكروموسومات في الخلية الجسدية للإنسان:', options: ['23', '46', '48', '24'], correct: 1 },
  { id: 'sp_79', category: 'تحصيلي', prompt: 'المادة الوراثية داخل النواة:', options: ['ATP', 'Lipid', 'DNA', 'NaCl'], correct: 2 },
  { id: 'sp_80', category: 'تحصيلي', prompt: 'مشتقة $\\sin(x)$:', options: ['$-\\cos(x)$', '$-\\sin(x)$', '$\\tan(x)$', '$\\cos(x)$'], correct: 3 },
];

// Fix sp_69 to be 100% unambiguous (3 Saudi cities vs 1 country/non-city)
export const SPEED_BANK: SpeedQuestion[] = STATIC_SPEED.map((q) =>
  q.id === 'sp_69'
    ? { id: 'sp_69', category: 'لفظي', prompt: 'المفردة الشاذة:', options: ['العسل', 'الرياض', 'الدمام', 'جدة'], correct: 0 }
    : q
);

/**
 * Infinite procedural math generator used when a fast player exhausts the 80 static items.
 */
export function generateProceduralSpeedQuestion(seq: number): SpeedQuestion {
  const kind = seq % 4;
  if (kind === 0) {
    const a = 11 + Math.floor(Math.random() * 19);
    const b = 3 + Math.floor(Math.random() * 9);
    const ans = a * b;
    const opts = [ans, ans + b, ans - b, ans + 10].sort(() => Math.random() - 0.5);
    return {
      id: `proc_${seq}_${Date.now()}`,
      category: 'كمي',
      prompt: `$${a} \\times ${b} = ?$`,
      options: opts.map(String),
      correct: opts.indexOf(ans),
    };
  }
  if (kind === 1) {
    const p = [10, 20, 25, 50][Math.floor(Math.random() * 4)];
    const base = (2 + Math.floor(Math.random() * 12)) * 20;
    const ans = (p * base) / 100;
    const opts = [ans, ans + 10, Math.max(1, ans - 10), ans + 20].sort(() => Math.random() - 0.5);
    return {
      id: `proc_${seq}_${Date.now()}`,
      category: 'كمي',
      prompt: `$${p}\\%$ من $${base} = ?$`,
      options: opts.map(String),
      correct: opts.indexOf(ans),
    };
  }
  if (kind === 2) {
    const n = 4 + Math.floor(Math.random() * 15);
    const ans = n * n;
    const opts = [n, n + 1, n - 1, n + 2].sort(() => Math.random() - 0.5);
    return {
      id: `proc_${seq}_${Date.now()}`,
      category: 'كمي',
      prompt: `$\\sqrt{${ans}} = ?$`,
      options: opts.map(String),
      correct: opts.indexOf(n),
    };
  }
  const x = 15 + Math.floor(Math.random() * 65);
  const y = 12 + Math.floor(Math.random() * 38);
  const ans = x + y;
  const opts = [ans, ans + 10, ans - 1, ans + 1].sort(() => Math.random() - 0.5);
  return {
    id: `proc_${seq}_${Date.now()}`,
    category: 'كمي',
    prompt: `$${x} + ${y} = ?$`,
    options: opts.map(String),
    correct: opts.indexOf(ans),
  };
}
