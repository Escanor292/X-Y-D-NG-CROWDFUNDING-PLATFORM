"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <h1 className="mb-2 font-display text-2xl font-bold text-dblue">
        This page couldn't load right now
      </h1>
      <p className="mb-6 max-w-md text-sm text-gray-500">
        The server hit an error while reading data. The page is still here — try again in a few minutes.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-xl bg-pgreen px-5 py-2.5 text-sm font-bold text-white"
      >
        Try again
      </button>
      {error.digest ? (
        <p className="mt-4 text-xs text-gray-400">Error code: {error.digest}</p>
      ) : null}
    </div>
  );
}
