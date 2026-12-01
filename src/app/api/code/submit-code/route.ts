import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { acquireExecutionSlot, consumeExecutionRateLimit } from "@/lib/executionGuard";
import { getFirebaseSession } from "@/lib/firebaseSession";
import { runJavaScript } from "@/lib/javascriptRunner";
import { gradeExecutionResults } from "@/lib/codeGrading";
import {
  codeSubmitRequestSchema,
  parseBoundedJson,
  storedTestCaseSchema,
} from "@/schemas/codeExecutionSchema";

export const runtime = "nodejs";
const MAX_REQUEST_BYTES = 100 * 1024;
const MAX_TEST_CASES = 30;

export async function POST(req: NextRequest) {
  const session = await getFirebaseSession(req);
  if (!session?.uid) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
  if (!consumeExecutionRateLimit(session.uid, 3)) {
    return NextResponse.json(
      { success: false, message: "Submit limit reached. Try again in a minute." },
      { status: 429 },
    );
  }
  let body: unknown;
  try {
    body = await parseBoundedJson(req, MAX_REQUEST_BYTES);
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof RangeError
            ? error.message
            : "Request body must be valid JSON.",
      },
      { status: error instanceof RangeError ? 413 : 400 },
    );
  }
  const parsed = codeSubmitRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: parsed.error.issues[0]?.message ?? "Invalid submit request." },
      { status: 400 },
    );
  }

  const releaseSlot = acquireExecutionSlot();
  if (!releaseSlot) {
    return NextResponse.json(
      { success: false, message: "The code runner is busy. Try again shortly." },
      { status: 429 },
    );
  }

  try {
    const problem = await prisma.problem.findUnique({
      where: { id: parsed.data.problemId },
    });
    if (!problem) {
      return NextResponse.json({ success: false, message: "Problem not found." }, { status: 404 });
    }

    let user = await prisma.user.findUnique({
      where: { uid: session.uid },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          uid: session.uid,
          username: session.email?.split("@")[0] ?? "CodeArena user",
          email: session.email ?? `${session.uid}@codearena.local`,
        },
      });
    }

    const casesValue = problem.testCases;
    if (!Array.isArray(casesValue) || casesValue.length === 0 || casesValue.length > MAX_TEST_CASES) {
      return NextResponse.json(
        { success: false, message: `Problem test cases must contain 1 to ${MAX_TEST_CASES} cases.` },
        { status: 500 },
      );
    }
    const cases = casesValue.map((testCase) => storedTestCaseSchema.safeParse(testCase));
    const invalidCaseIndex = cases.findIndex((result) => !result.success);
    if (invalidCaseIndex >= 0) {
      return NextResponse.json(
        { success: false, message: `Stored test case ${invalidCaseIndex + 1} is invalid or exceeds execution limits.` },
        { status: 500 },
      );
    }

    const runResults = [];
    for (const [index, testCase] of cases.entries()) {
      if (!testCase.success) continue;
      runResults.push({
        testCaseNumber: index + 1,
        run: await runJavaScript({
          sourceCode: parsed.data.sourceCode,
          input: testCase.data.input,
        }),
        expected: testCase.data.output,
      });
    }

    const { passedTestCases, totalTestCases, allPassed, status } =
      gradeExecutionResults(runResults);
    const firstExecutionFailure = runResults.find(({ run }) => run.status !== "Finished");
    const redactTestCaseData = (value: string, testCaseNumber: number) => {
      const testCase = cases[testCaseNumber - 1];
      if (!testCase?.success) return value;
      return [testCase.data.input, testCase.data.output]
        .filter((secret) => secret.length > 0)
        .reduce(
          (message, secret) => message.split(secret).join("[hidden test data]"),
          value,
        );
    };
    const executionDiagnostic =
      process.env.NODE_ENV === "development" && firstExecutionFailure
        ? {
            testCaseNumber: firstExecutionFailure.testCaseNumber,
            status: firstExecutionFailure.run.status,
            exitCode: firstExecutionFailure.run.exitCode,
            runtimeMs: firstExecutionFailure.run.runtimeMs,
            error: redactTestCaseData(
              firstExecutionFailure.run.error ?? "",
              firstExecutionFailure.testCaseNumber,
            ),
            stderr: redactTestCaseData(
              firstExecutionFailure.run.stderr,
              firstExecutionFailure.testCaseNumber,
            ).slice(0, 8 * 1024),
          }
        : undefined;

    const totalRuntimeSeconds =
      runResults.reduce((total, result) => total + result.run.runtimeMs, 0) / 1000;

    const submission = await prisma.$transaction(async (tx) => {
      const created = await tx.submission.create({
        data: {
          userId: session.uid,
          problemId: parsed.data.problemId,
          status,
          language: "JavaScript",
          time: totalRuntimeSeconds,
          memory: null,
          sourceCode: parsed.data.sourceCode,
          contestId: parsed.data.contestId ?? null,
          passedTestCases,
          totalTestCases,
        },
      });

      if (allPassed) {
        const alreadySolved = await tx.userSolvedProblem.findUnique({
          where: {
            userId_problemId: {
              userId: session.uid,
              problemId: parsed.data.problemId,
            },
          },
        });

        if (!alreadySolved) {
          await tx.userSolvedProblem.create({
            data: {
              userId: session.uid,
              problemId: parsed.data.problemId,
            },
          });
          await tx.user.update({
            where: { uid: session.uid },
            data: { solvedProblems: { increment: 1 } },
          });
        }
      }

      return created;
    });

    return NextResponse.json(
      {
        success: true,
        message: allPassed ? "All test cases passed." : "Some test cases failed.",
        passedTestCases,
        totalTestCases,
        ...(executionDiagnostic ? { executionDiagnostic } : {}),
        submissionOutput: { _id: submission.id, ...submission },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(
      "JavaScript submission failed:",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      { success: false, message: "Unable to grade or save this submission." },
      { status: 500 },
    );
  } finally {
    releaseSlot();
  }
}
