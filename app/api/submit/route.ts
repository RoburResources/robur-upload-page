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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as SubmitPayload;

    const { lead_id, photo_urls, video_url, voice_url, submitted_at, file_count, source } = body;

    // Validate required fields
    if (!lead_id || !photo_urls || photo_urls.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate lead ID
    if (!/^[a-zA-Z0-9_-]{4,64}$/.test(lead_id)) {
      return NextResponse.json({ error: 'Invalid lead ID' }, { status: 400 });
    }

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
    });

    if (!makeResponse.ok) {
      console.error('Make.com webhook error:', makeResponse.status, await makeResponse.text());
      return NextResponse.json({ error: 'Failed to submit. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Submit error:', error);
    return NextResponse.json({ error: 'Submission failed. Please try again.' }, { status: 500 });
  }
}
