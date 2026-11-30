'use strict';
/* Daten für den Prototyp „Raumreservierung HTW Berlin“.
   Raumliste: echt, aus dem LSF der HTW Berlin (Raumpläne › Auswahl Raum, Stand 30.11.2026).
   Personen, Lehrbelegungen, Reservierungen und Berechtigungen: Beispieldaten.
   Alles liegt nur im Browser. Nach dem Neuladen beginnt die Demo von vorn. */

/* ---------- Datums-Hilfsfunktionen (auch von app.js genutzt) ---------- */
function pad(n) { return String(n).padStart(2, '0'); }
function datumKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function keyZuDatum(key) { const [j, m, t] = key.split('-').map(Number); return new Date(j, m - 1, t); }
function plusTage(key, n) { const d = keyZuDatum(key); d.setDate(d.getDate() + n); return datumKey(d); }
/** Zeitpunkt (ms) aus Datum-Key und Minuten seit Mitternacht */
function zeitpunkt(key, minuten) { return keyZuDatum(key).getTime() + minuten * 60000; }

/* ---------- Fachliche Regeln (docs/product-prototype/01-konzept.md, 03-htw-anpassung.md) ---------- */
const REGELN = {
  minDauer: 30,          // R3
  maxDauer: 240,         // R3
  maxTageVoraus: 14,     // R4
  maxAktiv: 2,           // R5
  checkinMinuten: 15,    // R6
  tagBeginn: 8 * 60,
  tagEnde: 20 * 60,
  raster: 30,
  kennung: /^s0\d{6}$/   // R9
};

const STANDORTE = {
  TA: 'Campus Treskowallee',
  WH: 'Campus Wilhelminenhof',
  TGS: 'Standort TGS',
  EGZ: 'Standort EGZ'
};

