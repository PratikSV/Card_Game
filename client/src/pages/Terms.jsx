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
      <div className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#F59E0B] text-[#0B1120]">
            <FileText className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#F8FAFC]">Terms and Conditions</h1>
            <p className="text-sm text-[#94A3B8]">Version {TERMS_VERSION}</p>
          </div>
        </div>

        <ol className="mt-6 space-y-2.5 list-decimal list-inside text-sm sm:text-base text-[#F8FAFC] leading-relaxed">
          {TERMS_ITEMS.map((item, i) => (
            <li
              key={i}
              className="rounded-xl bg-[#0C1F1A] px-4 py-3 border border-[#D4AF37]/20"
            >
              {item}
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-xl border border-[#D4AF37]/30 bg-[#131C2E] p-4 text-sm text-[#94A3B8] space-y-1">
          <p>
            <strong className="text-[#F8FAFC]">Contact:</strong> [your email]
          </p>
          <p>
            <strong className="text-[#F8FAFC]">Operator:</strong> [your name]
          </p>
          <p>
            <strong className="text-[#F8FAFC]">Last updated:</strong> {TERMS_LAST_UPDATED}
          </p>
        </div>
      </div>
    </div>
  );
}
