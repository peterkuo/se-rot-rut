'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "se-rot-rut",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "SE",
    "jurisdiction": "SE-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Skatteverket",
    "officialUrl": "https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete.4.2e56d4ba1202f95012080002966.html",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Stockholm",
    "sources": [
      "Skatteverket: Rot- och rutavdrag — Sa fungerar avdragen (ROT 30% max 50,000 kr; RUT 50%; combined 75,000 kr/person/yr; labor only)",
      "Skatteverket: Hur mycket rot- och rutavdrag far jag gora? (75,000 kr combined, max 50,000 kr ROT)",
      "Inkomstskattelagen Kap. 67 (2025 temporary 50% ROT window 2025-05-12 to 2025-12-31; 2026 permanent 30% ROT)"
    ],
    "exclusions": [
      "Materials, machines, travel and other non-labor costs are excluded from ROT/RUT deductions.",
      "Final tax reduction requires sufficient Swedish tax liability and remaining annual cap on payment date."
    ],
    "assumptions": [
      "2-applicant mode assumes co-owners share the entered prior-year used totals and split the deduction in integer ore (remainder to applicant 2).",
      "VAT conversion assumes standard 25% Swedish moms."
    ]
  },
  "ruleSets": [
    {
      "id": "se-2025-std",
      "from": "2025-01-01",
      "toExclusive": "2025-05-12",
      "paramsRef": "se2026"
    },
    {
      "id": "se-2025-temp50",
      "from": "2025-05-12",
      "toExclusive": "2026-01-01",
      "paramsRef": "se2025temp"
    },
    {
      "id": "se-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "se2026"
    }
  ],
  "format": {
    "currency": "SEK",
    "moneyDigits": 2,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "type",
      "type": "enum",
      "options": [
        "rot",
        "rut"
      ],
      "default": "rot",
      "privacy": "public",
      "required": true
    },
    {
      "id": "persons",
      "type": "enum",
      "options": [
        "1",
        "2"
      ],
      "default": "1",
      "privacy": "public",
      "required": true
    },
    {
      "id": "vatMode",
      "type": "enum",
      "options": [
        "incl",
        "excl"
      ],
      "default": "incl",
      "privacy": "public",
      "required": true
    },
    {
      "id": "tempRot50",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "labourSek",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "40000",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "materialSek",
      "type": "money",
      "min": "0",
      "max": "1000000000",
      "default": "10000",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "priorRotSek",
      "type": "money",
      "min": "0",
      "max": "20000000",
      "default": "0",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "priorRutSek",
      "type": "money",
      "min": "0",
      "max": "20000000",
      "default": "0",
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "rot-sample-40k-10k",
      "kind": "synthetic",
      "values": {
        "type": "rot",
        "persons": "1",
        "vatMode": "incl",
        "tempRot50": false,
        "labourSek": "40000",
        "materialSek": "10000",
        "priorRotSek": "0",
        "priorRutSek": "0"
      }
    },
    {
      "id": "rut-capped-160k",
      "kind": "synthetic",
      "values": {
        "type": "rut",
        "persons": "1",
        "vatMode": "incl",
        "tempRot50": false,
        "labourSek": "160000",
        "materialSek": "0",
        "priorRotSek": "0",
        "priorRutSek": "0"
      }
    }
  ],
  "params": {
    "se2026": {
      "rotRatePct": "30",
      "rotRateTempPct": "50",
      "rutRatePct": "50",
      "rotCapOre": "5000000",
      "combinedCapOre": "7500000",
      "vatRatePct": "25",
      "vatDiv": "125",
      "isTemp50Window": false
    },
    "se2025temp": {
      "rotRatePct": "30",
      "rotRateTempPct": "50",
      "rutRatePct": "50",
      "rotCapOre": "5000000",
      "combinedCapOre": "7500000",
      "vatRatePct": "25",
      "vatDiv": "125",
      "isTemp50Window": true
    }
  },
  "nodes": [
    {
      "id": "isRut",
      "op": "logic.eq",
      "args": [
        "$in.type",
        {
          "literal": "rut"
        }
      ]
    },
    {
      "id": "isTwoPersons",
      "op": "logic.eq",
      "args": [
        "$in.persons",
        {
          "literal": "2"
        }
      ]
    },
    {
      "id": "isVatExcl",
      "op": "logic.eq",
      "args": [
        "$in.vatMode",
        {
          "literal": "excl"
        }
      ]
    },
    {
      "id": "personCount",
      "op": "logic.if",
      "args": [
        "$n.isTwoPersons",
        {
          "int": "2"
        },
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "labourPreFromIncl",
      "op": "math.mulDivRound",
      "args": [
        "$in.labourSek",
        {
          "int": "100"
        },
        "$p.vatDiv"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "labourVatFromIncl",
      "op": "math.sub",
      "args": [
        "$in.labourSek",
        "$n.labourPreFromIncl"
      ]
    },
    {
      "id": "labourVatFromExcl",
      "op": "math.mulDivRound",
      "args": [
        "$in.labourSek",
        "$p.vatRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "labourInclFromExcl",
      "op": "math.add",
      "args": [
        "$in.labourSek",
        "$n.labourVatFromExcl"
      ]
    },
    {
      "id": "labourExclOre",
      "op": "logic.if",
      "args": [
        "$n.isVatExcl",
        "$in.labourSek",
        "$n.labourPreFromIncl"
      ]
    },
    {
      "id": "labourVatOre",
      "op": "logic.if",
      "args": [
        "$n.isVatExcl",
        "$n.labourVatFromExcl",
        "$n.labourVatFromIncl"
      ]
    },
    {
      "id": "labourInclOre",
      "op": "logic.if",
      "args": [
        "$n.isVatExcl",
        "$n.labourInclFromExcl",
        "$in.labourSek"
      ]
    },
    {
      "id": "materialPreFromIncl",
      "op": "math.mulDivRound",
      "args": [
        "$in.materialSek",
        {
          "int": "100"
        },
        "$p.vatDiv"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "materialVatFromIncl",
      "op": "math.sub",
      "args": [
        "$in.materialSek",
        "$n.materialPreFromIncl"
      ]
    },
    {
      "id": "materialVatFromExcl",
      "op": "math.mulDivRound",
      "args": [
        "$in.materialSek",
        "$p.vatRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "materialInclFromExcl",
      "op": "math.add",
      "args": [
        "$in.materialSek",
        "$n.materialVatFromExcl"
      ]
    },
    {
      "id": "materialExclOre",
      "op": "logic.if",
      "args": [
        "$n.isVatExcl",
        "$in.materialSek",
        "$n.materialPreFromIncl"
      ]
    },
    {
      "id": "materialVatOre",
      "op": "logic.if",
      "args": [
        "$n.isVatExcl",
        "$n.materialVatFromExcl",
        "$n.materialVatFromIncl"
      ]
    },
    {
      "id": "materialInclOre",
      "op": "logic.if",
      "args": [
        "$n.isVatExcl",
        "$n.materialInclFromExcl",
        "$in.materialSek"
      ]
    },
    {
      "id": "grossExclVatOre",
      "op": "math.add",
      "args": [
        "$n.labourExclOre",
        "$n.materialExclOre"
      ]
    },
    {
      "id": "totalVatOre",
      "op": "math.add",
      "args": [
        "$n.labourVatOre",
        "$n.materialVatOre"
      ]
    },
    {
      "id": "grossTotalOre",
      "op": "math.add",
      "args": [
        "$n.labourInclOre",
        "$n.materialInclOre"
      ]
    },
    {
      "id": "rotEffectiveRatePct",
      "op": "logic.if",
      "args": [
        "$in.tempRot50",
        "$p.rotRateTempPct",
        "$p.rotRatePct"
      ]
    },
    {
      "id": "ratePct",
      "op": "logic.if",
      "args": [
        "$n.isRut",
        "$p.rutRatePct",
        "$n.rotEffectiveRatePct"
      ]
    },
    {
      "id": "rawDeductionOre",
      "op": "math.mulDivRound",
      "args": [
        "$n.labourInclOre",
        "$n.ratePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "maxRotCapOre",
      "op": "math.mul",
      "args": [
        "$n.personCount",
        "$p.rotCapOre"
      ]
    },
    {
      "id": "maxCombinedCapOre",
      "op": "math.mul",
      "args": [
        "$n.personCount",
        "$p.combinedCapOre"
      ]
    },
    {
      "id": "priorCombinedOre",
      "op": "math.add",
      "args": [
        "$in.priorRotSek",
        "$in.priorRutSek"
      ]
    },
    {
      "id": "remCombinedBeforeRaw",
      "op": "math.sub",
      "args": [
        "$n.maxCombinedCapOre",
        "$n.priorCombinedOre"
      ]
    },
    {
      "id": "remainingCombinedBeforeOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.remCombinedBeforeRaw"
      ]
    },
    {
      "id": "remRotBeforeRaw",
      "op": "math.sub",
      "args": [
        "$n.maxRotCapOre",
        "$in.priorRotSek"
      ]
    },
    {
      "id": "remainingRotBeforeOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.remRotBeforeRaw"
      ]
    },
    {
      "id": "rotAvailableCapOre",
      "op": "math.min",
      "args": [
        "$n.remainingCombinedBeforeOre",
        "$n.remainingRotBeforeOre"
      ]
    },
    {
      "id": "availableCapOre",
      "op": "logic.if",
      "args": [
        "$n.isRut",
        "$n.remainingCombinedBeforeOre",
        "$n.rotAvailableCapOre"
      ]
    },
    {
      "id": "deductionOre",
      "op": "math.min",
      "args": [
        "$n.rawDeductionOre",
        "$n.availableCapOre"
      ]
    },
    {
      "id": "customerPaysOre",
      "op": "math.sub",
      "args": [
        "$n.grossTotalOre",
        "$n.deductionOre"
      ]
    },
    {
      "id": "capLimited",
      "op": "logic.gt",
      "args": [
        "$n.rawDeductionOre",
        "$n.availableCapOre"
      ]
    },
    {
      "id": "capShortfallOre",
      "op": "math.sub",
      "args": [
        "$n.rawDeductionOre",
        "$n.deductionOre"
      ]
    },
    {
      "id": "hitRot",
      "op": "logic.lt",
      "args": [
        "$n.remainingRotBeforeOre",
        "$n.rawDeductionOre"
      ]
    },
    {
      "id": "hitCombined",
      "op": "logic.lt",
      "args": [
        "$n.remainingCombinedBeforeOre",
        "$n.rawDeductionOre"
      ]
    },
    {
      "id": "bothHit",
      "op": "logic.and",
      "args": [
        "$n.hitRot",
        "$n.hitCombined"
      ]
    },
    {
      "id": "rotTighterOrEq",
      "op": "logic.lte",
      "args": [
        "$n.remainingRotBeforeOre",
        "$n.remainingCombinedBeforeOre"
      ]
    },
    {
      "id": "bothHitReason",
      "op": "logic.if",
      "args": [
        "$n.rotTighterOrEq",
        {
          "literal": "rot_subcap"
        },
        {
          "literal": "combined_cap"
        }
      ]
    },
    {
      "id": "singleHitReason",
      "op": "logic.if",
      "args": [
        "$n.hitRot",
        {
          "literal": "rot_subcap"
        },
        {
          "literal": "combined_cap"
        }
      ]
    },
    {
      "id": "rotLimitReason",
      "op": "logic.if",
      "args": [
        "$n.bothHit",
        "$n.bothHitReason",
        "$n.singleHitReason"
      ]
    },
    {
      "id": "activeLimitReason",
      "op": "logic.if",
      "args": [
        "$n.isRut",
        {
          "literal": "combined_cap"
        },
        "$n.rotLimitReason"
      ]
    },
    {
      "id": "limitReason",
      "op": "logic.if",
      "args": [
        "$n.capLimited",
        "$n.activeLimitReason",
        {
          "literal": "none"
        }
      ]
    },
    {
      "id": "rotAddOre",
      "op": "logic.if",
      "args": [
        "$n.isRut",
        {
          "int": "0"
        },
        "$n.deductionOre"
      ]
    },
    {
      "id": "rutAddOre",
      "op": "logic.if",
      "args": [
        "$n.isRut",
        "$n.deductionOre",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "afterRotUsedOre",
      "op": "math.add",
      "args": [
        "$in.priorRotSek",
        "$n.rotAddOre"
      ]
    },
    {
      "id": "afterRutUsedOre",
      "op": "math.add",
      "args": [
        "$in.priorRutSek",
        "$n.rutAddOre"
      ]
    },
    {
      "id": "afterCombinedUsedOre",
      "op": "math.add",
      "args": [
        "$n.afterRotUsedOre",
        "$n.afterRutUsedOre"
      ]
    },
    {
      "id": "remCombinedAfterRaw",
      "op": "math.sub",
      "args": [
        "$n.maxCombinedCapOre",
        "$n.afterCombinedUsedOre"
      ]
    },
    {
      "id": "remainingCombinedAfterOre",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.remCombinedAfterRaw"
      ]
    },
    {
      "id": "remRotAfterRaw",
      "op": "math.sub",
      "args": [
        "$n.maxRotCapOre",
        "$n.afterRotUsedOre"
      ]
    },
    {
      "id": "remainingRotAfterRaw",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.remRotAfterRaw"
      ]
    },
    {
      "id": "remainingRotAfterOre",
      "op": "math.min",
      "args": [
        "$n.remainingRotAfterRaw",
        "$n.remainingCombinedAfterOre"
      ]
    },
    {
      "id": "p1ShareIfTwo",
      "op": "math.divRound",
      "args": [
        "$n.deductionOre",
        {
          "int": "2"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "p1ShareOre",
      "op": "logic.if",
      "args": [
        "$n.isTwoPersons",
        "$n.p1ShareIfTwo",
        "$n.deductionOre"
      ]
    },
    {
      "id": "p2ShareIfTwo",
      "op": "math.sub",
      "args": [
        "$n.deductionOre",
        "$n.p1ShareIfTwo"
      ]
    },
    {
      "id": "p2ShareOre",
      "op": "logic.if",
      "args": [
        "$n.isTwoPersons",
        "$n.p2ShareIfTwo",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isTemp50Window",
      "op": "const",
      "value": "$p.isTemp50Window"
    }
  ],
  "outputs": [
    {
      "id": "ratePct",
      "ref": "$n.ratePct",
      "type": "integer"
    },
    {
      "id": "labourExclOre",
      "ref": "$n.labourExclOre",
      "type": "money"
    },
    {
      "id": "labourVatOre",
      "ref": "$n.labourVatOre",
      "type": "money"
    },
    {
      "id": "labourInclOre",
      "ref": "$n.labourInclOre",
      "type": "money"
    },
    {
      "id": "materialExclOre",
      "ref": "$n.materialExclOre",
      "type": "money"
    },
    {
      "id": "materialVatOre",
      "ref": "$n.materialVatOre",
      "type": "money"
    },
    {
      "id": "materialInclOre",
      "ref": "$n.materialInclOre",
      "type": "money"
    },
    {
      "id": "grossExclVatOre",
      "ref": "$n.grossExclVatOre",
      "type": "money"
    },
    {
      "id": "totalVatOre",
      "ref": "$n.totalVatOre",
      "type": "money"
    },
    {
      "id": "grossTotalOre",
      "ref": "$n.grossTotalOre",
      "type": "money"
    },
    {
      "id": "rawDeductionOre",
      "ref": "$n.rawDeductionOre",
      "type": "money"
    },
    {
      "id": "deductionOre",
      "ref": "$n.deductionOre",
      "type": "money"
    },
    {
      "id": "customerPaysOre",
      "ref": "$n.customerPaysOre",
      "type": "money"
    },
    {
      "id": "capLimited",
      "ref": "$n.capLimited",
      "type": "boolean"
    },
    {
      "id": "capShortfallOre",
      "ref": "$n.capShortfallOre",
      "type": "money"
    },
    {
      "id": "limitReason",
      "ref": "$n.limitReason",
      "type": "string"
    },
    {
      "id": "maxRotCapOre",
      "ref": "$n.maxRotCapOre",
      "type": "money"
    },
    {
      "id": "maxCombinedCapOre",
      "ref": "$n.maxCombinedCapOre",
      "type": "money"
    },
    {
      "id": "priorRotOre",
      "ref": "$in.priorRotSek",
      "type": "money"
    },
    {
      "id": "priorRutOre",
      "ref": "$in.priorRutSek",
      "type": "money"
    },
    {
      "id": "priorCombinedOre",
      "ref": "$n.priorCombinedOre",
      "type": "money"
    },
    {
      "id": "remainingCombinedBeforeOre",
      "ref": "$n.remainingCombinedBeforeOre",
      "type": "money"
    },
    {
      "id": "remainingRotBeforeOre",
      "ref": "$n.remainingRotBeforeOre",
      "type": "money"
    },
    {
      "id": "afterRotUsedOre",
      "ref": "$n.afterRotUsedOre",
      "type": "money"
    },
    {
      "id": "afterRutUsedOre",
      "ref": "$n.afterRutUsedOre",
      "type": "money"
    },
    {
      "id": "afterCombinedUsedOre",
      "ref": "$n.afterCombinedUsedOre",
      "type": "money"
    },
    {
      "id": "remainingCombinedAfterOre",
      "ref": "$n.remainingCombinedAfterOre",
      "type": "money"
    },
    {
      "id": "remainingRotAfterOre",
      "ref": "$n.remainingRotAfterOre",
      "type": "money"
    },
    {
      "id": "p1ShareOre",
      "ref": "$n.p1ShareOre",
      "type": "money"
    },
    {
      "id": "p2ShareOre",
      "ref": "$n.p2ShareOre",
      "type": "money"
    },
    {
      "id": "isTemp50Window",
      "ref": "$n.isTemp50Window",
      "type": "boolean"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "customerPaysOre",
          "deductionOre"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SE-LAW-CASE1-ROT-100K",
      "SE-LAW-CASE2-ROT-200K-CAP",
      "SE-LAW-CASE3-RUT-160K-CAP",
      "SE-LAW-CASE4-RUT-AFTER-MAX-ROT",
      "SE-LAW-CASE5-TWO-PERSONS-ROT-300K",
      "SE-APP-SAMPLE-40K-10K",
      "SE-APP-TEMP-2025-50PCT",
      "SE-APP-EXCL-VAT-40K-8K",
      "SE-APP-TWO-PERSONS-ODD-ORE",
      "SE-APP-ROT-COMBINED-CAP",
      "SE-APP-RUT-ZERO-LABOUR-MAT",
      "SE-APP-CAP-TIE-ROT-SUBCAP"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
