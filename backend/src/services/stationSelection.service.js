const selectRepresentativeStations = (
  stations,
  maxStations = 10
) => {
  if (!Array.isArray(stations) || stations.length === 0) {
    return [];
  }

  /*
   * If we already have only a small number of stations,
   * just return them in route order.
   */
  if (stations.length <= maxStations) {
    return [...stations].sort(
      (a, b) => a.route_fraction - b.route_fraction
    );
  }

  const selected = [];

  /*
   * Divide the whole route into equal sections.
   *
   * Example with 10 sections:
   *
   * 0.0 - 0.1
   * 0.1 - 0.2
   * ...
   * 0.9 - 1.0
   *
   * Then choose the best station inside each section.
   */
  for (let i = 0; i < maxStations; i++) {
    const sectionStart = i / maxStations;
    const sectionEnd = (i + 1) / maxStations;

    const sectionCenter =
      (sectionStart + sectionEnd) / 2;

    const stationsInSection = stations.filter(
      (station) => {
        const fraction =
          Number(station.route_fraction);

        if (i === maxStations - 1) {
          return (
            fraction >= sectionStart &&
            fraction <= sectionEnd
          );
        }

        return (
          fraction >= sectionStart &&
          fraction < sectionEnd
        );
      }
    );

    /*
     * It is completely okay if a section contains
     * no PeMS station.
     */
    if (stationsInSection.length === 0) {
      continue;
    }

    /*
     * Prefer the station closest to the center
     * of this route section.
     *
     * If two stations are similarly positioned,
     * prefer the one physically closer to the route.
     */
    stationsInSection.sort((a, b) => {
      const aFractionDifference = Math.abs(
        Number(a.route_fraction) - sectionCenter
      );

      const bFractionDifference = Math.abs(
        Number(b.route_fraction) - sectionCenter
      );

      if (
        aFractionDifference !==
        bFractionDifference
      ) {
        return (
          aFractionDifference -
          bFractionDifference
        );
      }

      return (
        Number(a.distance_meters) -
        Number(b.distance_meters)
      );
    });

    selected.push(stationsInSection[0]);
  }

  return selected.sort(
    (a, b) =>
      Number(a.route_fraction) -
      Number(b.route_fraction)
  );
};

module.exports = {
  selectRepresentativeStations,
};