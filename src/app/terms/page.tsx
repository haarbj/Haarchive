import type { Metadata } from "next";
import Link from "next/link";
import { canonicalUrl } from "@/lib/canonical";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that apply to using The Haarchive.",
  ...canonicalUrl("/terms"),
};

const backLinkClass =
  "mb-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-zinc-500 transition hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white";
const headingClass =
  "scroll-mt-24 pt-6 text-2xl font-semibold tracking-tight text-zinc-900 first:pt-0 dark:text-white";
const proseClass = "mt-10 max-w-[66ch] space-y-6 text-lg leading-8 text-zinc-600 dark:text-zinc-300";
const linkClass =
  "font-semibold text-zinc-900 underline decoration-black/20 underline-offset-2 hover:decoration-black/60 dark:text-white dark:decoration-white/30 dark:hover:decoration-white/70";

export default function TermsPage() {
  return (
    <Container variant="content">
      <Link href="/" className={backLinkClass}>
        <span aria-hidden="true">←</span> Back to home
      </Link>
      <Heading>Terms of Service</Heading>
      <p className="mt-6 max-w-3xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
        Last updated December 31, 2026. The Haarchive is operated by Brody
        Haar as an individual project, not a company. These terms are written
        to be genuinely clear, not a substitute for formal legal advice.
      </p>

      <div className={proseClass}>
        <h2 className={headingClass}>Using the site</h2>
        <p>
          The educational content and guest-mode calculators are free to use.
          Creating an account gets you a personal dashboard, saved training
          data, and (where applicable) coaching tools. You&rsquo;re
          responsible for the accuracy of the training, health, and goal
          information you enter, and for keeping your account credentials
          secure.
        </p>

        <h2 className={headingClass}>Not medical advice</h2>
        <p>
          Nothing on this site &mdash; the educational content, the
          calculators, or any training plan or coaching guidance &mdash; is
          medical advice. Talk to a qualified professional before making
          decisions about your health, especially around injury, illness, or
          any condition that affects exercise.
        </p>

        <h2 className={headingClass}>Connected third-party accounts</h2>
        <p>
          If you connect Strava or another third-party account, you&rsquo;re
          authorizing The Haarchive to read data from that account on your
          behalf, under the permissions you grant during that
          account&rsquo;s own authorization flow. See the{" "}
          <Link href="/privacy-policy" className={linkClass}>
            Privacy Policy
          </Link>{" "}
          for exactly what&rsquo;s stored and for how long. You can
          disconnect a connected account at any time from your dashboard.
        </p>

        <h2 className={headingClass}>Account termination</h2>
        <p>
          You can stop using the site, disconnect any connected account, or
          request deletion of your account at any time (see the Privacy
          Policy&rsquo;s &ldquo;Your choices&rdquo; section). The Haarchive
          may suspend or terminate an account that&rsquo;s used to abuse the
          site, other users, or a connected third-party service.
        </p>

        <h2 className={headingClass}>No warranty</h2>
        <p>
          The site, its content, and its tools are provided as-is, without
          warranty of any kind. The Haarchive isn&rsquo;t liable for any
          damages arising from your use of the site, to the fullest extent
          the law allows.
        </p>

        <h2 className={headingClass}>Changes to these terms</h2>
        <p>
          These terms may be updated as the site&rsquo;s features change.
          We&rsquo;ll update the date at the top whenever we do.
        </p>

        <h2 className={headingClass}>Contact</h2>
        <p>
          Questions about these terms can go to{" "}
          <a href="mailto:privacy@brodyhaar.com" className={linkClass}>
            privacy@brodyhaar.com
          </a>
          .
        </p>
      </div>
    </Container>
  );
}
