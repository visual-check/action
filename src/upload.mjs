import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Gives how many flaky snapshots the report in `reportFolder` lists: its `report.json`'s `counts.flaky`. It gives 0
 * when there's no `report.json`, it doesn't parse, or it has no such count, as for the consistency check.
 *
 * @param {string} reportFolder
 * @returns {number}
 */
export function flakyCountOf(reportFolder) {
  try {
    const flaky = JSON.parse(readFileSync(join(reportFolder, 'report.json'), 'utf8'))?.counts?.flaky

    return Number.isInteger(flaky) && flaky > 0 ? flaky : 0
  } catch {
    return 0
  }
}

/**
 * Whether the Action uploads the report folder the run left: when snapshots differ (exit 1), when a run error stopped
 * the run (exit 2), and when a passing run's report lists a flaky snapshot, so the images of its first capture reach
 * CI. It never uploads when the run left no report folder.
 *
 * @param {number} exitCode The CLI's exit code.
 * @param {string | undefined} reportFolder The report folder the CLI writes, `undefined` when there's no config.
 * @returns {boolean}
 */
export function uploadsReport(exitCode, reportFolder) {
  if (reportFolder === undefined || !existsSync(reportFolder)) {
    return false
  }

  return exitCode === 1 || exitCode === 2 || (exitCode === 0 && flakyCountOf(reportFolder) > 0)
}
