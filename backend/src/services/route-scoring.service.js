const CONGESTION_SCORES = {
  free_flow: 0,
  normal: 25,
  moderate: 50,
  congested: 75,
  heavy: 100,
  unknown: 50,
};


// ---------------------------------------------------------
// Congestion score
// ---------------------------------------------------------
const getCongestionScore = (level) => {
  return (
    CONGESTION_SCORES[level] ??
    CONGESTION_SCORES.unknown
  );
};


// ---------------------------------------------------------
// Travel-time penalty
//
// The fastest route receives 0.
// Slower routes receive a proportional penalty.
// Penalty is limited to the range 0-100.
// ---------------------------------------------------------
const calculateTravelTimePenalty = (
  routeDurationSeconds,
  fastestDurationSeconds
) => {
  if (
    !routeDurationSeconds ||
    !fastestDurationSeconds
  ) {
    return 100;
  }

  const ratio =
    routeDurationSeconds /
    fastestDurationSeconds;

  const penalty =
    (ratio - 1) * 100;

  return Math.max(
    0,
    Math.min(
      100,
      penalty
    )
  );
};


// ---------------------------------------------------------
// Future congestion penalty
//
// Near-future traffic is more important:
//
// +15 min = 50%
// +30 min = 30%
// +60 min = 20%
// ---------------------------------------------------------
const calculateFutureCongestionPenalty = (
  predictedCongestion
) => {
  if (!predictedCongestion) {
    return 50;
  }

  const score15 =
    getCongestionScore(
      predictedCongestion["15min"]
    );

  const score30 =
    getCongestionScore(
      predictedCongestion["30min"]
    );

  const score60 =
    getCongestionScore(
      predictedCongestion["60min"]
    );

  return (
    score15 * 0.5 +
    score30 * 0.3 +
    score60 * 0.2
  );
};


// ---------------------------------------------------------
// Incident penalty
//
// Uses:
// - event type
// - road state
// - lane type
// - lane status
// - advisory
// - distance from route
//
// IMPORTANT:
// Special events are treated separately from construction.
// A nearby special event should not automatically receive
// the same penalty as a confirmed lane closure.
// ---------------------------------------------------------
const calculateIncidentPenalty = (
  incidents = []
) => {
  if (!incidents.length) {
    return 0;
  }

  let totalPenalty = 0;

  for (const incident of incidents) {
    const type =
      String(
        incident.type || ""
      ).toLowerCase();

    const roadState =
      String(
        incident.road_state || ""
      ).toLowerCase();

    const laneType =
      String(
        incident.lane_type || ""
      ).toLowerCase();

    const laneStatus =
      String(
        incident.lane_status || ""
      ).toLowerCase();

    const advisory =
      String(
        incident.advisory || ""
      ).toLowerCase();

    const distance =
      Number(
        incident.distance_to_route_m
      );


    const isSpecialEvent =
      type.includes(
        "special_event"
      );

    const isConstruction =
      type.includes(
        "construction"
      ) ||
      type.includes(
        "roadwork"
      );


    const isFullClosure =
      roadState === "closed" ||
      roadState ===
      "all_lanes_closed" ||
      roadState ===
      "road_closed" ||
      laneType === "all lanes" ||
      advisory.includes(
        "avoid the area"
      );


    let penalty = 10;


    // -----------------------------------------------------
    // 1. SPECIAL EVENT
    // -----------------------------------------------------
    if (isSpecialEvent) {
      // Special events are contextual by default.
      penalty = 10;

      // Only confirmed major/full closures should turn
      // a special event into a critical incident.
      if (isFullClosure) {
        penalty = 100;
      }
    }


    // -----------------------------------------------------
    // 2. CONSTRUCTION / ROADWORK
    // -----------------------------------------------------
    else if (isConstruction) {
      penalty = 25;


      // Closed off-ramp
      if (
        laneType.includes(
          "off ramp"
        ) &&
        laneStatus === "closed"
      ) {
        penalty = Math.max(
          penalty,
          35
        );
      }


      // Partial lane closure
      if (
        roadState ===
        "some_lanes_closed"
      ) {
        penalty = Math.max(
          penalty,
          50
        );
      }


      // Explicit blocked lane
      if (
        laneStatus === "blocked"
      ) {
        penalty = Math.max(
          penalty,
          60
        );
      }


      // Alternating single-lane traffic
      if (
        roadState ===
        "single_lane_alternating"
      ) {
        penalty = Math.max(
          penalty,
          70
        );
      }


      // Complete closure
      if (isFullClosure) {
        penalty = 100;
      }


      // Delay advisory adds a small amount,
      // except when already at maximum severity.
      if (
        advisory.includes(
          "expect delays"
        ) &&
        penalty < 100
      ) {
        penalty = Math.min(
          100,
          penalty + 10
        );
      }
    }


    // -----------------------------------------------------
    // 3. OTHER / UNKNOWN EVENT TYPES
    // -----------------------------------------------------
    else {
      penalty = 10;

      if (
        roadState ===
        "some_lanes_closed"
      ) {
        penalty = Math.max(
          penalty,
          40
        );
      }

      if (
        roadState ===
        "single_lane_alternating"
      ) {
        penalty = Math.max(
          penalty,
          60
        );
      }

      if (isFullClosure) {
        penalty = 100;
      }
    }


    // -----------------------------------------------------
    // 4. DISTANCE ADJUSTMENT
    //
    // Closer incidents affect the route more strongly.
    // -----------------------------------------------------
    let distanceFactor = 1;

    if (
      Number.isFinite(distance)
    ) {
      if (distance > 400) {
        distanceFactor = 0.5;
      } else if (distance > 250) {
        distanceFactor = 0.7;
      } else if (distance > 100) {
        distanceFactor = 0.85;
      }
    }


    penalty *= distanceFactor;

    totalPenalty += penalty;
  }


  return Math.min(
    100,
    totalPenalty
  );
};

