import React, { useState } from 'react';
import { Check } from 'lucide-react';

export const AboutPage: React.FC = () => (
  <div className="max-w-4xl mx-auto space-y-8">
    <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
      <div className="aspect-[16/7] bg-[#080B12] relative">
        <img
          src="/src/assets/images/aurumx_bullion_hero_1796451748812.jpg"
          alt="AURUMX Gold and Silver Vault Standards"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080B12] via-[#080B12]/40 to-transparent flex items-end p-6 sm:p-8">
          <h1 className="text-2xl sm:text-4xl font-bold text-white">
            About AURUMX
          </h1>
        </div>
      </div>
      <div className="p-6 sm:p-8 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <p>
          AURUMX is a precious-metals financial intelligence platform engineered to bring institutional transparency to Gold and Silver pricing across international spot desks and Indian bullion centres.
        </p>
        <p>
          Traditional rate boards frequently blur raw spot benchmarks, exchange rates, import tariffs, showroom making charges, and GST. AURUMX separates every layer mathematically—combining live international XAU/XAG pricing, European Central Bank / interbank FX conversion, historical OHLCV charting, and grounded AI market briefings.
        </p>
      </div>
    </div>
  </div>
);

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="max-w-2xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Contact AURUMX Desk</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Reach our market data operations, editorial desk, or institutional integration team.
        </p>
      </div>

      {submitted && (
        <div className="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>Inquiry logged. Our operations desk responds within one business day.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Full Name
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
          />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Email Address
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
          />
        </label>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
          Message
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="mt-1.5 w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
          />
        </label>
        <button
          type="submit"
          className="h-10 px-6 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
        >
          Send Message
        </button>
      </form>
    </div>
  );
};

export const LegalPage: React.FC<{
  title: string;
  sections: Array<{ heading: string; body: string }>;
}> = ({ title, sections }) => (
  <div className="max-w-4xl mx-auto rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 sm:p-8 space-y-6">
    <div>
      <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
        Effective December 2026 · AURUMX Financial Intelligence
      </p>
    </div>
    <div className="space-y-5">
      {sections.map((s) => (
        <section key={s.heading} className="space-y-1.5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">{s.heading}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{s.body}</p>
        </section>
      ))}
    </div>
  </div>
);
