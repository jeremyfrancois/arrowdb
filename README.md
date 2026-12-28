## Welcome to Arrow DB

I'm trying to reference all Carbon arrows on the market, so it is simple to find arrows with specific characteristics (spine, inner diameter, outer diameter, ...)

## Arrow finder

`finder.html` recommends shafts for a given set-up (recurve with standard, competition or super-recurve limbs, longbow with standard or carbon limbs, or compound).
The dynamic spine model lives in `js/spine.js`: it is an original model based on published research on arrow dynamics
(Klopsteg 1943, Pekalski 1990, Kooi & Sparenberg 1997, Park 2013, Williams 2025) and calibrated against manufacturers' selection charts.
The "How does it work?" section of the page explains it in detail. Results are a starting point and should be confirmed by tuning.

For recurves and longbows the model also includes the empirical corrections of Stu Miller's *Dynamic Spine Calculator*
spreadsheet (string strands, strike plate position, shaft diameter, total arrow weight). `js/stumiller.js` is an exact port of
that spreadsheet (checked against it, recalculated by LibreOffice, on 200 random set-ups); the coefficients of the merged model
are fitted on Stu Miller's results, on Easton's recurve target chart and on arrows that tune well.

The interface is available in English and French (`js/common.js` holds the shared strings).
