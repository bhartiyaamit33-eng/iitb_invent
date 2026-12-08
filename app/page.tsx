import { getCurrentUser } from "@/lib/auth/session";
import { findMyConferenceApplication } from "@/lib/conference-access";
import { participantNotice } from "@/lib/participant-plans";
import { ParticipantNotice } from "@/components/site/ParticipantNotice";
import { JsonLd } from "@/components/JsonLd";
import { SiteLanding } from "@/components/site/SiteLanding";
import { SiteShell } from "@/components/site/SiteShell";
import { SiteLiveStrip } from "@/components/site/SiteLiveStrip";
import { loadLandingData } from "@/lib/load-landing";
import {
  DEFAULT_DESCRIPTION,
  SITE_NAME_LONG,
  eventJsonLd,
  faqPageJsonLd,
  graphJsonLd,
  organizationJsonLd,
  pageMetadata,
  websiteJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = {
  ...pageMetadata({
    title: SITE_NAME_LONG,
    description: DEFAULT_DESCRIPTION,
    path: "/",
    absoluteTitle: true,
  }),
};

export default async function HomePage() {
  const data = await loadLandingData();

  const user = data.signedInName ? await getCurrentUser() : null;
  const application = user && await findMyConferenceApplication({ userId: user.id, email: user.email });
  const notice = application && participantNotice(application.status, application.paymentStatus);
  return (
    <SiteShell splash>
      {notice && <ParticipantNotice message={notice} />}
      <JsonLd
        data={graphJsonLd(
          websiteJsonLd(),
          organizationJsonLd(),
          eventJsonLd(),
          faqPageJsonLd(),
        )}
      />
      {data.live ? <SiteLiveStrip live={data.live} /> : null}
      <SiteLanding signedInName={data.signedInName} stats={data.stats} />
    </SiteShell>
  );
}
