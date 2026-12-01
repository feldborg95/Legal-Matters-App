"use client";

import { useState } from "react";
import { canEdit, useStore } from "@/lib/store";
import { MatterForm, blankMatter } from "@/components/MatterForm";
import { Empty, PageHeader } from "@/components/ui";

export default function NewMatterPage() {
  const { state, currentUser } = useStore();
  const [initial] = useState(() =>
    blankMatter(currentUser.id, {
      type: state.lists.matterTypes[0],
      forum: state.lists.forums[0],
      bu: state.lists.businessUnits[0],
    }),
  );
  if (!canEdit(currentUser)) return <Empty>Your role does not allow creating matters.</Empty>;
  return (
    <>
      <PageHeader title="New matter" subtitle="Register a new claim, dispute or arbitration." />
      <MatterForm initial={initial} isNew />
    </>
  );
}
