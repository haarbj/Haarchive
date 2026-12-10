import type { Metadata } from "next";

import { createServiceRoleClient } from "@/lib/db/service-role";
import { BackLink } from "@/components/ui/back-link";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Card } from "@/components/ui/card";
import { SeriesForm, type SeriesFormValues } from "./series-form";

export const metadata: Metadata = { title: "Series" };

type SeriesRow = {
  id: string;
  title: string;
  description: string;
  planned_total: number | null;
  is_completed: boolean;
  cadence_label: string | null;
};

export default async function AdminSeriesPage() {
  const admin = createServiceRoleClient();
  const { data: seriesRows } = await admin
    .from("article_series")
    .select("id, title, description, planned_total, is_completed, cadence_label")
    .order("created_at", { ascending: true })
    .returns<SeriesRow[]>();

  const series: SeriesFormValues[] = (seriesRows ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    plannedTotal: row.planned_total,
    isCompleted: row.is_completed,
    cadenceLabel: row.cadence_label,
  }));

  return (
    <Container variant="dashboard">
      <BackLink href="/admin/articles">Back to Articles</BackLink>
      <Heading>Series</Heading>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-300">
        A series groups existing articles into an editorial sequence (e.g. Fueling Fridays). Assign an individual
        article to a series from that article&rsquo;s own admin page.
      </p>

      <div className="mt-8 space-y-6">
        {series.map((s) => (
          <Card key={s.id} padding="md">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">{s.title}</h2>
            <div className="mt-3">
              <SeriesForm initial={s} />
            </div>
          </Card>
        ))}

        <Card padding="md">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">New series</h2>
          <div className="mt-3">
            <SeriesForm initial={null} />
          </div>
        </Card>
      </div>
    </Container>
  );
}
