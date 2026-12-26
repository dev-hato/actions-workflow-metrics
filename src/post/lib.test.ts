import { describe, expect, it, beforeEach, afterEach, mock } from "bun:test";
import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getMetricsData, render, writeMetricsFile } from "./lib";
import type { components } from "@octokit/openapi-types";
import type { z } from "zod";
import type { MetricsFile, metricsDataWithStepsSchema } from "./lib";
import type { metricsDataSchema } from "../type";

/**
 * Sample metrics data for testing.
 */
const sampleMetricsData: z.output<typeof metricsDataSchema> = {
  cpuLoadPercentages: [
    { unixTimeMs: 1704067200000, user: 25.5, system: 10.3 },
    { unixTimeMs: 1704067205000, user: 30.2, system: 12.1 },
  ],
  memoryUsageMBs: [
    { unixTimeMs: 1704067200000, used: 4096, free: 8192 },
    { unixTimeMs: 1704067205000, used: 4200, free: 8000 },
  ],
};

/**
 * Creates a mock fetch function that returns the given metrics data.
 */
function createMockFetch(
  data: z.output<typeof metricsDataSchema>,
): typeof fetch {
  return mock(
    async (): Promise<Response> =>
      ({
        ok: true,
        json: (): Promise<z.output<typeof metricsDataSchema>> =>
          Promise.resolve(data),
      }) as Response,
  ) as unknown as typeof fetch;
}

describe("render", () => {
  const testMetricsID: string = "1234567890";

  it("should render charts with valid metrics data including step charts", () => {
    const result: string = render(
      {
        ...sampleMetricsData,
        steps: [
          {
            stepName: "Build",
            data: {
              cpuLoadPercentages: [
                { unixTimeMs: 1704067200000, user: 40.0, system: 20.0 },
                { unixTimeMs: 1704067205000, user: 45.0, system: 22.0 },
              ],
              memoryUsageMBs: [
                { unixTimeMs: 1704067200000, used: 6000, free: 6192 },
                { unixTimeMs: 1704067205000, used: 6200, free: 6000 },
              ],
            },
          },
        ],
        stepDurations: [
          {
            stepName: "Checkout",
            startedAtUnixTimeMs: 1704067200000,
            completedAtUnixTimeMs: 1704067200800,
            durationMs: 800,
          },
          {
            stepName: "Build",
            startedAtUnixTimeMs: 1704067201000,
            completedAtUnixTimeMs: 1704067266000,
            durationMs: 65_000,
          },
          {
            stepName: "Test",
            startedAtUnixTimeMs: 1704067266000,
            completedAtUnixTimeMs: 1704070991000,
            durationMs: 3_725_000,
          },
          {
            stepName: "Deploy",
            startedAtUnixTimeMs: 1704070991000,
            completedAtUnixTimeMs: 1704074596000,
            durationMs: 3_605_000,
          },
        ],
      },
      testMetricsID,
    );

    expect(result).toContain(
      "### Step Durations\n\n```mermaid\ngantt\ndateFormat x\naxisFormat %H:%M:%S\n1. Checkout (1s) :1704067200000, 1704067200800\n2. Build (1m 5s) :1704067201000, 1704067266000\n3. Test (1h 2m 5s) :1704067266000, 1704070991000\n4. Deploy (1h 0m 5s) :1704070991000, 1704074596000\n```\n\n### CPU Loads",
    );
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);

    // Verify section titles
    expect(result).toContain("### CPU Loads");
    expect(result).toContain("### Memory Usages");

    // Verify "All" and step-specific charts
    expect(result).toContain("#### All");
    expect(result).toContain("#### Step `Build`");
  });

  it("should render only All charts when steps is empty", () => {
    const result: string = render(
      {
        ...sampleMetricsData,
        steps: [],
        stepDurations: [],
      },
      testMetricsID,
    );

    expect(result).toContain("### CPU Loads");
    expect(result).toContain("### Memory Usages");
    expect(result).toContain("#### All");
    expect(result).not.toContain("### Step Durations");
  });

  it("should handle empty metrics data", () => {
    const metricsData: z.output<typeof metricsDataWithStepsSchema> = {
      cpuLoadPercentages: [],
      memoryUsageMBs: [],
      steps: [],
      stepDurations: [],
    };

    const result: string = render(metricsData, testMetricsID);

    // Empty data results in empty string (no charts to render)
    expect(typeof result).toBe("string");
  });

  const expectNonEmptyRender = (
    metricsData: z.output<typeof metricsDataWithStepsSchema>,
  ): void => {
    const result: string = render(metricsData, testMetricsID);

    expect(result).toBeTruthy();
    expect(result.length).toBeGreaterThan(0);
  };

  it("should correctly map CPU load percentages", () => {
    const metricsData: z.output<typeof metricsDataWithStepsSchema> = {
      cpuLoadPercentages: [
        { unixTimeMs: 1704067200000, user: 20, system: 10 },
        { unixTimeMs: 1704067205000, user: 25, system: 15 },
      ],
      memoryUsageMBs: [
        { unixTimeMs: 1704067200000, used: 4000, free: 8000 },
        { unixTimeMs: 1704067205000, used: 4100, free: 7900 },
      ],
      steps: [],
      stepDurations: [],
    };

    expectNonEmptyRender(metricsData);
  });

  it("should correctly map memory usage data", () => {
    const metricsData: z.output<typeof metricsDataWithStepsSchema> = {
      cpuLoadPercentages: [{ unixTimeMs: 1704067200000, user: 20, system: 10 }],
      memoryUsageMBs: [
        { unixTimeMs: 1704067200000, used: 5000, free: 10000 },
        { unixTimeMs: 1704067205000, used: 5500, free: 9500 },
      ],
      steps: [],
      stepDurations: [],
    };

    expectNonEmptyRender(metricsData);
  });
});

