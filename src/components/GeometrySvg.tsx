import type { DiagramId } from '../types';

interface GeometrySvgProps {
  diagramId: DiagramId;
}

export function GeometrySvg({ diagramId }: GeometrySvgProps) {
  const strokeMain = 'stroke-[#166970] dark:stroke-[#5bc0c8]';
  const strokeGold = 'stroke-[#b58f1a] dark:stroke-[#e7c85c]';
  const strokeMuted = 'stroke-slate-400 dark:stroke-slate-500';
  const fillSoft = 'fill-[#eef7f8] dark:fill-[#123135]';
  const fillGold = 'fill-[#fcf8eb] dark:fill-[#2b2514]';
  const textMain = 'fill-[#0f172a] dark:fill-slate-100';
  const textAccent = 'fill-[#0f5257] dark:fill-[#7fd4db]';

  return (
    <div className="flex justify-center items-center p-4 bg-slate-50 dark:bg-[#0e1b1e] border border-slate-200 dark:border-slate-800 rounded-xl my-3">
      {diagramId === 'shaded_square_circle' && (
        <svg viewBox="0 0 220 190" className="w-56 h-48" aria-label="مربع بداخله دائرة مرسومة تماس أضلاعه">
          <rect x="40" y="20" width="140" height="140" className="fill-[#cfe6e8] dark:fill-[#1b494e]" strokeWidth="2.5" stroke="#166970" />
          <circle cx="110" cy="90" r="70" className="fill-white dark:fill-[#0e1b1e]" strokeWidth="2.5" stroke="#b58f1a" />
          <line x1="110" y1="90" x2="180" y2="90" stroke="#b58f1a" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="110" cy="90" r="3" fill="#b58f1a" />
          <text x="145" y="83" textAnchor="middle" className={`text-[12px] font-bold ${textAccent}`}>r = 5</text>
          <text x="110" y="178" textAnchor="middle" className={`text-[13px] font-bold ${textMain}`}>10 cm</text>
        </svg>
      )}

      {diagramId === 'tangent_circles' && (
        <svg viewBox="0 0 240 190" className="w-60 h-48" aria-label="ثلاث دوائر متماسة من الخارج">
          <circle cx="80" cy="115" r="36" className={fillSoft} strokeWidth="2" stroke="#166970" />
          <circle cx="152" cy="115" r="36" className={fillSoft} strokeWidth="2" stroke="#166970" />
          <circle cx="116" cy="60" r="29" className={fillGold} strokeWidth="2" stroke="#b58f1a" />
          <polygon points="80,115 152,115 116,60" fill="none" className={strokeGold} strokeWidth="2.2" />
          <circle cx="80" cy="115" r="3" fill="#166970" />
          <circle cx="152" cy="115" r="3" fill="#166970" />
          <circle cx="116" cy="60" r="3" fill="#b58f1a" />
          <text x="80" y="135" textAnchor="middle" className={`text-[11px] font-bold ${textMain}`}>r=4</text>
          <text x="152" y="135" textAnchor="middle" className={`text-[11px] font-bold ${textMain}`}>r=3</text>
          <text x="116" y="47" textAnchor="middle" className={`text-[11px] font-bold ${textMain}`}>r=2</text>
        </svg>
      )}

      {diagramId === 'right_triangle_345' && (
        <svg viewBox="0 0 220 170" className="w-56 h-44" aria-label="مثلث قائم الزاوية ضلعاه 6 و8">
          <polygon points="45,135 175,135 45,35" className={fillSoft} stroke="#166970" strokeWidth="2.5" />
          <rect x="45" y="121" width="14" height="14" fill="none" stroke="#b58f1a" strokeWidth="2" />
          <text x="27" y="90" textAnchor="middle" className={`text-[13px] font-bold ${textMain}`}>6 cm</text>
          <text x="110" y="155" textAnchor="middle" className={`text-[13px] font-bold ${textMain}`}>8 cm</text>
          <text x="122" y="75" textAnchor="middle" className={`text-[14px] font-bold ${textAccent}`}>c = ?</text>
        </svg>
      )}

      {diagramId === 'right_triangle_60' && (
        <svg viewBox="0 0 220 175" className="w-56 h-44" aria-label="مثلث ثلاثيني ستيني">
          <polygon points="45,140 175,140 45,30" className={fillSoft} stroke="#166970" strokeWidth="2.5" />
          <rect x="45" y="126" width="14" height="14" fill="none" stroke="#b58f1a" strokeWidth="2" />
          <text x="68" y="64" className={`text-[12px] font-bold ${textAccent}`}>30°</text>
          <text x="138" y="132" className={`text-[12px] font-bold ${textAccent}`}>60°</text>
          <text x="126" y="76" className={`text-[13px] font-bold ${textMain}`}>12 cm</text>
          <text x="25" y="90" textAnchor="middle" className={`text-[13px] font-bold ${textAccent}`}>?</text>
        </svg>
      )}

      {diagramId === 'parallel_lines_transversal' && (
        <svg viewBox="0 0 240 170" className="w-60 h-44" aria-label="مستقيمان متوازيان يقطعهما قاطع">
          <line x1="20" y1="52" x2="220" y2="52" className={strokeMain} strokeWidth="2.5" />
          <line x1="20" y1="122" x2="220" y2="122" className={strokeMain} strokeWidth="2.5" />
          <line x1="160" y1="18" x2="78" y2="155" className={strokeGold} strokeWidth="2.5" />
          <text x="30" y="44" className={`text-[11px] font-bold ${textAccent}`}>L₁</text>
          <text x="30" y="114" className={`text-[11px] font-bold ${textAccent}`}>L₂</text>
          <text x="164" y="45" className={`text-[12px] font-bold ${textMain}`}>115°</text>
          <text x="116" y="116" className={`text-[13px] font-bold ${textAccent}`}>x = ?</text>
        </svg>
      )}

      {diagramId === 'pie_chart_budget' && (
        <svg viewBox="0 0 250 170" className="w-64 h-44" aria-label="قطاع دائري لتوزيع ميزانية طالب">
          <circle cx="85" cy="85" r="62" fill="#d4eaec" stroke="#166970" strokeWidth="1.5" />
          {/* 25% كتب */}
          <path d="M85,85 L85,23 A62,62 0 0,1 147,85 Z" fill="#166970" />
          {/* 30% دورات */}
          <path d="M85,85 L147,85 A62,62 0 0,1 66,144 Z" fill="#d4af37" />
          {/* 15% مواصلات */}
          <path d="M85,85 L66,144 A62,62 0 0,1 26,66 Z" fill="#3a8e96" />
          <g className={`text-[11px] font-bold ${textMain}`} transform="translate(165, 48)">
            <rect x="0" y="0" width="10" height="10" fill="#166970" rx="2" />
            <text x="16" y="9">كتب 25%</text>
            <rect x="0" y="22" width="10" height="10" fill="#d4af37" rx="2" />
            <text x="16" y="31">دورات 30%</text>
            <rect x="0" y="44" width="10" height="10" fill="#3a8e96" rx="2" />
            <text x="16" y="53">مواصلات 15%</text>
            <rect x="0" y="66" width="10" height="10" fill="#d4eaec" stroke="#166970" rx="2" />
            <text x="16" y="75">ادخار ?</text>
          </g>
        </svg>
      )}

      {diagramId === 'bar_chart_scores' && (
        <svg viewBox="0 0 260 175" className="w-64 h-44" aria-label="أعمدة بيانية لدرجات أربعة طلاب">
          <line x1="35" y1="20" x2="35" y2="140" className={strokeMuted} strokeWidth="1.5" />
          <line x1="35" y1="140" x2="245" y2="140" className={strokeMuted} strokeWidth="1.5" />
          {[
            { name: 'سعد', val: 80, x: 52 },
            { name: 'فهد', val: 90, x: 100 },
            { name: 'عمر', val: 70, x: 148 },
            { name: 'خالد', val: 100, x: 196 },
          ].map((b) => {
            const h = b.val * 1.05;
            return (
              <g key={b.name}>
                <rect x={b.x} y={140 - h} width="32" height={h} rx="4" fill={b.val === 100 ? '#d4af37' : '#166970'} />
                <text x={b.x + 16} y={135 - h} textAnchor="middle" className={`text-[11px] font-bold ${textMain}`}>{b.val}</text>
                <text x={b.x + 16} y="158" textAnchor="middle" className={`text-[11px] font-bold ${textMain}`}>{b.name}</text>
              </g>
            );
          })}
        </svg>
      )}

      {diagramId === 'circle_sector_90' && (
        <svg viewBox="0 0 200 180" className="w-52 h-44" aria-label="قطاع دائري زاويته 90 درجة">
          <circle cx="100" cy="90" r="65" className={fillSoft} stroke="#166970" strokeWidth="2" />
          <path d="M100,90 L100,25 A65,65 0 0,1 165,90 Z" fill="#d4af37" fillOpacity="0.45" stroke="#b58f1a" strokeWidth="2.5" />
          <rect x="100" y="77" width="13" height="13" fill="none" stroke="#b58f1a" strokeWidth="2" />
          <text x="134" y="106" textAnchor="middle" className={`text-[12px] font-bold ${textMain}`}>r = 6 cm</text>
          <text x="122" y="64" textAnchor="middle" className={`text-[12px] font-bold ${textAccent}`}>90°</text>
        </svg>
      )}

      {diagramId === 'isosceles_angles' && (
        <svg viewBox="0 0 210 175" className="w-52 h-44" aria-label="مثلث متطابق الضلعين">
          <polygon points="105,25 40,145 170,145" className={fillSoft} stroke="#166970" strokeWidth="2.5" />
          <line x1="65" y1="80" x2="80" y2="88" stroke="#b58f1a" strokeWidth="2.5" />
          <line x1="145" y1="80" x2="130" y2="88" stroke="#b58f1a" strokeWidth="2.5" />
          <text x="105" y="57" textAnchor="middle" className={`text-[12px] font-bold ${textAccent}`}>50°</text>
          <text x="64" y="138" textAnchor="middle" className={`text-[12px] font-bold ${textMain}`}>x</text>
          <text x="146" y="138" textAnchor="middle" className={`text-[12px] font-bold ${textMain}`}>x</text>
        </svg>
      )}

      {diagramId === 'nested_triangles' && (
        <svg viewBox="0 0 220 175" className="w-56 h-44" aria-label="مثلثان متشابهان متداخلان">
          <polygon points="110,20 30,150 190,150" className={fillSoft} stroke="#166970" strokeWidth="2.5" />
          <polygon points="110,20 70,85 150,85" className={fillGold} stroke="#b58f1a" strokeWidth="2.5" />
          <text x="110" y="68" textAnchor="middle" className={`text-[11px] font-bold ${textMain}`}>15 cm²</text>
          <text x="110" y="125" textAnchor="middle" className={`text-[12px] font-bold ${textAccent}`}>نسبة التشابه 1 : 2</text>
        </svg>
      )}
    </div>
  );
}
