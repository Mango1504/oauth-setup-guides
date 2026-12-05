import GuideLibrary from "@/components/GuideLibrary";
import { getAllGuides } from "@/lib/guides";

export default function Home() {
  const guides = getAllGuides();
  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">
        Know the path before you build
      </h1>
      <p className="mt-3 max-w-2xl text-neutral-600">
        Before your agent's users can connect an app, you may need to register
        an OAuth app with the provider and get it approved. These guides tell
        you how hard that is, how long it takes (setup time and approval wait,
        separately), what could block you, and what an agent can do for you
        versus what you must do yourself. Every claim is labelled{" "}
        <strong>tested</strong>, <strong>sourced</strong>, or{" "}
        <strong>uncertain</strong>.
      </p>
      <div className="mt-8">
        <GuideLibrary guides={guides} />
      </div>
      <div className="mt-10 rounded-lg border border-dashed border-neutral-300 p-5">
        <h2 className="font-semibold">App not in the library?</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Submit any app name or website and the live generator will fetch its
          public documentation, extract the OAuth signals, and build the same
          structured guide — with sources and uncertainty flags where the docs
          are silent.
        </p>
        <a
          href="/generate"
          className="mt-3 inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Request an app
        </a>
      </div>
    </div>
  );
}