/* ---------- Räume aus dem LSF: LSF-ID | Gebäude | Raum | Raumart ---------- */
const LSF_RAEUME = `
4273|EGZ|EGZ 122|Besprechungsraum
1522|TA Gebäude A|TA Gebäude A 002|Seminarraum
1523|TA Gebäude A|TA Gebäude A 003|Seminarraum
1533|TA Gebäude A|TA Gebäude A 013|Medienunt.Unterrichtsr.
1535|TA Gebäude A|TA Gebäude A 015|Seminarraum
1536|TA Gebäude A|TA Gebäude A 016|Seminarraum
1537|TA Gebäude A|TA Gebäude A 017|Seminarraum
1538|TA Gebäude A|TA Gebäude A 018|Seminarraum
1541|TA Gebäude A|TA Gebäude A 021|Seminarraum
1542|TA Gebäude A|TA Gebäude A 022|Seminarraum
1609|TA Gebäude A|TA Gebäude A 024|Seminarraum
1610|TA Gebäude A|TA Gebäude A 025|Seminarraum
1611|TA Gebäude A|TA Gebäude A 026|Seminarraum
1612|TA Gebäude A|TA Gebäude A 027|Seminarraum
1614|TA Gebäude A|TA Gebäude A 028|Seminarraum
1613|TA Gebäude A|TA Gebäude A 029|Seminarraum
1547|TA Gebäude A|TA Gebäude A 103|Seminarraum
4263|TA Gebäude A|TA Gebäude A 114|Mehrzweckunterrichtsraum
1560|TA Gebäude A|TA Gebäude A 116|Medienunt.Unterrichtsr.
1562|TA Gebäude A|TA Gebäude A 118|Seminarraum
1563|TA Gebäude A|TA Gebäude A 119|Seminarraum
1565|TA Gebäude A|TA Gebäude A 122|Seminarraum
1566|TA Gebäude A|TA Gebäude A 123|Seminarraum
1567|TA Gebäude A|TA Gebäude A 124|Medienunt.Unterrichtsr.
1568|TA Gebäude A|TA Gebäude A 125|Medienunt.Unterrichtsr.
1600|TA Gebäude A|TA Gebäude A 127|Seminarraum
1601|TA Gebäude A|TA Gebäude A 128|Seminarraum
1602|TA Gebäude A|TA Gebäude A 130|Seminarraum
1603|TA Gebäude A|TA Gebäude A 132|Seminarraum
1604|TA Gebäude A|TA Gebäude A 134|Seminarraum
1699|TA Gebäude A|TA Gebäude A 142|Medienunt.Unterrichtsr.
1700|TA Gebäude A|TA Gebäude A 143|Medienunt.Unterrichtsr.
1703|TA Gebäude A|TA Gebäude A 146|Seminarraum
1704|TA Gebäude A|TA Gebäude A 147|Seminarraum
1706|TA Gebäude A|TA Gebäude A 149|Seminarraum
1707|TA Gebäude A|TA Gebäude A 150|Seminarraum
1576|TA Gebäude A|TA Gebäude A 205|Seminarraum
3903|TA Gebäude A|TA Gebäude A 208|Hör-/Lehrsaal ans.Ex.bühn
1580|TA Gebäude A|TA Gebäude A 209|Medienunt.Unterrichtsr.
1582|TA Gebäude A|TA Gebäude A 210|Medienunt.Unterrichtsr.
1585|TA Gebäude A|TA Gebäude A 214|Medienunt.Unterrichtsr.
7070|TA Gebäude A|TA Gebäude A 216|Medienunt.Unterrichtsr.
7090|TA Gebäude A|TA Gebäude A 216b|Medienunt.Unterrichtsr.
1590|TA Gebäude A|TA Gebäude A 218|Seminarraum
1591|TA Gebäude A|TA Gebäude A 219|Seminarraum
1592|TA Gebäude A|TA Gebäude A 220|Seminarraum
1593|TA Gebäude A|TA Gebäude A 221|Seminarraum
1594|TA Gebäude A|TA Gebäude A 222|Seminarraum
1595|TA Gebäude A|TA Gebäude A 223|Seminarraum
1646|TA Gebäude A|TA Gebäude A 236|Medienunt.Unterrichtsr.
1687|TA Gebäude A|TA Gebäude A 238|Hör-/Lehrsaal ansteigend
1648|TA Gebäude A|TA Gebäude A 239|Seminarraum
3232|TA Gebäude A|TA Gebäude A 240|Medienunt.Unterrichtsr.
6478|TA Gebäude C|TA Gebäude C 207|Besprechungsraum
1122|TA Gebäude C|TA Gebäude C 212|Seminarraum
6791|TA Gebäude C|TA Gebäude C 218|Seminarraum
6149|TA Gebäude C|TA Gebäude C 307|Besprechungsraum
4272|TA Gebäude C|TA Gebäude C 429|Besprechungsraum
1302|TA Gebäude C|TA Gebäude C 707|Medienunt.Unterrichtsr.
3787|TA Gebäude C|TA Gebäude C 729|Medienunt.Unterrichtsr.
4220|TA Gebäude C|TA Gebäude C 829|Besprechungsraum
4241|TA Gebäude D|TA Gebäude D 105|Versammlungsraum
5861|TGS Haus 1a/b|TGS Haus 1a/b 121|Seminarraum
6006|TGS Haus 1a/b|TGS Haus 1a/b 122|Seminarraum
6995|TGS Haus 1a/b|TGS Haus 1a/b 128|Seminarraum
6007|TGS Haus 1a/b|TGS Haus 1a/b 129|Seminarraum
7095|TGS Haus 1a/b|TGS Haus 1a/b 201|Phys.,elektrotech.Labor
7096|TGS Haus 1a/b|TGS Haus 1a/b 202|Seminarraum
6806|TGS Haus 1a/b|TGS Haus 1a/b 208|Mehrzweckunterrichtsraum
6904|TGS Haus 1a/b|TGS Haus 1a/b 214|Seminarraum
6008|TGS Haus 1a/b|TGS Haus 1a/b 224|Seminarraum
6009|TGS Haus 1a/b|TGS Haus 1a/b 228|Seminarraum
6813|TGS Haus 1a/b|TGS Haus 1a/b 301|Phys.,elektrotech.Labor
6812|TGS Haus 1a/b|TGS Haus 1a/b 303|Seminarraum
7094|TGS Haus 1a/b|TGS Haus 1a/b 311|Seminarraum
6878|TGS Haus 1a/b|TGS Haus 1a/b 316|Seminarraum
6010|TGS Haus 1a/b|TGS Haus 1a/b 323|Seminarraum
6302|TGS Haus 1a/b|TGS Haus 1a/b 324|Medienunt.Unterrichtsr.
6012|TGS Haus 1a/b|TGS Haus 1a/b 325|Seminarraum
6013|TGS Haus 1a/b|TGS Haus 1a/b 328|Seminarraum
5984|TGS Haus 1a/b|TGS Haus 1a/b 330|Seminarraum
7043|TGS Haus 1a/b|TGS Haus 1a/b 401|Seminarraum
6825|TGS Haus 1a/b|TGS Haus 1a/b 402|Seminarraum
7097|TGS Haus 1a/b|TGS Haus 1a/b 404|Seminarraum
7092|TGS Haus 1a/b|TGS Haus 1a/b 411|Besprechungsraum
6818|TGS Haus 1a/b|TGS Haus 1a/b 416|Seminarraum
6891|TGS Haus 1a/b|TGS Haus 1a/b 425|Medienunt.Unterrichtsr.
6893|TGS Haus 1a/b|TGS Haus 1a/b 426|Medienunt.Unterrichtsr.
6881|TGS Haus 1a/b|TGS Haus 1a/b 427|Medienunt.Unterrichtsr.
6895|TGS Haus 1a/b|TGS Haus 1a/b 428|Medienunt.Unterrichtsr.
6898|TGS Haus 1a/b|TGS Haus 1a/b 430|Seminarraum
6796|TGS Haus 2|TGS Haus 2 001|Seminarraum
6921|TGS Haus 2|TGS Haus 2 002|Seminarraum
6022|TGS Haus 9|TGS Haus 9 005|Medienunt.Unterrichtsr.
6023|TGS Haus 9|TGS Haus 9 006|Medienunt.Unterrichtsr.
4257|WH Gebäude A|WH Gebäude A 001|Mehrzweckunterrichtsraum
4170|WH Gebäude A|WH Gebäude A 003|Phys/techn. Übungsraum
4172|WH Gebäude A|WH Gebäude A 007|Phys/techn. Übungsraum
4158|WH Gebäude A|WH Gebäude A 008|Mehrzweckunterrichtsraum
4192|WH Gebäude A|WH Gebäude A 011|Filmbearbeitungsraum
4162|WH Gebäude A|WH Gebäude A 017|Besonderer Unterricht
4163|WH Gebäude A|WH Gebäude A 018|Besonderer Unterricht
4167|WH Gebäude A|WH Gebäude A 024|Besonderer Unterricht
4176|WH Gebäude A|WH Gebäude A 026|Naßpräp.Übungsraum
4160|WH Gebäude A|WH Gebäude A 031|Besonderer Unterricht
4161|WH Gebäude A|WH Gebäude A 032|Medienunt.Unterrichtsr.
4224|WH Gebäude A|WH Gebäude A 034|Mehrzweckunterrichtsraum
4120|WH Gebäude A|WH Gebäude A 108|Musik-tech.Unterrichtsr.
4131|WH Gebäude A|WH Gebäude A 110|Musik-tech.Unterrichtsr.
4132|WH Gebäude A|WH Gebäude A 113|Musik-tech.Unterrichtsr.
4106|WH Gebäude A|WH Gebäude A 115|Seminarraum
4119|WH Gebäude A|WH Gebäude A 119|Labor stationäre Maschine
4102|WH Gebäude A|WH Gebäude A 125|Seminarraum
4118|WH Gebäude A|WH Gebäude A 130a|Phys/techn. Übungsraum
4121|WH Gebäude A|WH Gebäude A 201|Medienunt.Unterrichtsr.
4123|WH Gebäude A|WH Gebäude A 203|Mehrzweckunterrichtsraum
4178|WH Gebäude A|WH Gebäude A 205|Drucktechnikwerkstatt
6025|WH Gebäude A|WH Gebäude A 211|Mehrzweckunterrichtsraum
4190|WH Gebäude A|WH Gebäude A 212|Mehrzweckunterrichtsraum
4140|WH Gebäude A|WH Gebäude A 216|Mehrzweckunterrichtsraum
4882|WH Gebäude A|WH Gebäude A 220|Mehrzweckunterrichtsraum
4141|WH Gebäude A|WH Gebäude A 224|Seminarraum
4090|WH Gebäude A|WH Gebäude A 301|Besonderer Unterricht
4103|WH Gebäude A|WH Gebäude A 303|Mehrzweckunterrichtsraum
4104|WH Gebäude A|WH Gebäude A 304|Mehrzweckunterrichtsraum
4105|WH Gebäude A|WH Gebäude A 307|Mehrzweckunterrichtsraum
4143|WH Gebäude A|WH Gebäude A 310|Medienunt.Unterrichtsr.
4107|WH Gebäude A|WH Gebäude A 315|Seminarraum
4108|WH Gebäude A|WH Gebäude A 316|Seminarraum
4144|WH Gebäude A|WH Gebäude A 317|Medienunt.Unterrichtsr.
4113|WH Gebäude A|WH Gebäude A 321|Techn.Labor
4135|WH Gebäude A|WH Gebäude A 324|Medienunt.Unterrichtsr.
4125|WH Gebäude A|WH Gebäude A 325|Mehrzweckunterrichtsraum
4099|WH Gebäude A|WH Gebäude A 402|Seminarraum
4100|WH Gebäude A|WH Gebäude A 403|Seminarraum
4136|WH Gebäude A|WH Gebäude A 405|Mehrzweckunterrichtsraum
4145|WH Gebäude A|WH Gebäude A 418|Mehrzweckunterrichtsraum
4197|WH Gebäude A|WH Gebäude A 421|Mehrzweckunterrichtsraum
4146|WH Gebäude A|WH Gebäude A 422|Musik-tech.Unterrichtsr.
4147|WH Gebäude A|WH Gebäude A 423|Medienunt.Unterrichtsr.
4109|WH Gebäude A|WH Gebäude A 430|Seminarraum
4101|WH Gebäude A|WH Gebäude A 444|Hör-/Lehrsaal ansteigend
4126|WH Gebäude A|WH Gebäude A 502|Mehrzweckunterrichtsraum
4127|WH Gebäude A|WH Gebäude A 503|Mehrzweckunterrichtsraum
4093|WH Gebäude A|WH Gebäude A 504|Mehrzweckunterrichtsraum
4128|WH Gebäude A|WH Gebäude A 505|Mehrzweckunterrichtsraum
4138|WH Gebäude A|WH Gebäude A 507|Mehrzweckunterrichtsraum
4909|WH Gebäude A|WH Gebäude A 510|Techn.Labor
4149|WH Gebäude A|WH Gebäude A 513|Mehrzweckunterrichtsraum
4150|WH Gebäude A|WH Gebäude A 514|Mehrzweckunterrichtsraum
4151|WH Gebäude A|WH Gebäude A 515|Musik-tech.Unterrichtsr.
4152|WH Gebäude A|WH Gebäude A 522|Mehrzweckunterrichtsraum
6792|WH Gebäude A|WH Gebäude A 523|Mehrzweckunterrichtsraum
4911|WH Gebäude A|WH Gebäude A 530|Besprechungsraum
4129|WH Gebäude A|WH Gebäude A 532|Medienunt.Unterrichtsr.
6753|WH Gebäude A|WH Gebäude A K03|Labor stationäre Maschine
6509|WH Gebäude B|WH Gebäude B H1.001|Musik-tech.Unterrichtsr.
6922|WH Gebäude B|WH Gebäude B H1.101|Musik-tech.Unterrichtsr.
6527|WH Gebäude B|WH Gebäude B H2.001|Mehrzweckunterrichtsraum
6532|WH Gebäude B|WH Gebäude B H2.101|Seminarraum
4558|WH Gebäude C|WH Gebäude C 001|Techn.Lab(Absaug/Ex-schu)
4606|WH Gebäude C|WH Gebäude C 003|Labor stationäre Maschine
4559|WH Gebäude C|WH Gebäude C 044|Lab.m.zus.Hyg.u.luftt.An.
4557|WH Gebäude C|WH Gebäude C 046|Lab.m.zus.Hyg.u.luftt.An.
4934|WH Gebäude C|WH Gebäude C 106|Besprechungsraum
4284|WH Gebäude C|WH Gebäude C 126|Seminarraum
4289|WH Gebäude C|WH Gebäude C 134|Seminarraum
4290|WH Gebäude C|WH Gebäude C 135|Seminarraum
4291|WH Gebäude C|WH Gebäude C 136|Seminarraum
4292|WH Gebäude C|WH Gebäude C 141|Seminarraum
4293|WH Gebäude C|WH Gebäude C 142|Seminarraum
4449|WH Gebäude C|WH Gebäude C 151|Lab.m.zus.Hyg.u.luftt.An.
4561|WH Gebäude C|WH Gebäude C 153|Lab.m.zus.Hyg.u.luftt.An.
4294|WH Gebäude C|WH Gebäude C 157|Seminarraum
4295|WH Gebäude C|WH Gebäude C 158|Seminarraum
4296|WH Gebäude C|WH Gebäude C 159|Seminarraum
4297|WH Gebäude C|WH Gebäude C 160|Seminarraum
4298|WH Gebäude C|WH Gebäude C 161|Seminarraum
4299|WH Gebäude C|WH Gebäude C 162|Seminarraum
4300|WH Gebäude C|WH Gebäude C 163|Seminarraum
4301|WH Gebäude C|WH Gebäude C 164|Seminarraum
4302|WH Gebäude C|WH Gebäude C 165|Seminarraum
4303|WH Gebäude C|WH Gebäude C 227|Seminarraum
4304|WH Gebäude C|WH Gebäude C 235|Seminarraum
4305|WH Gebäude C|WH Gebäude C 236|Seminarraum
4306|WH Gebäude C|WH Gebäude C 241|Mehrzweckunterrichtsraum
4307|WH Gebäude C|WH Gebäude C 242|Hör-/Lehrsaal ansteigend
4308|WH Gebäude C|WH Gebäude C 251|Hör-/Lehrsaal ansteigend
4309|WH Gebäude C|WH Gebäude C 252|Hör-/Lehrsaal ansteigend
4310|WH Gebäude C|WH Gebäude C 253|Hör-/Lehrsaal ansteigend
4311|WH Gebäude C|WH Gebäude C 254|Hör-/Lehrsaal ansteigend
4312|WH Gebäude C|WH Gebäude C 255|Seminarraum
4313|WH Gebäude C|WH Gebäude C 256|Seminarraum
4314|WH Gebäude C|WH Gebäude C 257|Seminarraum
4315|WH Gebäude C|WH Gebäude C 258|Seminarraum
6935|WH Gebäude C|WH Gebäude C 259|Seminarraum
4317|WH Gebäude C|WH Gebäude C 260|Seminarraum
4318|WH Gebäude C|WH Gebäude C 261|Seminarraum
4319|WH Gebäude C|WH Gebäude C 262|Seminarraum
4592|WH Gebäude C|WH Gebäude C 273|Besprechungsraum
4320|WH Gebäude C|WH Gebäude C 334|Seminarraum
4321|WH Gebäude C|WH Gebäude C 335|Seminarraum
4322|WH Gebäude C|WH Gebäude C 340|Seminarraum
4323|WH Gebäude C|WH Gebäude C 348|Seminarraum
4324|WH Gebäude C|WH Gebäude C 349|Seminarraum
4325|WH Gebäude C|WH Gebäude C 350|Seminarraum
4326|WH Gebäude C|WH Gebäude C 351|Seminarraum
4327|WH Gebäude C|WH Gebäude C 352|Seminarraum
4328|WH Gebäude C|WH Gebäude C 353|Seminarraum
4329|WH Gebäude C|WH Gebäude C 354|Seminarraum
4330|WH Gebäude C|WH Gebäude C 355|Seminarraum
4331|WH Gebäude C|WH Gebäude C 356|Seminarraum
4332|WH Gebäude C|WH Gebäude C 357|Seminarraum
4333|WH Gebäude C|WH Gebäude C 401|Seminarraum
4334|WH Gebäude C|WH Gebäude C 402|Seminarraum
4335|WH Gebäude C|WH Gebäude C 403|Seminarraum
4336|WH Gebäude C|WH Gebäude C 404|Seminarraum
4337|WH Gebäude C|WH Gebäude C 405|Seminarraum
4338|WH Gebäude C|WH Gebäude C 406|Seminarraum
4339|WH Gebäude C|WH Gebäude C 414|Seminarraum
4340|WH Gebäude C|WH Gebäude C 424|Seminarraum
4341|WH Gebäude C|WH Gebäude C 429|Medienunt.Unterrichtsr.
4450|WH Gebäude C|WH Gebäude C 438|Phys/techn. Übungsraum
4342|WH Gebäude C|WH Gebäude C 442|Seminarraum
4343|WH Gebäude C|WH Gebäude C 444|Seminarraum
4344|WH Gebäude C|WH Gebäude C 445|Seminarraum
4345|WH Gebäude C|WH Gebäude C 446|Seminarraum
4346|WH Gebäude C|WH Gebäude C 447|Medienunt.Unterrichtsr.
4570|WH Gebäude C|WH Gebäude C 448|Medienunt.Unterrichtsr.
4574|WH Gebäude C|WH Gebäude C 449|Seminarraum
4577|WH Gebäude C|WH Gebäude C 452|Medienunt.Unterrichtsr.
4348|WH Gebäude C|WH Gebäude C 455|Seminarraum
4349|WH Gebäude C|WH Gebäude C 456|Seminarraum
4350|WH Gebäude C|WH Gebäude C 457|Seminarraum
4351|WH Gebäude C|WH Gebäude C 458|Seminarraum
4602|WH Gebäude C|WH Gebäude C 528|Besprechungsraum
4578|WH Gebäude C|WH Gebäude C 537|Medienunt.Unterrichtsr.
4463|WH Gebäude C|WH Gebäude C 563|Phys.Meßraum einfach
4563|WH Gebäude C|WH Gebäude C 569|Hör-/Lehrsaal Ex.-bühne
4562|WH Gebäude C|WH Gebäude C 572|Hör-/Lehrsaal ans.Ex.bühn
4579|WH Gebäude C|WH Gebäude C 576|Medienunt.Unterrichtsr.
4580|WH Gebäude C|WH Gebäude C 577|Techn.Labor
4581|WH Gebäude C|WH Gebäude C 578|Seminarraum
4582|WH Gebäude C|WH Gebäude C 579|Medienunt.Unterrichtsr.
4583|WH Gebäude C|WH Gebäude C 624|Medienunt.Unterrichtsr.
4584|WH Gebäude C|WH Gebäude C 625|Medienunt.Unterrichtsr.
4585|WH Gebäude C|WH Gebäude C 635|Medienunt.Unterrichtsr.
4587|WH Gebäude C|WH Gebäude C 638|Medienunt.Unterrichtsr.
4588|WH Gebäude C|WH Gebäude C 639|Medienunt.Unterrichtsr.
4589|WH Gebäude C|WH Gebäude C 640|Medienunt.Unterrichtsr.
4542|WH Gebäude D|WH Gebäude D 007|Seminarraum
4436|WH Gebäude E|WH Gebäude E 001|Techn. Versuchshalle
6737|WH Gebäude E|WH Gebäude E 011|Techn. Versuchshalle
4552|WH Gebäude E|WH Gebäude E 012|Techn.Labor (o.Absaug.)
6596|WH Gebäude E|WH Gebäude E 013|Techn.Labor (o.Absaug.)
4608|WH Gebäude E|WH Gebäude E 104|Techn.Labor (o.Absaug.)
4439|WH Gebäude E|WH Gebäude E 110|Techn.Labor (o.Absaug.)
4443|WH Gebäude E|WH Gebäude E 116|Techn.Labor (o.Absaug.)
4599|WH Gebäude F|WH Gebäude F 007|Techn.Labor (o.Absaug.)
4476|WH Gebäude F|WH Gebäude F 104|Techn.Labor (o.Absaug.)
4483|WH Gebäude F|WH Gebäude F 113|Techn.Labor (o.Absaug.)
4556|WH Gebäude F|WH Gebäude F 118|Phys.Meßraum einfach
4469|WH Gebäude F|WH Gebäude F 123|Medienunt.Unterrichtsr.
4471|WH Gebäude F|WH Gebäude F 125|Medienunt.Unterrichtsr.
4352|WH Gebäude F|WH Gebäude F 201|Seminarraum
4489|WH Gebäude F|WH Gebäude F 202|Medienunt.Unterrichtsr.
4490|WH Gebäude F|WH Gebäude F 203|Elektroniklabor
4493|WH Gebäude F|WH Gebäude F 209|Medienunt.Unterrichtsr.
4495|WH Gebäude F|WH Gebäude F 212|Medienunt.Unterrichtsr.
4498|WH Gebäude F|WH Gebäude F 215|Medienunt.Unterrichtsr.
4500|WH Gebäude F|WH Gebäude F 219|Medienunt.Unterrichtsr.
4488|WH Gebäude F|WH Gebäude F 224|Medienunt.Unterrichtsr.
4487|WH Gebäude F|WH Gebäude F 225|Medienunt.Unterrichtsr.
4353|WH Gebäude F|WH Gebäude F 226|Phys.,elektrotech.Labor
4354|WH Gebäude F|WH Gebäude F 227|Seminarraum
4510|WH Gebäude F|WH Gebäude F 302|Elektroniklabor
4511|WH Gebäude F|WH Gebäude F 303|Elektroniklabor
4513|WH Gebäude F|WH Gebäude F 305|Hör-/Lehrsaal ans.Ex.bühn
4516|WH Gebäude F|WH Gebäude F 311|Naßpräp.Übungsraum
4519|WH Gebäude F|WH Gebäude F 315|Elektroniklabor
4521|WH Gebäude F|WH Gebäude F 317|Elektroniklabor
4525|WH Gebäude F|WH Gebäude F 321|Elektroniklabor
4504|WH Gebäude F|WH Gebäude F 329|Phys.,elektrotech.Labor
4505|WH Gebäude F|WH Gebäude F 330|Phys.,elektrotech.Labor
4530|WH Gebäude F|WH Gebäude F Z 01|Medienunt.Unterrichtsr.
4527|WH Gebäude F|WH Gebäude F Z 12|Medienunt.Unterrichtsr.
4528|WH Gebäude F|WH Gebäude F Z 13|Medienunt.Unterrichtsr.
4529|WH Gebäude F|WH Gebäude F Z 14|Medienunt.Unterrichtsr.
4501|WH Gebäude G|WH Gebäude G 001|Hör-/Lehrsaal ansteigend
4502|WH Gebäude G|WH Gebäude G 002|Hör-/Lehrsaal ansteigend
4361|WH Gebäude G|WH Gebäude G 007|Besprechungsraum
4590|WH Gebäude G|WH Gebäude G 008|Besprechungsraum
4355|WH Gebäude G|WH Gebäude G 118|Seminarraum
4362|WH Gebäude G|WH Gebäude G 119|Medienunt.Unterrichtsr.
4356|WH Gebäude G|WH Gebäude G 123|Seminarraum
4357|WH Gebäude G|WH Gebäude G 124|Seminarraum
4371|WH Gebäude G|WH Gebäude G 311|Phys.,elektrotech.Labor
4375|WH Gebäude G|WH Gebäude G 318|Phys.,elektrotech.Labor
4376|WH Gebäude G|WH Gebäude G 326|Phys.,elektrotech.Labor
4374|WH Gebäude G|WH Gebäude G 327|Phys.,elektrotech.Labor
4372|WH Gebäude G|WH Gebäude G 328|Phys.,elektrotech.Labor
4370|WH Gebäude G|WH Gebäude G 330|Seminarraum
4368|WH Gebäude G|WH Gebäude G 331|Phys.,elektrotech.Labor
4366|WH Gebäude G|WH Gebäude G 332|Phys.,elektrotech.Labor
4389|WH Gebäude G|WH Gebäude G 412|Phys.,elektrotech.Labor
4395|WH Gebäude G|WH Gebäude G 420|Phys.,elektrotech.Labor
4399|WH Gebäude G|WH Gebäude G 422|Phys.,elektrotech.Labor
4400|WH Gebäude G|WH Gebäude G 423|Phys.,elektrotech.Labor
4398|WH Gebäude G|WH Gebäude G 426|Phys.,elektrotech.Labor
4388|WH Gebäude G|WH Gebäude G 432|Phys.,elektrotech.Labor
4386|WH Gebäude G|WH Gebäude G 433|Phys.,elektrotech.Labor
4384|WH Gebäude G|WH Gebäude G 434|Medienunt.Unterrichtsr.
4401|WH Gebäude G|WH Gebäude G 505|Medienunt.Unterrichtsr.
4402|WH Gebäude G|WH Gebäude G 506|Mehrzweckunterrichtsraum
4404|WH Gebäude G|WH Gebäude G 509|Phys.,elektrotech.Labor
4408|WH Gebäude G|WH Gebäude G 511|Phys.,elektrotech.Labor
4412|WH Gebäude G|WH Gebäude G 517|Phys.,elektrotech.Labor
4418|WH Gebäude G|WH Gebäude G 520|Phys.,elektrotech.Labor
4411|WH Gebäude G|WH Gebäude G 526|Phys.,elektrotech.Labor
4407|WH Gebäude G|WH Gebäude G 529|Phys.,elektrotech.Labor
4405|WH Gebäude G|WH Gebäude G 530|Phys.,elektrotech.Labor
4420|WH Gebäude G|WH Gebäude G 605|Phys.,elektrotech.Labor
4430|WH Gebäude G|WH Gebäude G 613|Phys.,elektrotech.Labor
4434|WH Gebäude G|WH Gebäude G 615|Phys.,elektrotech.Labor
4435|WH Gebäude G|WH Gebäude G 619|Phys.,elektrotech.Labor
4359|WH Gebäude G|WH Gebäude G 622|Seminarraum
4429|WH Gebäude G|WH Gebäude G 631|Phys.,elektrotech.Labor
4424|WH Gebäude G|WH Gebäude G 634|Phys.,elektrotech.Labor
6561|WH Gebäude H|WH Gebäude H 001|Besprechungsraum
6562|WH Gebäude H|WH Gebäude H 006|Mehrzweckunterrichtsraum
6563|WH Gebäude H|WH Gebäude H 101|Besprechungsraum
6564|WH Gebäude H|WH Gebäude H 106|Medienunt.Unterrichtsr.
6565|WH Gebäude H|WH Gebäude H 107|Besprechungsraum`;

