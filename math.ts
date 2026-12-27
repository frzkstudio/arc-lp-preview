export const Q96 = 1n << 96n;
export const MIN_TICK = -887272;
export const MAX_TICK = 887272;

const MULTIPLIERS: readonly [number, bigint][] = [
  [0x1, 0xfffcb933bd6fad37aa2d162d1a594001n], [0x2, 0xfff97272373d413259a46990580e213an],
  [0x4, 0xfff2e50f5f656932ef12357cf3c7fdccn], [0x8, 0xffe5caca7e10e4e61c3624eaa0941cd0n],
  [0x10, 0xffcb9843d60f6159c9db58835c926644n], [0x20, 0xff973b41fa98c081472e6896dfb254c0n],
  [0x40, 0xff2ea16466c96a3843ec78b326b52861n], [0x80, 0xfe5dee046a99a2a811c461f1969c3053n],
  [0x100, 0xfcbe86c7900a88aedcffc83b479aa3a4n], [0x200, 0xf987a7253ac413176f2b074cf7815e54n],
  [0x400, 0xf3392b0822b70005940c7a398e4b70f3n], [0x800, 0xe7159475a2c29b7443b29c7fa6e889d9n],
  [0x1000, 0xd097f3bdfd2022b8845ad8f792aa5825n], [0x2000, 0xa9f746462d870fdf8a65dc1f90e061e5n],
  [0x4000, 0x70d869a156d2a1b890bb3df62baf32f7n], [0x8000, 0x31be135f97d08fd981231505542fcfa6n],
  [0x10000, 0x9aa508b5b7a84e1c677de54f3e99bc9n], [0x20000, 0x5d6af8dedb81196699c329225ee604n],
  [0x40000, 0x2216e584f5fa1ea926041bedfe98n], [0x80000, 0x48a170391f7dc42444e8fa2n],
];

export function sqrtRatioAtTick(tick: number): bigint {
  if (!Number.isInteger(tick) || tick < MIN_TICK || tick > MAX_TICK) throw new Error('Tick is outside Uniswap V3 bounds');
  const absTick = Math.abs(tick);
  let ratio = 1n << 128n;
  for (const [mask, multiplier] of MULTIPLIERS) if ((absTick & mask) !== 0) ratio = (ratio * multiplier) >> 128n;
  if (tick > 0) ratio = ((1n << 256n) - 1n) / ratio;
  const remainderMask = (1n << 32n) - 1n;
  return (ratio >> 32n) + ((ratio & remainderMask) === 0n ? 0n : 1n);
}

function liquidityForAmount0(amount0: bigint, sqrtA: bigint, sqrtB: bigint): bigint {
  return (amount0 * sqrtA * sqrtB) / Q96 / (sqrtB - sqrtA);
}

function liquidityForAmount1(amount1: bigint, sqrtA: bigint, sqrtB: bigint): bigint {
  return amount1 * Q96 / (sqrtB - sqrtA);
}

function amount0ForLiquidity(liquidity: bigint, sqrtA: bigint, sqrtB: bigint): bigint {
  return liquidity * (sqrtB - sqrtA) * Q96 / sqrtB / sqrtA;
}

function amount1ForLiquidity(liquidity: bigint, sqrtA: bigint, sqrtB: bigint): bigint {
  return liquidity * (sqrtB - sqrtA) / Q96;
}

export interface LiquidityPreview {
  readonly liquidity: bigint;
  readonly amount0: bigint;
  readonly amount1: bigint;
  readonly state: 'BELOW_RANGE' | 'IN_RANGE' | 'ABOVE_RANGE';
}

export function previewLiquidity(
  sqrtPriceX96: bigint,
  tickLower: number,
  tickUpper: number,
  amount0Desired: bigint,
  amount1Desired: bigint,
): LiquidityPreview {
  if (tickLower >= tickUpper || sqrtPriceX96 <= 0n || amount0Desired < 0n || amount1Desired < 0n)
    throw new RangeError('Invalid range, price or amount');
  const sqrtLower = sqrtRatioAtTick(tickLower);
  const sqrtUpper = sqrtRatioAtTick(tickUpper);
  if (sqrtPriceX96 <= sqrtLower) {
    const liquidity = liquidityForAmount0(amount0Desired, sqrtLower, sqrtUpper);
    return { liquidity, amount0: amount0ForLiquidity(liquidity, sqrtLower, sqrtUpper), amount1: 0n, state: 'BELOW_RANGE' };
  }
  if (sqrtPriceX96 >= sqrtUpper) {
    const liquidity = liquidityForAmount1(amount1Desired, sqrtLower, sqrtUpper);
    return { liquidity, amount0: 0n, amount1: amount1ForLiquidity(liquidity, sqrtLower, sqrtUpper), state: 'ABOVE_RANGE' };
  }
  const liquidity0 = liquidityForAmount0(amount0Desired, sqrtPriceX96, sqrtUpper);
  const liquidity1 = liquidityForAmount1(amount1Desired, sqrtLower, sqrtPriceX96);
  const liquidity = liquidity0 < liquidity1 ? liquidity0 : liquidity1;
  return {
    liquidity,
    amount0: amount0ForLiquidity(liquidity, sqrtPriceX96, sqrtUpper),
    amount1: amount1ForLiquidity(liquidity, sqrtLower, sqrtPriceX96),
    state: 'IN_RANGE',
  };
}

export function floorTick(tick: number, spacing: number): number { return Math.floor(tick / spacing) * spacing; }
export function ceilTick(tick: number, spacing: number): number { return Math.ceil(tick / spacing) * spacing; }

export function centeredRange(currentTick: number, spacing: number, rangePercent: number): readonly [number, number] {
  if (!Number.isFinite(rangePercent) || rangePercent < 0.1 || rangePercent > 500) throw new Error('rangePercent must be between 0.1 and 500');
  const delta = Math.ceil(Math.log(1 + rangePercent / 100) / Math.log(1.0001));
  const minimumUsableTick = ceilTick(MIN_TICK, spacing);
  const maximumUsableTick = floorTick(MAX_TICK, spacing);
  const lower = Math.max(minimumUsableTick, floorTick(currentTick - delta, spacing));
  const upper = Math.min(maximumUsableTick, ceilTick(currentTick + delta, spacing));
  if (lower >= upper) throw new Error('Calculated range is empty');
  return [lower, upper];
}

export function parseUnits(value: string, decimals: number): bigint {
  if (!/^\d+(?:\.\d+)?$/.test(value)) throw new Error(`Invalid decimal amount: ${value}`);
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > decimals) throw new Error(`Amount ${value} has more than ${decimals} decimal places`);
  return BigInt(`${whole}${fraction.padEnd(decimals, '0')}`);
}

export function formatUnits(value: bigint, decimals: number): string {
  const raw = value.toString().padStart(decimals + 1, '0');
  if (decimals === 0) return raw;
  const fraction = raw.slice(-decimals).replace(/0+$/, '');
  return fraction ? `${raw.slice(0, -decimals)}.${fraction}` : raw.slice(0, -decimals);
}
