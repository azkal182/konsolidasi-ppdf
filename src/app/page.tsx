import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-teal-900 to-emerald-950 flex flex-col">
      {/* Header */}
      <header className="bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center shadow-lg text-xl">🕌</div>
            <div>
              <h1 className="text-sm font-bold text-white">PP. Darul Falah Amtsilati</h1>
              <p className="text-emerald-300 text-xs">Jepara, Jawa Tengah</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/setup" className="px-3 py-1.5 text-xs text-emerald-200 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors">⚙️ Setup</Link>
          </div>
        </div>
      </header>

      {/* Main Banner */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="max-w-2xl w-full">
          {/* Official Banner Card */}
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl overflow-hidden border border-emerald-200">
            {/* Top Decorative Bar */}
            <div className="h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600"></div>

            {/* Banner Content */}
            <div className="px-8 py-10 text-center">
              {/* Logo/Icon */}
              <div className="mb-6">
                <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg">
                  <span className="text-4xl">🏛️</span>
                </div>
              </div>

              {/* Title */}
              <div className="mb-6">
                <p className="text-emerald-600 text-sm font-medium tracking-widest uppercase mb-2">Sistem Digital</p>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-800 leading-tight mb-3">
                  Konsolidasi Kepengurusan
                </h2>
                <div className="w-24 h-1 bg-gradient-to-r from-emerald-500 to-teal-500 mx-auto rounded-full"></div>
              </div>

              {/* Institution */}
              <div className="mb-6">
                <h3 className="text-xl md:text-2xl font-bold text-emerald-700 mb-1">
                  Pondok Pesantren Darul Falah Amtsilati
                </h3>
                <p className="text-gray-600 font-medium">Jepara, Jawa Tengah</p>
              </div>

              {/* Year Badge */}
              <div className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-full border border-emerald-200 mb-8">
                <span className="text-emerald-600">📅</span>
                <span className="text-emerald-700 font-bold text-lg">Tahun Ajaran 2025 - 2026</span>
              </div>

              {/* Description */}
              <p className="text-gray-600 text-sm leading-relaxed mb-8 max-w-md mx-auto">
                Sistem digital untuk memfasilitasi proses transisi dan konsolidasi kepengurusan
                dari periode sebelumnya ke periode baru dengan transparan dan terstruktur.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  href="/committees"
                  className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl hover:from-emerald-600 hover:to-teal-700 transition-all transform hover:-translate-y-0.5"
                >
                  <span>📊</span>
                  <span>Mulai Rapat Konsolidasi</span>
                </Link>
                <Link
                  href="/setup"
                  className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-white text-emerald-700 font-semibold rounded-xl border-2 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50 transition-all"
                >
                  <span>⚙️</span>
                  <span>Setup Data</span>
                </Link>
              </div>
            </div>

            {/* Bottom Info Bar */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 px-8 py-4 border-t border-emerald-100">
              <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-gray-600">
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-500">✓</span>
                  <span>Transparan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-500">✓</span>
                  <span>Terstruktur</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-500">✓</span>
                  <span>Terdokumentasi</span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Info */}
          <div className="mt-6 text-center">
            <p className="text-emerald-200/60 text-xs">
              © 2025 Sistem Konsolidasi Kepengurusan - PP. Darul Falah Amtsilati Jepara
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
