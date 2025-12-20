import { Link } from "react-router-dom";

export default function Disclaimer() {
  return (
    <section className="scroll-py-16 bg-white dark:bg-[#0b0b0d] min-h-screen py-16 md:scroll-py-32 md:py-32">
      <div className="mx-auto max-w-5xl px-6 text-gray-900 dark:text-gray-100">
        <div className="grid gap-y-12 px-2 lg:[grid-template-columns:1fr_auto]">
          <div className="text-center lg:text-left">
            <p className="text-xs font-semibold tracking-[0.25em] uppercase text-orange-600">
              Important information
            </p>
            <h1 className="mb-4 mt-2 text-3xl font-semibold md:text-4xl">
              Feud Disclaimer
            </h1>
            <p className="text-gray-700 dark:text-gray-200">
              Transparency keeps Feud fair for everyone. Review how payouts work, what makes our
              games skill-based, and the criteria we use to name winners.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link
                to="/"
                className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 shadow-sm hover:border-primary-400 hover:text-primary-700"
              >
                Back to landing
              </Link>
              <Link
                to="/games"
                className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
              >
                View games
              </Link>
            </div>
          </div>

          <div className="divide-y divide-dashed sm:mx-auto sm:max-w-lg lg:mx-0">
            <div className="pb-6">
              <h3 className="font-medium">Payout timing</h3>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                Standard payout processing is one week after results are finalized. Your local
                banking rules, payment provider, or verification needs can extend this timeline.
              </p>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                Winners are paid out within one week by default. Actual delivery can vary based on
                your country, your selected payment method, banking holidays, and any required
                identity or fraud checks. If extra verification is needed, we&apos;ll communicate
                what&apos;s required and keep you updated. All timelines referenced by Feud use
                Eastern Standard Time (ET).
              </p>
              <ul className="mt-4 list-outside list-disc space-y-2 pl-4 text-sm text-gray-700 dark:text-gray-200">
                <li>Funds are released after results are confirmed and risk reviews are clear.</li>
                <li>Regional payment rails or currency conversion can add time for some players.</li>
              </ul>
            </div>

            <div className="py-6">
              <h3 className="font-medium">Skill-based only</h3>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                Feud games are skill-based experiences, not gambling. Outcomes depend on how
                quickly and accurately you play, not on chance or wagers against a house.
              </p>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                Feud is a skill-based platform. There is no house betting, no slot-style randomness,
                and no wagering mechanics. Your performance (speed, precision, and decision-making)
                is what determines your outcome. Every player gets the same levels and the same starting points as others.
              </p>
            </div>

            <div className="py-6">
              <h3 className="font-medium">Attempts and unfinished games</h3>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                An attempt only counts when you fully complete the game and the score is successfully submitted.
                If you close or quit before finishing, that run is ignored: it is not stored in the backend, does not consume
                your paid access, and does not use a retry. You keep your attempt until you finish a valid run.
              </p>
            </div>

            <div className="py-6">
              <h3 className="font-medium">Referrals and scores</h3>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                Referrals were created to give players a real advantage: every time a friend buys
                access using your link, you earn a free retry. A retry lets you play the game again
                and try to beat your previous time. Only your best score is ever counted, so each
                retry increases your chances of finishing among the fastest 50 winners. The more
                retries you unlock, the better your odds of winning real prizes.
              </p>
            </div>

            <div className="py-6">
              <h3 className="font-medium">Who is a winner ?</h3>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                For every feud, the 50 fastest players to complete the game are the official
                winners. Your completion time determines your ranking and eligibility for prizes.
              </p>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                Each feud crowns the 50 fastest players who finish the game. Leaderboards are
                ordered by completion time, and the top 50 positions become the official prize
                winners for that feud. This number can increase over time depending on player volume
                and per-winner prizes, but it will never drop below 50.
              </p>
            </div>

            <div className="py-6">
              <h3 className="font-medium">24-hour play window</h3>
              <p className="text-muted-foreground mt-4 dark:text-gray-200">
                All games must be played within the specified 24-hour window based on Eastern Time
                (ET). Players do not need to start right when the game goes live; they can begin and
                use any available retries at any time during that window.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start">
          <Link
            to="/games"
            className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-primary-700"
          >
            Explore active games
          </Link>
          <Link
            to="/contact"
            className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 shadow-sm hover:border-primary-400 hover:text-primary-700"
          >
            Contact support
          </Link>
        </div>
      </div>
    </section>
  );
}
