import { useState } from "react";
import { Link } from "react-router-dom";

export default function Guidelines() {
  const [lightboxSrc, setLightboxSrc] = useState(null);

  const images = [
    { src: "/images/CF1.PNG", alt: "Create Feud step 1" },
    { src: "/images/CF2.PNG", alt: "Create Feud step 2" },
    { src: "/images/CF3.PNG", alt: "Create Feud step 3" },
  ];

  const publicFeudImages = [
    {
      src: "/images/CF8.PNG",
      alt: "Public Feud page overview",
      className: "w-full object-cover",
    },
    {
      src: "/images/CF9.png",
      alt: "Public Feud leaderboard view",
      className: "w-auto max-h-[653px] object-contain mx-auto",
    },
  ];
  const publicFeudBaseClass =
    "rounded-xl border border-neutral-200 bg-white cursor-zoom-in";

  const closeLightbox = () => setLightboxSrc(null);

  return (
    <div className="min-h-screen w-full bg-white text-neutral-900">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-10 text-left space-y-6">
        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-orange-500">1- Create a Feud</h2>
          <p className="font-semibold text-neutral-900">How to set up a FEUD</p>

          <div className="space-y-2 text-neutral-700 text-sm">
            <p className="font-medium text-neutral-800">Step 1: Item listing</p>
            <p>Provide the item title, description, and add pictures/videos so players know what they are competing for.</p>
            <p className="text-xs text-neutral-600">Required: title, description, at least one picture or video.</p>
          </div>

          <div className="space-y-2 text-neutral-700 text-sm">
            <p className="font-medium text-neutral-800">Step 2: Game selection</p>
            <p>Select at least one game from the Game Library. This defines how players will compete.</p>
            <p className="text-xs text-neutral-600">Required: choose one game from the Game Library.</p>
          </div>

          <div className="space-y-2 text-neutral-700 text-sm">
            <p className="font-medium text-neutral-800">Step 3: Schedule & entry fee</p>
            <p>Set the end time and entry fee. FEUDs go live immediately; end time can be edited later. Entry fee can be set to any amount.</p>
            <p className="text-xs text-neutral-600">Required: end time, entry fee &gt; $0. FEUD starts immediately.</p>
          </div>

          <div className="flex flex-wrap gap-4 pt-2">
            {images.map((img) => (
              <button
                key={img.src}
                type="button"
                onClick={() => setLightboxSrc(img.src)}
                className="w-full sm:w-[32%] focus:outline-none"
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  className="w-full rounded-xl border border-neutral-200 bg-white object-cover cursor-zoom-in"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-orange-500">2- Edit and Clone a Feud</h2>
          <div className="space-y-2 text-neutral-700 text-sm">
            <p className="font-medium text-neutral-800">Editing a Feud</p>
            <p>
              You can update any active FEUD: add or remove specifics, update pictures or videos, change the selected game, modify the end date, and adjust the entry fee. The same requirements and validation rules that apply when creating a FEUD also apply when editing, and all edits must comply with the Terms &amp; Conditions. A FEUD can be edited as often as needed while it remains active; edits do not apply to closed games.
            </p>
            <p className="text-xs text-neutral-600">
              Edits are allowed anytime while the FEUD is active, as often as needed. When editing a Feud, changing the game is not possible if there is at least one recorded attempt for the Feud. Edits do not apply to ended Feuds. Terms & Conditions still apply when editing.
            </p>
          </div>

          <div className="space-y-2 text-neutral-700 text-sm">
            <p className="font-medium text-neutral-800">Cloning a Feud</p>
            <p>
              Cloning a Feud allows users to duplicate an existing Feud by copying all of its information into a brand-new Feud. Both active and closed Feuds can be cloned; however, cloning a closed Feud does not reopen it, it simply creates a new copy based on its original details. All cloned information can be freely edited by the user, including specifics, media, game selection, dates, and entry fee. The same creation requirements apply to cloned Feuds, and the platform’s Terms & Conditions continue to fully apply. Any Feud can be cloned as many times as desired, giving users full flexibility to quickly recreate or iterate on past Feuds.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              {[
                { src: "/images/CF4.PNG", alt: "Clone Feud view 1" },
                { src: "/images/CF5.PNG", alt: "Clone Feud view 2" },
              ].map((img) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => setLightboxSrc(img.src)}
                  className="w-full sm:w-[48%] focus:outline-none"
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    className="w-full rounded-xl border border-neutral-200 bg-white object-cover cursor-zoom-in"
                  />
                </button>
              ))}
            </div>
            <p className="text-sm text-neutral-700 pt-2">
              On the Profile page, all Feuds created by a user are automatically organized for easy management. Under the Active tab, users can find a list of all currently active Feuds they have created. Once a Feud ends, either by reaching its scheduled end time or being cancelled, it is automatically moved to the Closed tab. From the Closed tab, users can delete any closed Feud if they no longer need it, for example if they do not plan to clone it again or simply want to keep their profile organized. Feuds can be cancelled at any time and the action is irreversible.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-orange-500">3- Public Feuds</h2>
          <div className="space-y-2 text-neutral-700 text-sm">
            <p>
              All Feuds are public by default and can be viewed by anyone around the world as soon as they become active and until they are closed. Each Feud page is structured into four main sections for clarity and transparency: the Item section, which displays all item information and media; the Game section, which presents the game players will compete in along with its full details; the Registration section, where players can sign up and join the Feud; and the Leaderboard section, which updates live to show the best scores achieved at any time during the Feud. Additionally, players can refer other participants using their referral code to earn free attempts, with no limit on the number of referrals or attempts that can be earned.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              {publicFeudImages.map((img) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => setLightboxSrc(img.src)}
                  className="w-full sm:w-[48%] focus:outline-none"
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    className={`${publicFeudBaseClass} ${img.className || ""}`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-orange-500">4- Winners</h2>
          <div className="space-y-2 text-neutral-700 text-sm">
            <p>
              From the left sidebar, users can access the <Link className="text-orange-600 underline" to="/winners">Winners</Link> section by clicking the trophy icon, which redirects them to the winners table. As soon as a Feud closes, the winner is automatically listed there with all relevant information, and they are also notified of their victory via email. This tool provides sellers with the essential details needed to safely ship the item to the winner, including their name, address, and phone number. Funds generated by the Feud are held securely and are released to the seller only after the winner confirms receipt of the item through the confirmation email sent by the platform.
            </p>
            <p className="text-xs text-neutral-600">
              <span className="font-semibold">IMPORTANT:</span> If a Feud is cancelled at any time, whether while active or after it has closed, all participating players are automatically refunded. After 7 days for domestic shipping or 14 days for international shipping, the winner will receive an email asking them to confirm receipt of the item. If the winner did not receive the item or reports any issues (item not identical to pictures, broken, or not arrived), they will be given the opportunity to start a dispute that will be reviewed and handled internally by our team. No refunds will be issued until any disputes are cleared. Automatic refunds are not issued for disputed items.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              type="button"
              onClick={() => setLightboxSrc("/images/CF6.PNG")}
              className="w-full sm:w-[48%] focus:outline-none"
            >
              <img
                src="/images/CF6.PNG"
                alt="Winners view"
                className="w-full rounded-xl border border-neutral-200 bg-white object-cover cursor-zoom-in"
              />
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-orange-500">5- Analytics</h2>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setLightboxSrc("/images/CF7.PNG")}
              className="w-full sm:w-[70%] focus:outline-none"
            >
              <img
                src="/images/CF7.PNG"
                alt="Analytics view"
                className="w-full rounded-xl border border-neutral-200 bg-white object-cover cursor-zoom-in"
              />
            </button>
          </div>
          <div className="space-y-2 text-neutral-700 text-sm">
            <p>
              The <Link className="text-orange-600 underline" to="/profile?tab=analytics">Analytics</Link> page provides users with clear, data-driven insights into how their Feuds are performing. It includes a Total Feuds tab showing the total number of Feuds created, a Net Revenue tab displaying the total revenue generated across all Feuds, and a Total Players tab indicating the total number of players who have participated.
            </p>
            <p>
              For performance trends, the Revenue Over Time graph illustrates how revenue evolves over time, while the Players per Period graph shows changes in player participation over time. Additional insights include Average Profit per Feud, Average Players per Feud, and a Feuds Completed tab that displays the total number of Feuds successfully completed, giving users a comprehensive overview of their activity and growth on the platform.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-2xl sm:text-3xl font-bold text-emerald-600">Contact</h2>
          <div className="space-y-2 text-neutral-700 text-sm">
            <p>
              The <Link className="text-emerald-700 underline" to="/contact">Contact</Link> page is our dedicated way to hear directly from you. It allows users to share questions, concerns, feedback, report technical issues, or communicate any problem they may encounter on the platform. Our team carefully reviews all messages and is committed to responding within 48 hours to ensure you receive timely and reliable support.
            </p>
          </div>
        </div>
      </div>

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          onClick={closeLightbox}
        >
          <div
            className="relative max-w-3xl w-full sm:w-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLightbox}
              className="absolute -top-3 -right-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-neutral-800 shadow hover:bg-neutral-100 focus:outline-none"
              aria-label="Close"
            >
              ×
            </button>
            <img
              src={lightboxSrc}
              alt="Guidelines preview"
              className="max-h-[80vh] max-w-full rounded-lg bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
