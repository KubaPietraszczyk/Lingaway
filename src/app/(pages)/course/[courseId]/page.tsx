"use client";

import { useParams, useRouter } from "next/navigation";
import CoursePage from "@/components/CoursePage";

export default function CourseByIdPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params.courseId as string;

  const handleGoBack = () => {
    router.push("/");
  };

  return (
    <CoursePage
      courseId={courseId}
      onGoBack={handleGoBack}
      courseTitle="Powrót do strony głównej"
    />
  );
}