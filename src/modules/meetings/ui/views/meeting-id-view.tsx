import { TRPCError } from "@trpc/server";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { caller } from "@/trpc/server";

type Props = {
  params: Promise<{ meetingId: string }>;
};

async function getMeeting(meetingId: string) {
  try {
    return await caller.meetings.getOne({ id: meetingId });
  } catch (error) {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") {
      notFound();
    }

    throw error;
  }
}

export async function MeetingPageContent({ params }: Props) {
  const { meetingId } = await params;
  const meeting = await getMeeting(meetingId);

  return (
    <div className="p-6">
      <Card>
        <CardHeader>
          <CardTitle>{meeting.name}</CardTitle>
          <CardDescription>Meeting ID: {meeting.id}</CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary">{meeting.status.replace("_", " ")}</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
