/** Shape of `LegalPage` (lib/legal-pages), kept local so UI never imports the WP-wired loader. */
type LegalPage = { title: string; html: string };

const bodyClass = [
  "flex flex-col gap-6 text-[16px] leading-7 text-slate-600 lg:text-[18px] [overflow-wrap:anywhere]",
  "[&_a]:text-brandblue-600 [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-brandblue-500",
  "[&_h2]:mt-4 [&_h2]:text-[22px] [&_h2]:leading-8 [&_h2]:font-extrabold [&_h2]:text-slate-900 lg:[&_h2]:text-[24px]",
  "[&_h3]:text-[20px] [&_h3]:leading-7 [&_h3]:font-extrabold [&_h3]:text-slate-900",
  "[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:ps-6 [&_ol]:ps-6 [&_li]:mt-2",
].join(" ");

/** Legal page shell: one h1 from the CMS title, sanitized CMS HTML body (h2/p/lists/links). */
export default function LegalPageView({ page, slug }: { page: LegalPage; slug: string }) {
  return (
    <main className="overflow-x-clip bg-white pt-28 pb-16 lg:pt-[180px] lg:pb-24" data-content-source="cms" data-legal-page={slug}>
      <div className="mx-auto w-full max-w-[860px] px-6 lg:px-10">
        <h1 className="text-[32px] leading-10 font-extrabold text-slate-900 lg:text-[48px] lg:leading-[56px]">
          {page.title}
        </h1>
        <div
          data-cms-body=""
          className={`mt-8 lg:mt-12 ${bodyClass}`}
          dangerouslySetInnerHTML={{ __html: page.html }}
        />
      </div>
    </main>
  );
}
