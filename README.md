# Robur Resources — Upload Page

Mobile-first photo/video/voice upload page for Robur Resources leads captured by the Rachel AI receptionist.

## Overview

When Rachel (the AI phone receptionist) captures a lead, she sends the caller an SMS with a unique upload link:
```
https://upload.robur.com.au/u/{leadId}
```

The caller can then upload photos, a short video, and/or a voice note of their material. On submission, the files are stored in Vercel Blob and the metadata is forwarded to Make.com for automated follow-up.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Storage**: Vercel Blob
- **Styling**: Tailwind CSS
- **Deployment**: Vercel
- **Automation**: Make.com webhook

## Environment Variables

See `.env.example` for required environment variables.

| Variable | Description |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob storage token |
| `MAKE_WEBHOOK_URL` | Make.com webhook URL for lead submission |
| `NEXT_PUBLIC_SITE_NAME` | Display name (default: Robur Resources) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact email shown to users |

## Development

```bash
npm ci
cp .env.example .env.local
# Fill in .env.local with real values
npm run dev
```

Run `npm run check` before release to verify types, the production build, and
high-severity production dependency advisories.

## Deployment

This project is deployed to Vercel and served at `upload.robur.com.au` via a GoDaddy CNAME record.

## URL Structure

- `/` — Landing page (directs users to use their SMS link)
- `/u/{leadId}` — Upload page for a specific lead
