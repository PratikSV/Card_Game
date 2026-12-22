import { FileText } from 'lucide-react';

export const TERMS_VERSION = '1.0';
export const TERMS_LAST_UPDATED = '2026-12-22';

const TERMS_ITEMS = [
  'By using Mendicot, you agree to these terms.',
  'The game is free and for entertainment only. No real money, betting, prizes or gambling are allowed.',
  "You must be 18 or older, or have a parent's or guardian's consent, to create an account.",
  'Keep your password private. You are responsible for your account.',
  'No cheating, bots of your own, hacking, or offensive usernames.',
  'We store your username, email, hashed password, match history and stats. Your username and stats may appear on the leaderboard. We do not sell your data.',
  'You can delete your account and data at any time.',
  'We may suspend accounts that break these terms.',
  'The service is provided "as is", without guarantees of availability.',
  'We may update these terms and will show the new date.',
];

export default function Terms() {
  return (
    <div className="mx-auto max-w-3xl py-4 sm:py-8">
      <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#FFC531] text-[#111827]">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#FFF8E7]">Terms and Conditions</h1>
            <p className="text-sm text-[#FFF8E7]/85">Version {TERMS_VERSION}</p>
          </div>
        </div>

        <ol className="mt-6 space-y-2.5 list-decimal list-inside text-sm sm:text-base text-[#FFF8E7]/95 leading-relaxed">
          {TERMS_ITEMS.map((item, i) => (
            <li key={i} className="rounded-xl bg-[#111827]/45 px-4 py-3 border border-white/10">
              {item}
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-xl border border-[#FFC531]/40 bg-[#111827]/55 p-4 text-sm text-[#FFF8E7]/90 space-y-1">
          <p>
            <strong>Contact:</strong> [your email]
          </p>
          <p>
            <strong>Operator:</strong> [your name]
          </p>
          <p>
            <strong>Last updated:</strong> {TERMS_LAST_UPDATED}
          </p>
        </div>
      </div>
    </div>
  );
}
