import { HomeworkAssistantChat } from "@/components/homework-assistant-chat";

export const dynamic = "force-dynamic";

export default function StudentPortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <HomeworkAssistantChat />
    </>
  );
}
