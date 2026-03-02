import React from "react";

export default function DisclaimerContent() {
  return (
    <div>
      <div className="flex items-center gap-4">
        <img src="/feud-logo.png" alt="FEUD" className="h-20 w-auto" />
        <h2 className="text-2xl font-extrabold text-neutral-900">DISCLAIMER / TERMS & CONDITIONS</h2>
      </div>

      <ul className="mt-6 list-disc pl-6 space-y-4">
        <li className="text-sm text-neutral-700">FEUD maintains strict standards for acceptable content. Any listing that contains unlawful, abusive, hateful, sexually explicit, exploitative, or otherwise unethical material will be removed. Users who post such content may have their accounts suspended or permanently banned; enforcement actions will be taken in accordance with FEUD’s Terms of Service and applicable law.</li>

        <li className="text-sm text-neutral-700">Gross revenues from each FEUD are held in escrow until the winner confirms receipt of the prize. After receipt is confirmed, the proceeds will be released to the FEUD creator’s configured Centrobill payout account.</li>

        <li className="text-sm text-neutral-700">FEUD retains a 10% platform fee from the gross revenue of every FEUD; 90% of gross revenue is payable to the FEUD creator.</li>

        <li className="text-sm text-neutral-700">If a FEUD is cancelled while active, all purchasers who bought access passes for that FEUD will receive a full refund of their ticket price.</li>

        <li className="text-sm text-neutral-700">FEUD creators are required to provide tracking information for shipped prizes. Tracking numbers must be uploaded to verify delivery to the winner and to support release of escrowed funds.</li>

        <li className="text-sm text-red-600 font-semibold">All FEUD games are 100% skill-based; outcomes do not depend on randomness, chance, or gambling.</li>
      </ul>
    </div>
  );
}
