import { CLOUD_CONFIG } from '../utils/config';
import type { ObservatorySettings } from '../types';
import { logEmailDispatchCloud } from './supabase';

export interface DispatchEmailResult {
  status: 'delivered' | 'queued_unverified' | 'failed';
  /** Technical detail strictly reserved for the Admin email_dispatch_logs table */
  detail: string;
  /** Friendly student-facing Arabic message without any developer jargon */
  studentTitle: string;
  studentMessage: string;
  channel: 'edge_function' | 'emailjs' | 'apps_script' | 'none';
}

const FRIENDLY_DELIVERED = {
  studentTitle: 'تم إرسال الحقائب بنجاح',
  studentMessage:
    'تم إرسال الحقائب التدريبية إلى بريدك الإلكتروني. تفقّد صندوق الوارد ومجلد الرسائل غير المرغوب فيها (Spam) خلال لحظات.',
};

const FRIENDLY_QUEUED = {
  studentTitle: 'تم استلام طلب إرسال الحقائب',
  studentMessage:
    'تم إرسال طلبك إلى بريدك الإلكتروني. تفقّد صندوق الوارد ومجلد الرسائل غير المرغوب فيها (Spam) خلال دقيقة، أو افتح المجلد مباشرةً من بطاقات الحقائب أعلاه.',
};

const FRIENDLY_FAILED = {
  studentTitle: 'تعذّر إرسال الطلب حالياً',
  studentMessage:
    'تحقق من صحة البريد الإلكتروني وحاول مرة أخرى، أو افتح المجلد مباشرةً من بطاقات الحقائب أعلاه.',
};

/**
 * Honest 3-state email dispatch priority:
 * 1) Verified Edge Function (Resend / Brevo) -> 'delivered' on { ok: true, id }
 * 2) EmailJS REST API -> 'delivered' on 200 OK
 * 3) Google Apps Script Webhook:
 *    - First tries standard CORS POST (text/plain;charset=utf-8, redirect: 'follow') to read JSON if allowed.
 *    - Falls back to opaque no-cors ONLY on CORS/network failure, honestly logging 'queued_unverified' in Admin logs.
 */
