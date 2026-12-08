import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { flakyCountOf, uploadsReport } from '../src/upload.mjs'

/**
 * Writes a report folder whose `report.json` holds `contents`, or none when `contents` is `undefined`.
 *
 * @param {string | undefined} contents
 * @returns {string}
 */
function reportFolder(contents) {
  const folder = join(mkdtempSync(join(tmpdir(), 'visual-check-upload-')), 'report')

  mkdirSync(folder)

  if (contents !== undefined) {
    writeFileSync(join(folder, 'report.json'), contents)
  }

  return folder
}

describe('flakyCountOf', () => {
  it("gives the report's flaky count", () => {
    assert.equal(flakyCountOf(reportFolder(JSON.stringify({ counts: { passed: 3, flaky: 2 } }))), 2)
  })

  it('gives 0 for a report without a flaky count, as the consistency check writes', () => {
    assert.equal(flakyCountOf(reportFolder(JSON.stringify({ version: 1 }))), 0)
  })

  it('gives 0 when report.json is missing or not JSON', () => {
    assert.equal(flakyCountOf(reportFolder(undefined)), 0)
    assert.equal(flakyCountOf(reportFolder('{ cut off')), 0)
  })
})

describe('uploadsReport', () => {
  const flaky = JSON.stringify({ counts: { flaky: 1 } })
  const steady = JSON.stringify({ counts: { flaky: 0 } })

  it('uploads on exit 1 and exit 2', () => {
    assert.equal(uploadsReport(1, reportFolder(steady)), true)
    assert.equal(uploadsReport(2, reportFolder(undefined)), true)
  })

  it('uploads a passing run only when its report lists a flaky snapshot', () => {
    assert.equal(uploadsReport(0, reportFolder(flaky)), true)
    assert.equal(uploadsReport(0, reportFolder(steady)), false)
  })

  it('uploads nothing when the run left no report folder', () => {
    assert.equal(uploadsReport(1, undefined), false)
    assert.equal(uploadsReport(0, join(tmpdir(), 'visual-check-no-such-report')), false)
  })

  it('uploads nothing for any other exit code', () => {
    assert.equal(uploadsReport(130, reportFolder(flaky)), false)
  })
})
