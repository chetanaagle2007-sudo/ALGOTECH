import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCsvDocument, escapeCsvCell } from '../shared/csvExport.ts';
import { PROJECTS } from '../src/data/projects.ts';
import { SERVICES } from '../src/data/services.ts';

describe('Project Omega Upgrade Utilities', () => {
  it('neutralizes spreadsheet formula injection and escapes RFC 4180 CSV cells', () => {
    assert.equal(escapeCsvCell('=CMD|"/C calc"!A0'), `"'=CMD|""/C calc""!A0"`);
    assert.equal(escapeCsvCell('+1234'), "'+1234");
    assert.equal(escapeCsvCell('-SUM(A1:A2)'), "'-SUM(A1:A2)");
    assert.equal(escapeCsvCell('@HYPERLINK("http://x")'), `"'@HYPERLINK(""http://x"")"`);
    assert.equal(escapeCsvCell('\t=1+1'), `'\t=1+1`);
    assert.equal(escapeCsvCell('\r=1+1'), `"'\\r=1+1"`.replace('\\r', '\r'));
    assert.equal(escapeCsvCell('Plain, value'), '"Plain, value"');
    assert.equal(escapeCsvCell('Normal text'), 'Normal text');
    assert.equal(escapeCsvCell(null), '');

    const doc = buildCsvDocument(['Name', 'Note'], [['=evil', 'ok, "quoted"']]);
    assert.equal(doc, 'Name,Note\r\n\'=evil,"ok, ""quoted"""\r\n');
  });

  it('keeps service taxonomy complete with valid related project references and no RDBMS claim', () => {
    assert.equal(SERVICES.length, 9);
    const projectIds = new Set(PROJECTS.map((p) => p.id));
    for (const service of SERVICES) {
      assert.ok(['Build', 'Automate', 'Design & Scale'].includes(service.group), service.id);
      assert.ok(service.deliveryStages.length >= 3, `${service.id} missing deliveryStages`);
      assert.ok(service.scopeBoundaries.length >= 1, `${service.id} missing scopeBoundaries`);
      assert.ok(service.supportAssumptions.trim().length >= 20, `${service.id} missing supportAssumptions`);
      for (const ref of service.relatedProjectIds ?? []) {
        assert.ok(projectIds.has(ref), `${service.id} references unknown project ${ref}`);
      }
    }
    const notsopedia = PROJECTS.find((p) => p.id === 'notsopedia');
    assert.ok(notsopedia, 'Notsopedia missing');
    assert.doesNotMatch(JSON.stringify(notsopedia), /\bRDBMS\b|revision workspace/i);
  });
});