export async function dispatchBagEmail(params: {
  studentName: string;
  grade: string;
  classSection?: string;
  toEmail: string;
  folders: string[];
  reportSummary?: string;
  settings?: ObservatorySettings | null;
}): Promise<DispatchEmailResult> {
  const toEmail = params.toEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(toEmail)) {
    return {
      status: 'failed',
      detail: 'صيغة البريد الإلكتروني غير صحيحة.',
      studentTitle: 'صيغة البريد غير صحيحة',
      studentMessage: 'يرجى التأكد من كتابة البريد الإلكتروني بشكل صحيح ثم المحاولة مرة أخرى.',
      channel: 'none',
    };
  }

  const verifiedUrl = params.settings?.verified_mailer_url?.trim();
  const ejsService = params.settings?.emailjs_service_id?.trim();
  const ejsTemplate = params.settings?.emailjs_template_id?.trim();
  const ejsKey = params.settings?.emailjs_public_key?.trim();
  const webhookUrl =
    params.settings?.drive_webhook_url?.trim() || CLOUD_CONFIG.defaultAppsScriptWebhook;

  let result: DispatchEmailResult = {
    status: 'failed',
    detail: 'لم يتم تهيئة قناة إرسال بريد صالحة.',
    ...FRIENDLY_FAILED,
    channel: 'none',
  };

  // Priority 1: Verified Edge Function (Resend/Brevo)
  if (verifiedUrl) {
    try {
      const res = await fetch(verifiedUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: params.studentName,
          grade: params.grade,
          classSection: params.classSection || '',
          toEmail,
          folders: params.folders,
          reportSummary: params.reportSummary || '',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.ok) {
        result = {
          status: 'delivered',
          detail: `تم التسليم المؤكد عبر خادم البريد (المعرف: ${String(json.id || 'OK')})`,
          ...FRIENDLY_DELIVERED,
          channel: 'edge_function',
        };
      } else {
        result = {
          status: 'failed',
          detail: String(json?.error || `رفض خادم البريد الطلب (${res.status})`),
          ...FRIENDLY_FAILED,
          channel: 'edge_function',
        };
      }
    } catch {
      result = {
        status: 'failed',
        detail: 'تعذّر الاتصال بخادم البريد الموثّق (Edge Function).',
        ...FRIENDLY_FAILED,
        channel: 'edge_function',
      };
    }
  } else if (ejsService && ejsTemplate && ejsKey) {
    // Priority 2: EmailJS
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: ejsService,
          template_id: ejsTemplate,
          user_id: ejsKey,
          template_params: {
            to_email: toEmail,
            student_name: params.studentName,
            grade: params.grade,
            folders: params.folders.join('، '),
            report_summary: params.reportSummary || '',
          },
        }),
      });
      if (res.ok) {
        result = {
          status: 'delivered',
          detail: 'تم الإرسال بنجاح عبر EmailJS.',
          ...FRIENDLY_DELIVERED,
          channel: 'emailjs',
        };
      } else {
        result = {
          status: 'failed',
          detail: `فشل EmailJS برمز ${res.status}`,
          ...FRIENDLY_FAILED,
          channel: 'emailjs',
        };
      }
    } catch {
      result = {
        status: 'failed',
        detail: 'تعذّر الاتصال بخدمة EmailJS.',
        ...FRIENDLY_FAILED,
        channel: 'emailjs',
      };
    }
  } else if (webhookUrl) {
    // Priority 3: Google Apps Script Webhook
    const body = JSON.stringify({
      name: params.studentName,
      grade: params.grade,
      classSection: params.classSection || '',
      email: toEmail,
      folders: params.folders,
      summary: params.reportSummary || '',
      timestamp: new Date().toISOString(),
    });

    try {
      // Attempt CORS-readable POST first with text/plain & redirect: follow
      const res = await fetch(webhookUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body,
      });

      const rawText = await res.text().catch(() => '');
      let parsed: { ok?: boolean; status?: string; error?: string; message?: string } | null = null;
      try {
        parsed = rawText ? JSON.parse(rawText) : null;
      } catch {
        parsed = null;
      }

      if (res.ok && (parsed?.ok === true || parsed?.status === 'ok' || parsed?.status === 'success')) {
        result = {
          status: 'delivered',
          detail: `Apps Script HTTP ${res.status}: تم تأكيد التسليم عبر رد JSON (${parsed?.message || 'ok'}).`,
          ...FRIENDLY_DELIVERED,
          channel: 'apps_script',
        };
      } else if (res.ok && parsed && parsed.ok === false) {
        result = {
          status: 'failed',
          detail: `Apps Script HTTP ${res.status}: ${String(parsed.error || parsed.message || 'رفض الطلب')}`,
          ...FRIENDLY_FAILED,
          channel: 'apps_script',
        };
      } else if (!res.ok) {
        result = {
          status: 'failed',
          detail: `Apps Script HTTP ${res.status}: فشل الاستجابة.`,
          ...FRIENDLY_FAILED,
          channel: 'apps_script',
        };
      } else {
        result = {
          status: 'queued_unverified',
          detail: `Apps Script HTTP ${res.status}: تم الاستلام برد غير JSON (${rawText.slice(0, 80) || 'فارغ'}).`,
          ...FRIENDLY_QUEUED,
          channel: 'apps_script',
        };
      }
    } catch {
      // Fall back to opaque no-cors ONLY when CORS/network prevents reading response
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          mode: 'no-cors',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body,
        });
        result = {
          status: 'queued_unverified',
          detail:
            'أُرسل الطلب إلى بوابة Apps Script (فشل CORS عند القراءة المباشرة — Fallback no-cors، استجابة معتمة).',
          ...FRIENDLY_QUEUED,
          channel: 'apps_script',
        };
      } catch {
        result = {
          status: 'failed',
          detail: 'تعذّر الاتصال ببوابة Apps Script (CORS و no-cors كلاهما فشل).',
          ...FRIENDLY_FAILED,
          channel: 'apps_script',
        };
      }
    }
  }

  // Always preserve exact technical status & detail in Admin cloud log
  await logEmailDispatchCloud({
    name: params.studentName,
    grade: params.grade,
    email: toEmail,
    folders: params.folders.join('، '),
    status: result.status,
    detail: result.detail,
  });

  return result;
}
