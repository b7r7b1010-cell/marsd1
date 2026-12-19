import { CLOUD_CONFIG } from '../utils/config';
import type { ObservatorySettings } from '../types';
import { logEmailDispatchCloud } from './supabase';

export interface DispatchEmailResult {
  status: 'delivered' | 'queued_unverified' | 'failed';
  detail: string;
  channel: 'edge_function' | 'emailjs' | 'apps_script' | 'none';
}

/**
 * Honest 3-state email dispatch priority:
 * 1) Verified Edge Function (Resend / Brevo) -> 'delivered' on { ok: true, id }
 * 2) EmailJS REST API -> 'delivered' on 200 OK
 * 3) Google Apps Script Webhook (opaque no-cors) -> honestly tagged 'queued_unverified'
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
    return { status: 'failed', detail: 'صيغة البريد الإلكتروني غير صحيحة.', channel: 'none' };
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
          channel: 'edge_function',
        };
      } else {
        result = {
          status: 'failed',
          detail: String(json?.error || `رفض خادم البريد الطلب (${res.status})`),
          channel: 'edge_function',
        };
      }
    } catch {
      result = {
        status: 'failed',
        detail: 'تعذّر الاتصال بخادم البريد الموثّق (Edge Function).',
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
          channel: 'emailjs',
        };
      } else {
        result = {
          status: 'failed',
          detail: `فشل EmailJS برمز ${res.status}`,
          channel: 'emailjs',
        };
      }
    } catch {
      result = { status: 'failed', detail: 'تعذّر الاتصال بخدمة EmailJS.', channel: 'emailjs' };
    }
  } else if (webhookUrl) {
    // Priority 3: Google Apps Script Webhook (honestly marked queued_unverified on opaque response)
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          name: params.studentName,
          grade: params.grade,
          classSection: params.classSection || '',
          email: toEmail,
          folders: params.folders,
          summary: params.reportSummary || '',
          timestamp: new Date().toISOString(),
        }),
      });
      result = {
        status: 'queued_unverified',
        detail:
          'أُرسل الطلب إلى بوابة Apps Script (استجابة no-cors معتمة — يُرجى التحقق من صندوق البريد أو تفعيل Edge Function للتسليم المؤكد).',
        channel: 'apps_script',
      };
    } catch {
      result = {
        status: 'failed',
        detail: 'تعذّر الاتصال ببوابة Apps Script.',
        channel: 'apps_script',
      };
    }
  }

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
