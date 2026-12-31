import worldCodes from "./worldCodes.json" with { type: "json" };
export const nationalTeams = new Set([
  ...worldCodes,
  ..."ALB AND ARM AUT AZE BEL BIH BLR BUL CRO CYP CZE DEN ENG ESP EST FIN FRA FRO GEO GER GIB GRE HUN IRL ISL ISR ITA KAZ KOS LIE LTU LUX LVA MDA MKD MLT MNE NED NIR NOR POL POR ROU SCO SMR SRB SUI SVK SVN SWE TUR UKR WAL".split(
    " ",
  ),
]);
