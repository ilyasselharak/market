import { Breadcrumbs } from "@/components/store/breadcrumbs";
import { StandingPhoto } from "@/components/shared/standing-photo";

/** Top of every listing: the title on lilac with the appliance standing at the end of the line. */
export function PageBand({ crumbs, title, text, photo, children }: { crumbs: { name: string; path: string }[]; title: string; text?: string | null; photo?: string | null; children?: React.ReactNode }) {
  return (
    <div className={"bg-lilas"}>
      <div className="container-page grid items-stretch md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 py-5 sm:py-7 md:pe-8">
          <Breadcrumbs items={crumbs} />
          <h1 className="display mt-3 text-[2.2rem] sm:text-[3.25rem]">{title}</h1>
          {text ? <p className="mt-2.5 max-w-[60ch] leading-7 sm:text-lg sm:leading-8">{text}</p> : null}
          {children}
        </div>
        {photo ? <div className="relative hidden min-h-52 md:block"><div className="absolute inset-x-6 bottom-0 top-5"><StandingPhoto imageKey={photo} priority className="object-bottom" /></div></div> : null}
      </div>
    </div>
  );
}