/* ---------- Ableitungen aus der Raumart (Annahmen A7′ und A8) ---------- */
const RAUMART_LESBAR = {
  'Medienunt.Unterrichtsr.': 'Medienunterrichtsraum',
  'Mehrzweckunterrichtsraum': 'Mehrzweckraum',
  'Musik-tech.Unterrichtsr.': 'Musiktechnischer Raum',
  'Hör-/Lehrsaal ansteigend': 'Hörsaal',
  'Hör-/Lehrsaal ans.Ex.bühn': 'Hörsaal mit Experimentierbühne',
  'Hör-/Lehrsaal Ex.-bühne': 'Hörsaal mit Experimentierbühne',
  'Phys.,elektrotech.Labor': 'Physik-/Elektrotechniklabor',
  'Phys/techn. Übungsraum': 'Technischer Übungsraum',
  'Phys.Meßraum einfach': 'Messraum',
  'Naßpräp.Übungsraum': 'Nasspräparationsraum',
  'Lab.m.zus.Hyg.u.luftt.An.': 'Labor (Hygiene-/Lufttechnik)',
  'Techn.Lab(Absaug/Ex-schu)': 'Technisches Labor (Absaugung)',
  'Techn.Labor (o.Absaug.)': 'Technisches Labor',
  'Techn.Labor': 'Technisches Labor',
  'Techn. Versuchshalle': 'Versuchshalle',
  'Labor stationäre Maschine': 'Maschinenlabor'
};
/** A8: Diese Raumarten gelten als nicht öffentlich zugängliche Projekträume */
function istProjektraumArt(art) {
  return /labor|lab\.|lab\(|werkstatt|versuchshalle|übungsraum|meßraum|musik-tech|filmbearbeitung|besonderer unterricht/i.test(art);
}
/** A7′: geschätzte Platzzahl je Raumart */
function platzzahl(art) {
  if (/Hör-\/Lehrsaal/.test(art)) return 120;
  if (/Versammlungsraum/.test(art)) return 60;
  if (/Besprechungsraum/.test(art)) return 10;
  if (/Seminarraum|Mehrzweck/.test(art)) return 30;
  if (/Medienunt/.test(art)) return 24;
  if (/Versuchshalle/.test(art)) return 20;
  if (/Filmbearbeitung|Meßraum/.test(art)) return 8;
  if (/Musik-tech|Werkstatt/.test(art)) return 12;
  return 16; // Labore, Übungsräume, Besonderer Unterricht
}

const RAEUME = LSF_RAEUME.trim().split('\n').map(zeile => {
  const [lsfId, gebaeude, name, art] = zeile.split('|');
  const standort = gebaeude.split(' ')[0];
  return {
    id: lsfId,                                      // LSF-ID (raum.rgid)
    name,                                           // z. B. „WH Gebäude C 126“
    kurz: name.replace(' Gebäude ', ' '),           // z. B. „WH C 126“
    gebaeude,
    standort,
    raumart: art,
    raumartLesbar: RAUMART_LESBAR[art] || art,
    zugang: istProjektraumArt(art) ? 'projekt' : 'offen',
    kapazitaet: platzzahl(art)
  };
});
function raumNachName(name) { return RAEUME.find(r => r.name === name); }

/* ---------- Personen (Beispieldaten). Die ID ist die HTW-Kennung s0 + Matrikelnummer ---------- */
const STUDIERENDE = [
  { id: 's0581234', name: 'Lena Schulz' },
  { id: 's0582201', name: 'Murat Yilmaz' },
  { id: 's0579876', name: 'Sophie Wagner' },
  { id: 's0583310', name: 'Jonas Becker' },
  { id: 's0580045', name: 'Aylin Kaya' },
  { id: 's0584477', name: 'Paul Neumann' },
  { id: 's0578812', name: 'Mia Hoffmann' },
  { id: 's0585530', name: 'Leon Fischer' },
  { id: 's0581999', name: 'Hannah Weber' },
  { id: 's0582764', name: 'Elias Richter' }
];
/** Konten, die auf der Anmeldeseite zum Ausprobieren angeboten werden */
const DEMO_KONTEN = ['s0581234', 's0583310'];

/* ---------- Zugangsberechtigungen für Projekträume (A9, Beispieldaten) ---------- */
const BERECHTIGUNGEN = [
  { student: 's0581234', projekt: 'Projekt „Smart Campus“', raeume: ['WH Gebäude F 203', 'WH Gebäude G 328', 'WH Gebäude A 510'] },
  { student: 's0582201', projekt: 'Projekt „Smart Campus“', raeume: ['WH Gebäude F 203', 'WH Gebäude G 328'] },
  { student: 's0583310', projekt: 'Medienprojekt „Campus-TV“', raeume: ['WH Gebäude A 011', 'WH Gebäude A 108', 'WH Gebäude B H1.001'] }
];

const VERANSTALTUNGEN = [
  'Mathematik 1', 'Programmierung 2', 'Datenbanken', 'BWL Grundlagen', 'Software Engineering',
  'Statistik', 'Technisches Englisch', 'Rechnernetze', 'Elektrotechnik 1', 'Werkstoffkunde'
];
const LEHR_BLOECKE = [[480, 570], [585, 675], [690, 780], [840, 930], [945, 1035], [1050, 1140]];

/**
 * Erzeugt Stundenplan und Reservierungen relativ zum heutigen Tag,
 * damit die Demo an jedem Tag schlüssige Daten zeigt.
 */
function erzeugeBeispieldaten(heute) {
  // Stundenplan: wiederholt sich wöchentlich, Montag bis Freitag (A1)
  const lehre = [];
  for (let t = -7; t <= REGELN.maxTageVoraus + 1; t++) {
    const datum = plusTage(heute, t);
    const wt = keyZuDatum(datum).getDay();
    if (wt === 0 || wt === 6) continue;
    RAEUME.forEach((raum, i) => {
      LEHR_BLOECKE.forEach(([von, bis], b) => {
        if ((i * 3 + wt * 2 + b * 5) % 4 === 0) {
          lehre.push({ raum: raum.id, datum, von, bis, veranstaltung: VERANSTALTUNGEN[(i + b + wt) % VERANSTALTUNGEN.length] });
        }
      });
    });
  }

  const reservierungen = [];
  let nr = 1001;
  function frei(raumId, datum, von, bis) {
    return !lehre.some(l => l.raum === raumId && l.datum === datum && l.von < bis && von < l.bis)
      && !reservierungen.some(r => r.raum === raumId && r.datum === datum && r.von < bis && von < r.bis);
  }
  /** Legt eine Reservierung im ersten passenden, freien Raum aus der Wunschliste an */
  function anlegen(organisator, teilnehmende, tag, von, bis, zweck, status, wunschraeume) {
    const datum = plusTage(heute, tag);
    const raum = wunschraeume.map(raumNachName).find(r => r && frei(r.id, datum, von, bis));
    if (!raum) return;
    const beginn = zeitpunkt(datum, von);
    const verlauf = [{ status: 'Bestätigt', zeit: beginn - 2 * 86400000 }];
    if (status === 'Abgeschlossen') {
      verlauf.push({ status: 'Eingecheckt', zeit: beginn + 4 * 60000 });
      verlauf.push({ status: 'Abgeschlossen', zeit: zeitpunkt(datum, bis) });
    } else if (status === 'Verfallen') {
      verlauf.push({ status: 'Verfallen', zeit: beginn + REGELN.checkinMinuten * 60000 });
    }
    reservierungen.push({ id: 'R-' + nr++, raum: raum.id, datum, von, bis, organisator, teilnehmende, zweck, status, verlauf });
  }

  const besprechungWH = ['WH Gebäude C 106', 'WH Gebäude C 273', 'WH Gebäude G 007', 'WH Gebäude G 008', 'WH Gebäude H 001', 'WH Gebäude H 101'];
  const seminarWH = ['WH Gebäude C 126', 'WH Gebäude C 134', 'WH Gebäude C 135', 'WH Gebäude C 136', 'WH Gebäude C 141'];
  const seminarTA = RAEUME.filter(r => r.standort === 'TA' && r.raumart === 'Seminarraum').map(r => r.name);

  // Lena: eigene, aktive Reservierung heute – Check-in ab 10:00 möglich
  anlegen('s0581234', ['s0582201', 's0579876'], 0, 600, 720, 'Softwareprojekt – Sprint-Planung', 'Bestätigt', besprechungWH);
  // Reservierungen anderer Gruppen
  anlegen('s0580045', ['s0578812', 's0585530'], 0, 600, 780, 'Lerngruppe Statistik', 'Bestätigt', [...besprechungWH].reverse());
  anlegen('s0584477', ['s0581999'], 0, 720, 840, 'Bachelorarbeit – Abstimmung', 'Bestätigt', seminarWH);
  anlegen('s0582764', ['s0585530', 's0578812', 's0584477'], 1, 540, 720, 'Hackathon-Vorbereitung', 'Bestätigt', seminarTA);
  anlegen('s0582201', ['s0581234'], 1, 840, 960, 'Smart Campus – Sensoren testen', 'Bestätigt', ['WH Gebäude F 203', 'WH Gebäude G 328']);
  // Lena ist zu einer Reservierung eingeladen
  anlegen('s0583310', ['s0581234', 's0582764', 's0579876'], 2, 840, 960, 'Seminararbeit Marketing – Gliederung', 'Bestätigt', seminarTA);
  // Vergangene Reservierungen
  anlegen('s0581234', ['s0582201'], -1, 780, 900, 'Smart Campus – Platinen löten', 'Abgeschlossen', ['WH Gebäude F 203', 'WH Gebäude G 328']);
  anlegen('s0581999', ['s0581234'], -3, 600, 660, 'Tutorium Mathematik', 'Verfallen', seminarWH);

  return { lehrbelegungen: lehre, reservierungen, naechsteNr: nr };
}