const hasBlockingIncident = (
  incidents = []
) => {
  return incidents.some(
    (incident) => {
      const roadState =
        String(
          incident.road_state || ""
        ).toLowerCase();

      const laneType =
        String(
          incident.lane_type || ""
        ).toLowerCase();

      const advisory =
        String(
          incident.advisory || ""
        ).toLowerCase();

      return (
        roadState === "closed" ||
        roadState ===
        "all_lanes_closed" ||
        roadState ===
        "road_closed" ||
        laneType === "all lanes" ||
        advisory.includes(
          "avoid the area"
        )
      );
    }
  );
};

// ---------------------------------------------------------
// Complete route score
//
// Lower score = better route.
//
// Weights:
// Travel time          25%
// Current congestion   15%
// Future congestion    35%
// Worst hotspot        10%
// Incidents            15%
// ---------------------------------------------------------
const calculateRouteScore = ({
  route,
  fastestDurationSeconds,
  congestionAnalysis,
  incidents = [],
}) => {
  const routeSummary =
    congestionAnalysis?.route_summary;


  const currentCongestion =
    routeSummary
      ?.current_congestion ||
    "unknown";


  const predictedCongestion =
    routeSummary
      ?.predicted_congestion ||
    {};


  const worstCongestion =
    congestionAnalysis
      ?.worst_predicted_congestion ||
    "unknown";


  const travelTimePenalty =
    calculateTravelTimePenalty(
      route.duration,
      fastestDurationSeconds
    );


  const currentCongestionPenalty =
    getCongestionScore(
      currentCongestion
    );


  const futureCongestionPenalty =
    calculateFutureCongestionPenalty(
      predictedCongestion
    );


  const hotspotPenalty =
    getCongestionScore(
      worstCongestion
    );


  const incidentPenalty =
    calculateIncidentPenalty(
      incidents
    );

  const blocked =
    hasBlockingIncident(
      incidents
    );


  const finalScore =
    travelTimePenalty * 0.25 +
    currentCongestionPenalty * 0.15 +
    futureCongestionPenalty * 0.35 +
    hotspotPenalty * 0.10 +
    incidentPenalty * 0.15;


  return {
    blocked,

    score:
      blocked
        ? null
        : Math.round(
          finalScore * 100
        ) / 100,

    components: {
      travel_time:
        Math.round(
          travelTimePenalty * 100
        ) / 100,

      current_congestion:
        Math.round(
          currentCongestionPenalty * 100
        ) / 100,

      future_congestion:
        Math.round(
          futureCongestionPenalty * 100
        ) / 100,

      hotspot:
        Math.round(
          hotspotPenalty * 100
        ) / 100,

      incidents:
        Math.round(
          incidentPenalty * 100
        ) / 100,
    },
  };
};


// ---------------------------------------------------------
// Exports
// ---------------------------------------------------------
module.exports = {
  calculateRouteScore,
  calculateTravelTimePenalty,
  calculateFutureCongestionPenalty,
  calculateIncidentPenalty,
  getCongestionScore,
  hasBlockingIncident,
};