import React from 'react';
import DisclaimerContent from "../components/DisclaimerContent";

export default function Disclaimer() {
  return (
    <div className="min-h-screen bg-white dark:bg-neutral-900">
      <div className="max-w-6xl mx-6 md:mx-12 pt-8">
        <header className="flex items-center gap-4">
          <img src="/feud-logo.png" alt="FEUD" className="h-24 w-auto md:h-32" />
          <h1 className="text-4xl md:text-5xl font-extrabold text-neutral-900 dark:text-neutral-100">DISCLAIMER</h1>
        </header>

        <main className="mt-8 max-w-3xl">
          <DisclaimerContent />
        </main>
      </div>
    </div>
  );
}
