// Opaque, non-descriptive route paths so URLs do not expose page purpose
export const ROUTE_PATHS = {
  AUTH: '/s/0x9a4f',
  MASTERS: '/s/0x2k7m',
  OVERVIEW: '/s/0x4v3n',
  ROUTE_PLAN: '/s/0x5r9q',
  STEP_ONE: '/s/0x1t2w',
  STEP_TWO: '/s/0x8c3y',
  STEP_THREE: '/s/0x6m4z',
  STEP_FOUR: '/s/0x3e6b',
};

export function buildRoutePlanUrl(recordId) {
  return recordId
    ? `${ROUTE_PATHS.ROUTE_PLAN}/${encodeURIComponent(recordId)}`
    : ROUTE_PATHS.ROUTE_PLAN;
}

export function buildStepOneUrl(recordId) {
  return recordId
    ? `${ROUTE_PATHS.STEP_ONE}/${encodeURIComponent(recordId)}`
    : ROUTE_PATHS.STEP_ONE;
}

export function buildStepTwoUrl(recordId, collectionId) {
  if (!recordId) return ROUTE_PATHS.STEP_TWO;
  if (collectionId) {
    return `${ROUTE_PATHS.STEP_TWO}/${encodeURIComponent(recordId)}/${encodeURIComponent(collectionId)}`;
  }
  return `${ROUTE_PATHS.STEP_TWO}/${encodeURIComponent(recordId)}`;
}

export function buildStepThreeUrl(recordId, collectionId) {
  if (recordId && collectionId) {
    return `${ROUTE_PATHS.STEP_THREE}/${encodeURIComponent(recordId)}/${encodeURIComponent(collectionId)}`;
  }
  if (recordId) {
    return buildStepTwoUrl(recordId);
  }
  return ROUTE_PATHS.STEP_ONE;
}

export function buildStepFourUrl(recordId) {
  return recordId
    ? `${ROUTE_PATHS.STEP_FOUR}/${encodeURIComponent(recordId)}`
    : ROUTE_PATHS.STEP_FOUR;
}
