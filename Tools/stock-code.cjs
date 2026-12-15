'use strict';
const assert = require('node:assert/strict');

// Emit inside UHighwaterWorld::Initialize, after item and grant defaults exist.
// Use the catalog's bill() so fluids and aliases have exactly one conversion.
module.exports = function stockCode(changes, bill) {
  assert(Array.isArray(changes), 'Expected an array of vanilla changes');
  assert.equal(typeof bill, 'function');
  if (!changes.length) return '';
  const seen = new Set();
  const lines = ['{', ' HWFoundations::FBatch StockChanges;'];
  for (const change of changes) {
    const {kind, path, i, o, s, grant} = change;
    assert(kind === 'recipe' || kind === 'schematic', 'Unknown vanilla target ' + kind);
    assert(typeof path === 'string' && /^\/(?:[\w-]+\/)+[\w-]+\.[\w-]+$/.test(path), 'Expected a full Unreal class path ' + path);
    const key = path.toLowerCase();
    assert(!seen.has(key), 'Duplicate vanilla target ' + path);
    seen.add(key);
    function amounts(items, allowEmpty = false) {
      assert(items && typeof items === 'object' && !Array.isArray(items), 'Missing bill for ' + path);
      assert(allowEmpty || Object.keys(items).length, 'Empty recipe bill for ' + path);
      for (const [name, n] of Object.entries(items)) {
        assert(name && Number.isSafeInteger(n) && n > 0 && n <= 2147483647, 'Invalid amount for ' + name + ' in ' + path);
      }
      return bill(items);
    }
    const target = 'TEXT(' + JSON.stringify(path) + ')';
    if (kind === 'schematic') {
      assert(s === undefined && o === undefined, 'Recipe fields on schematic ' + path);
      assert(i !== undefined || grant !== undefined, 'Nothing changes on ' + path);
      if (grant !== undefined) assert(typeof grant === 'string' && /^[A-Za-z][A-Za-z0-9_]*$/.test(grant), 'Invalid grant for ' + path);
      const source = grant === undefined ? 'nullptr' : 'UHW' + grant + '::StaticClass()';
      lines.push(' StockChanges.Schematic(' + target + ', ' + source + (i === undefined ? '' : ', ' + amounts(i, true)) + ');');
    } else {
      assert(grant === undefined, 'Grant on recipe ' + path);
      if (s !== undefined) {
        assert(Number.isFinite(s) && Math.fround(s) > 0 && Number.isFinite(Math.fround(s)), 'Invalid production time for ' + path);
      }
      const seconds = s === undefined ? '0.0f' : String(s).replace(/^(\d+)$/, '$1.0') + 'f';
      const products = o === undefined ? '{}' : amounts(o);
      lines.push(' StockChanges.Recipe(' + target + ', ' + amounts(i) + ', ' + seconds + ', ' + products + ');');
    }
  }
  lines.push(' if (!StockChanges.Apply(World)) return;', '}');
  return lines.join('\n ');
};
