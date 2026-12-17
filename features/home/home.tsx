"use client";
import { useState, useEffect } from "react";
import { exams, pathFor, type Exam } from "../catalog";
import { read } from "../session/storage";
import { HomeHero } from "./hero";
import { CandidateGuide } from "../candidate-guide/candidate-guide";

export function Home() {
  const [recent, setRecent] = useState<Exam[]>([]);
  useEffect(() => setRecent(exams.filter((exam) => read(exam))), []);

  return (
    <>
      <HomeHero />
    </>
  );
}
