"use client";

import {
  NotificationsCard,
  staffPushMessages,
} from "@/features/household/notifications-card";
import { TaskLists } from "./task-lists";
import { useTasks } from "./use-tasks";

/** Las tareas de quien entró: guardia o supervisor. */
export function StaffTasksView() {
  const source = useTasks();

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <NotificationsCard messages={staffPushMessages} hideWhenOn />
      <TaskLists
        source={source}
        isAdmin={false}
        emptyOpen="No tenés tareas pendientes. Si la administración te asigna una, aparece acá."
      />
    </section>
  );
}
