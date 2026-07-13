import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

interface SubmitPayload {
  lead_id: string;
  photo_urls: string[];
  video_url: string | null;
  voice_url: string | null;
  submitted_at: string;
  file_count: number;
  source: string;
}

const MAX_PHOTO_COUNT = 10;
const ALLOWED_BLOB_HOST_SUFFIX = '.public.blob.vercel-storage.com';

function isAllowedBlobUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2_048) return false;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.endsWith(ALLOWED_BLOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

function isValidPayload(value: unknown): value is SubmitPayload {
  if (!value || typeof value !== 'object') return false;

  const payload = value as Partial<SubmitPayload>;
  if (typeof payload.lead_id !== 'string' || !/^[a-zA-Z0-9_-]{4,64}$/.test(payload.lead_id)) return false;
  if (!Array.isArray(payload.photo_urls) || payload.photo_urls.length === 0 || payload.photo_urls.length > MAX_PHOTO_COUNT) return false;
  if (!payload.photo_urls.every(isAllowedBlobUrl)) return false;
  if (payload.video_url !== null && !isAllowedBlobUrl(payload.video_url)) return false;
  if (payload.voice_url !== null && !isAllowedBlobUrl(payload.voice_url)) return false;
  if (typeof payload.submitted_at !== 'string' || Number.isNaN(Date.parse(payload.submitted_at))) return false;
  if (!Number.isInteger(payload.file_count) || payload.file_count! < 1 || payload.file_count! > MAX_PHOTO_COUNT + 2) return false;
  if (payload.source !== 'upload_page') return false;

  const expectedFileCount = payload.photo_urls.length + Number(Boolean(payload.video_url)) + Number(Boolean(payload.voice_url));
  return payload.file_count === expectedFileCount;
}

export async function POST(request: NextRequest) {
  try {
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
      return NextResponse.json({ error: 'Expected JSON request body' }, { status: 415 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Malformed JSON request body' }, { status: 400 });
    }

    if (!isValidPayload(body)) {
      return NextResponse.json({ error: 'Invalid submission payload' }, { status: 400 });
    }

    const { lead_id, photo_urls, video_url, voice_url, submitted_at, file_count, source } = body;

    const makeWebhookUrl = process.env.MAKE_WEBHOOK_URL;
    if (!makeWebhookUrl) {
      console.error('MAKE_WEBHOOK_URL not configured');
      return NextResponse.json({ error: 'Service configuration error' }, { status: 500 });
    }

    // Forward to Make.com webhook
    const webhookPayload = {
      lead_id,
      photo_urls,
      video_url,
      voice_url,
      submitted_at,
      file_count,
      source,
      upload_page_version: '1.0',
    };

    const makeResponse = await fetch(makeWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookPayload),
      signal: AbortSignal.timeout(10_000),
    });

    if (!makeResponse.ok) {
      console.error('Make.com webhook error:', makeResponse.status);
      return NextResponse.json({ error: 'Failed to submit. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Submit error:', error);
    return NextResponse.json({ error: 'Submission failed. Please try again.' }, { status: 500 });
  }
}
