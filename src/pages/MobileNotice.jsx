import { Link } from "react-router-dom";
import { Button } from "../components/ui/button";

export default function MobileNotice() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-900 text-white px-6 py-10">
      <div className="max-w-md w-full text-center space-y-6">
        <img
          src="/images/feud-logo-animation.gif"
          alt="Feud animated logo"
          className="mx-auto h-28 w-28 object-contain"
        />
        <div className="space-y-2">
          <h1 className="text-2xl font-bold">Feud runs best on laptop</h1>
          <p className="text-sm text-neutral-300">
            For the smoothest experience, open Feud on a desktop or laptop browser. You can still continue here, but some
            features work best on a bigger screen.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link to="/profile">Continue on phone</Link>
          </Button>
          <Button
            asChild
            variant="secondary"
            className="w-full bg-neutral-800 text-white hover:bg-neutral-700"
          >
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
            >
              Open desktop site
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
