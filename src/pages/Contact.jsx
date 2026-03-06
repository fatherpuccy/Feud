import { useState } from "react";
import { ErrorAlert } from "../components/ErrorAlert";
import { emailContactFeedbackPOST } from "../api/emailService";

export default function Contact() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(false);
    setError(null);
    setSubmitting(true);
    try {
      if (!subject.trim() || !message.trim()) {
        throw new Error("Please fill out both subject and message.");
      }

      await emailContactFeedbackPOST({
        data: {
          subject: subject.trim(),
          message: message.trim(),
        },
      });

      setSubject("");
      setMessage("");
      setSubmitted(true);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Contact & Feedback</h1>
      <p className="text-sm text-gray-600 mb-6">
        Tell us how we can improve Feud. Share bugs, ideas, or general feedback.
      </p>
      {error && (
        <div className="mb-4">
          <ErrorAlert error={error} />
        </div>
      )}
      {submitted ? (
        <div className="rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          Thanks! Your message has been noted. We’ll review it shortly.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
              placeholder="Feature request, bug, or feedback"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
              placeholder="Share details about your request or feedback."
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
          >
            {submitting ? "Sending..." : "Send message"}
          </button>
        </form>
      )}
    </div>
  );
}
