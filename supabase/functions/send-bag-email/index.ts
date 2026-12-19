// Supabase Edge Function: send-bag-email
// Deploy with: supabase functions deploy send-bag-email
// Required secrets in Supabase Vault / Edge Env:
//   RESEND_API_KEY (server-side only — never expose to browser)
//   MAIL_FROM      (e.g. "مرصد القدرات <noreply@yourdomain.edu.sa>")

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface MailPayload {
  studentName?: string;
  grade?: string;
  classSection?: string;
  toEmail?: string;
  folders?: string[];
  reportSummary?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const body = (await req.json()) as MailPayload;
    const toEmail = String(body.toEmail || '').trim().toLowerCase();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toEmail);
    if (!emailValid) {
      return new Response(JSON.stringify({ ok: false, error: 'عنوان البريد الإلكتروني غير صالح' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const resendKey = Deno.env.get('RESEND_API_KEY');
    const mailFrom = Deno.env.get('MAIL_FROM') || 'مرصد القدرات <onboarding@resend.dev>';
    if (!resendKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'RESEND_API_KEY غير مهيأ داخل بيئة Edge Function' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const escapeHtml = (v: string) =>
      v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const safeName = escapeHtml(String(body.studentName || 'طالب المرصد'));
    const safeGrade = escapeHtml(String(body.grade || ''));
    const safeSection = escapeHtml(String(body.classSection || ''));
    const folderList = Array.isArray(body.folders) ? body.folders.map((f) => escapeHtml(String(f))) : [];
    const safeSummary = escapeHtml(String(body.reportSummary || ''));

    const html = `
      <div dir="rtl" lang="ar" style="font-family: Tahoma, Arial, sans-serif; color: #1e293b; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #d4eaec; border-radius: 12px;">
        <h2 style="color: #166970; margin: 0 0 8px;">مرصد القدرات والتحصيلي — ثانوية الأمير عبدالمجيد الأولى</h2>
        <p style="color: #64748b; margin: 0 0 16px;">مرحباً <strong>${safeName}</strong> ${safeGrade ? `(${safeGrade}${safeSection ? ` - ${safeSection}` : ''})` : ''}</p>
        <p>تم تجهيز الحقائب التدريبية المطلوبة لك:</p>
        <ul>${folderList.map((f) => `<li style="margin: 6px 0;">${f}</li>`).join('')}</ul>
        ${safeSummary ? `<div style="background:#eef7f8;padding:12px;border-radius:8px;margin-top:16px;">${safeSummary}</div>` : ''}
        <p style="margin-top: 20px; font-size: 13px; color: #475569;">مع تمنياتنا لك بالتوفيق والدرجة الكاملة في اختبارات قياس.</p>
      </div>
    `;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: mailFrom,
        to: [toEmail],
        subject: `حقائبك التدريبية من مرصد القدرات والتحصيلي — ${safeName}`,
        html,
      }),
    });

    const data = await resendRes.json();
    if (!resendRes.ok || !data?.id) {
      return new Response(
        JSON.stringify({ ok: false, error: data?.message || 'رفض مزوّد البريد الطلب' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ ok: true, id: data.id, status: 'delivered' }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'Server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
