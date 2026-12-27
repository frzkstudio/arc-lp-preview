import assert from 'node:assert/strict';
import { centeredRange, parseUnits, formatUnits, previewLiquidity, sqrtRatioAtTick, Q96 } from './math.ts';

function preview(current, first, second) {
  const [low, high] = centeredRange(0, 60, 5);
  const quote = previewLiquidity(sqrtRatioAtTick(current), low, high,
    parseUnits(first, 6), parseUnits(second, 6));
  return { current, low, high, state: quote.state, first: formatUnits(quote.amount0, 6),
    second: formatUnits(quote.amount1, 6) };
}

const rows = [-600, 0, 600].map(tick => preview(tick, '10', '12.5'));
console.table(rows);
assert.deepEqual(rows.map(r => r.state), ['BELOW_RANGE', 'IN_RANGE', 'ABOVE_RANGE']);
assert.equal(rows[0].second, '0');
assert.equal(rows[2].first, '0');
assert.ok(+rows[1].first > 0 && +rows[1].second > 0);
assert.equal(formatUnits(parseUnits('9007199254740993.123456', 6), 6), '9007199254740993.123456');
assert.throws(() => preview(0, '0.0000001', '2'), /decimal places/);
assert.throws(() => previewLiquidity(Q96, 1, 1, 1n, 1n), RangeError);