describe("getMetricsData", () => {
  const runnerName: string = "test-runner";
  const createJob = (
    overrides: Partial<components["schemas"]["job"]>,
  ): components["schemas"]["job"] =>
    ({
      id: 1,
      run_id: 1,
      status: "in_progress",
      runner_name: runnerName,
      steps: [],
      ...overrides,
    }) as components["schemas"]["job"];

  const buildStep = {
    name: "Build",
    status: "completed" as const,
    conclusion: "success",
    number: 1,
    started_at: "2024-01-01T00:00:00.000Z",
    completed_at: "2024-01-01T00:00:05.000Z",
  };
  const expectOnlyFirstDataPoint = (
    result: z.output<typeof metricsDataWithStepsSchema>,
  ) => {
    expect(result.steps[0].data.cpuLoadPercentages).toEqual([
      sampleMetricsData.cpuLoadPercentages[0],
    ]);
    expect(result.steps[0].data.memoryUsageMBs).toEqual([
      sampleMetricsData.memoryUsageMBs[0],
    ]);
  };

  beforeEach(() => {
    mock.restore();
    process.env.RUNNER_NAME = runnerName;
  });

  it("should fetch metrics data from server", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    expect(await getMetricsData([])).toEqual({
      ...sampleMetricsData,
      steps: [],
      stepDurations: [],
    });
  });

  it("should fetch metrics data from the loopback address", async (): Promise<void> => {
    const mockFetch: typeof fetch = createMockFetch(sampleMetricsData);
    globalThis.fetch = mockFetch;

    await getMetricsData([]);

    expect(mockFetch).toHaveBeenCalledWith(
      "http://127.0.0.1:7777/metrics",
      expect.anything(),
    );
  });

  it("should throw error for invalid metrics data", async () => {
    globalThis.fetch = mock(
      async (): Promise<Response> =>
        ({
          ok: true,
          json: () =>
            Promise.resolve({
              cpuLoadPercentages: "not an array",
              memoryUsageMBs: [],
            }),
        }) as Response,
    ) as unknown as typeof fetch;

    expect(getMetricsData([])).rejects.toThrow();
  });

  it("should throw error when fetch fails", async () => {
    globalThis.fetch = mock(() =>
      Promise.reject(new Error("Network error")),
    ) as unknown as typeof fetch;

    expect(getMetricsData([])).rejects.toThrow("Network error");
  });

  it("should throw error when response is not ok", async () => {
    globalThis.fetch = mock(
      async (): Promise<Response> =>
        ({
          ok: false,
          status: 500,
          statusText: "Internal Server Error",
        }) as Response,
    ) as unknown as typeof fetch;

    expect(getMetricsData([])).rejects.toThrow("Failed to fetch metrics");
  });

  it("should return steps with filtered metrics for matching job", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [{ ...buildStep, completed_at: "2024-01-01T00:00:02.000Z" }],
        }),
      ]);

    expect(result.steps).toHaveLength(1);
    expect(result.steps[0].stepName).toBe("Build");
    expectOnlyFirstDataPoint(result);
  });

  it("includes samples exactly at both step boundaries", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);
    const result = await getMetricsData([createJob({ steps: [buildStep] })]);
    expect(result.steps).toEqual([
      { stepName: "Build", data: sampleMetricsData },
    ]);
    expect(result.stepDurations[0].durationMs).toBe(5000);
  });

  it("should return durations of completed steps only", async (): Promise<void> => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [
            buildStep,
            { ...buildStep, name: "Post", completed_at: null },
            {
              ...buildStep,
              name: "Pending",
              started_at: null,
              completed_at: null,
            },
            {
              ...buildStep,
              name: "Clock skew",
              started_at: "2024-01-01T00:00:05.000Z",
              completed_at: "2024-01-01T00:00:00.000Z",
            },
          ],
        }),
      ]);

    expect(result.stepDurations).toEqual([
      {
        stepName: "Build",
        startedAtUnixTimeMs: 1704067200000,
        completedAtUnixTimeMs: 1704067205000,
        durationMs: 5000,
      },
      {
        stepName: "Clock skew",
        startedAtUnixTimeMs: 1704067205000,
        completedAtUnixTimeMs: 1704067205000,
        durationMs: 0,
      },
    ]);
  });

  it("should skip steps with malformed timestamps", async (): Promise<void> => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [
            { ...buildStep, name: "Empty start", started_at: "" },
            { ...buildStep, name: "Bad end", completed_at: "not a date" },
          ],
        }),
      ]);

    expect(result.stepDurations).toEqual([]);
  });

  it("should return empty steps when no job matches RUNNER_NAME", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([createJob({ runner_name: "other-runner" })]);

    expect(result.steps).toEqual([]);
  });

  it("should return empty steps when no job is in_progress", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          status: "completed",
          steps: [
            {
              name: "Build",
              status: "completed",
              conclusion: "success",
              number: 1,
              started_at: "2024-01-01T00:00:00.000Z",
              completed_at: "2024-01-01T00:00:05.000Z",
            },
          ],
        }),
      ]);

    expect(result.steps).toEqual([]);
  });

  it("should filter out steps with empty metrics", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [
            buildStep,
            {
              name: "No Data",
              status: "completed",
              conclusion: "success",
              number: 2,
              started_at: "2025-01-01T00:00:00.000Z",
              completed_at: "2025-01-01T00:00:05.000Z",
            },
          ],
        }),
      ]);

    expect(result.steps).toHaveLength(1);
    expect(result.steps[0].stepName).toBe("Build");
  });

  it("should return empty steps when matching job has no steps", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([createJob({})]);

    expect(result.steps).toEqual([]);
  });

  it("should include all metrics when step has null time bounds", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [
            {
              name: "Unbounded",
              status: "in_progress",
              conclusion: null,
              number: 1,
              started_at: null,
              completed_at: null,
            },
          ],
        }),
      ]);

    expect(result.steps).toHaveLength(1);
    expect(result.steps[0].data.cpuLoadPercentages).toEqual(
      sampleMetricsData.cpuLoadPercentages,
    );
    expect(result.steps[0].data.memoryUsageMBs).toEqual(
      sampleMetricsData.memoryUsageMBs,
    );
  });

  it("should filter with only started_at", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [
            {
              name: "Started Only",
              status: "in_progress",
              conclusion: null,
              number: 1,
              started_at: "2024-01-01T00:00:03.000Z",
              completed_at: null,
            },
          ],
        }),
      ]);

    expect(result.steps).toHaveLength(1);
    expect(result.steps[0].data.cpuLoadPercentages).toEqual([
      sampleMetricsData.cpuLoadPercentages[1],
    ]);
    expect(result.steps[0].data.memoryUsageMBs).toEqual([
      sampleMetricsData.memoryUsageMBs[1],
    ]);
  });

  it("should filter with only completed_at", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          steps: [
            {
              name: "Completed Only",
              status: "completed",
              conclusion: "success",
              number: 1,
              started_at: null,
              completed_at: "2024-01-01T00:00:02.000Z",
            },
          ],
        }),
      ]);

    expect(result.steps).toHaveLength(1);
    expectOnlyFirstDataPoint(result);
  });

  it("should handle multiple jobs and select the correct one", async () => {
    globalThis.fetch = createMockFetch(sampleMetricsData);

    const result: z.output<typeof metricsDataWithStepsSchema> =
      await getMetricsData([
        createJob({
          id: 1,
          status: "completed",
          runner_name: runnerName,
          steps: [
            {
              name: "Wrong Job",
              status: "completed",
              conclusion: "success",
              number: 1,
              started_at: "2024-01-01T00:00:00.000Z",
              completed_at: "2024-01-01T00:00:05.000Z",
            },
          ],
        }),
        createJob({
          id: 2,
          status: "in_progress",
          runner_name: runnerName,
          steps: [
            {
              name: "Correct Job Step",
              status: "completed",
              conclusion: "success",
              number: 1,
              started_at: "2024-01-01T00:00:00.000Z",
              completed_at: "2024-01-01T00:00:05.000Z",
            },
          ],
        }),
      ]);

    expect(result.steps).toHaveLength(1);
    expect(result.steps[0].stepName).toBe("Correct Job Step");
  });
});

