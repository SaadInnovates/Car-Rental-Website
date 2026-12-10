import { useEffect } from "react";

/**
 * Layout for sign-in screens: the form on the left, a still from the home film on the right
 * (larger screens only). Phones get the form alone.
 */
export default function AuthShell({ title, subtitle, children, footer }) {
  useEffect(() => {
    document.title = `${title} · AutoInnovates`;
  }, [title]);

  return (
    <div className="tw:grid tw:min-h-[calc(100dvh-8rem)] tw:lg:grid-cols-2">
      <div className="tw:flex tw:items-start tw:justify-center tw:px-5 tw:py-10 tw:sm:items-center tw:sm:py-16">
        <div className="tw:w-full tw:max-w-sm">
          <h1 className="tw:m-0 tw:text-[1.75rem] tw:leading-tight tw:font-extrabold tw:tracking-tight">{title}</h1>
          {subtitle && <p className="tw:mt-2 tw:mb-0 tw:text-text-muted">{subtitle}</p>}
          <div className="tw:mt-8">{children}</div>
          {footer && <div className="tw:mt-8 tw:border-t tw:border-border tw:pt-6 tw:text-center tw:text-[0.9375rem]">{footer}</div>}
        </div>
      </div>
      <div className="tw:relative tw:hidden tw:overflow-hidden tw:bg-inverse tw:lg:block" aria-hidden="true">
        <img src="/film/keys.webp" alt="" className="tw:absolute tw:inset-0 tw:size-full tw:object-cover" />
        <div className="tw:absolute tw:inset-0 tw:bg-linear-to-t tw:from-inverse/85 tw:via-inverse/10 tw:to-transparent" />
        <div className="tw:absolute tw:inset-x-0 tw:bottom-0 tw:p-12 tw:text-on-inverse">
          <p className="tw:m-0 tw:text-xs tw:font-bold tw:tracking-[0.2em] tw:text-primary tw:uppercase">Peer-to-peer car rental</p>
          <p className="tw:mt-3 tw:mb-0 tw:text-4xl tw:leading-tight tw:font-extrabold tw:tracking-tight">Rent the car next door.</p>
          <p className="tw:mt-3 tw:mb-0 tw:max-w-md tw:text-on-inverse/80">
            Real cars from real people in your city, booked straight from their owners.
          </p>
        </div>
      </div>
    </div>
  );
}
