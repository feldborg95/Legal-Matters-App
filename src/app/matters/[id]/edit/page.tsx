"use client";

import { useParams } from "next/navigation";
import { canEdit, useStore } from "@/lib/store";
import { MatterForm } from "@/components/MatterForm";
import { Empty, PageHeader } from "@/components/ui";

export default function EditMatterPage() {
  const { id } = useParams<{ id: string }>();
  const { state, currentUser } = useStore();
  const matter = state.matters.find((m) => m.id === id);
  if (!matter) return <Empty>Matter not found.</Empty>;
  if (!canEdit(currentUser)) return <Empty>Your role does not allow editing matters.</Empty>;
  return (
    <>
      <PageHeader title={`Edit ${matter.reference}`} subtitle={matter.title} />
      <MatterForm initial={matter} isNew={false} />
    </>
  );
}
