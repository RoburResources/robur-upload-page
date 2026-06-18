import { Metadata } from 'next';
import UploadForm from '@/components/UploadForm';

interface PageProps {
  params: { leadId: string };
}

export function generateMetadata({ params }: PageProps): Metadata {
  return {
    title: 'Upload Photos — Robur Resources',
    description: 'Upload photos of your material or site for your Robur Resources quote',
    robots: 'noindex, nofollow',
  };
}

export default function UploadPage({ params }: PageProps) {
  const { leadId } = params;

  // Basic validation — lead IDs should be alphanumeric with hyphens/underscores
  const isValidLeadId = /^[a-zA-Z0-9_-]{4,64}$/.test(leadId);

  if (!isValidLeadId) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-xl border border-red-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-red-800 mb-2">Invalid upload link</h2>
            <p className="text-gray-600 text-sm">
              This upload link is not valid. Please check your SMS and try again, or contact us at{' '}
              <a href="mailto:info@roburresources.com.au" className="text-teal-600 underline">
                info@roburresources.com.au
              </a>
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-teal-700 text-white px-4 py-4 safe-area-top">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-sm leading-tight">Robur Resources</p>
            <p className="text-teal-200 text-xs">Upload photos for your quote</p>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-gray-900">Upload your photos</h1>
          <p className="text-gray-600 text-sm mt-1">
            Take a couple of photos of your material or site. This helps us give you an accurate quote quickly.
          </p>
        </div>

        <UploadForm leadId={leadId} />

        {/* Footer note */}
        <p className="text-xs text-gray-400 text-center mt-8">
          Photos are sent securely to the Robur Resources team only.
          <br />
          ABN 62 699 058 001 &middot; Perth, Western Australia
        </p>
      </div>
    </main>
  );
}
