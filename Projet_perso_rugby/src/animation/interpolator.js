import { BALL_OFFSET } from '../field/BallMarker.js';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpPosition(from, to, t) {
  if (!from && !to) return null;
  if (!from) return { ...to };
  if (!to) return { ...from };
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
  };
}

/**
 * Build initial positions from the first keyframe, carrying forward missing players.
 */
function buildInitialState(keyframes) {
  const players = {};
  let ball = { x: 30, y: 17.5, carrier: null };

  if (keyframes.length === 0) {
    return { players, ball };
  }

  const first = keyframes[0];
  for (const [id, position] of Object.entries(first.players ?? {})) {
    players[id] = { ...position };
  }

  if (first.ball) {
    ball = { ...first.ball };
    if (ball.carrier && players[ball.carrier]) {
      ball.x = players[ball.carrier].x;
      ball.y = players[ball.carrier].y;
    }
  }

  return { players, ball };
}

/**
 * Merge keyframe player updates into accumulated state.
 */
function mergeKeyframePlayers(accumulated, keyframePlayers) {
  if (!keyframePlayers) return;
  for (const [id, pos] of Object.entries(keyframePlayers)) {
    accumulated[id] = { ...pos };
  }
}

function resolveBall(ballKeyframe, players) {
  if (!ballKeyframe) return null;

  if (ballKeyframe.carrier && players[ballKeyframe.carrier]) {
    const carrier = players[ballKeyframe.carrier];
    return {
      x: carrier.x,
      y: carrier.y,
      carrier: ballKeyframe.carrier,
    };
  }

  if (ballKeyframe.x != null && ballKeyframe.y != null) {
    return {
      x: ballKeyframe.x,
      y: ballKeyframe.y,
      carrier: ballKeyframe.carrier ?? null,
    };
  }

  return null;
}

/**
 * Interpolate state at a given time within a variant's keyframes.
 * @param {{ keyframes: object[], durationMs: number }} variant
 * @param {number} timeMs
 */
export function interpolateAtTime(variant, timeMs) {
  const { keyframes } = variant;
  if (!keyframes || keyframes.length === 0) {
    return { players: {}, ball: null };
  }

  const clampedTime = Math.max(0, Math.min(timeMs, variant.durationMs));

  if (clampedTime <= keyframes[0].timeMs) {
    const state = buildInitialState(keyframes);
    return {
      players: state.players,
      ball: resolveBall(keyframes[0].ball, state.players),
    };
  }

  const lastKf = keyframes[keyframes.length - 1];
  if (clampedTime >= lastKf.timeMs) {
    const players = {};
    for (const kf of keyframes) {
      mergeKeyframePlayers(players, kf.players);
    }
    const lastBallKf = [...keyframes].reverse().find((kf) => kf.ball);
    return {
      players,
      ball: resolveBall(lastBallKf?.ball, players),
    };
  }

  let prevKf = keyframes[0];
  let nextKf = keyframes[1];

  for (let i = 0; i < keyframes.length - 1; i++) {
    if (clampedTime >= keyframes[i].timeMs && clampedTime <= keyframes[i + 1].timeMs) {
      prevKf = keyframes[i];
      nextKf = keyframes[i + 1];
      break;
    }
  }

  const segmentDuration = nextKf.timeMs - prevKf.timeMs;
  const t = segmentDuration > 0 ? (clampedTime - prevKf.timeMs) / segmentDuration : 0;

  const playersBefore = {};
  for (const kf of keyframes) {
    if (kf.timeMs > prevKf.timeMs) break;
    mergeKeyframePlayers(playersBefore, kf.players);
  }

  const players = { ...playersBefore };

  const allPlayerIds = new Set([
    ...Object.keys(playersBefore),
    ...Object.keys(prevKf.players ?? {}),
    ...Object.keys(nextKf.players ?? {}),
  ]);

  for (const id of allPlayerIds) {
    const from = prevKf.players?.[id] ?? playersBefore[id];
    const to = nextKf.players?.[id] ?? from;
    if (from && to) {
      players[id] = lerpPosition(from, to, t);
    } else if (from) {
      players[id] = { ...from };
    } else if (to) {
      players[id] = { ...to };
    }
  }

  const prevBall = resolveBall(prevKf.ball, players);
  const nextBall = resolveBall(nextKf.ball, players);

  let ball = null;
  if (prevBall?.carrier && nextBall?.carrier && prevBall.carrier === nextBall.carrier) {
    const carrierId = prevBall.carrier;
    if (players[carrierId]) {
      ball = {
        x: players[carrierId].x,
        y: players[carrierId].y,
        carrier: carrierId,
      };
    }
  } else if (prevBall && nextBall && !prevBall.carrier && !nextBall.carrier) {
    ball = lerpPosition(prevBall, nextBall, t);
  } else if (prevBall && nextBall) {
    const fromPos = prevBall.carrier && players[prevBall.carrier]
      ? players[prevBall.carrier]
      : prevBall;
    const toPos = nextBall.carrier && players[nextBall.carrier]
      ? players[nextBall.carrier]
      : nextBall;
    ball = lerpPosition(fromPos, toPos, t);
  } else {
    ball = prevBall ?? nextBall;
  }

  return { players, ball };
}

export { BALL_OFFSET };