describe("writeMetricsFile", (): void => {
  const metricsData: z.output<typeof metricsDataWithStepsSchema> = {
    ...sampleMetricsData,
    steps: [],
    stepDurations: [],
  };
  let tempDirectory: string;

  beforeEach(async (): Promise<void> => {
    tempDirectory = await fs.mkdtemp(join(tmpdir(), "write_metrics_test_"));
  });

  afterEach(
    async (): Promise<void> =>
      await fs.rm(tempDirectory, { recursive: true, force: true }),
  );

  it("should write metrics into a new directory under the temp directory", async (): Promise<void> => {
    const { rootDirectory, fileName }: MetricsFile = await writeMetricsFile({
      metricsData,
      fileBaseName: "workflow_metrics",
      tempDirectory,
    });

    expect(
      rootDirectory.startsWith(join(tempDirectory, "workflow_metrics_")),
    ).toBe(true);
    expect(fileName).toBe(join(rootDirectory, "workflow_metrics.json"));
    const written: z.output<typeof metricsDataWithStepsSchema> = JSON.parse(
      await fs.readFile(fileName, "utf8"),
    );
    expect(written).toEqual(metricsData);
  });

  it("should not write to the current directory or follow a planted symlink", async (): Promise<void> => {
    // Simulate a checked-out repository that plants a symlink with the output file name
    const workspace: string = join(tempDirectory, "workspace");
    const target: string = join(tempDirectory, "target.txt");
    await fs.mkdir(workspace);
    const data: string = "original";
    await fs.writeFile(target, data);
    await fs.symlink(target, join(workspace, "workflow_metrics.json"));
    const originalCwd: string = process.cwd();
    process.chdir(workspace);

    try {
      const { fileName }: MetricsFile = await writeMetricsFile({
        metricsData,
        fileBaseName: "workflow_metrics",
        tempDirectory,
      });

      expect(fileName.startsWith(workspace)).toBe(false);
    } finally {
      process.chdir(originalCwd);
    }

    expect(await fs.readFile(target, "utf8")).toBe(data);
  });

  it("should use a different directory on each call", async (): Promise<void> => {
    const first: MetricsFile = await writeMetricsFile({
      metricsData,
      fileBaseName: "workflow_metrics",
      tempDirectory,
    });
    const second: MetricsFile = await writeMetricsFile({
      metricsData,
      fileBaseName: "workflow_metrics",
      tempDirectory,
    });

    expect(first.rootDirectory).not.toBe(second.rootDirectory);
  });
});
