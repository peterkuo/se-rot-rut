# LAW-SPEC: Sweden 2026 ROT & RUT Tax Deductions (30% / 50%; SEK 50k ROT & SEK 75k Combined Cap) (`se-rot-rut`)

## 1. Metadata & Effective Window
- **App Slug**: `se-rot-rut`
- **Jurisdiction**: Sweden (SE — Skatteverket)
- **Statute / Scheme**: Inkomstskattelagen Kap. 67 (2026 Permanent Rules — ROT 30% of Labor Cost Up to SEK 50,000/Person/Yr; RUT 50% of Labor Cost; Combined ROT + RUT Ceiling SEK 75,000/Person/Yr; Materials Excluded)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: SEK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Skatteverket (Swedish Tax Agency) | Rot- och rutavdrag — Så fungerar avdragen (ROT 30 % max 50 000 kr; RUT 50 %; Gemensamt tak 75 000 kr per person och år; endast arbetskostnad) | https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete.4.2e56d4ba1202f95012080002966.html |
| S2 | Skatteverket (Swedish Tax Agency) | Hur mycket rot- och rutavdrag får jag göra? (75 000 kr gemensamt tak, varav högst 50 000 kr ROT) | https://www.skatteverket.se/privat/fastigheterochbostad/rotarbeteochrutarbete/safungerarrotochrutavdraget.4.d5e04db14b6fef2c866097.html |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `rotLaborCostSek` | number | `>= 0` | `100000` | Eligible ROT labor cost incl. moms (materials & travel excluded). |
| `rutLaborCostSek` | number | `>= 0` | `40000` | Eligible RUT labor cost incl. moms (materials & equipment excluded). |
| `eligibleAdults` | integer | `1..2` | `1` | Number of qualifying adult co-owners / household members (`1` or `2`; caps scale linearly per person). |

### 3.2 Core Statutory Constants (2026, Per Eligible Person, S1, S2)
1. **ROT Rate & Sub-Cap**: **`30%`** of labor cost, capped at **`SEK 50,000 / person / year`** (max eligible labor = `SEK 166,667`).
2. **RUT Rate**: **`50%`** of labor cost.
3. **Combined ROT + RUT Cap**: **`SEK 75,000 / person / year`** (so maxing `SEK 50,000` ROT leaves `SEK 25,000` RUT room; `0` ROT allows up to `SEK 75,000` RUT).

### 3.3 Exact Calculation Algorithm
```text
rotCap = 50000 * eligibleAdults
combinedCap = 75000 * eligibleAdults
rotDedSek = round2(min(rotLaborCostSek * 0.30, rotCap))
remainingCap = max(0, combinedCap - rotDedSek)
rutDedSek = round2(min(rutLaborCostSek * 0.50, remainingCap))
totalDedSek = round2(rotDedSek + rutDedSek)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (1 person, ROT labor SEK 100,000, RUT SEK 0 -> 30% = SEK 30,000)**: `eligibleAdults=1, rotLaborCostSek=100000, rutLaborCostSek=0, rotDedSek=30000, totalDedSek=30000` (S1).
2. **Case 2 (1 person, ROT labor SEK 200,000 -> raw SEK 60,000 capped at SEK 50,000)**: `eligibleAdults=1, rotLaborCostSek=200000, rutLaborCostSek=0, rotDedSek=50000, totalDedSek=50000` (S1, S2).
3. **Case 3 (1 person, ROT SEK 0, RUT labor SEK 160,000 -> raw SEK 80,000 capped at SEK 75,000)**: `eligibleAdults=1, rotLaborCostSek=0, rutLaborCostSek=160000, rutDedSek=75000, totalDedSek=75000` (S2).
4. **Case 4 (1 person, ROT labor SEK 200,000 [50k cap] + RUT labor SEK 80,000 [40k raw -> capped at remaining 25k] -> total SEK 75,000)**: `eligibleAdults=1, rotLaborCostSek=200000, rutLaborCostSek=80000, rotDedSek=50000, rutDedSek=25000, totalDedSek=75000` (S2).
5. **Case 5 (2 co-owners, ROT labor SEK 300,000 -> 30% = SEK 90,000 <= SEK 100,000 cap -> SEK 90,000)**: `eligibleAdults=2, rotLaborCostSek=300000, rutLaborCostSek=0, rotDedSek=90000, totalDedSek=90000` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Sweden 2026 ROT (30% max SEK 50,000) and RUT (50%, combined cap SEK 75,000/person) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B14 SE | `verified-enacted-in-force` | MATCH (LOW): calc.js calculateRotRut (2026 30% ROT max 50k, 50% RUT, 75k combined cap per person) matches all 5 spot checks. | S1, S2 |
