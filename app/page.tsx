export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h1 className="text-xl font-bold text-gray-900 mb-2">Robur Resources</h1>
          <p className="text-gray-600 text-sm">
            To upload photos for your quote, please use the link sent to you by SMS.
          </p>
          <p className="text-gray-400 text-xs mt-4">
            Questions? Contact us at{' '}
            <a href="mailto:info@roburresources.com.au" className="text-teal-600 underline">
              info@roburresources.com.au
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
