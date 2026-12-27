## Welcome to Arrow DB

I'm trying to reference all Carbon arrows on the market, so it is simple to find arrows with specific characteristics (spine, inner diameter, outer diameter, ...)

## Arrow finder

`finder.html` recommends shafts for a given set-up (recurve with standard, competition or super-recurve limbs, longbow with standard or carbon limbs, or compound).
The dynamic spine model lives in `js/spine.js`: it is an original model based on published research on arrow dynamics
(Klopsteg 1943, Pekalski 1990, Kooi & Sparenberg 1997, Park 2013, Williams 2025) and calibrated against manufacturers' selection charts.
The "How does it work?" section of the page explains it in detail. Results are a starting point and should be confirmed by tuning.

For longbows and recurves, the finder can also use the formulas of Stu Miller's *Dynamic Spine Calculator*
spreadsheet (rev. 12/25/10-V2), ported in `js/stumiller.js` with the workbook's cell references.
The port was checked against the spreadsheet recalculated by LibreOffice on 200 random set-ups (identical results to within 1e-12).

The interface is available in English and French (`js/common.js` holds the shared strings).
